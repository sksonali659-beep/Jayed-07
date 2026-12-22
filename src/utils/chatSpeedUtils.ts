/**
 * Shared pure utilities for fast streaming chat, smart retry, and background summaries.
 */

export const STREAM_META_DELIMITER = '<<<META>>>';
export const NORMAL_CHAT_MAX_OUTPUT_TOKENS = 320;
export const STORY_MODE_MAX_OUTPUT_TOKENS = 550;
export const LONG_REPLY_MAX_OUTPUT_TOKENS = 750;
export const AUTO_STORY_MIN_GAP_MS = 2000;
export const MAX_INTER_BUBBLE_DELAY_MS = 300;
export const SMART_RETRY_DELAYS_MS: readonly number[] = [1000, 3000];
export const SERVER_WAKING_NOTICE_MS = 5000;
export const STILL_THINKING_NOTICE_MS = 6000;
export const CHAT_TIMEOUT_MS = 20000;
export const SUMMARY_REFRESH_EVERY = 10;
export const SERVER_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Only retry on HTTP 429 (rate limit) or temporary 5xx server errors.
 */
export function shouldRetryStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

/**
 * Returns true if the user explicitly asked for a longer or detailed story reply.
 */
export function userRequestedLongReply(text?: string): boolean {
  if (!text) return false;
  return /\b(long|longer|detail|detailed|elaborate|full story|poora|bada|lamba|vistar|bistari|boro|beshi|extended)\b|বড়|বিস্তারিত|লম্বা|लंबा|विस्तार|बड़ा/i.test(
    text
  );
}

/**
 * Splits a streaming model response into live story text chunks (before `<<<META>>>`)
 * and trailing structured metadata JSON (after `<<<META>>>`), buffering only the tiny tail
 * needed so the delimiter never flashes on screen.
 */
export class StreamDelimiterSplitter {
  private readonly delimiter: string;
  private pending = '';
  private metaBuffer = '';
  private seenDelimiter = false;
  private storyFull = '';

  constructor(delimiter: string = STREAM_META_DELIMITER) {
    this.delimiter = delimiter;
  }

  push(chunk: string): string {
    if (!chunk) return '';
    if (this.seenDelimiter) {
      this.metaBuffer += chunk;
      return '';
    }

    this.pending += chunk;
    const delimIdx = this.pending.indexOf(this.delimiter);
    if (delimIdx !== -1) {
      const before = this.pending.slice(0, delimIdx);
      this.metaBuffer += this.pending.slice(delimIdx + this.delimiter.length);
      this.pending = '';
      this.seenDelimiter = true;
      this.storyFull += before;
      return before;
    }

    // Hold back at most (delimiter.length - 1) chars in case the delimiter splits across chunks
    const keepLen = Math.max(0, this.delimiter.length - 1);
    if (this.pending.length <= keepLen) {
      return '';
    }
    const emit = this.pending.slice(0, this.pending.length - keepLen);
    this.pending = this.pending.slice(this.pending.length - keepLen);
    this.storyFull += emit;
    return emit;
  }

  finish(): { storyText: string; metaJsonText: string; remainingStoryDelta: string } {
    let remainingStoryDelta = '';
    if (!this.seenDelimiter && this.pending) {
      remainingStoryDelta = this.pending;
      this.storyFull += this.pending;
      this.pending = '';
    }
    return {
      storyText: this.storyFull.trim(),
      metaJsonText: this.metaBuffer.trim(),
      remainingStoryDelta,
    };
  }
}

/**
 * Safely parses the trailing metadata JSON block (strips optional markdown fences).
 */
export function parseStreamMetaJson(rawMeta: string): Record<string, any> | null {
  const cleaned = (rawMeta || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  if (!cleaned) return null;

  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const sliced = JSON.parse(cleaned.slice(start, end + 1));
        return sliced && typeof sliced === 'object' ? sliced : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Incrementally parses Server-Sent Events (SSE) chunks.
 */
export function parseSseEvents(buffer: string): {
  events: Array<{ event: string; data: string }>;
  remainder: string;
} {
  const normalized = (buffer || '').replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events: Array<{ event: string; data: string }> = [];

  for (const block of blocks) {
    if (!block.trim()) continue;
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim() || 'message';
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length > 0) {
      events.push({ event: eventName, data: dataLines.join('\n') });
    }
  }

  return { events, remainder };
}

/**
 * Extracts clean live narration & dialogue preview from streamed story text
 * while tokens are still arriving (handles `*narration* Speaker: "dialogue"`).
 */
export function extractDisplayDraftFromStreamText(
  raw: string,
  fallbackSpeaker: string
): { narration: string; dialogue: string } {
  const text = (raw || '').trim();
  if (!text) return { narration: '', dialogue: '' };

  let narration = '';
  let rest = text;

  if (rest.startsWith('*')) {
    const closeIdx = rest.indexOf('*', 1);
    if (closeIdx !== -1) {
      narration = rest.slice(1, closeIdx).trim();
      rest = rest.slice(closeIdx + 1).trim();
    } else {
      return { narration: rest.slice(1).trim(), dialogue: '' };
    }
  }

  const speakerPrefix = new RegExp(
    `^(?:${escapeRegExp(fallbackSpeaker || 'Character')}|[A-Z][a-zA-Z0-9 .'-]{1,28})\\s*:\\s*`,
    'i'
  );
  let dialogue = rest.replace(speakerPrefix, '').trim();
  if (dialogue.startsWith('"')) {
    dialogue = dialogue.slice(1);
  }
  if (dialogue.endsWith('"') && dialogue.length > 1) {
    dialogue = dialogue.slice(0, -1);
  }
  return { narration, dialogue: dialogue.trim() };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether a background summary refresh is due (every 10 messages).
 */
export function shouldRefreshRollingSummary(
  totalMessages: number,
  lastSummaryMessageCount: number
): boolean {
  if (totalMessages < SUMMARY_REFRESH_EVERY) return false;
  return totalMessages - lastSummaryMessageCount >= SUMMARY_REFRESH_EVERY;
}

/**
 * Builds a compact rolling fallback summary locally from older messages outside the last 8.
 */
export function buildCompactRollingSummary(
  messages: Array<{ sender?: string; role?: string; text?: string }>,
  existingSummary: string | undefined,
  userName: string,
  characterName: string,
  keepRecentCount: number = 8
): string {
  if (!Array.isArray(messages) || messages.length <= keepRecentCount) {
    return (existingSummary || '').trim();
  }
  const older = messages.slice(0, messages.length - keepRecentCount).slice(-6);
  const parts = older
    .map((m) => {
      const who = m.sender === 'user' || m.role === 'user' ? userName : characterName;
      const snippet = String(m.text || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 75);
      return snippet ? `${who}: ${snippet}` : '';
    })
    .filter(Boolean);
  return parts.join(' | ').slice(0, 420);
}
