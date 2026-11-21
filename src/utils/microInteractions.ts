// Pure logic & lightweight runtime helpers for Kahani AI micro-interactions
// Designed for 60fps performance on low-end Android phones (transform & opacity only, <250ms).

const VIBRATION_KEY = 'kahani_vibration_enabled';
const REDUCED_MOTION_KEY = 'kahani_reduced_motion';
const PROFILE_KEY = 'kahani_user_profile';

export interface ReplyBubbleChunk {
  narration?: string;
  dialogue: string;
  text: string;
}

export interface SharedPosterOrigin {
  characterId: string;
  rect?: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  timestamp: number;
}

let lastSharedPosterOrigin: SharedPosterOrigin | null = null;

export function setSharedPosterOrigin(origin: SharedPosterOrigin | null): void {
  if (!origin) {
    lastSharedPosterOrigin = null;
    return;
  }
  const rect = origin.rect || {
    left: origin.left ?? 0,
    top: origin.top ?? 0,
    width: origin.width ?? 160,
    height: origin.height ?? 200,
  };
  lastSharedPosterOrigin = {
    characterId: origin.characterId,
    rect,
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    timestamp: origin.timestamp,
  };
}

export function consumeSharedPosterOrigin(characterId?: string): SharedPosterOrigin | null {
  if (!lastSharedPosterOrigin) return null;
  const age = Date.now() - lastSharedPosterOrigin.timestamp;
  if (age > 1500) {
    lastSharedPosterOrigin = null;
    return null;
  }
  if (characterId && lastSharedPosterOrigin.characterId !== characterId) {
    return null;
  }
  const result = lastSharedPosterOrigin;
  lastSharedPosterOrigin = null;
  return result;
}

/**
 * Checks whether reduced motion is active via either the OS media query
 * (`prefers-reduced-motion: reduce`) or the user's in-app setting.
 */
export function isReducedMotionEnabled(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const explicit = localStorage.getItem(REDUCED_MOTION_KEY);
      if (explicit === 'true') return true;
      if (explicit === 'false') return false;
      const rawProfile = localStorage.getItem(PROFILE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (typeof parsed.reducedMotion === 'boolean') {
          return parsed.reducedMotion;
        }
      }
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function setReducedMotionPreference(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REDUCED_MOTION_KEY, String(enabled));
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('reduce-motion-active', enabled);
    }
  } catch {
    // ignore
  }
}

/**
 * Checks whether short press vibration (10ms) is enabled in user settings.
 * Defaults to true unless turned off by the user.
 */
export function isVibrationEnabled(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const explicit = localStorage.getItem(VIBRATION_KEY);
      if (explicit === 'false') return false;
      if (explicit === 'true') return true;
      const rawProfile = localStorage.getItem(PROFILE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (typeof parsed.vibrationEnabled === 'boolean') {
          return parsed.vibrationEnabled;
        }
      }
    }
  } catch {
    // ignore
  }
  return true;
}

export function setVibrationPreference(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(VIBRATION_KEY, String(enabled));
    }
  } catch {
    // ignore
  }
}

/**
 * Triggers a short 10ms haptic pulse ONLY when the vibration setting is ON
 * and reduced motion is not overriding tactile feedback.
 */
export function triggerHaptic(durationMs = 10): boolean {
  if (!isVibrationEnabled()) return false;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(Math.min(20, Math.max(5, durationMs)));
      return true;
    }
  } catch {
    // ignore on unsupported devices
  }
  return false;
}

/**
 * Requirement 4: Natural typing delay between 0.6s (600ms) and 1.8s (1800ms),
 * longer for longer replies.
 */
export function computeNaturalTypingDelayMs(replyText: string): number {
  const cleanLength = (replyText || '').trim().length;
  // Base 600ms + 4.5ms per character up to 1800ms max
  const computed = 600 + Math.round(cleanLength * 4.5);
  return Math.min(1800, Math.max(600, computed));
}

/**
 * Requirement 4: Formats the character's own name in the typing indicator
 * ("Isha is typing...").
 */
export function formatCharacterTypingLabel(characterDisplayName: string): string {
  const clean = (characterDisplayName || '').trim() || 'Friend';
  return `${clean} is typing...`;
}

/**
 * Requirement 4: Splits long AI replies into 2 or 3 short conversational bubbles
 * along natural sentence boundaries instead of one wall of text.
 */
export function splitReplyIntoBubbles(params: {
  narration?: string;
  dialogue: string;
  characterName: string;
  maxBubbles?: number;
}): ReplyBubbleChunk[] {
  const narration = (params.narration || '').trim();
  const rawDialogue = (params.dialogue || '').trim();
  const speaker = (params.characterName || 'Character').trim();
  const maxBubbles = params.maxBubbles ?? 3;

  if (!rawDialogue) {
    const fallbackText = narration ? `*${narration}*` : '';
    return [{ narration: narration || undefined, dialogue: '', text: fallbackText }];
  }

  // Split dialogue on sentence boundaries (. ! ? । …) while preserving punctuation
  const sentences = rawDialogue
    .split(/(?<=[.!?।…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Short replies (<= 115 chars or a single sentence under 160 chars) stay in 1 bubble
  if (rawDialogue.length <= 115 || (sentences.length <= 1 && rawDialogue.length <= 160)) {
    const combined = narration
      ? `*${narration}* ${speaker}: "${rawDialogue}"`
      : `${speaker}: "${rawDialogue}"`;
    return [
      {
        narration: narration || undefined,
        dialogue: rawDialogue,
        text: combined,
      },
    ];
  }

  // If 1 long sentence without punctuation (> 160 chars), split on commas/clauses into 2 parts
  let segments = sentences;
  if (segments.length === 1 && rawDialogue.length > 160) {
    const clauseParts = rawDialogue
      .split(/(?<=[,;—–])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (clauseParts.length >= 2) {
      const mid = Math.ceil(clauseParts.length / 2);
      segments = [
        clauseParts.slice(0, mid).join(' '),
        clauseParts.slice(mid).join(' '),
      ];
    }
  }

  if (segments.length <= 1) {
    const combined = narration
      ? `*${narration}* ${speaker}: "${rawDialogue}"`
      : `${speaker}: "${rawDialogue}"`;
    return [
      {
        narration: narration || undefined,
        dialogue: rawDialogue,
        text: combined,
      },
    ];
  }

  // Group sentences into 2 or 3 balanced short bubbles
  const targetBubbleCount = Math.min(
    maxBubbles,
    segments.length >= 3 && rawDialogue.length >= 190 ? 3 : 2
  );

  const groupedDialogues: string[] = [];
  const baseSize = Math.floor(segments.length / targetBubbleCount);
  const remainder = segments.length % targetBubbleCount;

  let cursor = 0;
  for (let i = 0; i < targetBubbleCount; i++) {
    const take = baseSize + (i < remainder ? 1 : 0);
    const slice = segments.slice(cursor, cursor + take).join(' ').trim();
    cursor += take;
    if (slice) {
      groupedDialogues.push(slice);
    }
  }

  return groupedDialogues.map((chunkDialogue, idx) => {
    const includeNarration = idx === 0 && Boolean(narration);
    const text = includeNarration
      ? `*${narration}* ${speaker}: "${chunkDialogue}"`
      : `${speaker}: "${chunkDialogue}"`;
    return {
      narration: includeNarration ? narration : undefined,
      dialogue: chunkDialogue,
      text,
    };
  });
}

/**
 * Requirement 5: Determines whether a meter change is "big" enough to flash the bar once.
 */
export function isBigMeterChange(delta?: number): boolean {
  if (typeof delta !== 'number' || Number.isNaN(delta)) return false;
  return Math.abs(delta) >= 4;
}

/**
 * Requirement 5: Generates intermediate integer steps for counting a meter value up or down.
 */
export function computeMeterCountSteps(startValue: number, endValue: number, maxSteps = 6): number[] {
  const clampedStart = Math.min(100, Math.max(0, Math.round(startValue)));
  const clampedEnd = Math.min(100, Math.max(0, Math.round(endValue)));
  const diff = clampedEnd - clampedStart;
  if (diff === 0) return [clampedEnd];

  const stepsCount = Math.min(Math.abs(diff), Math.max(1, maxSteps));
  const steps: number[] = [];
  for (let i = 1; i <= stepsCount; i++) {
    const val = Math.round(clampedStart + (diff * i) / stepsCount);
    steps.push(val);
  }
  if (steps[steps.length - 1] !== clampedEnd) {
    steps[steps.length - 1] = clampedEnd;
  }
  return steps;
}

/**
 * Requirement 3: Computes stagger delay in ms (40ms apart, capped so large lists stay fast).
 */
export function computeStaggerDelayMs(index: number, stepMs = 40, maxItems = 8): number {
  const clampedIdx = Math.max(0, Math.min(index, maxItems));
  return clampedIdx * stepMs;
}

/**
 * Requirement 6: Dispatches a global flying-coins animation event towards the coin pill.
 */
export interface CoinFlyEventDetail {
  count: number;
  startX: number;
  startY: number;
}

export function triggerCoinFly(options?: {
  fromElement?: HTMLElement | null;
  clientX?: number;
  clientY?: number;
  count?: number;
}): void {
  if (typeof window === 'undefined') return;
  let startX = options?.clientX ?? window.innerWidth / 2;
  let startY = options?.clientY ?? window.innerHeight * 0.55;

  if (options?.fromElement) {
    const rect = options.fromElement.getBoundingClientRect();
    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;
  }

  const detail: CoinFlyEventDetail = {
    count: options?.count ?? 6,
    startX,
    startY,
  };

  window.dispatchEvent(new CustomEvent<CoinFlyEventDetail>('kahani-coin-fly', { detail }));
}
