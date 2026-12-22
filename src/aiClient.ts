import { Character } from './types';
import { incrementAiRequestsUsed } from './storage';
import {
  recordAIRequestSent,
  recordAIReplyReceived,
  recordAIError,
} from './portraitStorage';
import { imageQueue } from './imageQueue';
import { auth } from './firebase';
import { DEFAULT_CHAT_MODEL } from './utils/chatPayloadBuilder';
import {
  AUTO_STORY_MIN_GAP_MS,
  CHAT_TIMEOUT_MS,
  SMART_RETRY_DELAYS_MS,
  parseSseEvents,
  shouldRetryStatus,
} from './utils/chatSpeedUtils';
import {
  canSendKeyToEndpoint,
  getOrCreateGuestSessionToken,
  getUserGeminiKey,
  sanitizeChatMessage,
  stripHeavyFieldsForApiRequest,
  toFriendlyUserError,
} from './utils/security';

// Keep 2s spacing ONLY between automatic background requests (Auto story, images)
let lastAutoBackgroundRequestTime = 0;

async function waitForAutoBackgroundSpacing(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastAutoBackgroundRequestTime;
  if (elapsed < AUTO_STORY_MIN_GAP_MS) {
    await new Promise((r) => setTimeout(r, AUTO_STORY_MIN_GAP_MS - elapsed));
  }
  lastAutoBackgroundRequestTime = Date.now();
}

let serverWakeAttempted = false;
/**
 * Fire-and-forget lightweight GET /api/health on app start so a sleeping server wakes up early.
 */
export function wakeServerHealth(): void {
  if (serverWakeAttempted || typeof window === 'undefined') return;
  serverWakeAttempted = true;
  try {
    const fn = nativeFetch || (typeof window.fetch === 'function' ? window.fetch.bind(window) : null);
    if (!fn) return;
    fn('/api/health', { method: 'GET', cache: 'no-store' }).catch(() => {});
  } catch {
    // Non-blocking warm-up ping
  }
}

/**
 * Builds authenticated headers for our own /api/* server endpoints:
 */
export async function buildSecureApiHeaders(
  url: string,
  existingHeaders?: HeadersInit
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (existingHeaders) {
    if (existingHeaders instanceof Headers) {
      existingHeaders.forEach((v, k) => {
        headers[k] = v;
      });
    } else if (Array.isArray(existingHeaders)) {
      for (const [k, v] of existingHeaders) {
        headers[k] = v;
      }
    } else {
      Object.assign(headers, existingHeaders);
    }
  }

  headers['X-Guest-Session'] = getOrCreateGuestSessionToken();

  try {
    if (auth?.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) {
        headers['Authorization'] = `Bearer ${idToken}`;
      }
    }
  } catch {
    // Fallback to guest session token
  }

  const userKey = getUserGeminiKey();
  if (userKey && canSendKeyToEndpoint(url)) {
    headers['X-User-Gemini-Key'] = userKey;
  }

  return headers;
}

/**
 * Compacts and sanitizes JSON request bodies sent to `/api/*` so they never exceed the 20 KB server limit.
 */
export function compactApiJsonBody(url: string, rawBody: unknown): string | undefined {
  if (typeof rawBody !== 'string') return undefined;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object') return rawBody;

    if (parsed.character && typeof parsed.character === 'object') {
      parsed.character = stripHeavyFieldsForApiRequest(parsed.character);
    }
    if (Array.isArray(parsed.messages)) {
      parsed.messages = parsed.messages.slice(-10).map((m: any) => ({
        id: typeof m?.id === 'string' ? m.id.slice(0, 64) : undefined,
        sender: m?.sender,
        role: m?.role,
        text: sanitizeChatMessage(m?.text || ''),
      }));
    }
    if (typeof parsed.latestUserMessage === 'string') {
      parsed.latestUserMessage = sanitizeChatMessage(parsed.latestUserMessage);
    }
    if (typeof parsed.storySummary === 'string') {
      parsed.storySummary = parsed.storySummary.slice(0, 420);
    }
    const storedKey = getUserGeminiKey();
    if (canSendKeyToEndpoint(url)) {
      if (storedKey) {
        parsed.customApiKey = storedKey;
      } else if (typeof parsed.customApiKey === 'string') {
        parsed.customApiKey = parsed.customApiKey.trim().slice(0, 128);
      }
    } else {
      delete parsed.customApiKey;
    }

    return JSON.stringify(parsed);
  } catch {
    return rawBody;
  }
}

const nativeFetch: typeof fetch | null =
  typeof window !== 'undefined' && typeof window.fetch === 'function'
    ? window.fetch.bind(window)
    : typeof fetch === 'function'
      ? fetch
      : null;

/**
 * Authenticated, size-capped fetch wrapper for all `/api/*` server endpoints.
 */
export async function secureApiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const baseFetch =
    nativeFetch ||
    (typeof window !== 'undefined' && typeof window.fetch === 'function'
      ? window.fetch.bind(window)
      : fetch);

  const urlStr =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.pathname + input.search
        : input?.url || '';

  const isSameOriginApi =
    urlStr.startsWith('/api/') ||
    (typeof window !== 'undefined' && urlStr.startsWith(`${window.location.origin}/api/`));

  if (!isSameOriginApi) {
    return baseFetch(input, init);
  }

  const relativeApiUrl = urlStr.startsWith('/api/')
    ? urlStr
    : typeof window !== 'undefined'
      ? urlStr.slice(window.location.origin.length)
      : urlStr;

  const secureHeaders = await buildSecureApiHeaders(relativeApiUrl, init?.headers);
  const compactedBody =
    typeof init?.body === 'string' ? compactApiJsonBody(relativeApiUrl, init.body) : init?.body;

  return baseFetch(input, {
    ...init,
    headers: secureHeaders,
    body: compactedBody,
  });
}

export function installSecureApiFetchInterceptor(): void {
  // Intentionally does not mutate window.fetch
}

/**
 * Execute AI request with NO artificial delay for single user chat,
 * smart retry ONLY on 429 or temporary 5xx errors (1s then 3s, max 2 silent retries),
 * and a 20s timeout abort.
 */
export async function fetchWithBackoff(
  url: string,
  options: RequestInit,
  onRetryWait?: (seconds: number) => void,
  opts?: { isBackgroundAutoRequest?: boolean; timeoutMs?: number }
): Promise<Response> {
  if (opts?.isBackgroundAutoRequest) {
    await waitForAutoBackgroundSpacing();
  }

  const secureHeaders = await buildSecureApiHeaders(url, options.headers);
  const mergedHeaders: Record<string, string> = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    ...secureHeaders,
  };

  const compactedBody =
    typeof options.body === 'string' ? compactApiJsonBody(url, options.body) : options.body;

  const maxTimeoutMs = opts?.timeoutMs ?? CHAT_TIMEOUT_MS;
  const startMs = Date.now();
  recordAIRequestSent(DEFAULT_CHAT_MODEL);

  for (let attempt = 0; attempt <= SMART_RETRY_DELAYS_MS.length; attempt++) {
    const remainingMs = Math.max(2000, maxTimeoutMs - (Date.now() - startMs));
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), remainingMs);

    try {
      const res = await secureApiFetch(url, {
        ...options,
        cache: 'no-store',
        headers: mergedHeaders,
        body: compactedBody,
        signal: options.signal || controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        incrementAiRequestsUsed();
        try {
          const clonedOk = res.clone();
          const okData = await clonedOk.json().catch(() => null);
          recordAIReplyReceived(okData?.modelUsed || DEFAULT_CHAT_MODEL);
        } catch {
          recordAIReplyReceived(DEFAULT_CHAT_MODEL);
        }
        return res;
      }

      // Smart retry: only on 429 or temporary 5xx, wait 1s then 3s, max 2 retries
      if (
        shouldRetryStatus(res.status) &&
        attempt < SMART_RETRY_DELAYS_MS.length &&
        Date.now() - startMs < maxTimeoutMs - 2500
      ) {
        const waitMs = SMART_RETRY_DELAYS_MS[attempt];
        if (onRetryWait) onRetryWait(Math.round(waitMs / 1000));
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      try {
        const cloned = res.clone();
        const errData = await cloned.json().catch(() => null);
        const safeErr = toFriendlyUserError(
          errData?.message || errData?.error || `HTTP ${res.status}`,
          'Could not complete AI request.'
        );
        recordAIError(errData?.modelUsed || DEFAULT_CHAT_MODEL, safeErr, errData?.errorTime);
      } catch {
        recordAIError(DEFAULT_CHAT_MODEL, 'Could not complete AI request.');
      }
      return res;
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isAbort = err?.name === 'AbortError';
      if (
        !isAbort &&
        attempt < SMART_RETRY_DELAYS_MS.length &&
        Date.now() - startMs < maxTimeoutMs - 2500
      ) {
        const waitMs = SMART_RETRY_DELAYS_MS[attempt];
        if (onRetryWait) onRetryWait(Math.round(waitMs / 1000));
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      const safeMsg = toFriendlyUserError(err, 'Could not connect right now.');
      recordAIError(DEFAULT_CHAT_MODEL, safeMsg);
      throw err;
    }
  }

  throw new Error('Could not get a reply. Tap to retry.');
}

export interface StreamChatResult {
  status: number;
  ok: boolean;
  data: any;
  isRateLimit?: boolean;
}

/**
 * Streams a chat reply over SSE (`POST /api/chat` with `stream: true`) so first words appear immediately.
 * Automatically falls back to a regular JSON response if streaming is unsupported or fails before completion.
 */
export async function streamChatReply(params: {
  payload: Record<string, any>;
  onFirstByte?: () => void;
  onDelta?: (textChunk: string) => void;
  onRetryWait?: (seconds: number) => void;
  isBackgroundAutoRequest?: boolean;
  signal?: AbortSignal;
}): Promise<StreamChatResult> {
  const { payload, onFirstByte, onDelta, onRetryWait, isBackgroundAutoRequest, signal } = params;

  if (isBackgroundAutoRequest) {
    await waitForAutoBackgroundSpacing();
  }

  const secureHeaders = await buildSecureApiHeaders('/api/chat', {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  });
  const mergedHeaders: Record<string, string> = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    ...secureHeaders,
  };

  const streamBody = compactApiJsonBody('/api/chat', JSON.stringify({ ...payload, stream: true }));
  const startMs = Date.now();
  let firstByteFired = false;
  const markFirstByte = () => {
    if (!firstByteFired) {
      firstByteFired = true;
      onFirstByte?.();
    }
  };

  recordAIRequestSent(DEFAULT_CHAT_MODEL);

  for (let attempt = 0; attempt <= SMART_RETRY_DELAYS_MS.length; attempt++) {
    const remainingMs = Math.max(2500, CHAT_TIMEOUT_MS - (Date.now() - startMs));
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), remainingMs);
    const activeSignal = signal || controller.signal;
    let receivedAnyDelta = false;

    try {
      const res = await secureApiFetch('/api/chat', {
        method: 'POST',
        cache: 'no-store',
        headers: mergedHeaders,
        body: streamBody,
        signal: activeSignal,
      });

      markFirstByte();

      // Retryable HTTP error before stream begins
      if (!res.ok) {
        clearTimeout(timeoutId);
        if (
          shouldRetryStatus(res.status) &&
          attempt < SMART_RETRY_DELAYS_MS.length &&
          Date.now() - startMs < CHAT_TIMEOUT_MS - 2500
        ) {
          const waitMs = SMART_RETRY_DELAYS_MS[attempt];
          onRetryWait?.(Math.round(waitMs / 1000));
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        const errData = await res.json().catch(() => ({}));
        return {
          status: res.status,
          ok: false,
          data: errData,
          isRateLimit: res.status === 429 || Boolean(errData?.isRateLimit),
        };
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream') || !res.body) {
        const jsonData = await res.json().catch(() => ({}));
        clearTimeout(timeoutId);
        incrementAiRequestsUsed();
        recordAIReplyReceived(jsonData?.modelUsed || DEFAULT_CHAT_MODEL);
        return { status: res.status, ok: true, data: jsonData };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let donePayload: any = null;
      let streamErrorPayload: any = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const decoded = decoder.decode(value, { stream: true });
        sseBuffer += decoded;
        const parsed = parseSseEvents(sseBuffer);
        sseBuffer = parsed.remainder;

        for (const evt of parsed.events) {
          let obj: any = null;
          try {
            obj = JSON.parse(evt.data);
          } catch {
            continue;
          }
          if (evt.event === 'delta' && typeof obj?.text === 'string' && obj.text) {
            receivedAnyDelta = true;
            onDelta?.(obj.text);
          } else if (evt.event === 'done') {
            donePayload = obj;
          } else if (evt.event === 'error') {
            streamErrorPayload = obj;
          }
        }
      }

      clearTimeout(timeoutId);

      if (streamErrorPayload) {
        const isQuota = Boolean(streamErrorPayload.isRateLimit);
        return {
          status: isQuota ? 429 : 500,
          ok: false,
          data: streamErrorPayload,
          isRateLimit: isQuota,
        };
      }

      if (donePayload) {
        incrementAiRequestsUsed();
        recordAIReplyReceived(donePayload?.modelUsed || DEFAULT_CHAT_MODEL);
        return { status: 200, ok: true, data: donePayload };
      }

      // If stream ended without a done event, fall through to non-stream JSON fallback
      break;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (receivedAnyDelta) {
        throw err;
      }
      if (err?.name === 'AbortError') {
        throw err;
      }
      if (attempt < SMART_RETRY_DELAYS_MS.length && Date.now() - startMs < CHAT_TIMEOUT_MS - 2500) {
        const waitMs = SMART_RETRY_DELAYS_MS[attempt];
        onRetryWait?.(Math.round(waitMs / 1000));
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      break;
    }
  }

  // Fallback to normal non-streaming JSON request
  const fallbackRes = await fetchWithBackoff(
    '/api/chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, stream: false }),
      signal,
    },
    onRetryWait,
    { timeoutMs: Math.max(4000, CHAT_TIMEOUT_MS - (Date.now() - startMs)) }
  );
  markFirstByte();
  const fallbackData = await fallbackRes.json().catch(() => ({}));
  return {
    status: fallbackRes.status,
    ok: fallbackRes.ok,
    data: fallbackData,
    isRateLimit: fallbackRes.status === 429 || Boolean(fallbackData?.isRateLimit),
  };
}

/**
 * Refreshes the rolling story summary in the background (never blocks chat replies).
 */
export async function refreshStorySummaryInBackground(params: {
  messages: Array<{ sender?: string; role?: string; text: string }>;
  previousSummary?: string;
  userName: string;
  characterName: string;
  language: string;
  customApiKey?: string;
}): Promise<string | null> {
  try {
    const res = await secureApiFetch('/api/chat/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return typeof data?.summary === 'string' && data.summary.trim() ? data.summary.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Retrieve cached portrait or generate once and cache in IndexedDB via queue
 */
export async function getOrGeneratePortrait(
  character: Character,
  customApiKey?: string,
  isManualRetry = false
): Promise<string | null> {
  return imageQueue.requestPortrait(character, customApiKey || getUserGeminiKey(), isManualRetry);
}
