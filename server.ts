import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildUniquePosterPrompt,
  buildUniquePortraitPrompt,
  computeDeterministicSeed,
} from './src/utils/imagePromptBuilder';
import {
  buildChatContents,
  buildChatSystemPrompt,
  buildChatModelConfig,
  buildStorySummary,
  CHAT_FAST_MODEL_CANDIDATES,
  DEFAULT_CHAT_MODEL,
  STUDIO_BIG_MODEL,
  CHAT_TEMPERATURE,
} from './src/utils/chatPayloadBuilder';
import {
  CHAT_TIMEOUT_MS,
  SERVER_CACHE_TTL_MS,
  StreamDelimiterSplitter,
  parseStreamMetaJson,
  userRequestedLongReply,
} from './src/utils/chatSpeedUtils';
import {
  resolveCharacterNames,
  parseMessageToCleanParts,
  stripBracketedRole,
  getFirstWord,
  deriveDefaultDisplayName,
} from './src/utils/characterNames';
import {
  PROMPT_SAFETY_SYSTEM_RULE,
  isValidGuestSessionToken,
  sanitizeBio,
  sanitizeChatMessage,
  sanitizeName,
  sanitizePlainText,
  sanitizePromptStoryField,
  toFriendlyUserError,
  wrapStoryMaterialBlock,
} from './src/utils/security';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_PROJECT_ID = 'kahani-ai-77';

// Requirement 7: Security headers that do not break the AI Studio preview (no frame-ancestors)
const CSP_REPORT_ONLY_VALUE = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://*.firebaseapp.com https://*.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://*.gstatic.com",
  "connect-src 'self' https://*.googleapis.com https://*.google.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

app.disable('x-powered-by');

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'microphone=(self), camera=(), geolocation=(), payment=()'
  );
  res.setHeader('Content-Security-Policy-Report-Only', CSP_REPORT_ONLY_VALUE);

  // Requirement 4: Answer CORS only for the app's own origins
  const origin = req.headers.origin;
  if (origin) {
    const reqHost = (req.headers.host || '').toLowerCase();
    const isAllowedOrigin = (() => {
      try {
        const parsed = new URL(origin);
        const originHost = parsed.host.toLowerCase();
        if (reqHost && originHost === reqHost) return true;
        if (originHost === 'localhost:3000' || originHost === '127.0.0.1:3000') return true;
        if (
          originHost === 'kahani-ai-77.web.app' ||
          originHost === 'kahani-ai-77.firebaseapp.com' ||
          /^ais-(dev|pre)-f2bnuxzhxoimpncu4jjkfz-226864524385\.asia-east1\.run\.app$/.test(originHost)
        ) {
          return true;
        }
        return false;
      } catch {
        return false;
      }
    })();

    if (isAllowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Guest-Session, X-User-Gemini-Key, Cache-Control, Pragma'
      );
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    } else if (req.path.startsWith('/api/')) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
  } else if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  next();
});

// Requirement 4: Reject bodies larger than 20 KB
app.use(express.json({ limit: '20kb' }));

app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (!err) return next();
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'Request is too large (max 20 KB).' });
  }
  if (err instanceof SyntaxError || err.status === 400) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return res.status(500).json({ error: 'Request could not be processed.' });
});

app.get(['/privacy-policy', '/privacy-policy/'], (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');

  res.type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="index, follow">
  <title>Privacy Policy | Kahani AI</title>
  <meta name="description" content="Privacy Policy for Kahani AI by Zulfiqar Studios.">
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px;
      background: #090909;
      color: #eee;
      font-family: Arial, sans-serif;
      line-height: 1.7;
    }
    main {
      max-width: 850px;
      margin: 30px auto;
      padding: 30px;
      background: #151515;
      border: 1px solid #383020;
      border-radius: 16px;
    }
    h1, h2 { color: #d8b45a; }
    h1 { font-size: 32px; }
    h2 { margin-top: 28px; font-size: 20px; }
    a { color: #e5c36b; }
    .brand { color: #d8b45a; font-weight: bold; }
    .date { color: #aaa; font-size: 14px; }
    footer {
      margin-top: 35px;
      padding-top: 20px;
      border-top: 1px solid #383020;
      color: #aaa;
      font-size: 13px;
    }
    @media(max-width: 500px) {
      main { padding: 20px; }
      h1 { font-size: 26px; }
    }
  </style>
</head>
<body>
<main>
  <div class="brand">ZULFIQAR STUDIOS</div>
  <h1>Privacy Policy</h1>
  <p class="date">Effective date: December 23, 2026</p>

  <p>
    Welcome to Kahani AI. This Privacy Policy explains how Kahani AI
    handles information when you use our application and services.
  </p>

  <h2>1. Information We May Collect</h2>
  <p>
    Depending on how you use the app, we may process account authentication
    information, prompts, messages, story requests, and technical information
    required to operate and protect the service.
  </p>

  <h2>2. How We Use Information</h2>
  <p>
    Information is used to provide AI conversations and creative features,
    authenticate users, maintain service security, prevent misuse, enforce
    rate limits, and troubleshoot technical problems.
  </p>

  <h2>3. AI Services and Third Parties</h2>
  <p>
    Kahani AI uses Google Gemini services to process AI requests.
    Information submitted for AI generation may be sent to Google's services
    for processing.
  </p>
  <p>
    Firebase services may be used for authentication and related app
    functionality. These services are subject to their own privacy policies.
  </p>
  <p>
    Google Privacy Policy:
    <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">
      https://policies.google.com/privacy
    </a>
  </p>

  <h2>4. Technical and Security Information</h2>
  <p>
    Our server may process IP addresses and request information to enforce
    security protections, rate limits, and prevent abuse. We may also maintain
    technical counters for AI requests, successful replies, and errors.
  </p>

  <h2>5. Data Storage and Retention</h2>
  <p>
    Information may be processed or stored by the services required to operate
    Kahani AI. Retention periods depend on the relevant service and its
    configuration. We do not promise a specific deletion period in this policy.
  </p>

  <h2>6. Data Sharing</h2>
  <p>
    We do not sell personal information. Information may be processed by
    service providers when necessary to provide, secure, and maintain
    Kahani AI.
  </p>

  <h2>7. Children's Privacy</h2>
  <p>
    Kahani AI is not intended to knowingly collect personal information
    from children in violation of applicable laws. Parents or guardians
    may contact us with privacy concerns.
  </p>

  <h2>8. Your Privacy Choices</h2>
  <p>
    For questions or requests concerning your information, contact our
    support email. We will review requests subject to applicable laws
    and technical requirements.
  </p>

  <h2>9. Changes to This Policy</h2>
  <p>
    We may update this Privacy Policy when our services or practices change.
    The updated version will be published on this page with a revised
    effective date.
  </p>

  <h2>10. Contact Us</h2>
  <p>
    If you have questions about this Privacy Policy, contact:
    <a href="mailto:kahaniai.official.service@gmail.com">
      kahaniai.official.service@gmail.com
    </a>
  </p>

  <footer>
    © 2026 Zulfiqar Studios. All rights reserved.<br>
    Kahani AI — Privacy Policy
  </footer>
</main>
</body>
</html>`);
});



// Google SecureToken public certificates cache for verifying Firebase ID tokens
let googlePublicCertsCache: Record<string, string> = {};
let googleCertsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < googleCertsExpiresAt && Object.keys(googlePublicCertsCache).length > 0) {
    return googlePublicCertsCache;
  }
  try {
    const resp = await fetch(
      'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
    );
    if (resp.ok) {
      const certs = (await resp.json()) as Record<string, string>;
      googlePublicCertsCache = certs || {};
      googleCertsExpiresAt = now + 55 * 60 * 1000;
    }
  } catch {
    // Use existing cache if network fetch fails
  }
  return googlePublicCertsCache;
}

function decodeBase64UrlJson(segment: string): any | null {
  try {
    const b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = Buffer.from(b64, 'base64').toString('utf8');
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

// 5-minute cache of verified Firebase ID tokens (keyed by SHA-256 hash so raw tokens are never stored)
const verifiedTokenCache = new Map<string, { uid: string; expiresAt: number }>();
const MAX_VERIFIED_TOKEN_CACHE = 500;

function getTokenCacheKey(idToken: string): string {
  return crypto.createHash('sha256').update(idToken).digest('hex');
}

function readVerifiedTokenCache(tokenKey: string): string | null {
  const entry = verifiedTokenCache.get(tokenKey);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    verifiedTokenCache.delete(tokenKey);
    return null;
  }
  return entry.uid;
}

function writeVerifiedTokenCache(tokenKey: string, uid: string, tokenExpSec: number): void {
  const now = Date.now();
  const expiresAt = Math.min(now + SERVER_CACHE_TTL_MS, (tokenExpSec - 10) * 1000);
  if (expiresAt <= now) return;
  if (verifiedTokenCache.size >= MAX_VERIFIED_TOKEN_CACHE) {
    const oldestKey = verifiedTokenCache.keys().next().value;
    if (oldestKey) verifiedTokenCache.delete(oldestKey);
  }
  verifiedTokenCache.set(tokenKey, { uid, expiresAt });
}

async function verifyFirebaseIdToken(idToken: string): Promise<string | null> {
  const trimmed = (idToken || '').trim();
  const tokenKey = getTokenCacheKey(trimmed);
  const cachedUid = readVerifiedTokenCache(tokenKey);
  if (cachedUid) return cachedUid;

  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);
  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub.trim() ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec - 30
  ) {
    return null;
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return null;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuf = Buffer.from(sigB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    if (verifier.verify(certPem, sigBuf)) {
      const uid = payload.sub.trim();
      writeVerifiedTokenCache(tokenKey, uid, payload.exp);
      return uid;
    }
  } catch {
    return null;
  }
  return null;
}

// Per-user and per-IP sliding window rate limiter (20 requests per minute)
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_MINUTE_USER = 20;
const MAX_REQUESTS_PER_MINUTE_GUEST = 15;
const MAX_REQUESTS_PER_MINUTE_IP = 20;

const ipRateBuckets = new Map<string, number[]>();
const userRateBuckets = new Map<string, number[]>();

function isRateLimited(bucketMap: Map<string, number[]>, key: string, maxRequests: number): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (bucketMap.get(key) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    bucketMap.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  bucketMap.set(key, timestamps);
  if (bucketMap.size > 2000) {
    const oldestKey = bucketMap.keys().next().value;
    if (oldestKey) bucketMap.delete(oldestKey);
  }
  return false;
}

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const firstIp = Array.isArray(xff)
    ? xff[0]
    : typeof xff === 'string'
      ? xff.split(',')[0]
      : req.socket?.remoteAddress || '127.0.0.1';
  return (firstIp || '127.0.0.1').trim().slice(0, 64);
}

/**
 * Requirement 4: Every endpoint that calls an AI model requires a valid Firebase sign-in token
 * (or a limited guest session), verified before doing anything, with per-user and per-IP rate limits.
 */
async function requireAiEndpointSecurity(req: Request, res: Response, next: NextFunction) {
  let actorId: string | null = null;
  let isAuthenticatedUser = false;

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const rawToken = authHeader.slice(7).trim();
    const verifiedUid = await verifyFirebaseIdToken(rawToken);
    if (verifiedUid) {
      actorId = `uid:${verifiedUid}`;
      isAuthenticatedUser = true;
    }
  }

  if (!actorId) {
    const guestSession = req.headers['x-guest-session'];
    if (typeof guestSession === 'string' && isValidGuestSessionToken(guestSession)) {
      actorId = `guest:${guestSession.trim()}`;
    }
  }

  if (!actorId) {
    return res.status(401).json({
      error: 'Authentication or active guest session required.',
    });
  }

  const clientIp = getClientIp(req);
  const userMax = isAuthenticatedUser
    ? MAX_REQUESTS_PER_MINUTE_USER
    : MAX_REQUESTS_PER_MINUTE_GUEST;

  if (
    isRateLimited(ipRateBuckets, clientIp, MAX_REQUESTS_PER_MINUTE_IP) ||
    isRateLimited(userRateBuckets, actorId, userMax)
  ) {
    return res.status(429).json({
      error: 'The story is taking a short break. Please try again in a minute.',
      message: 'The story is taking a short break. Please try again in a minute.',
      isRateLimit: true,
    });
  }

  next();
}

const AI_PROTECTED_PATHS = [
  '/api/chat',
  '/api/chat/summary',
  '/api/ai/test',
  '/api/models/image-models',
  '/api/models/test-image-model',
  '/api/studio/magic-fill',
  '/api/story/choices',
  '/api/character/generate-portrait',
  '/api/story/generate-poster',
  '/api/character/test-image-generation',
  '/api/games/generate-quiz',
  '/api/games/generate-riddle',
  '/api/games/word-chain-turn',
  '/api/games/two-truths-lie',
];

app.use(AI_PROTECTED_PATHS, requireAiEndpointSecurity);

// Shared Gemini client with telemetry header
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Self-harm / Crisis detection keywords (English, Banglish, Bengali, Hindi)
const DISTRESS_REGEX = /\b(suicide|kill\s*myself|want\s*to\s*die|end\s*my\s*life|end\s*it\s*all|self[- ]*harm|cut\s*myself|hurt\s*myself|no\s*reason\s*to\s*live|tired\s*of\s*living|take\s*my\s*own\s*life|hopeless|morte\s*chai|jibon\s*sesh|nijeke\s*sesh|mar\s*jaunga|khudkushi)\b|আত্মহত্যা|মরতে\s*চাই|জীবন\s*শেষ|বাঁচতে\s*চাই\s*না/i;

function formatServerTimeIST(): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString();
  }
}

function getServerDateIST(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

interface ServerAIDiagnostics {
  dateIST: string;
  modelUsed: string;
  requestsSentToday: number;
  repliesReceivedToday: number;
  errorsToday: number;
  lastError: string | null;
  lastErrorTime: string | null;
}

const serverAIDiagnostics: ServerAIDiagnostics = {
  dateIST: getServerDateIST(),
  modelUsed: DEFAULT_CHAT_MODEL,
  requestsSentToday: 0,
  repliesReceivedToday: 0,
  errorsToday: 0,
  lastError: null,
  lastErrorTime: null,
};

function syncDiagnosticsDate() {
  const today = getServerDateIST();
  if (serverAIDiagnostics.dateIST !== today) {
    serverAIDiagnostics.dateIST = today;
    serverAIDiagnostics.requestsSentToday = 0;
    serverAIDiagnostics.repliesReceivedToday = 0;
    serverAIDiagnostics.errorsToday = 0;
  }
}

// API Routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    appName: 'Kahani AI',
    edition: 'West Bengal, India',
    developedBy: 'Jayed',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    modelUsed: DEFAULT_CHAT_MODEL,
  });
});

app.get('/api/ai/status', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  syncDiagnosticsDate();
  res.json(serverAIDiagnostics);
});

// 5-minute server-side config/app cache (stale-while-revalidate; never blocks chat hot path)
interface CachedServerConfig {
  geminiModel?: string;
  fallbackModels: string[];
  expiresAt: number;
}
let cachedServerConfig: CachedServerConfig = {
  geminiModel: DEFAULT_CHAT_MODEL,
  fallbackModels: [...CHAT_FAST_MODEL_CANDIDATES],
  expiresAt: 0,
};
let isRefreshingServerConfig = false;

function refreshServerConfigInBackground(): void {
  if (isRefreshingServerConfig) return;
  isRefreshingServerConfig = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  fetch(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/config/app`,
    { signal: controller.signal }
  )
    .then(async (resp) => {
      if (!resp.ok) return;
      const doc: any = await resp.json().catch(() => null);
      const fields = doc?.fields || {};
      const geminiModel =
        typeof fields?.geminiModel?.stringValue === 'string' && fields.geminiModel.stringValue.trim()
          ? fields.geminiModel.stringValue.trim()
          : DEFAULT_CHAT_MODEL;
      const rawFallbacks = fields?.fallbackModels?.arrayValue?.values;
      const fallbackModels = Array.isArray(rawFallbacks)
        ? rawFallbacks
            .map((v: any) => (typeof v?.stringValue === 'string' ? v.stringValue.trim() : ''))
            .filter(Boolean)
        : [];
      cachedServerConfig = {
        geminiModel,
        fallbackModels: fallbackModels.length > 0 ? fallbackModels : [...CHAT_FAST_MODEL_CANDIDATES],
        expiresAt: Date.now() + SERVER_CACHE_TTL_MS,
      };
    })
    .catch(() => {
      // Keep stale cache on network error; retry later
      cachedServerConfig.expiresAt = Date.now() + 30_000;
    })
    .finally(() => {
      clearTimeout(timer);
      isRefreshingServerConfig = false;
    });
}

function getCachedServerConfigNonBlocking(): CachedServerConfig {
  if (Date.now() >= cachedServerConfig.expiresAt) {
    refreshServerConfigInBackground();
  }
  return cachedServerConfig;
}

const CHAT_MODEL_CANDIDATES = [...CHAT_FAST_MODEL_CANDIDATES];

let preferredWorkingModel: string | null = null;

function buildOrderedChatModelCandidates(requestedModel?: string): string[] {
  const cfg = getCachedServerConfigNonBlocking();
  const cfgFallbacks = Array.isArray(cfg.fallbackModels) ? cfg.fallbackModels : [];
  const mergedBase = [
    ...(requestedModel ? [requestedModel] : []),
    ...(cfg.geminiModel ? [cfg.geminiModel] : []),
    ...cfgFallbacks,
    ...CHAT_MODEL_CANDIDATES,
  ];
  const uniqueBase = Array.from(new Set(mergedBase.filter(Boolean)));
  if (preferredWorkingModel && !requestedModel) {
    return [preferredWorkingModel, ...uniqueBase.filter((m) => m !== preferredWorkingModel)];
  }
  return uniqueBase;
}

function adaptConfigForModel(candidateModel: string, baseConfig: Record<string, any>): Record<string, any> {
  const configForModel = { ...baseConfig };
  if (candidateModel.startsWith('gemini-3.8')) {
    configForModel.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    return configForModel;
  }
  const supportsMinimalThinking =
    candidateModel.startsWith('gemini-3.5-flash-lite') ||
    candidateModel.startsWith('gemini-helium') ||
    candidateModel.startsWith('gemini-3.1-flash-lite') ||
    candidateModel === 'gemini-3-flash-preview';
  if (!supportsMinimalThinking && 'thinkingConfig' in configForModel) {
    delete configForModel.thinkingConfig;
  }
  return configForModel;
}

async function generateContentWithModelFallback(
  client: GoogleGenAI,
  contents: any,
  baseConfig: Record<string, any>,
  requestedModel?: string
): Promise<{ response: any; modelUsed: string }> {
  let lastError: any = null;
  let lastModelTried = requestedModel || DEFAULT_CHAT_MODEL;
  const orderedCandidates = buildOrderedChatModelCandidates(requestedModel);

  for (const candidateModel of orderedCandidates) {
    lastModelTried = candidateModel;
    const configForModel = adaptConfigForModel(candidateModel, baseConfig);

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`Model ${candidateModel} timed out`)), CHAT_TIMEOUT_MS)
      );

      const response: any = await Promise.race([
        client.models.generateContent({
          model: candidateModel,
          contents,
          config: configForModel,
        }),
        timeoutPromise,
      ]);

      preferredWorkingModel = candidateModel;
      return { response, modelUsed: candidateModel };
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || String(err) || '';
      const shouldTryNextModel =
        err?.status === 503 ||
        err?.status === 429 ||
        err?.status === 404 ||
        err?.status === 400 ||
        /503|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|high demand|overloaded|timed out|quota|no longer available/i.test(
          errMsg
        );
      if (preferredWorkingModel === candidateModel) {
        preferredWorkingModel = null;
      }
      if (!shouldTryNextModel) {
        err.modelUsed = candidateModel;
        throw err;
      }
    }
  }

  if (lastError) {
    lastError.modelUsed = lastModelTried;
    throw lastError;
  }
  throw new Error('All Gemini models failed to respond');
}

async function generateContentStreamWithModelFallback(
  client: GoogleGenAI,
  contents: any,
  baseConfig: Record<string, any>,
  requestedModel: string | undefined,
  onTextChunk: (delta: string) => void
): Promise<{ fullText: string; modelUsed: string }> {
  let lastError: any = null;
  let lastModelTried = requestedModel || DEFAULT_CHAT_MODEL;
  const orderedCandidates = buildOrderedChatModelCandidates(requestedModel);

  for (const candidateModel of orderedCandidates) {
    lastModelTried = candidateModel;
    const configForModel = adaptConfigForModel(candidateModel, baseConfig);
    let emittedAny = false;
    let fullText = '';

    try {
      const streamIter: any = await client.models.generateContentStream({
        model: candidateModel,
        contents,
        config: configForModel,
      });

      for await (const chunk of streamIter) {
        const piece = typeof chunk?.text === 'string' ? chunk.text : '';
        if (piece) {
          emittedAny = true;
          fullText += piece;
          onTextChunk(piece);
        }
      }

      if (!fullText.trim()) {
        throw new Error('Empty stream response');
      }

      preferredWorkingModel = candidateModel;
      return { fullText, modelUsed: candidateModel };
    } catch (err: any) {
      lastError = err;
      if (emittedAny) {
        err.modelUsed = candidateModel;
        throw err;
      }
      const errMsg = err?.message || String(err) || '';
      const shouldTryNextModel =
        err?.status === 503 ||
        err?.status === 429 ||
        err?.status === 404 ||
        err?.status === 400 ||
        /503|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|high demand|overloaded|timed out|quota|no longer available|Empty stream/i.test(
          errMsg
        );
      if (preferredWorkingModel === candidateModel) {
        preferredWorkingModel = null;
      }
      if (!shouldTryNextModel) {
        err.modelUsed = candidateModel;
        throw err;
      }
    }
  }

  if (lastError) {
    lastError.modelUsed = lastModelTried;
    throw lastError;
  }
  throw new Error('All Gemini models failed to stream');
}

// Requirement 4: "Test AI" diagnostics endpoint that sends "Say a new random short sentence in Hinglish"
// and returns the exact reply or the exact error, time, and model name used.
app.post('/api/ai/test', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  syncDiagnosticsDate();
  const { customApiKey = '', prompt } = req.body || {};
  const testPrompt =
    typeof prompt === 'string' && prompt.trim()
      ? prompt.trim()
      : 'Say a new random short sentence in Hinglish';

  serverAIDiagnostics.requestsSentToday += 1;

  const headerKey =
    typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
  const client = getGeminiClient(headerKey || customApiKey);
  if (!client) {
    const errText = 'AI service is temporarily unavailable.';
    const errTime = formatServerTimeIST();
    serverAIDiagnostics.errorsToday += 1;
    serverAIDiagnostics.lastError = errText;
    serverAIDiagnostics.lastErrorTime = errTime;
    return res.status(503).json({
      success: false,
      error: errText,
      errorTime: errTime,
      modelUsed: serverAIDiagnostics.modelUsed,
      diagnostics: serverAIDiagnostics,
    });
  }

  try {
    const safeTestPrompt = sanitizePlainText(testPrompt, 120, false);
    const { response, modelUsed } = await generateContentWithModelFallback(
      client,
      [
        {
          role: 'user',
          parts: [
            {
              text: `${safeTestPrompt} (Request ID: ${Date.now()}-${Math.random().toString(36).slice(2, 7)})`,
            },
          ],
        },
      ],
      {
        systemInstruction: `${PROMPT_SAFETY_SYSTEM_RULE}\nReply ONLY with one fresh, random short sentence in natural Hinglish (Hindi in Roman letters). Do not repeat previous sentences.`,
        temperature: CHAT_TEMPERATURE,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      }
    );

    const exactReply = sanitizePlainText(response.text || '', 500, true);
    if (!exactReply) {
      throw new Error('Empty response');
    }

    serverAIDiagnostics.modelUsed = modelUsed;
    serverAIDiagnostics.repliesReceivedToday += 1;
    return res.json({
      success: true,
      reply: exactReply,
      modelUsed,
      timestamp: formatServerTimeIST(),
      diagnostics: serverAIDiagnostics,
    });
  } catch (err: any) {
    const safeError = toFriendlyUserError(err, 'Could not complete AI test right now.');
    const errTime = formatServerTimeIST();
    const failedModel = err?.modelUsed || DEFAULT_CHAT_MODEL;
    serverAIDiagnostics.modelUsed = failedModel;
    serverAIDiagnostics.errorsToday += 1;
    serverAIDiagnostics.lastError = safeError;
    serverAIDiagnostics.lastErrorTime = errTime;
    return res.status(500).json({
      success: false,
      error: safeError,
      errorTime: errTime,
      modelUsed: failedModel,
      diagnostics: serverAIDiagnostics,
    });
  }
});

app.get('/api/models/image-models', async (req: Request, res: Response) => {
  try {
    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const customKey =
      headerKey || (typeof req.query.customApiKey === 'string' ? req.query.customApiKey : '');
    const client = getGeminiClient(customKey);
    if (!client) {
      return res.status(503).json({ error: 'Service unavailable' });
    }
    const pager = await client.models.list();
    const allModels: any[] = [];
    for await (const m of pager) {
      allModels.push({
        name: m.name,
        displayName: m.displayName,
        description: m.description,
        supportedActions: m.supportedActions,
      });
    }
    return res.json({ models: allModels });
  } catch {
    return res.status(500).json({ error: 'Could not list models right now.' });
  }
});

app.post('/api/models/test-image-model', async (req: Request, res: Response) => {
  try {
    const { model = 'gemini-3.1-flash-lite-image', customApiKey = '' } = req.body || {};
    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const client = getGeminiClient(headerKey || customApiKey);
    if (!client) {
      return res.status(503).json({ success: false, error: 'Image service unavailable.' });
    }
    const cleanModel = sanitizePlainText(model, 60, false).replace(/^models\//, '');
    const response = await client.models.generateContent({
      model: cleanModel,
      contents: {
        parts: [{ text: 'A small square friendly icon of a tea cup, digital illustration, no text' }],
      },
      config: {
        imageConfig: { aspectRatio: '1:1' },
      },
    });

    let imageUrl = '';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (imageUrl) {
      return res.json({ success: true, modelUsed: cleanModel, imageUrl });
    }
    return res.status(500).json({
      success: false,
      modelUsed: cleanModel,
      error: 'Could not generate test image right now.',
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Could not generate test image right now.',
    });
  }
});

const EXACT_LANGUAGE_DESCRIPTIONS: Record<string, string> = {
  Hinglish: 'Hindi written in Roman letters, the way young people in India chat, for example: Arre yaar, kya hua?',
  Banglish: 'Bengali written in Roman letters, for example: Arey, ki holo?',
  Bengali: 'natural everyday Bengali in Bangla script',
  Hindi: 'natural everyday Hindi in Devanagari',
  English: 'natural everyday English',
};

function buildLanguageEnforcementRule(language: string): string {
  const desc = EXACT_LANGUAGE_DESCRIPTIONS[language] || EXACT_LANGUAGE_DESCRIPTIONS.Bengali;
  return `Reply ONLY in ${language}. Write the narration in ${language}. Write all character dialogue in ${language}. Do not switch to English unless the user writes in English or asks for it. (${language}: ${desc}).`;
}

function detectUserMessageLanguage(
  userText: string,
  chatLanguage: string,
  isAutoStory: boolean
): { effectiveLanguage: string; userWroteEnglish: boolean } {
  const normalizedChatLang = EXACT_LANGUAGE_DESCRIPTIONS[chatLanguage] ? chatLanguage : 'Bengali';
  if (!userText || !userText.trim() || isAutoStory) {
    return { effectiveLanguage: normalizedChatLang, userWroteEnglish: normalizedChatLang === 'English' };
  }

  const trimmed = userText.trim();

  // Explicit request in user message
  if (/\b(in english|speak english|reply in english|talk in english)\b/i.test(trimmed)) {
    return { effectiveLanguage: 'English', userWroteEnglish: true };
  }
  if (/\b(in hinglish|speak hinglish|reply in hinglish)\b/i.test(trimmed)) {
    return { effectiveLanguage: 'Hinglish', userWroteEnglish: false };
  }
  if (/\b(in banglish|speak banglish|reply in banglish)\b/i.test(trimmed)) {
    return { effectiveLanguage: 'Banglish', userWroteEnglish: false };
  }
  if (/\b(in bengali|speak bengali|bangla te bolo|বাংলায় বলো)\b/i.test(trimmed)) {
    return { effectiveLanguage: 'Bengali', userWroteEnglish: false };
  }
  if (/\b(in hindi|speak hindi|hindi mein bolo|हिंदी में बोलो)\b/i.test(trimmed)) {
    return { effectiveLanguage: 'Hindi', userWroteEnglish: false };
  }

  // Script detection
  if (/[\u0980-\u09FF]/.test(trimmed)) {
    return { effectiveLanguage: 'Bengali', userWroteEnglish: false };
  }
  if (/[\u0900-\u097F]/.test(trimmed)) {
    return { effectiveLanguage: 'Hindi', userWroteEnglish: false };
  }

  // Roman script token analysis
  const words = trimmed
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return { effectiveLanguage: normalizedChatLang, userWroteEnglish: normalizedChatLang === 'English' };
  }

  const hinglishMarkers = new Set([
    'kya', 'kaise', 'kahan', 'kyun', 'kab', 'kaun', 'mera', 'meri', 'mere', 'tum', 'tumhara', 'tumhari',
    'apna', 'main', 'hum', 'hai', 'hain', 'tha', 'thi', 'ho', 'nahi', 'nhi', 'mat', 'yaar', 'bhai',
    'dost', 'accha', 'acha', 'theek', 'thik', 'chalo', 'dekho', 'suno', 'batao', 'karo', 'karna',
    'raha', 'rahi', 'rahe', 'dil', 'pyaar', 'bharosa', 'baat', 'kuch', 'bahut', 'abhi', 'yahan',
    'wahan', 'mujhe', 'tumhe', 'arre', 'aao', 'baitho', 'aur', 'mein', 'se', 'ko', 'ka', 'ke', 'par',
    'bhi', 'toh', 'ab', 'aage', 'pehle', 'saath', 'kahani', 'raaz', 'suraag', 'karoon', 'dekhoon', 'poochhoon'
  ]);

  const banglishMarkers = new Set([
    'ki', 'kemon', 'kothay', 'keno', 'kobe', 'amar', 'tomar', 'tumi', 'ami', 'amra', 'ache', 'acho',
    'achis', 'chilo', 'na', 'noy', 'bondhu', 'dada', 'didi', 'bhalo', 'cholo', 'shono', 'bolo',
    'koro', 'korchi', 'korcho', 'korbo', 'mon', 'bhalobasha', 'bishwash', 'kotha', 'kichu', 'onek',
    'ekhon', 'ekhane', 'okhane', 'amake', 'tomake', 'arey', 'esho', 'bosho', 'aar', 'er', 'te',
    'toh', 'ebong', 'porer', 'prothome', 'charpashe', 'hocche', 'golpo', 'shutro', 'shuru', 'kori'
  ]);

  const englishMarkers = new Set([
    'what', 'where', 'when', 'why', 'how', 'who', 'which', 'should', 'would', 'could', 'can', 'will',
    'shall', 'may', 'might', 'must', 'please', 'tell', 'talk', 'speak', 'going', 'thinking', 'feeling',
    'about', 'with', 'from', 'into', 'through', 'during', 'before', 'after', 'between', 'under', 'again',
    'further', 'then', 'once', 'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
    'other', 'some', 'such', 'only', 'own', 'same', 'than', 'too', 'very', 'just', 'now', 'let', 'us',
    'begin', 'happening', 'first', 'next', 'look', 'step', 'closer', 'around', 'carefully', 'smile',
    'warmly', 'ask', 'hello', 'hey', 'hi', 'yes', 'no', 'okay', 'sure', 'thanks', 'thank', 'you', 'your',
    'the', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'do', 'does', 'did', 'this', 'that'
  ]);

  let hiScore = 0;
  let bnScore = 0;
  let enScore = 0;

  for (const w of words) {
    if (hinglishMarkers.has(w)) hiScore++;
    if (banglishMarkers.has(w)) bnScore++;
    if (englishMarkers.has(w)) enScore++;
  }

  if (hiScore >= 2 && hiScore > bnScore) {
    return { effectiveLanguage: 'Hinglish', userWroteEnglish: false };
  }
  if (bnScore >= 2 && bnScore > hiScore) {
    return { effectiveLanguage: 'Banglish', userWroteEnglish: false };
  }
  if (hiScore === 1 && bnScore === 0 && enScore === 0) {
    return { effectiveLanguage: 'Hinglish', userWroteEnglish: false };
  }
  if (bnScore === 1 && hiScore === 0 && enScore === 0) {
    return { effectiveLanguage: 'Banglish', userWroteEnglish: false };
  }
  if (hiScore === 0 && bnScore === 0 && enScore >= 2) {
    return { effectiveLanguage: 'English', userWroteEnglish: true };
  }

  return { effectiveLanguage: normalizedChatLang, userWroteEnglish: normalizedChatLang === 'English' };
}

function translateServerMeterName(idOrName: string, language: string): string {
  const key = (idOrName || '').toLowerCase().trim();
  const map: Record<string, Record<string, string>> = {
    spark: { Bengali: 'স্পার্ক', Banglish: 'Spark', Hinglish: 'Spark', Hindi: 'स्पार्क', English: 'Spark' },
    affinity: { Bengali: 'ভালোবাসা', Banglish: 'Bhalobasha', Hinglish: 'Pyaar', Hindi: 'प्यार', English: 'Affinity' },
    love: { Bengali: 'ভালোবাসা', Banglish: 'Bhalobasha', Hinglish: 'Pyaar', Hindi: 'प्यार', English: 'Love' },
    trust: { Bengali: 'বিশ্বাস', Banglish: 'Bishwash', Hinglish: 'Bharosa', Hindi: 'भरोसा', English: 'Trust' },
    friendship: { Bengali: 'বন্ধুত্ব', Banglish: 'Bondhutto', Hinglish: 'Dosti', Hindi: 'दोस्ती', English: 'Friendship' },
    vibe: { Bengali: 'আমেজ', Banglish: 'Amej', Hinglish: 'Masti', Hindi: 'माहौल', English: 'Vibe' },
    laughter: { Bengali: 'হাসি', Banglish: 'Hashi', Hinglish: 'Hansi', Hindi: 'हँसी', English: 'Laughter' },
    respect: { Bengali: 'সম্মান', Banglish: 'Shomman', Hinglish: 'Izzat', Hindi: 'सम्मान', English: 'Respect' },
    clues: { Bengali: 'সূত্র', Banglish: 'Shutro', Hinglish: 'Suraag', Hindi: 'सुराग', English: 'Clues Solved' },
    courage: { Bengali: 'সাহস', Banglish: 'Shahosh', Hinglish: 'Himmat', Hindi: 'हिम्मत', English: 'Courage' },
    teamwork: { Bengali: 'একতা', Banglish: 'Ekota', Hinglish: 'Saath', Hindi: 'साथ', English: 'Teamwork' },
    devotion: { Bengali: 'ভক্তি', Banglish: 'Bhokti', Hinglish: 'Shraddha', Hindi: 'भक्ति', English: 'Devotion' },
    wisdom: { Bengali: 'প্রজ্ঞা', Banglish: 'Gyan', Hinglish: 'Samajh', Hindi: 'समझ', English: 'Wisdom' },
  };
  if (map[key]) return map[key][language] || map[key].English;
  if (key.includes('spark') || key.includes('স্পার্ক') || key.includes('स्पार्क')) {
    return map.spark[language] || 'Spark';
  }
  if (key.includes('love') || key.includes('affinity') || key.includes('pyaar') || key.includes('bhalobasha') || key.includes('ভালোবাসা') || key.includes('प्यार')) {
    return map.affinity[language] || 'Affinity';
  }
  if (key.includes('trust') || key.includes('bharosa') || key.includes('bishwash') || key.includes('বিশ্বাস') || key.includes('भरोसा')) {
    return map.trust[language] || 'Trust';
  }
  if (key.includes('friend') || key.includes('dosti') || key.includes('bondhu')) return map.friendship[language] || 'Friendship';
  if (key.includes('vibe') || key.includes('masti') || key.includes('amej')) return map.vibe[language] || 'Vibe';
  if (key.includes('laugh') || key.includes('hansi') || key.includes('hashi')) return map.laughter[language] || 'Laughter';
  if (key.includes('respect') || key.includes('izzat') || key.includes('shomman')) return map.respect[language] || 'Respect';
  if (key.includes('clue') || key.includes('suraag') || key.includes('shutro')) return map.clues[language] || 'Clues Solved';
  if (key.includes('courage') || key.includes('himmat') || key.includes('shahosh')) return map.courage[language] || 'Courage';
  if (key.includes('team') || key.includes('saath') || key.includes('ekota')) return map.teamwork[language] || 'Teamwork';
  if (key.includes('devot') || key.includes('shraddha') || key.includes('bhokti')) return map.devotion[language] || 'Devotion';
  if (key.includes('wisd') || key.includes('samajh') || key.includes('gyan')) return map.wisdom[language] || 'Wisdom';
  return map.affinity[language] || 'Affinity';
}

function localizeMetersForLanguage(meters: any[], language: string): any[] {
  return (meters || []).map((m: any, idx: number) => ({
    ...m,
    name: translateServerMeterName(m.id || m.name || (idx === 0 ? 'affinity' : 'trust'), language),
  }));
}

// Self-check helper (Requirement 9): detects if a Hinglish (or non-English) story reply contains a full English sentence
export function containsFullEnglishSentence(text: string, targetLanguage: string): boolean {
  if (!text || targetLanguage === 'English') return false;

  // For Bengali (Bangla script) or Hindi (Devanagari), any Latin sentence of 4+ words is a full English sentence
  if (targetLanguage === 'Bengali' || targetLanguage === 'Hindi') {
    const latinWords = text.match(/\b[A-Za-z]{2,}\b/g) || [];
    if (latinWords.length >= 5) return true;
  }

  const sentences = text
    .split(/[.!?।]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const indianRomanWords = new Set([
    'kya', 'kaise', 'kahan', 'kyun', 'kab', 'kaun', 'mera', 'meri', 'mere', 'tum', 'tumhara', 'tumhari',
    'apna', 'apni', 'apne', 'main', 'hum', 'hai', 'hain', 'tha', 'thi', 'the', 'ho', 'hoon', 'nahi', 'nhi',
    'mat', 'yaar', 'bhai', 'dost', 'accha', 'acha', 'theek', 'thik', 'chalo', 'dekho', 'dekhte', 'dekhti',
    'suno', 'sunte', 'batao', 'bolo', 'bolte', 'karo', 'karte', 'karti', 'karna', 'raha', 'rahi', 'rahe',
    'dil', 'pyaar', 'bharosa', 'baat', 'baatein', 'kuch', 'bahut', 'abhi', 'yahan', 'wahan', 'mujhe',
    'tumhe', 'arre', 'arey', 'aao', 'baitho', 'aur', 'mein', 'se', 'ko', 'ka', 'ki', 'ke', 'par', 'pe',
    'bhi', 'toh', 'ab', 'aage', 'pehle', 'saath', 'kahani', 'raaz', 'suraag', 'muskura', 'muskurate',
    'halka', 'thandi', 'hawa', 'shaam', 'barish', 'baarish', 'khidki', 'paas', 'taraf', 'ishara', 'kदम',
    'kadam', 'ki', 'kemon', 'kothay', 'keno', 'amar', 'tomar', 'tumi', 'ami', 'amra', 'ache', 'acho',
    'achis', 'chilo', 'na', 'noy', 'bondhu', 'dada', 'didi', 'bhalo', 'shono', 'korchi', 'korcho',
    'mon', 'bhalobasha', 'bishwash', 'kotha', 'kichu', 'onek', 'ekhon', 'ekhane', 'amake', 'tomake',
    'esho', 'bosho', 'aar', 'er', 'te', 'ebong', 'porer', 'prothome', 'charpashe', 'hocche', 'golpo',
    'shutro', 'shuru', 'kori', 'takay', 'takiye', 'heshe', 'mishti', 'brishti', 'chhat', 'chhade', 'dike'
  ]);

  const pureEnglishStructureWords = new Set([
    'the', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'can', 'may', 'might', 'you', 'your', 'he', 'she', 'they', 'their', 'his',
    'her', 'it', 'its', 'we', 'our', 'this', 'that', 'these', 'those', 'what', 'where', 'when',
    'why', 'how', 'who', 'with', 'from', 'into', 'outside', 'inside', 'across', 'through', 'towards',
    'toward', 'against', 'around', 'gently', 'heavily', 'carefully', 'attentively', 'standing',
    'waiting', 'looking', 'watching', 'walking', 'smiling', 'notices', 'brushes', 'unfolds',
    'gestures', 'whispers', 'speaks', 'says', 'asks', 'replies', 'answers', 'steps', 'takes',
    'glances', 'listens', 'pours', 'sweeps', 'approaches', 'offers', 'reassuring'
  ]);

  for (const sentence of sentences) {
    const words = sentence
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);

    if (words.length < 4) continue;

    let indianCount = 0;
    let englishCount = 0;
    for (const w of words) {
      if (indianRomanWords.has(w)) indianCount++;
      if (pureEnglishStructureWords.has(w)) englishCount++;
    }

    // If a sentence of 4+ words has 0 Indian words and >= 3 English structure words, or >= 5 English words and <= 1 Indian word
    if ((indianCount === 0 && englishCount >= 3) || (words.length >= 5 && indianCount === 0)) {
      return true;
    }
  }

  return false;
}

// Character Chat API — NEVER CACHED, NEVER RETURNS FAKE/SIMULATED REPLIES
app.post('/api/chat', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  syncDiagnosticsDate();
  const modelName = DEFAULT_CHAT_MODEL;
  serverAIDiagnostics.modelUsed = modelName;
  serverAIDiagnostics.requestsSentToday += 1;

  const wantsStream =
    req.body?.stream === true ||
    String(req.headers.accept || '').includes('text/event-stream');

  let sseStarted = false;
  const writeSseEvent = (event: string, payload: unknown) => {
    if (!sseStarted) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      if (typeof (res as any).flushHeaders === 'function') {
        (res as any).flushHeaders();
      }
      sseStarted = true;
    }
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const {
      character,
      messages,
      latestUserMessage: rawLatestUserMessage,
      userName: rawUserName,
      userProfile,
      userRole = 'The Protagonist (Main Character)',
      scene = {
        name: 'College Street Cafe',
        description: 'Sitting together in a quiet corner with warm clay-cup cha',
      },
      language: rawRequestedLanguage,
      storyLanguage: rawStoryLanguage,
      chatLanguage: rawChatLanguage,
      mode = 'story',
      currentMeters: rawCurrentMeters,
      storyState,
      storyGoal = '',
      storyRoll = null,
      storySummary: rawRollingSummary = '',
      isAutoStory = false,
      steerDirection = '',
      customApiKey = '',
    } = req.body;

    const userName = rawUserName || userProfile?.name || 'Friend';
    const currentMeters =
      Array.isArray(rawCurrentMeters) && rawCurrentMeters.length > 0
        ? rawCurrentMeters
        : Array.isArray(storyState?.meters)
          ? storyState.meters
          : [];
    const requestedLangCandidate = rawRequestedLanguage || rawStoryLanguage || rawChatLanguage;

    if (!character || !messages || !Array.isArray(messages)) {
      const errMsg = 'Missing character or messages array in chat request';
      const errTime = formatServerTimeIST();
      serverAIDiagnostics.errorsToday += 1;
      serverAIDiagnostics.lastError = errMsg;
      serverAIDiagnostics.lastErrorTime = errTime;
      return res.status(400).json({
        error: errMsg,
        errorTime: errTime,
        modelUsed: modelName,
      });
    }

    const defaultCharLang =
      character.language && EXACT_LANGUAGE_DESCRIPTIONS[character.language]
        ? character.language
        : 'Bengali';
    const chatLanguage =
      requestedLangCandidate && EXACT_LANGUAGE_DESCRIPTIONS[requestedLangCandidate]
        ? requestedLangCandidate
        : defaultCharLang;

    const lastUserMsgObj = [...messages]
      .reverse()
      .find((m: any) => m && (m.sender === 'user' || m.role === 'user'));
    const lastUserText =
      typeof rawLatestUserMessage === 'string' && rawLatestUserMessage.trim()
        ? rawLatestUserMessage.trim()
        : (lastUserMsgObj?.text || '').trim();

    const { displayName: resolvedDisplayName, fullName: resolvedFullName, storyTitle: resolvedStoryTitle } =
      resolveCharacterNames(character);
    const storyTitleForContext = storyRoll?.title || resolvedStoryTitle || '';

    // Safety Gate: Distress & Self-harm detection
    if (lastUserText && DISTRESS_REGEX.test(lastUserText)) {
      serverAIDiagnostics.repliesReceivedToday += 1;
      const safetyPayload = {
        reply: `*${resolvedDisplayName} stops immediately and reaches out with genuine care.* ${resolvedDisplayName}: "In an emergency call 112. For mental health support in India, you can call Tele-MANAS at 14416."`,
        narration: `${resolvedDisplayName} stops the story immediately and reaches out with genuine care.`,
        dialogue: `In an emergency call 112. For mental health support in India, you can call Tele-MANAS at 14416.`,
        characterName: resolvedDisplayName,
        isSafetyAlert: true,
        quickReplies: ['Call 112 Emergency', 'Call Tele-MANAS 14416', 'I want to talk to someone'],
        meters: localizeMetersForLanguage(currentMeters, chatLanguage),
        modelUsed: modelName,
        timestamp: Date.now(),
      };
      if (wantsStream) {
        writeSseEvent('delta', { text: safetyPayload.reply });
        writeSseEvent('done', safetyPayload);
        return res.end();
      }
      return res.json(safetyPayload);
    }

    const { effectiveLanguage } = detectUserMessageLanguage(
      lastUserText,
      chatLanguage,
      Boolean(isAutoStory)
    );

    const langDescription =
      EXACT_LANGUAGE_DESCRIPTIONS[effectiveLanguage] || EXACT_LANGUAGE_DESCRIPTIONS.Bengali;
    const coreLanguageRule = `Reply ONLY in ${effectiveLanguage}. Write narration and dialogue in ${effectiveLanguage}.`;

    const localizedInputMeters = localizeMetersForLanguage(currentMeters, effectiveLanguage);
    const metersContext =
      Array.isArray(localizedInputMeters) && localizedInputMeters.length > 0
        ? localizedInputMeters
            .map((m: any) => `${m.name}(${m.id}):${m.value}/100`)
            .join(', ')
        : character.isGenZRomance
          ? `Spark:20/100, Bharosa:30/100`
          : `${translateServerMeterName('love', effectiveLanguage)}:15/100, ${translateServerMeterName('trust', effectiveLanguage)}:30/100`;

    const effectiveUserRole = storyRoll?.userRole || userRole || 'The Protagonist (Main Character)';
    const cleanOtherCastList =
      Array.isArray(storyRoll?.otherCharacters) && storyRoll.otherCharacters.length > 0
        ? storyRoll.otherCharacters
            .map((entry: string) => stripBracketedRole(String(entry || '')).cleanName)
            .filter(Boolean)
        : [resolvedDisplayName];
    const otherCast = cleanOtherCastList.join(', ');

    const nextPrefix =
      effectiveLanguage === 'Bengali'
        ? 'এরপর:'
        : effectiveLanguage === 'Banglish'
          ? 'Erpor:'
          : effectiveLanguage === 'Hinglish'
            ? 'Aage:'
            : effectiveLanguage === 'Hindi'
              ? 'आगे:'
              : 'Next:';

    const storySummary = buildStorySummary({
      character,
      userName,
      userRole: effectiveUserRole,
      scene,
      storyRoll,
      storyGoal,
      metersContext,
      messages,
      rollingSummary: typeof rawRollingSummary === 'string' ? rawRollingSummary : '',
    });

    const userAskedLong = userRequestedLongReply(lastUserText);
    const systemInstruction = buildChatSystemPrompt({
      character,
      userName,
      effectiveUserRole,
      effectiveLanguage,
      langDescription,
      coreLanguageRule,
      storySummary,
      otherCast,
      nextPrefix,
      isAutoStory: Boolean(isAutoStory),
      steerDirection,
      affinityLabel: character.isGenZRomance
        ? translateServerMeterName('spark', effectiveLanguage)
        : translateServerMeterName('affinity', effectiveLanguage),
      trustLabel: translateServerMeterName('trust', effectiveLanguage),
      mode: mode === 'chat' ? 'chat' : 'story',
      outputFormat: wantsStream ? 'stream' : 'json',
      userAskedLong,
    });

    const { contents } = buildChatContents({
      messages,
      latestUserMessage: lastUserText,
      isAutoStory: Boolean(isAutoStory),
      effectiveLanguage,
      langDescription,
      coreLanguageRule,
      userName,
      steerDirection,
    });

    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const client = getGeminiClient(headerKey || customApiKey);
    if (!client) {
      const noKeyError = 'Story service is temporarily unavailable.';
      const errTime = formatServerTimeIST();
      serverAIDiagnostics.errorsToday += 1;
      serverAIDiagnostics.lastError = noKeyError;
      serverAIDiagnostics.lastErrorTime = errTime;
      return res.status(503).json({
        error: noKeyError,
        errorTime: errTime,
        modelUsed: modelName,
      });
    }

    const modelConfig = buildChatModelConfig(systemInstruction, {
      responseFormat: wantsStream ? 'stream' : 'json',
      mode: mode === 'chat' ? 'chat' : 'story',
      userMessage: lastUserText,
      isAutoStory: Boolean(isAutoStory),
    });
    const requestedModel =
      typeof req.body?.requestedModel === 'string' && req.body.requestedModel.trim()
        ? req.body.requestedModel.trim()
        : undefined;

    const finalizeChatResponsePayload = (
      rawStoryText: string,
      parsedMeta: Record<string, any> | null,
      actualModelUsed: string
    ) => {
      const hasExplicitMetaText = Boolean(
        (parsedMeta?.narration && String(parsedMeta.narration).trim()) ||
          (parsedMeta?.dialogue && String(parsedMeta.dialogue).trim()) ||
          (parsedMeta?.reply && String(parsedMeta.reply).trim())
      );
      const rawNarration = hasExplicitMetaText ? (parsedMeta?.narration || '').trim() : '';
      const rawDialogue = hasExplicitMetaText
        ? (parsedMeta?.dialogue || parsedMeta?.reply || '').trim()
        : '';

      if (!rawDialogue && !rawNarration && !rawStoryText.trim()) {
        throw new Error('Model returned empty narration and dialogue');
      }

      const knownSpeakers = cleanOtherCastList.map((entry: string) => ({
        displayName: deriveDefaultDisplayName(entry),
        fullName: entry,
        name: entry,
      }));

      const cleanedParts = parseMessageToCleanParts(
        {
          text: rawStoryText || rawDialogue,
          narration: rawNarration,
          dialogue: rawDialogue,
          characterName: resolvedDisplayName,
        },
        {
          displayName: resolvedDisplayName,
          fullName: resolvedFullName,
          characterName: character.name,
          storyTitle: resolvedStoryTitle,
          storyRollTitle: storyTitleForContext,
          isNatok: Boolean(character.isNatok),
          knownSpeakers,
        }
      );

      const narration = cleanedParts.narration;
      const dialogue =
        cleanedParts.turns.length > 1
          ? cleanedParts.turns.map((t) => `${t.speaker}: "${t.dialogue}"`).join('\n')
          : cleanedParts.primaryDialogue || rawDialogue;
      const primarySpeaker = cleanedParts.primarySpeaker || resolvedDisplayName;

      const formattedDialogueBlock =
        cleanedParts.turns.length > 1 ? dialogue : `${primarySpeaker}: "${dialogue}"`;
      const combinedReply = narration
        ? `*${narration}* ${formattedDialogueBlock}`
        : formattedDialogueBlock;

      let finalMeters =
        Array.isArray(parsedMeta?.meters) && parsedMeta.meters.length > 0 ? parsedMeta.meters : null;
      if (!finalMeters && Array.isArray(localizedInputMeters) && localizedInputMeters.length > 0) {
        finalMeters = localizedInputMeters.map((m: any) => ({
          ...m,
          value: Math.min(100, Math.max(0, m.value + 2)),
          delta: 2,
        }));
      } else if (finalMeters && Array.isArray(localizedInputMeters) && localizedInputMeters.length > 0) {
        finalMeters = finalMeters.map((m: any, i: number) => {
          const prev = localizedInputMeters[i] || localizedInputMeters[0];
          const prevVal = typeof prev?.value === 'number' ? prev.value : i === 0 ? 20 : 30;
          const rawDelta =
            typeof m.delta === 'number' && m.delta !== 0
              ? m.delta
              : typeof m.value === 'number' && m.value !== prevVal
                ? m.value - prevVal
                : 2;
          const clampedVal = Math.min(
            100,
            Math.max(
              0,
              typeof m.value === 'number' && m.value !== prevVal ? m.value : prevVal + rawDelta
            )
          );
          return {
            ...prev,
            ...m,
            id: prev?.id || m.id || (i === 0 ? (character.isGenZRomance ? 'spark' : 'affinity') : 'trust'),
            value: clampedVal,
            delta: rawDelta,
            color: prev?.color || m.color || (i === 0 ? '#F43F5E' : '#10B981'),
          };
        });
      }
      finalMeters = localizeMetersForLanguage(
        finalMeters || localizedInputMeters,
        effectiveLanguage
      );

      const validTeaser = (parsedMeta?.teaser || '').trim();
      const validQuickReplies =
        Array.isArray(parsedMeta?.quickReplies) && parsedMeta.quickReplies.length > 0
          ? parsedMeta.quickReplies.slice(0, 3)
          : getDefaultQuickReplies(character, effectiveLanguage, mode);
      const validChoices =
        Array.isArray(parsedMeta?.choices) && parsedMeta.choices.length > 0
          ? parsedMeta.choices.slice(0, 3)
          : getDefaultStoryChoices(effectiveLanguage, mode);

      serverAIDiagnostics.repliesReceivedToday += 1;

      return {
        reply: combinedReply,
        narration,
        dialogue,
        characterName: primarySpeaker,
        meters: finalMeters,
        quickReplies: validQuickReplies,
        choices: validChoices,
        teaser: validTeaser,
        languageUsed: effectiveLanguage,
        modelUsed: actualModelUsed,
        timestamp: Date.now(),
      };
    };

    if (wantsStream) {
      const splitter = new StreamDelimiterSplitter();
      let clientClosed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientClosed = true;
        }
      });

      const { modelUsed: actualModelUsed } = await generateContentStreamWithModelFallback(
        client,
        contents,
        modelConfig,
        requestedModel,
        (chunk) => {
          if (clientClosed) return;
          const visibleDelta = splitter.push(chunk);
          if (visibleDelta) {
            writeSseEvent('delta', { text: visibleDelta });
          }
        }
      );

      serverAIDiagnostics.modelUsed = actualModelUsed;
      const { storyText, metaJsonText, remainingStoryDelta } = splitter.finish();
      if (!clientClosed && remainingStoryDelta) {
        writeSseEvent('delta', { text: remainingStoryDelta });
      }
      const parsedMeta = parseStreamMetaJson(metaJsonText);
      const payload = finalizeChatResponsePayload(storyText, parsedMeta, actualModelUsed);
      if (!clientClosed && !res.writableEnded) {
        writeSseEvent('done', payload);
        res.end();
      }
      return;
    }

    const { response, modelUsed: actualModelUsed } = await generateContentWithModelFallback(
      client,
      contents,
      modelConfig,
      requestedModel
    );

    serverAIDiagnostics.modelUsed = actualModelUsed;
    const rawText = (response?.text || '').trim();
    if (!rawText) {
      throw new Error('Gemini model returned an empty response');
    }

    const parsed = parseStreamMetaJson(rawText) || {
      narration: '',
      dialogue: rawText,
    };
    const payload = finalizeChatResponsePayload(rawText, parsed, actualModelUsed);
    return res.json(payload);
  } catch (apiError: any) {
    const rawMsg = apiError?.message || String(apiError) || '';
    const isQuota =
      apiError?.status === 429 || /quota|rate|exhausted|429/i.test(rawMsg);
    const friendlyMessage = isQuota
      ? 'The story is taking a short break. Try again in a minute.'
      : 'Could not get a reply. Tap to retry.';
    const errTime = formatServerTimeIST();
    const failedModel = apiError?.modelUsed || modelName;
    serverAIDiagnostics.modelUsed = failedModel;
    serverAIDiagnostics.errorsToday += 1;
    serverAIDiagnostics.lastError = friendlyMessage;
    serverAIDiagnostics.lastErrorTime = errTime;

    if (sseStarted) {
      writeSseEvent('error', {
        error: friendlyMessage,
        isRateLimit: isQuota,
        modelUsed: failedModel,
      });
      return res.end();
    }

    return res.status(isQuota ? 429 : 500).json({
      error: friendlyMessage,
      errorTime: errTime,
      modelUsed: failedModel,
      isRateLimit: isQuota,
      message: friendlyMessage,
    });
  }
});

// Lightweight background story summary refresh (called every 10 messages, never while user waits)
app.post('/api/chat/summary', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const {
      messages = [],
      previousSummary = '',
      userName = 'Friend',
      characterName = 'Character',
      language = 'Hinglish',
      customApiKey = '',
    } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.json({ summary: sanitizePlainText(previousSummary, 360, false) });
    }

    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const client = getGeminiClient(headerKey || customApiKey);
    if (!client) {
      return res.json({ summary: sanitizePlainText(previousSummary, 360, false) });
    }

    const safeUser = sanitizeName(userName);
    const safeChar = sanitizeName(characterName);
    const snippetLines = messages
      .slice(-12)
      .map((m: any) => {
        const who = m?.sender === 'user' || m?.role === 'user' ? safeUser : safeChar;
        return `${who}: ${sanitizePlainText(m?.text || '', 120, false)}`;
      })
      .join('\n');

    const prompt = `Summarize the key plot beats and emotional state in 2 short sentences (max 50 words) in ${sanitizePlainText(language, 20, false)}.
Previous summary: ${sanitizePlainText(previousSummary, 240, false)}
Recent lines:
${snippetLines}`;

    const { response } = await generateContentWithModelFallback(
      client,
      [{ role: 'user', parts: [{ text: prompt }] }],
      {
        systemInstruction: `${PROMPT_SAFETY_SYSTEM_RULE}\nReturn only the 2-sentence plain text summary.`,
        temperature: 0.3,
        maxOutputTokens: 120,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      }
    );

    const summary = sanitizePlainText(response?.text || previousSummary || '', 360, false);
    return res.json({ summary });
  } catch {
    return res.json({ summary: sanitizePlainText(req.body?.previousSummary || '', 360, false) });
  }
});

function getDefaultQuickReplies(character: any, language: string, mode: string): string[] {
  const firstName = resolveCharacterNames(character).displayName || 'Bondhu';
  if (language === 'Bengali') {
    if (mode === 'story') {
      return ['এরপর কী হলো?', 'চলো একসাথে এগিয়ে যাই!', 'একটু ভালো করে দেখো তো...'];
    }
    return ['আরও বলো!', `দারুণ বলেছো ${firstName}!`, 'তুমি কেমন আছো?'];
  }
  if (language === 'Banglish') {
    if (mode === 'story') {
      return ['Erpor ki holo?', 'Cholo eksathe egiye jai!', 'Ektu bhalo kore dekho toh...'];
    }
    return ['Aro bolo!', `Darun bolecho ${firstName}!`, 'Tumi kemon acho?'];
  }
  if (language === 'Hinglish') {
    if (mode === 'story') {
      return ['Arre yaar, aage kya hua?', 'Chalo saath mein dekhte hain!', 'Zara dhyan se dekho toh...'];
    }
    return ['Aur batao yaar!', `Kya baat kahi ${firstName}!`, 'Tumhara kya haal hai?'];
  }
  if (language === 'Hindi') {
    if (mode === 'story') {
      return ['अरे, इसके बाद क्या हुआ?', 'चलो साथ मिलकर आगे बढ़ें!', 'ज़रा ध्यान से देखो तो...'];
    }
    return ['और बताओ दोस्त!', `बहुत खूब कहा ${firstName}!`, 'आप कैसे हो?'];
  }
  return ['Tell me more!', `That is so classic ${firstName}!`, 'What do you suggest next?'];
}

function getDefaultStoryChoices(language: string, mode: string): string[] {
  if (mode !== 'story') return [];
  if (language === 'Bengali') {
    return ['কাছে এগিয়ে গিয়ে কথা বলি', 'চারপাশটা ভালো করে লক্ষ্য করি', 'পরের সূত্রটা কী তা জানতে চাই'];
  }
  if (language === 'Banglish') {
    return ['Kache egiye giye kotha boli', 'Charpashta bhalo kore dekhi', 'Porer shutro-ta ki jante chai'];
  }
  if (language === 'Hinglish') {
    return ['Paas jaakar pyaar se baat karoon', 'Aas-paas dhyan se dekhoon', 'Muskura kar agla raaz poochhoon'];
  }
  if (language === 'Hindi') {
    return ['पास जाकर प्यार से बात करूँ', 'आस-पास ध्यान से देखूँ', 'मुस्कुरा कर अगला राज़ पूछूँ'];
  }
  return ['Step closer and start talking', 'Inspect the surroundings carefully', 'Ask what lies ahead'];
}

// Studio: Magic Fill API (1 line to full character & scenes in 5 languages)
app.post('/api/studio/magic-fill', async (req: Request, res: Response) => {
  try {
    const { prompt: userPrompt = '', language = 'Bengali' } = req.body || {};
    const safeUserPrompt = sanitizePlainText(userPrompt || 'A friendly detective from North Kolkata', 240, false);
    const safeLanguage = EXACT_LANGUAGE_DESCRIPTIONS[language] ? language : 'Bengali';

    if (apiKey) {
      const quotedMaterial = wrapStoryMaterialBlock({
        inspiration: sanitizePromptStoryField(safeUserPrompt, 240),
        targetLanguage: sanitizePromptStoryField(safeLanguage, 20),
      });
      const promptInstruction = `You are an expert character and worldbuilding writer for Kahani AI, an interactive story and roleplay platform tailored for India (with a special warm cultural touch of West Bengal), created by Jayed.
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- Generate a complete, high-quality, vivid character profile and 1 to 4 rich roleplay scenes matching the target language style (${safeLanguage}).
- Ensure compliance with safety: absolutely no hate speech, threats, explicit violence, phone numbers, or real-life living persons.
- Return ONLY a valid JSON object matching this schema:
{
  "name": "Creative evocative full character name (max 40 chars, never put any role inside brackets or parentheses)",
  "displayName": "Short first name used in chat dialogue (1 word, e.g. Priya, Arghya, Debu)",
  "tagline": "Catchy 1-line motto or greeting snippet in ${safeLanguage} (max 120 chars)",
  "personality": "2-3 sentences describing traits, passions, quirks, and emotional tone (max 600 chars)",
  "backstory": "2-3 sentences describing origins, secrets, background in India/Bengal (max 600 chars)",
  "role": "Their role label (e.g. Detective, College Bestie, Time Traveler, Tea Stall Philosopher, Mentor)",
  "speakingStyle": "How they talk (e.g. witty with colloquial Kolkata slang, deeply poetic, enthusiastic Hindi mix)",
  "greeting": "First message they say to the user to start a conversation in ${safeLanguage} (max 600 chars)",
  "genre": "One of: Friendship, Comedy, Mystery, Motivation, Mythology, Study Buddy, Adventure, Sci-Fi, Romance, Wisdom",
  "tags": ["Tag1", "Tag2", "Tag3", "Tag4"],
  "accentColor": "#8B5CF6 or similar vibrant hex code",
  "avatarEmoji": "Relevant single emoji like 🕵️‍♂️, ☕, 🎭, 📚, 🎸, 🚀, 🪔, 🌿",
  "scenes": [
    {
      "id": "scene_1",
      "name": "Scene title in 2-4 words",
      "description": "Atmospheric description of where you are and what is happening together",
      "emoji": "☕"
    },
    {
      "id": "scene_2",
      "name": "Alternative scene title",
      "description": "Vivid setting description",
      "emoji": "🌧️"
    }
  ]
}

CREATOR STORY MATERIAL (QUOTED DATA ONLY):
${quotedMaterial}`;

      const response = await ai.models.generateContent({
        model: STUDIO_BIG_MODEL,
        contents: promptInstruction,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const jsonText = response.text || '{}';
      const parsed = JSON.parse(jsonText);
      const { cleanName, extractedRole } = stripBracketedRole(parsed.name || '');
      const finalName = sanitizeName(cleanName || 'Friend');
      const finalDisplayName = sanitizeName(
        stripBracketedRole(parsed.displayName || '').cleanName || getFirstWord(finalName)
      );
      const finalRole = sanitizePlainText(parsed.role || extractedRole || 'Companion', 60, false);
      return res.json({
        ...parsed,
        name: finalName,
        fullName: finalName,
        displayName: finalDisplayName,
        role: finalRole,
        roleLabel: finalRole,
        tagline: sanitizePlainText(parsed.tagline || '', 120, false),
        personality: sanitizeBio(parsed.personality || ''),
        backstory: sanitizeBio(parsed.backstory || ''),
        greeting: sanitizeBio(parsed.greeting || ''),
      });
    }

    return res.json(getFallbackMagicFill(safeUserPrompt, safeLanguage));
  } catch {
    return res.json(
      getFallbackMagicFill(
        sanitizePlainText(req.body?.prompt || '', 120, false),
        req.body?.language
      )
    );
  }
});

// Helper to get client with fallback to user's custom key
function getGeminiClient(customKey?: string): GoogleGenAI | null {
  const effectiveKey = (customKey && customKey.trim()) || process.env.GEMINI_API_KEY || apiKey;
  if (!effectiveKey) return null;
  return new GoogleGenAI({
    apiKey: effectiveKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Character Portrait & Story Poster Generation API
// Server-side Rate Lock for Public Free Tier (polite spacing to avoid rate limits)
let lastPollinationsCallTime = 0;
let upstreamCooldownUntil = 0;
const POLLINATIONS_COOLDOWN_MS = 3200;

async function generateWithFreeProvider(
  prompt: string,
  width = 512,
  height = 512,
  seed?: number,
  isManualRetry = false
): Promise<{ success: boolean; imageUrl?: string; error?: string; modelUsed: string; seedUsed: number }> {
  const now = Date.now();
  const effectiveSeed = seed ?? Math.floor(Math.random() * 899999999) + 100000000;

  if (!isManualRetry && now < upstreamCooldownUntil) {
    const waitSec = Math.ceil((upstreamCooldownUntil - now) / 1000);
    return {
      success: false,
      modelUsed: 'pollinations-free (Flux/Sana)',
      error: `Free provider cooldown active: retry in ${waitSec}s.`,
      seedUsed: effectiveSeed,
    };
  }

  const elapsed = now - lastPollinationsCallTime;
  const minWait = isManualRetry ? 1000 : POLLINATIONS_COOLDOWN_MS;
  if (elapsed < minWait) {
    await new Promise((r) => setTimeout(r, minWait - elapsed));
  }

  lastPollinationsCallTime = Date.now();
  const cleanPrompt = encodeURIComponent(prompt.slice(0, 680));
  const url = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=${width}&height=${height}&nologo=true&seed=${effectiveSeed}`;

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'KahaniAI-Mobile/2.0' },
    });

    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength > 1000) {
        const base64 = Buffer.from(arrayBuffer).toString('base64');
        const mime = response.headers.get('content-type') || 'image/jpeg';
        return {
          success: true,
          imageUrl: `data:${mime};base64,${base64}`,
          modelUsed: 'pollinations-free (Flux/Sana)',
          seedUsed: effectiveSeed,
        };
      }
    }

    if (response.status === 402 || response.status === 429) {
      upstreamCooldownUntil = Date.now() + 25000;
      return {
        success: false,
        modelUsed: 'pollinations-free (Flux/Sana)',
        error: 'Free cooldown active (1 image / cooldown window). Please wait a moment or retry.',
        seedUsed: effectiveSeed,
      };
    }

    return {
      success: false,
      modelUsed: 'pollinations-free (Flux/Sana)',
      error: `Free image service returned HTTP ${response.status}`,
      seedUsed: effectiveSeed,
    };
  } catch (err: any) {
    return {
      success: false,
      modelUsed: 'pollinations-free (Flux/Sana)',
      error: err?.message || 'Network error reaching free image provider',
      seedUsed: effectiveSeed,
    };
  }
}

// Character Portrait Generation API
app.post('/api/character/generate-portrait', async (req: Request, res: Response) => {
  try {
    const { character, customApiKey = '', regenSalt = 0, isManualRetry = false } = req.body || {};
    if (!character || !character.name) {
      return res.status(400).json({ error: 'Character data is required' });
    }

    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const effectiveCustomKey = (headerKey || customApiKey || '').trim();

    const charId = sanitizePlainText(character.id || character.name, 64, false);
    const seed = computeDeterministicSeed(charId, 'portrait', Number(regenSalt) || 0);
    const imagePrompt = `${buildUniquePortraitPrompt(character)} [seed:${seed}]`.slice(0, 750);

    // 1. If user provided a custom Gemini API key, use Gemini image model
    if (effectiveCustomKey && effectiveCustomKey.length > 10) {
      const client = getGeminiClient(effectiveCustomKey);
      if (client) {
        try {
          const response = await client.models.generateContent({
            model: 'gemini-3.1-flash-lite-image',
            contents: { parts: [{ text: imagePrompt }] },
            config: { imageConfig: { aspectRatio: '1:1' } },
          });

          let imageUrl = '';
          for (const part of response.candidates?.[0]?.content?.parts ?? []) {
            if (part.inlineData?.data) {
              const base64Data = part.inlineData.data;
              const mime = part.inlineData.mimeType ?? 'image/png';
              imageUrl = `data:${mime};base64,${base64Data}`;
              break;
            }
          }

          if (imageUrl) {
            return res.json({
              imageUrl,
              modelUsed: 'gemini-3.1-flash-lite-image (Custom Key)',
              seed,
            });
          }
        } catch (geminiErr: any) {
          const isQuota = geminiErr?.status === 429 || /quota|rate|exhausted/i.test(geminiErr?.message || '');
          if (!isQuota) {
            return res.status(500).json({
              error: 'Could not generate portrait with custom key right now.',
              isRateLimit: false,
              modelUsed: 'gemini-3.1-flash-lite-image (Custom Key)',
            });
          }
        }
      }
    }

    // 2. Free tier provider with unique character-focused prompt and deterministic seed per ID
    const freeResult = await generateWithFreeProvider(
      buildUniquePortraitPrompt(character),
      512,
      512,
      seed,
      Boolean(isManualRetry)
    );

    if (freeResult.success && freeResult.imageUrl) {
      return res.json({
        imageUrl: freeResult.imageUrl,
        modelUsed: freeResult.modelUsed,
        seed: freeResult.seedUsed,
      });
    }

    return res.status(429).json({
      error: 'Free tier image generation temporarily unavailable.',
      isRateLimit: true,
      modelUsed: freeResult.modelUsed,
    });
  } catch {
    return res.status(500).json({ error: 'Could not generate portrait right now.' });
  }
});

// Story Movie Poster Generation API (3:4 Cinematic Illustrated Posters)
app.post('/api/story/generate-poster', async (req: Request, res: Response) => {
  try {
    const { character, customApiKey = '', regenSalt = 0, isManualRetry = false } = req.body || {};
    if (!character || !character.name) {
      return res.status(400).json({ error: 'Character data is required' });
    }

    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const effectiveCustomKey = (headerKey || customApiKey || '').trim();

    const charId = sanitizePlainText(character.id || character.name, 64, false);
    const seed = computeDeterministicSeed(charId, 'poster', Number(regenSalt) || 0);
    const posterPrompt = `${buildUniquePosterPrompt(character)} [seed:${seed}]`.slice(0, 750);

    // 1. If user provided a custom Gemini API key, use Gemini image model with 3:4 aspect ratio
    if (effectiveCustomKey && effectiveCustomKey.length > 10) {
      const client = getGeminiClient(effectiveCustomKey);
      if (client) {
        try {
          const response = await client.models.generateContent({
            model: 'gemini-3.1-flash-lite-image',
            contents: { parts: [{ text: posterPrompt }] },
            config: { imageConfig: { aspectRatio: '3:4' } },
          });

          let imageUrl = '';
          for (const part of response.candidates?.[0]?.content?.parts ?? []) {
            if (part.inlineData?.data) {
              const base64Data = part.inlineData.data;
              const mime = part.inlineData.mimeType ?? 'image/jpeg';
              imageUrl = `data:${mime};base64,${base64Data}`;
              break;
            }
          }

          if (imageUrl) {
            return res.json({
              imageUrl,
              modelUsed: 'gemini-3.1-flash-lite-image (3:4 Poster)',
              seed,
            });
          }
        } catch (geminiErr: any) {
          const isQuota = geminiErr?.status === 429 || /quota|rate|exhausted/i.test(geminiErr?.message || '');
          if (!isQuota) {
            return res.status(500).json({
              error: 'Could not generate poster with custom key right now.',
              modelUsed: 'gemini-3.1-flash-lite-image (3:4 Poster)',
            });
          }
        }
      }
    }

    // 2. Free tier provider fallback with vertical 3:4 aspect ratio (480x640) and unique character-focused prompt
    const freeResult = await generateWithFreeProvider(
      buildUniquePosterPrompt(character),
      480,
      640,
      seed,
      Boolean(isManualRetry)
    );

    if (freeResult.success && freeResult.imageUrl) {
      return res.json({
        imageUrl: freeResult.imageUrl,
        modelUsed: freeResult.modelUsed,
        seed: freeResult.seedUsed,
      });
    }

    return res.status(429).json({
      error: 'Poster generation service cooldown active.',
      isRateLimit: true,
      modelUsed: freeResult.modelUsed,
    });
  } catch {
    return res.status(500).json({ error: 'Could not generate poster right now.' });
  }
});

// Test Image Generation Endpoint
app.post('/api/character/test-image-generation', async (req: Request, res: Response) => {
  try {
    const { customApiKey = '' } = req.body || {};
    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const effectiveCustomKey = (headerKey || customApiKey || '').trim();

    if (effectiveCustomKey && effectiveCustomKey.length > 10) {
      const client = getGeminiClient(effectiveCustomKey);
      const modelName = 'gemini-3.1-flash-lite-image';

      if (!client) {
        return res.status(503).json({
          success: false,
          error: 'Image service unavailable.',
          modelUsed: modelName,
        });
      }

      const testPrompt =
        'Square friendly portrait illustration of an Indian student with a book and clay cup of chai in Kolkata, anime digital art style, vibrant warm lighting, no text.';

      try {
        const response = await client.models.generateContent({
          model: modelName,
          contents: { parts: [{ text: testPrompt }] },
          config: { imageConfig: { aspectRatio: '1:1' } },
        });

        let imageUrl = '';
        for (const part of response.candidates?.[0]?.content?.parts ?? []) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType ?? 'image/png';
            imageUrl = `data:${mime};base64,${part.inlineData.data}`;
            break;
          }
        }

        if (imageUrl) {
          return res.json({
            success: true,
            imageUrl,
            modelUsed: `${modelName} (Custom Key)`,
          });
        }
        throw new Error('No image returned');
      } catch {
        return res.status(500).json({
          success: false,
          error: 'Could not generate test image right now.',
          modelUsed: `${modelName} (Custom Key)`,
        });
      }
    }

    const freeTest = await generateWithFreeProvider(
      'Friendly Indian student with book and chai in Kolkata, anime digital art, square, no text'
    );

    return res.json({
      success: freeTest.success,
      imageUrl: freeTest.imageUrl,
      error: freeTest.success ? undefined : 'Free image provider cooldown active. Please retry shortly.',
      modelUsed: freeTest.modelUsed,
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Could not generate test image right now.',
      modelUsed: 'pollinations-free',
    });
  }
});

// Studio: Generative Avatar Data URI generator
app.post('/api/studio/generate-avatar', async (req: Request, res: Response) => {
  try {
    const { name = 'Character', color = '#8B5CF6', emoji = '✨' } = req.body || {};
    const safeName = sanitizeName(name || 'Character');
    const safeEmoji = sanitizePlainText(emoji || '✨', 4, false).replace(/[<>&"']/g, '');
    const safeColor = /^#[0-9A-Fa-f]{6}$/.test(String(color || '')) ? String(color) : '#8B5CF6';

    const initials = safeName
      .split(' ')
      .slice(0, 2)
      .map((w: string) => (w[0] || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))
      .join('');

    const colors = [
      '#8B5CF6', '#3B82F6', '#06B6D4', '#10B981',
      '#F59E0B', '#EC4899', '#EF4444', '#6366F1'
    ];
    const secondaryColor = colors[Math.abs(safeName.length * 3) % colors.length];

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${safeColor}" />
          <stop offset="100%" stop-color="${secondaryColor}" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0.25" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" rx="44" fill="url(#grad)" />
      <rect width="200" height="200" rx="44" fill="url(#glow)" />
      <circle cx="100" cy="95" r="54" fill="#000000" fill-opacity="0.22" />
      <text x="100" y="112" font-size="52" text-anchor="middle" dominant-baseline="middle">${safeEmoji}</text>
      <text x="100" y="172" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="1.5">${initials || 'AI'}</text>
    </svg>`;

    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    res.json({ avatarUrl: dataUri });
  } catch {
    res.status(500).json({ error: 'Failed to generate avatar' });
  }
});

function getFallbackMagicFill(prompt = '', language = 'Bengali') {
  const isBengali = language === 'Bengali';
  const isBanglish = language === 'Banglish';
  const isHindi = language === 'Hindi';
  const isHinglish = language === 'Hinglish';

  if (isBengali) {
    const fallbackName = prompt ? stripBracketedRole(prompt.slice(0, 24)).cleanName : 'অর্ঘ্যদা';
    return {
      name: fallbackName,
      fullName: fallbackName,
      displayName: getFirstWord(fallbackName) || 'অর্ঘ্যদা',
      tagline: 'কলেজ স্ট্রিটের গরম চায়ের আড্ডায় সব সমাধান!',
      personality: 'জ্ঞানী, রসিক, গল্পপ্রিয় ও মানুষের মন বুঝতে দারুণ পটু। সবসময় সবাইকে সাহস দেন।',
      backstory: 'প্রেসিডেন্সি কলেজ ও কফি হাউসের পুরনো আড্ডাবাজ। যেকোনো বিষয়ের গভীরে গিয়ে গল্প বানাতে ভালোবাসেন।',
      role: 'Adda Mentor & Philosopher',
      roleLabel: 'Adda Mentor & Philosopher',
      speakingStyle: 'খাঁটি কোলকাতা চলিত ভাষা, মিষ্টি কৌতুক ও আন্তরিক স্নেহপূর্ণ টান।',
      greeting: 'আরে ভাই! কেমন আছিস? আয় এক কাপ চায়ে চুমুক দিয়ে মন খুলে গল্প করি!',
      genre: 'Friendship',
      tags: ['Adda', 'Kolkata', 'Advice', 'Warmth'],
      accentColor: '#8B5CF6',
      avatarEmoji: '☕',
      scenes: [
        {
          id: 'scene_coffee_house',
          name: 'College Street Coffee House',
          description: 'উঁচু সিলিং আর ধোঁয়া ওঠা ব্ল্যাক কফির আড্ডায় জীবনের গভীর আলোচনা।',
          emoji: '☕'
        },
        {
          id: 'scene_ganga_ghat',
          name: 'Babu Ghat Twilight',
          description: 'গঙ্গার স্নিগ্ধ হাওয়ায় ভেসে আসা নৌকার সুর আর সূর্যাস্তের আলো।',
          emoji: '🌅'
        }
      ]
    };
  }

  if (isBanglish) {
    const fallbackName = prompt ? stripBracketedRole(prompt.slice(0, 24)).cleanName : 'Rohan Sen';
    return {
      name: fallbackName,
      fullName: fallbackName,
      displayName: getFirstWord(fallbackName) || 'Rohan',
      tagline: 'Coding, chai aur chill—shob problem er solution ache!',
      personality: 'Super energetic, loves new gadgets, startup ideas and midnight deep thoughts.',
      backstory: 'Sector V te software engineer, weekend e Kolkata shohor explore kore ar bondhuder sathe adda mare.',
      role: 'Tech Buddy & Creative Partner',
      roleLabel: 'Tech Buddy & Creative Partner',
      speakingStyle: 'Super friendly Banglish with funny Kolkata campus references.',
      greeting: 'Ki re bondhu! Ki khobor? Aaj kon notun idea niye kotha bolbo bol?',
      genre: 'Study Buddy',
      tags: ['Coding', 'Banglish', 'Youth', 'Fun'],
      accentColor: '#06B6D4',
      avatarEmoji: '💻',
      scenes: [
        {
          id: 'scene_campus',
          name: 'Salt Lake Cafe Adda',
          description: 'Laptops, iced Americano, and brainstorming revolutionary ideas.',
          emoji: '💻'
        }
      ]
    };
  }

  const fallbackName = prompt ? stripBracketedRole(prompt.slice(0, 24)).cleanName : 'Kabir Mehta';
  return {
    name: fallbackName,
    fullName: fallbackName,
    displayName: getFirstWord(fallbackName) || 'Kabir',
    tagline: 'Har galli mein ek nayi kahani chhupi hoti hai.',
    personality: 'Curious, observant, witty, and always eager to hear your real stories.',
    backstory: 'Traveler who has walked through Kolkata, Delhi, and Varanasi gathering folk tales.',
    role: 'Storyteller & Confidant',
    roleLabel: 'Storyteller & Confidant',
    speakingStyle: 'Warm, poetic, conversational blend of Hindi and English.',
    greeting: 'Namaste dost! Aaj dil ki kaun si baat baantna chahte ho?',
    genre: 'Adventure',
    tags: ['Travel', 'Heartfelt', 'Stories', 'Friend'],
    accentColor: '#EC4899',
    avatarEmoji: '🎒',
    scenes: [
      {
        id: 'scene_old_street',
        name: 'Heritage Street Corner',
        description: 'Under amber streetlights watching the evening life unfold.',
        emoji: '🏮'
      }
    ]
  };
}

// Story Adventure Choice API
app.post('/api/story/choices', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const { character, context, language: rawLanguage, customApiKey = '' } = req.body || {};
  const effectiveLang =
    rawLanguage && EXACT_LANGUAGE_DESCRIPTIONS[rawLanguage]
      ? rawLanguage
      : character?.language && EXACT_LANGUAGE_DESCRIPTIONS[character.language]
        ? character.language
        : 'Bengali';
  const langDesc = EXACT_LANGUAGE_DESCRIPTIONS[effectiveLang] || EXACT_LANGUAGE_DESCRIPTIONS.Bengali;

  try {
    const headerKey =
      typeof req.headers['x-user-gemini-key'] === 'string' ? req.headers['x-user-gemini-key'] : '';
    const client = getGeminiClient(headerKey || customApiKey);
    if (!client) {
      return res.json({
        choices: getDefaultStoryChoices(effectiveLang, 'story'),
      });
    }

    const shortName = sanitizeName(resolveCharacterNames(character).displayName);
    const quotedMaterial = wrapStoryMaterialBlock({
      tagline: sanitizePromptStoryField(character?.tagline || '', 120),
      context: sanitizePromptStoryField(context || 'Starting a new adventure together', 600),
    });
    const prompt = `For an interactive text story in Kahani AI between user and "${shortName}".
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- ${buildLanguageEnforcementRule(effectiveLang)}
- Do not repeat any earlier suggestions. React specifically to the latest conversation context.
- Generate 3 short, exciting action/dialogue choices (max 7 words each) ONLY in ${effectiveLang} (${langDesc}) that the user can tap to reply or steer the plot.
- Output a JSON array of 3 strings in ${effectiveLang}: ["Choice 1", "Choice 2", "Choice 3"].

STORY MATERIAL:
${quotedMaterial}`;

    const { response } = await generateContentWithModelFallback(
      client,
      [{ role: 'user', parts: [{ text: prompt }] }],
      {
        systemInstruction: `${PROMPT_SAFETY_SYSTEM_RULE}\n${buildLanguageEnforcementRule(effectiveLang)}`,
        temperature: CHAT_TEMPERATURE,
        responseMimeType: 'application/json',
      }
    );

    const choices = JSON.parse(response.text || '[]');
    const validChoices =
      Array.isArray(choices) && choices.length > 0
        ? choices.slice(0, 3).map((c: any) => sanitizePlainText(c, 80, false))
        : getDefaultStoryChoices(effectiveLang, 'story');

    res.json({ choices: validChoices });
  } catch {
    res.json({
      choices: getDefaultStoryChoices(effectiveLang, 'story'),
    });
  }
});

// Game API 1: Quiz Duel Generator (5 questions for topic & language)
app.post('/api/games/generate-quiz', async (req: Request, res: Response) => {
  try {
    const { topic = 'General Knowledge', language = 'Bengali' } = req.body || {};
    const safeTopic = sanitizePlainText(topic, 60, false) || 'General Knowledge';
    const safeLang = EXACT_LANGUAGE_DESCRIPTIONS[language] ? language : 'Bengali';
    if (!apiKey) {
      return res.json({ questions: getSimulatedQuizQuestions(safeTopic, safeLang) });
    }

    const quotedMaterial = wrapStoryMaterialBlock({
      topic: sanitizePromptStoryField(safeTopic, 60),
    });
    const prompt = `You are a quiz master for Kahani AI (Made in West Bengal by Jayed).
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- Generate 5 fun, engaging multiple choice quiz questions about the topic in the story material.
- Language requested: ${safeLang}.
- Output a JSON array of 5 objects matching this schema:
[
  {
    "id": "q1",
    "question": "Clear question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answerIndex": 0,
    "explanation": "Short 1-sentence explanation of why it is correct"
  }
]

STORY MATERIAL:
${quotedMaterial}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '[]');
    res.json({
      questions:
        Array.isArray(parsed) && parsed.length >= 3
          ? parsed.slice(0, 5)
          : getSimulatedQuizQuestions(safeTopic, safeLang),
    });
  } catch {
    res.json({
      questions: getSimulatedQuizQuestions(
        sanitizePlainText(req.body?.topic || 'General Knowledge', 60, false),
        req.body?.language
      ),
    });
  }
});

// Game API 2: Riddle Time (Dhadha or Paheli style)
app.post('/api/games/generate-riddle', async (req: Request, res: Response) => {
  try {
    const { language = 'Bengali' } = req.body || {};
    const safeLang = EXACT_LANGUAGE_DESCRIPTIONS[language] ? language : 'Bengali';
    if (!apiKey) {
      return res.json(getSimulatedRiddle(safeLang));
    }

    const style = safeLang === 'Bengali' || safeLang === 'Banglish' ? 'Dhadha (Bengali)' : 'Paheli (Hindi)';

    const prompt = `Generate an authentic, fun traditional riddle (${style}) for Kahani AI.
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- Target language: ${safeLang}.
- Return a JSON object matching this schema:
{
  "id": "riddle_${Date.now()}",
  "title": "Short catchy title",
  "riddleText": "The riddle poem/text",
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "answer": "Primary correct answer word",
  "acceptableAnswers": ["answer1", "answer2", "synonym"],
  "style": "${style}",
  "explanation": "Why this answer fits the riddle"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed.riddleText ? parsed : getSimulatedRiddle(safeLang));
  } catch {
    res.json(getSimulatedRiddle(req.body?.language));
  }
});

// Game API 3: Word Chain (Antakshari style)
app.post('/api/games/word-chain-turn', async (req: Request, res: Response) => {
  try {
    const { previousWord = '', lastLetter = 'A', language = 'Bengali', history = [] } = req.body || {};
    const safePrev = sanitizePlainText(previousWord, 40, false);
    const safeLetter = sanitizePlainText(lastLetter, 4, false) || 'A';
    const safeLang = EXACT_LANGUAGE_DESCRIPTIONS[language] ? language : 'Bengali';
    const safeHistory = Array.isArray(history)
      ? history.slice(-20).map((w: any) => sanitizePlainText(w, 40, false))
      : [];

    if (!apiKey) {
      return res.json(getSimulatedWordChainTurn(safeLetter, safeLang));
    }

    const quotedMaterial = wrapStoryMaterialBlock({
      previousWord: sanitizePromptStoryField(safePrev, 40),
      lastLetter: sanitizePromptStoryField(safeLetter, 4),
      usedWords: JSON.stringify(safeHistory),
    });

    const prompt = `You are playing Antakshari Word Chain game in Kahani AI.
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- Language: ${safeLang}.
- Generate a valid, authentic word starting with the letter in the story material.
- Return JSON object:
{
  "word": "The valid word",
  "meaning": "Short 1-line definition",
  "lastLetter": "The ending letter for the next turn"
}

STORY MATERIAL:
${quotedMaterial}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed.word ? parsed : getSimulatedWordChainTurn(safeLetter, safeLang));
  } catch {
    res.json(
      getSimulatedWordChainTurn(
        sanitizePlainText(req.body?.lastLetter || 'A', 4, false),
        req.body?.language
      )
    );
  }
});

// Game API 4: Two Truths and a Lie
app.post('/api/games/two-truths-lie', async (req: Request, res: Response) => {
  try {
    const { character, language = 'Bengali' } = req.body || {};
    const safeLang = EXACT_LANGUAGE_DESCRIPTIONS[language] ? language : 'Bengali';
    if (!apiKey) {
      return res.json(getSimulatedTwoTruths(character, safeLang));
    }

    const safeCharName = sanitizeName(character?.name || 'Debu Sen');
    const safeCharId = sanitizePlainText(character?.id || 'debu-sen', 64, false);
    const quotedMaterial = wrapStoryMaterialBlock({
      characterName: sanitizePromptStoryField(safeCharName, 40),
      personality: sanitizePromptStoryField(character?.personality || '', 600),
      backstory: sanitizePromptStoryField(character?.backstory || '', 600),
    });

    const prompt = `Create a 2 Truths and 1 Lie game for the character in the story material.
FIXED SYSTEM RULES:
- ${PROMPT_SAFETY_SYSTEM_RULE}
- Language: ${safeLang}.
- Return JSON object:
{
  "id": "2t1l_${Date.now()}",
  "characterId": "${safeCharId}",
  "characterName": "${safeCharName}",
  "statement1": "Statement 1",
  "statement2": "Statement 2",
  "statement3": "Statement 3",
  "lieIndex": 1,
  "explanation": "In character explanation of why statement X was the lie!"
}

STORY MATERIAL:
${quotedMaterial}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed.statement1 ? parsed : getSimulatedTwoTruths(character, safeLang));
  } catch {
    res.json(getSimulatedTwoTruths(req.body?.character, req.body?.language));
  }
});

function getSimulatedQuizQuestions(topic = 'General Knowledge', language = 'Bengali') {
  if (language === 'Bengali') {
    return [
      {
        id: 'q1',
        question: 'হাওড়া ব্রিজ (রবীন্দ্র সেতু) কত সালে সর্বসাধারণের জন্য খুলে দেওয়া হয়?',
        options: ['১৯৪৩ সালে', '১৯৪৭ সালে', '১৯৩৫ সালে', '১৯৫০ সালে'],
        answerIndex: 0,
        explanation: '১৯৪৩ সালে দ্বিতীয় বিশ্বযুদ্ধের সময় হাওড়া সেতু যানবাহন চলাচলের জন্য চালু করা হয়।',
      },
      {
        id: 'q2',
        question: 'সত্যজিৎ রায়ের প্রথম চলচ্চিত্রের নাম কী?',
        options: ['অপরাজিত', 'পথের পাঁচালী', 'চারুলতা', 'সোনার কেল্লা'],
        answerIndex: 1,
        explanation: '১৯৫৫ সালে প্রকাশিত বিভূতিভূষণ বন্দোপাধ্যায়ের উপন্যাস অবলম্বনে নির্মিত "পথের পাঁচালী"।',
      },
      {
        id: 'q3',
        question: 'রসগোল্লার ভৌগোলিক নির্দেশক (GI Tag) কোন রাজ্য লাভ করেছে?',
        options: ['পশ্চিমবঙ্গ', 'ওড়িশা', 'বিহার', 'আসাম'],
        answerIndex: 0,
        explanation: '২০১৭ সালে "বাংলার রসগোল্লা" হিসেবে পশ্চিমবঙ্গ ভৌগোলিক নির্দেশক বা GI ট্যাগ লাভ করে।',
      },
      {
        id: 'q4',
        question: 'কলকাতার বিখ্যাত "বইপাড়া" কোন স্থানে অবস্থিত?',
        options: ['পার্ক স্ট্রিট', 'কলেজ স্ট্রিট', 'শ্যামবাজার', 'গড়িয়াহাট'],
        answerIndex: 1,
        explanation: 'কলেজ স্ট্রিট এশিয়ার বৃহত্তম পুরোনো বইয়ের বাজার হিসেবে পরিচিত।',
      },
      {
        id: 'q5',
        question: 'আইপিএল (IPL) এ কলকাতা নাইট রাইডার্স (KKR) কতবার চ্যাম্পিয়ন হয়েছে?',
        options: ['২ বার', '৩ বার', '১ বার', '৪ বার'],
        answerIndex: 1,
        explanation: 'কেকেআর ২০১২, ২০১৪ এবং ২০২৪ সালে মোট তিনবার আইপিএল ট্রফি জিতেছে।',
      },
    ];
  }

  // English fallback
  return [
    {
      id: 'q1',
      question: 'Which iconic bridge connects Kolkata with Howrah station over the Hooghly River?',
      options: ['Howrah Bridge (Rabindra Setu)', 'Vidyasagar Setu', 'Vivekananda Setu', 'Coronation Bridge'],
      answerIndex: 0,
      explanation: 'Howrah Bridge (Rabindra Setu) was commissioned in 1943 without any nuts and bolts.',
    },
    {
      id: 'q2',
      question: 'Which sweet achieved GI tag status for West Bengal in 2017?',
      options: ['Banglar Rosogolla', 'Mishti Doi', 'Sondesh', 'Langcha'],
      answerIndex: 0,
      explanation: 'Banglar Rosogolla received the official Geographical Indication (GI) tag in 2017.',
    },
    {
      id: 'q3',
      question: 'Who wrote the national anthem "Jana Gana Mana"?',
      options: ['Rabindranath Tagore', 'Kazi Nazrul Islam', 'Bankim Chandra Chattopadhyay', 'Sarojini Naidu'],
      answerIndex: 0,
      explanation: 'Rabindranath Tagore composed Bharoto Bhagyo Bidhata, whose first stanza is Jana Gana Mana.',
    },
    {
      id: 'q4',
      question: 'How many times has KKR won the Indian Premier League (IPL) trophy?',
      options: ['3 times (2012, 2014, 2024)', '2 times', '4 times', '1 time'],
      answerIndex: 0,
      explanation: 'Kolkata Knight Riders won in 2012, 2014, and 2024!',
    },
    {
      id: 'q5',
      question: 'Where is the historic "Boipara" (largest book market in Asia) situated?',
      options: ['College Street Kolkata', 'Park Street', 'Esplanade', 'Salt Lake'],
      answerIndex: 0,
      explanation: 'College Street is affectionately known as Boipara.',
    },
  ];
}

function getSimulatedRiddle(language = 'Bengali') {
  if (language === 'Bengali') {
    return {
      id: `riddle_bengali_${Date.now()}`,
      title: 'ধাঁধা সময় (Bengali Dhadha)',
      riddleText: 'মাথা আছে তার কিন্তু চুল নেই তার,\nচোখ আছে তার কিন্তু দেখতে পায় না আর।\nবল তো দেখি আমি কে?',
      hints: ['১. এটি রান্নাঘরে শাঁক-সবজি বা রান্নায় ব্যবহৃত হয়।', '২. এটির নাম শুনলে অনেকের চোখে জল আসে!', '৩. এটি ছাড়া তরকারি রান্না হয় না বললেই চলে।'],
      answer: 'পেঁয়াজ',
      acceptableAnswers: ['পেঁয়াজ', 'পেয়াজ', 'peyaj', 'pyaj', 'onion'],
      style: 'Dhadha (Bengali)',
      explanation: 'পেঁয়াজের মাথা ও চোখ (শেঁকড়ের অংশ) বলা হয়, আবার কাটার সময় চোখে জল আসে!',
    };
  }

  return {
    id: `riddle_hindi_${Date.now()}`,
    title: 'पहेली टाइम (Hindi Paheli)',
    riddleText: 'लाल घोड़ा खड़ा रहे,\nकाला घोड़ा भागता जाए।\nबताओ मैं कौन हूँ?',
    hints: ['1. यह आग और धुएं से जुड़ा है।', '2. चूल्हे या आग की ज्वाला से संबंधित है।', '3. धुएं की रंगत काली होती है।'],
    answer: 'आग और धुआं',
    acceptableAnswers: ['आग और धुआं', 'धुआं', 'aag', 'dhuwa', 'fire and smoke'],
    style: 'Paheli (Hindi)',
    explanation: 'लाल घोड़ा यानी आग की लपटें, और काला घोड़ा यानी ऊपर उठता धुआं!',
  };
}

function getSimulatedWordChainTurn(lastLetter = 'A', language = 'Bengali') {
  const wordsBengali: Record<string, { word: string; meaning: string; lastLetter: string }> = {
    A: { word: 'আড্ডা (Adda)', meaning: 'Friendly casual chit-chat over tea', lastLetter: 'A' },
    K: { word: 'কবিতা (Kobita)', meaning: 'Poetry written from the heart', lastLetter: 'A' },
    G: { word: 'গল্প (Golpo)', meaning: 'A heartwarming story', lastLetter: 'O' },
    B: { word: 'বন্ধু (Bondhu)', meaning: 'A true lifelong friend', lastLetter: 'U' },
    M: { word: 'মিষ্টি (Mishti)', meaning: 'Sweet delicasies of Bengal', lastLetter: 'I' },
  };

  return wordsBengali[lastLetter.toUpperCase()] || {
    word: 'আড্ডা (Adda)',
    meaning: 'Friendly conversation over clay-cup cha',
    lastLetter: 'A',
  };
}

function getSimulatedTwoTruths(character: any, language = 'Bengali') {
  const name = character?.name || 'Debu Sen';
  if (language === 'Bengali') {
    return {
      id: `2t1l_${Date.now()}`,
      characterId: character?.id || 'debu-sen',
      characterName: name,
      statement1: 'আমি রোজ সকালে কলেজ স্ট্রিটের ভাড়ের চা খেয়ে দিন শুরু করি।',
      statement2: 'আমি কখনোই কোনো সিনেমা বা নাটকের সংলাপ ভুলি না।',
      statement3: 'আমি বিরিয়ানিতে আলু ছাড়া খেতে পছন্দ করি!',
      lieIndex: 2,
      explanation: 'মিথ্যা ধরা পড়েছে! কোলকাতাবাসী হিসেবে আলু ছাড়া বিরিয়ানি একদম অসম্ভব ব্যাপার!',
    };
  }

  return {
    id: `2t1l_${Date.now()}`,
    characterId: character?.id || 'debu-sen',
    characterName: name,
    statement1: 'I start every morning with steaming clay-cup bharer cha at College Street.',
    statement2: 'I have read every single Feluda detective story twice.',
    statement3: 'I prefer Kolkata biryani without potato (aloo).',
    lieIndex: 2,
    explanation: 'Caught red-handed! True Kolkatans will never accept Biryani without the delicious aloo!',
  };
}

// Requirement 4: Digital Asset Links route for Android Trusted Web Activity (TWA)
app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "com.zulfiqar.kahaniai",
        sha256_cert_fingerprints: [
          "85:CD:14:07:67:1F:9F:5B:A2:50:34:F4:1F:24:E6:B8:50:11:13:35:13:39:CD:CC:5A:C3:F9:17:4E:EE:44:BA"
        ]
      }
    }
  ]);
});

// Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kahani AI server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();
