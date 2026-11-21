import { Character } from './types';
import { incrementAiRequestsUsed } from './storage';
import {
  recordAIRequestSent,
  recordAIReplyReceived,
  recordAIError,
} from './portraitStorage';
import { imageQueue } from './imageQueue';
import { auth } from './firebase';
import {
  canSendKeyToEndpoint,
  getOrCreateGuestSessionToken,
  getUserGeminiKey,
  sanitizeChatMessage,
  stripHeavyFieldsForApiRequest,
  toFriendlyUserError,
} from './utils/security';

// Light rate-limit spacing between requests
let lastRequestTime = 0;
const MIN_GAP_MS = 250;

async function throttleRequest(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_GAP_MS) {
    const delay = MIN_GAP_MS - elapsed;
    await new Promise((r) => setTimeout(r, delay));
  }
  lastRequestTime = Date.now();
}

/**
 * Builds authenticated headers for our own /api/* server endpoints:
 * - Attaches Firebase ID token (`Authorization: Bearer <token>`) when signed in
 * - Always attaches a validated guest session token (`X-Guest-Session`) as fallback
 * - Attaches the user's personal Gemini key (`X-User-Gemini-Key`) ONLY over HTTPS (or localhost) to our own `/api/*` endpoint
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
 * Compacts and sanitizes JSON request bodies sent to `/api/*` so they never exceed the 20 KB server limit
 * and never include heavy base64 avatar data URLs.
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
 * Works reliably even in iframe preview environments where `window.fetch` is a read-only getter.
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

/**
 * Safe no-op retained for backward compatibility; all `/api/*` calls use `secureApiFetch` / `fetchWithBackoff` directly
 * so `window.fetch` is never mutated (avoiding getter-only `Window.fetch` errors in iframe preview environments).
 */
export function installSecureApiFetchInterceptor(): void {
  // Intentionally does not mutate window.fetch
}

/**
 * Execute AI request with no-store cache policy and real-time AI Status diagnostics tracking.
 */
export async function fetchWithBackoff(
  url: string,
  options: RequestInit,
  _onRetryWait?: (seconds: number) => void
): Promise<Response> {
  await throttleRequest();

  const secureHeaders = await buildSecureApiHeaders(url, options.headers);
  const mergedHeaders: Record<string, string> = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    ...secureHeaders,
  };

  const compactedBody =
    typeof options.body === 'string' ? compactApiJsonBody(url, options.body) : options.body;

  const fetchOptions: RequestInit = {
    ...options,
    cache: 'no-store',
    headers: mergedHeaders,
    body: compactedBody,
  };

  recordAIRequestSent('gemini-3.8-flash');

  try {
    const res = await secureApiFetch(url, fetchOptions);

    if (res.ok) {
      incrementAiRequestsUsed();
      try {
        const clonedOk = res.clone();
        const okData = await clonedOk.json().catch(() => null);
        recordAIReplyReceived(okData?.modelUsed || 'gemini-3.8-flash');
      } catch {
        recordAIReplyReceived('gemini-3.8-flash');
      }
    } else {
      try {
        const cloned = res.clone();
        const errData = await cloned.json().catch(() => null);
        const safeErr = toFriendlyUserError(
          errData?.message || errData?.error || `HTTP ${res.status}`,
          'Could not complete AI request.'
        );
        const modelUsed = errData?.modelUsed || 'gemini-3.8-flash';
        recordAIError(modelUsed, safeErr, errData?.errorTime);
      } catch {
        recordAIError('gemini-3.8-flash', 'Could not complete AI request.');
      }
    }

    return res;
  } catch (err: any) {
    const safeMsg = toFriendlyUserError(err, 'Could not connect right now.');
    recordAIError('gemini-3.8-flash', safeMsg);
    throw err;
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
