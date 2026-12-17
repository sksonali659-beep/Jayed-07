import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { AppLanguage, ALL_STORY_LANGUAGES, Character, UserGender, UserProfile } from './types';
import { resolveCharacterNames } from './utils/characterNames';
import {
  sanitizeName,
  sanitizeTagline,
  sanitizeBio,
  sanitizeChatMessage,
  sanitizeReportReason,
  stripControlChars,
  isSafeImageSource,
} from './utils/security';
import { APP_VERSION } from './version';
import {
  RemoteUpdateNoticeConfig,
  DEFAULT_REMOTE_UPDATE_NOTICE,
} from './utils/appUpdate';

// Exact Firebase web config provided by the user
export const firebaseConfig = {
  apiKey: 'AIzaSyC8U471NjX-MeW6V66VJIX2aoJb3XK_dPQ',
  authDomain: 'kahani-ai-77.firebaseapp.com',
  projectId: 'kahani-ai-77',
  storageBucket: 'kahani-ai-77.firebasestorage.app',
  messagingSenderId: '1096478993922',
  appId: '1:1096478993922:web:48f2b017fde2c91760011b',
};

// Initialize Firebase (force long-polling in browsers to avoid WebChannel buffering proxy 10s timeouts)
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
function createFirestoreDb() {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      return initializeFirestore(app, {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      });
    } catch {
      return getFirestore(app);
    }
  }
  return getFirestore(app);
}
export const db = createFirestoreDb();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  _operationType: OperationType,
  _path: string | null
): never {
  throw new Error(getFriendlyFirebaseError(error));
}

/**
 * Converts any Firebase/Auth/Firestore error into a clear, non-technical message for the user.
 */
export function getFriendlyFirebaseError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('this utr was already submitted') ||
    lower.includes('already been used') ||
    lower.includes('duplicate utr')
  ) {
    return 'This UTR was already submitted';
  }
  if (lower.includes('we could not save this')) {
    return 'We could not save this. Try again later or contact support.';
  }
  if (lower.includes('popup-closed-by-user') || lower.includes('cancelled-popup-request')) {
    return 'Google sign-in window beech mein band ho gaya. Chalo ek baar phir try karein.';
  }
  if (lower.includes('popup-blocked')) {
    return 'Browser mein popup allow kar do taaki Google sign-in ho sake.';
  }
  if (lower.includes('network-request-failed') || lower.includes('offline')) {
    return 'Internet thoda nakhre dikha raha hai. Connection check karke phir se try karo!';
  }
  if (lower.includes('quota exceeded')) {
    return 'Aaj ka cloud quota poora ho gaya, par tumhari local kahaniyan bilkul mast chalengi.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Cloud par save nahi ho paya. Google sign-in check karke phir se koshish karo.';
  }
  return 'Account se judne mein chhoti si dikkat aayi. Ek baar phir try karo!';
}

export function getFriendlyPaymentError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('this utr was already submitted') ||
    lower.includes('already been used') ||
    lower.includes('duplicate utr')
  ) {
    return 'This UTR was already submitted';
  }
  if (lower.includes('sign in with google to continue')) {
    return 'Sign in with Google to continue';
  }
  if (
    lower.includes('at most 3 pending payments') ||
    lower.includes('please wait ') ||
    lower.includes('12-digit utr') ||
    lower.includes('60 characters') ||
    lower.includes('8-character payment code')
  ) {
    return raw;
  }
  return 'We could not save this. Try again later or contact support.';
}

/**
 * Validates connection to Firestore on boot.
 */
export async function testFirestoreConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'config', 'app'));
  } catch {
    // Silent check on boot
  }
}

// ==========================================
// IST (Asia/Kolkata) DATE & TIME HELPERS
// ==========================================

export function toMillisSafe(val: any): number {
  if (!val) return 0;
  try {
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val.seconds === 'number') return val.seconds * 1000;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const parsed = new Date(val).getTime();
      return Number.isNaN(parsed) ? 0 : parsed;
    }
  } catch {
    return 0;
  }
  return 0;
}

export function formatDateTimeIST(val: any): string {
  const ms = toMillisSafe(val);
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(ms)) + ' IST';
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function formatDateOnlyIST(val: any): string {
  const ms = toMillisSafe(val);
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}

export function getISTDateKey(ms: number = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export function isTimestampTodayIST(val: any, nowMs: number = Date.now()): boolean {
  const ms = toMillisSafe(val);
  if (!ms) return false;
  return getISTDateKey(ms) === getISTDateKey(nowMs);
}

// ==========================================
// 1. USER RECORD ("users/{uid}")
// ==========================================

export interface FirestoreUserRecord {
  uid?: string;
  name: string;
  email: string;
  avatar: string;
  coins: number;
  streak: number;
  language: AppLanguage;
  gender: UserGender;
  createdAt: any;
  lastActive: any;
  banned: boolean;
  premiumUntil: any | null;
  paymentsBlocked?: boolean;
}

/**
 * Ensures outgoing avatar string stays within the 1..500 char blueprint limit
 * (never uploading or sending huge base64 data URLs to Firestore; images stay cached on the device).
 */
export function sanitizeAvatarForFirestore(rawAvatar?: string | null): string {
  const trimmed = (rawAvatar || '').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.length > 500) {
    return '🌟';
  }
  return trimmed;
}

export function sanitizeLanguageForFirestore(rawLang?: string | null): AppLanguage {
  if (rawLang && ALL_STORY_LANGUAGES.includes(rawLang as AppLanguage)) {
    return rawLang as AppLanguage;
  }
  return 'Hinglish';
}

export function sanitizeGenderForFirestore(rawGender?: string | null): UserGender {
  if (rawGender === 'male' || rawGender === 'female' || rawGender === 'unspecified') {
    return rawGender;
  }
  return 'unspecified';
}

/**
 * Builds a strictly validated creation payload for `users/{uid}`.
 * `banned` is always `false` and `premiumUntil` is always `null`. Never sets `paymentsBlocked`.
 */
export function buildUserCreatePayload(params: {
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
  coins?: number;
  streak?: number;
  language?: string | null;
  gender?: string | null;
  timestampValue: any;
}): FirestoreUserRecord {
  const cleanName = sanitizeName(params.name || 'Friend') || 'Friend';
  const cleanEmail = stripControlChars(params.email || 'user@example.com').trim().slice(0, 254);
  const cleanAvatar = sanitizeAvatarForFirestore(params.avatar);
  const cleanCoins = Math.max(0, Math.min(10000000, Math.floor(Number(params.coins) ?? 500)));
  const cleanStreak = Math.max(0, Math.min(10000, Math.floor(Number(params.streak) ?? 1)));
  const cleanLanguage = sanitizeLanguageForFirestore(params.language);
  const cleanGender = sanitizeGenderForFirestore(params.gender);

  return {
    name: cleanName,
    email: cleanEmail,
    avatar: cleanAvatar,
    coins: cleanCoins,
    streak: cleanStreak,
    language: cleanLanguage,
    gender: cleanGender,
    createdAt: params.timestampValue,
    lastActive: params.timestampValue,
    banned: false,
    premiumUntil: null,
  };
}

/**
 * Builds a strictly validated self-update payload for `users/{uid}`.
 * The user NEVER sends or changes `banned`, `premiumUntil`, `paymentsBlocked`, `createdAt`, or `email`.
 */
export function buildUserUpdatePayload(params: {
  name?: string;
  avatar?: string;
  coins?: number;
  streak?: number;
  language?: string;
  gender?: string;
  timestampValue: any;
}): Record<string, any> {
  const payload: Record<string, any> = {
    lastActive: params.timestampValue,
  };

  if (params.name !== undefined) {
    payload.name = sanitizeName(params.name) || 'Friend';
  }
  if (params.avatar !== undefined) {
    payload.avatar = sanitizeAvatarForFirestore(params.avatar);
  }
  if (params.coins !== undefined) {
    payload.coins = Math.max(0, Math.min(10000000, Math.floor(Number(params.coins) || 0)));
  }
  if (params.streak !== undefined) {
    payload.streak = Math.max(0, Math.min(10000, Math.floor(Number(params.streak) || 0)));
  }
  if (params.language !== undefined) {
    payload.language = sanitizeLanguageForFirestore(params.language);
  }
  if (params.gender !== undefined) {
    payload.gender = sanitizeGenderForFirestore(params.gender);
  }

  return payload;
}

export function isPremiumActive(premiumUntil: any): boolean {
  const ms = toMillisSafe(premiumUntil);
  return ms > Date.now();
}

// ==========================================
// 2. REMOTE CONFIG ("config/app")
// ==========================================

export interface SubscriptionPlanOption {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  durationLabel: string;
  features: string[];
  badge?: string;
}

export type SubscriptionPlan = SubscriptionPlanOption;

export interface RemoteMoneyConfig {
  upiId: string;
  payeeName: string;
  plans: SubscriptionPlanOption[];
}

export interface RemoteFeatureSwitches {
  chat: boolean;
  voice: boolean;
  voiceCall: boolean;
  studio: boolean;
  miniGames: boolean;
  spinWheel: boolean;
  storyMode: boolean;
  autoStory: boolean;
  natok: boolean;
  imageGeneration: boolean;
  search: boolean;
  store: boolean;
  // Alias for backward compatibility
  games: boolean;
}

export interface RemoteAppConfig {
  subscriptionMode: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  minAppVersion: string;
  minAppVersionMessage: string;
  geminiModel: string;
  announcementBannerEnabled: boolean;
  announcementBanner: string;
  popupEnabled: boolean;
  popupTitle: string;
  popupMessage: string;
  dailyAiLimit: number;
  guestDailyAiLimit: number;
  coinCostPerMessage: number;
  premiumOnlyFeatures: string[];
  startingCoins: number;
  streakRewards: number[];
  spinPrizes: number[];
  missionRewards: number[];
  supportLink: string;
  upiId: string;
  payeeName: string;
  upiName: string;
  upiNote: string;
  characterOfTheDayId: string;
  plans: SubscriptionPlanOption[];
  money: RemoteMoneyConfig;
  features: RemoteFeatureSwitches;
  update: RemoteUpdateNoticeConfig;
}

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlanOption[] = [
  {
    id: 'plus_monthly',
    name: 'Kahani Plus (1 Month)',
    price: 99,
    durationDays: 30,
    durationLabel: '30 Days',
    features: [
      'Unlimited daily AI story & chat replies',
      'Priority fast replies & zero coin cost',
      'Full access to all Gen Z & regional stories',
    ],
    badge: 'Popular',
  },
  {
    id: 'plus_quarterly',
    name: 'Kahani Pro (3 Months)',
    price: 249,
    durationDays: 90,
    durationLabel: '90 Days',
    features: [
      'Unlimited daily AI story & chat replies',
      'Voice call & Auto Story unlimited',
      'Save 16% on 90 days access',
    ],
    badge: 'Best Value',
  },
];

// Safe defaults when config/app is missing or unreadable:
// Subscription mode OFF (everything free & unlimited), all 12 features ON.
export const DEFAULT_REMOTE_CONFIG: RemoteAppConfig = {
  subscriptionMode: false,
  maintenanceMode: false,
  maintenanceMessage: 'We will be back soon',
  minAppVersion: APP_VERSION,
  minAppVersionMessage: '',
  geminiModel: 'gemini-3.8-flash',
  announcementBannerEnabled: false,
  announcementBanner: '',
  popupEnabled: false,
  popupTitle: 'Kahani AI Update',
  popupMessage: '',
  dailyAiLimit: 100,
  guestDailyAiLimit: 25,
  coinCostPerMessage: 0,
  premiumOnlyFeatures: [],
  startingCoins: 500,
  streakRewards: [20, 30, 40, 50, 60, 70, 100],
  spinPrizes: [5, 10, 15, 20, 25, 30, 40, 50],
  missionRewards: [30, 50, 25],
  supportLink: 'mailto:support@kahaniai.app',
  upiId: 'kahaniai@upi',
  payeeName: 'Kahani AI',
  upiName: 'Kahani AI',
  upiNote: 'Kahani AI Plus Subscription',
  characterOfTheDayId: '',
  plans: DEFAULT_SUBSCRIPTION_PLANS,
  money: {
    upiId: 'kahaniai@upi',
    payeeName: 'Kahani AI',
    plans: DEFAULT_SUBSCRIPTION_PLANS,
  },
  features: {
    chat: true,
    voice: true,
    voiceCall: true,
    studio: true,
    miniGames: true,
    spinWheel: true,
    storyMode: true,
    autoStory: true,
    natok: true,
    imageGeneration: true,
    search: true,
    store: true,
    games: true,
  },
  update: { ...DEFAULT_REMOTE_UPDATE_NOTICE },
};

export const DEFAULT_REMOTE_APP_CONFIG: RemoteAppConfig = DEFAULT_REMOTE_CONFIG;

/**
 * Safely normalizes `config/app` snapshot data with fallback to DEFAULT_REMOTE_CONFIG.
 * Always reads payeeName, upiId, and plans from `money` (`money.upiId`, `money.payeeName`, `money.plans`)
 * or top-level config fields.
 */
export function normalizeRemoteAppConfig(raw?: Record<string, any> | null): RemoteAppConfig {
  if (!raw || typeof raw !== 'object') {
    const defaultPlansCopy = DEFAULT_REMOTE_CONFIG.plans.map((p) => ({
      ...p,
      features: [...p.features],
    }));
    return {
      ...DEFAULT_REMOTE_CONFIG,
      streakRewards: [...DEFAULT_REMOTE_CONFIG.streakRewards],
      spinPrizes: [...DEFAULT_REMOTE_CONFIG.spinPrizes],
      missionRewards: [...DEFAULT_REMOTE_CONFIG.missionRewards],
      premiumOnlyFeatures: [...DEFAULT_REMOTE_CONFIG.premiumOnlyFeatures],
      plans: defaultPlansCopy,
      money: {
        upiId: DEFAULT_REMOTE_CONFIG.upiId,
        payeeName: DEFAULT_REMOTE_CONFIG.payeeName,
        plans: defaultPlansCopy.map((p) => ({ ...p, features: [...p.features] })),
      },
      features: { ...DEFAULT_REMOTE_CONFIG.features },
      update: { ...DEFAULT_REMOTE_UPDATE_NOTICE },
    };
  }

  const rawMoney = raw.money && typeof raw.money === 'object' ? raw.money : {};

  const subMode =
    typeof raw.subscriptionMode === 'boolean'
      ? raw.subscriptionMode
      : typeof raw.subscription_mode === 'boolean'
        ? raw.subscription_mode
        : typeof rawMoney.subscriptionMode === 'boolean'
          ? rawMoney.subscriptionMode
          : false;

  const maintMode =
    typeof raw.maintenanceMode === 'boolean'
      ? raw.maintenanceMode
      : typeof raw.maintenance === 'boolean'
        ? raw.maintenance
        : false;

  const maintMsg =
    typeof raw.maintenanceMessage === 'string' && raw.maintenanceMessage.trim()
      ? raw.maintenanceMessage.trim().slice(0, 500)
      : DEFAULT_REMOTE_CONFIG.maintenanceMessage;

  const minAppVersion =
    typeof raw.minAppVersion === 'string' && raw.minAppVersion.trim()
      ? raw.minAppVersion.trim().slice(0, 30)
      : DEFAULT_REMOTE_CONFIG.minAppVersion;

  const minAppVersionMessage =
    typeof raw.minAppVersionMessage === 'string'
      ? raw.minAppVersionMessage.trim().slice(0, 400)
      : '';

  const geminiModel =
    typeof raw.geminiModel === 'string' && raw.geminiModel.trim()
      ? raw.geminiModel.trim().slice(0, 80)
      : DEFAULT_REMOTE_CONFIG.geminiModel;

  const bannerText =
    typeof raw.announcementBanner === 'string'
      ? raw.announcementBanner.trim().slice(0, 500)
      : typeof raw.announcement === 'string'
        ? raw.announcement.trim().slice(0, 500)
        : typeof raw.bannerText === 'string'
          ? raw.bannerText.trim().slice(0, 500)
          : '';

  const bannerEnabled =
    typeof raw.announcementBannerEnabled === 'boolean'
      ? raw.announcementBannerEnabled
      : Boolean(bannerText);

  const popupEnabled = typeof raw.popupEnabled === 'boolean' ? raw.popupEnabled : false;
  const popupTitle =
    typeof raw.popupTitle === 'string' && raw.popupTitle.trim()
      ? raw.popupTitle.trim().slice(0, 120)
      : DEFAULT_REMOTE_CONFIG.popupTitle;
  const popupMessage =
    typeof raw.popupMessage === 'string' ? raw.popupMessage.trim().slice(0, 500) : '';

  const dailyLimit =
    typeof raw.dailyAiLimit === 'number' && raw.dailyAiLimit > 0
      ? Math.floor(raw.dailyAiLimit)
      : typeof raw.dailyLimit === 'number' && raw.dailyLimit > 0
        ? Math.floor(raw.dailyLimit)
        : DEFAULT_REMOTE_CONFIG.dailyAiLimit;

  const guestLimit =
    typeof raw.guestDailyAiLimit === 'number' && raw.guestDailyAiLimit > 0
      ? Math.floor(raw.guestDailyAiLimit)
      : Math.min(25, dailyLimit);

  const coinCostPerMessage =
    typeof raw.coinCostPerMessage === 'number' && raw.coinCostPerMessage >= 0
      ? Math.floor(raw.coinCostPerMessage)
      : typeof rawMoney.coinCostPerMessage === 'number' && rawMoney.coinCostPerMessage >= 0
        ? Math.floor(rawMoney.coinCostPerMessage)
        : 0;

  const premiumOnlyFeatures = Array.isArray(raw.premiumOnlyFeatures)
    ? raw.premiumOnlyFeatures.filter((x: any) => typeof x === 'string').slice(0, 20)
    : [];

  const startingCoins =
    typeof raw.startingCoins === 'number' && raw.startingCoins >= 0
      ? Math.floor(raw.startingCoins)
      : DEFAULT_REMOTE_CONFIG.startingCoins;

  let streakRewards = [...DEFAULT_REMOTE_CONFIG.streakRewards];
  if (Array.isArray(raw.streakRewards) && raw.streakRewards.length === 7) {
    const valid = raw.streakRewards.every((n: any) => typeof n === 'number' && n >= 0);
    if (valid) {
      streakRewards = raw.streakRewards.map((n: number) => Math.floor(n));
    }
  }

  let spinPrizes = [...DEFAULT_REMOTE_CONFIG.spinPrizes];
  if (Array.isArray(raw.spinPrizes) && raw.spinPrizes.length >= 4) {
    const valid = raw.spinPrizes.every((n: any) => typeof n === 'number' && n >= 0);
    if (valid) {
      spinPrizes = raw.spinPrizes.slice(0, 12).map((n: number) => Math.floor(n));
    }
  }

  let missionRewards = [...DEFAULT_REMOTE_CONFIG.missionRewards];
  if (Array.isArray(raw.missionRewards) && raw.missionRewards.length === 3) {
    const valid = raw.missionRewards.every((n: any) => typeof n === 'number' && n >= 0);
    if (valid) {
      missionRewards = raw.missionRewards.map((n: number) => Math.floor(n));
    }
  }

  const supportLink =
    typeof raw.supportLink === 'string' && raw.supportLink.trim()
      ? raw.supportLink.trim().slice(0, 300)
      : typeof raw.supportUrl === 'string' && raw.supportUrl.trim()
        ? raw.supportUrl.trim().slice(0, 300)
        : typeof rawMoney.supportLink === 'string' && rawMoney.supportLink.trim()
          ? rawMoney.supportLink.trim().slice(0, 300)
          : DEFAULT_REMOTE_CONFIG.supportLink;

  const upiId =
    typeof rawMoney.upiId === 'string' && rawMoney.upiId.trim()
      ? rawMoney.upiId.trim().slice(0, 120)
      : typeof raw.upiId === 'string' && raw.upiId.trim()
        ? raw.upiId.trim().slice(0, 120)
        : DEFAULT_REMOTE_CONFIG.upiId;

  const payeeName =
    typeof rawMoney.payeeName === 'string' && rawMoney.payeeName.trim()
      ? rawMoney.payeeName.trim().slice(0, 120)
      : typeof raw.payeeName === 'string' && raw.payeeName.trim()
        ? raw.payeeName.trim().slice(0, 120)
        : typeof rawMoney.upiName === 'string' && rawMoney.upiName.trim()
          ? rawMoney.upiName.trim().slice(0, 120)
          : typeof raw.upiName === 'string' && raw.upiName.trim()
            ? raw.upiName.trim().slice(0, 120)
            : DEFAULT_REMOTE_CONFIG.payeeName;

  const upiNote =
    typeof rawMoney.upiNote === 'string' && rawMoney.upiNote.trim()
      ? rawMoney.upiNote.trim().slice(0, 160)
      : typeof raw.upiNote === 'string' && raw.upiNote.trim()
        ? raw.upiNote.trim().slice(0, 160)
        : DEFAULT_REMOTE_CONFIG.upiNote;

  const characterOfTheDayId =
    typeof raw.characterOfTheDayId === 'string' ? raw.characterOfTheDayId.trim().slice(0, 128) : '';

  const rawFeatures = raw.features && typeof raw.features === 'object' ? raw.features : {};
  const miniGamesVal =
    typeof rawFeatures.miniGames === 'boolean'
      ? rawFeatures.miniGames
      : typeof rawFeatures.games === 'boolean'
        ? rawFeatures.games
        : typeof raw.gamesEnabled === 'boolean'
          ? raw.gamesEnabled
          : true;

  const features: RemoteFeatureSwitches = {
    chat: typeof rawFeatures.chat === 'boolean' ? rawFeatures.chat : true,
    voice: typeof rawFeatures.voice === 'boolean' ? rawFeatures.voice : true,
    voiceCall:
      typeof rawFeatures.voiceCall === 'boolean'
        ? rawFeatures.voiceCall
        : typeof raw.voiceCallEnabled === 'boolean'
          ? raw.voiceCallEnabled
          : true,
    studio:
      typeof rawFeatures.studio === 'boolean'
        ? rawFeatures.studio
        : typeof raw.studioEnabled === 'boolean'
          ? raw.studioEnabled
          : true,
    miniGames: miniGamesVal,
    games: miniGamesVal,
    spinWheel: typeof rawFeatures.spinWheel === 'boolean' ? rawFeatures.spinWheel : true,
    storyMode: typeof rawFeatures.storyMode === 'boolean' ? rawFeatures.storyMode : true,
    autoStory:
      typeof rawFeatures.autoStory === 'boolean'
        ? rawFeatures.autoStory
        : typeof raw.autoStoryEnabled === 'boolean'
          ? raw.autoStoryEnabled
          : true,
    natok: typeof rawFeatures.natok === 'boolean' ? rawFeatures.natok : true,
    imageGeneration:
      typeof rawFeatures.imageGeneration === 'boolean'
        ? rawFeatures.imageGeneration
        : typeof raw.imageGenerationEnabled === 'boolean'
          ? raw.imageGenerationEnabled
          : true,
    search: typeof rawFeatures.search === 'boolean' ? rawFeatures.search : true,
    store: typeof rawFeatures.store === 'boolean' ? rawFeatures.store : true,
  };

  let plans = DEFAULT_SUBSCRIPTION_PLANS.map((p) => ({ ...p, features: [...p.features] }));
  const rawPlansList =
    Array.isArray(rawMoney.plans) && rawMoney.plans.length > 0
      ? rawMoney.plans
      : Array.isArray(raw.plans) && raw.plans.length > 0
        ? raw.plans
        : null;

  if (rawPlansList) {
    const parsedPlans = rawPlansList
      .filter((p: any) => {
        if (!p || typeof p !== 'object') return false;
        const nameVal = p.name ?? p.planName ?? p.title;
        const priceVal = p.price ?? p.amountInr ?? p.amount;
        return typeof nameVal === 'string' && typeof Number(priceVal) === 'number' && Number(priceVal) > 0;
      })
      .map((p: any, idx: number) => {
        const days =
          typeof p.durationDays === 'number' && p.durationDays >= 1
            ? Math.floor(p.durationDays)
            : typeof p.days === 'number' && p.days >= 1
              ? Math.floor(p.days)
              : 30;
        const rawId = p.id ?? p.planId ?? `plan_${idx + 1}`;
        const rawName = p.name ?? p.planName ?? p.title ?? 'Kahani Plus';
        const rawPrice = p.price ?? p.amountInr ?? p.amount ?? 99;
        return {
          id: String(rawId).slice(0, 64),
          name: String(rawName).slice(0, 80),
          price: Math.max(1, Math.floor(Number(rawPrice))),
          durationDays: days,
          durationLabel:
            typeof p.durationLabel === 'string' && p.durationLabel.trim()
              ? p.durationLabel
              : `${days} Days`,
          features: Array.isArray(p.features) ? p.features.map(String) : ['Unlimited daily AI replies'],
          badge: typeof p.badge === 'string' ? p.badge : undefined,
        };
      });
    if (parsedPlans.length > 0) {
      plans = parsedPlans;
    }
  }

  const rawUpdate = raw.update && typeof raw.update === 'object' ? raw.update : {};
  const update: RemoteUpdateNoticeConfig = {
    enabled: typeof rawUpdate.enabled === 'boolean' ? rawUpdate.enabled : false,
    messageId:
      typeof rawUpdate.messageId === 'string'
        ? stripControlChars(rawUpdate.messageId).trim().slice(0, 120)
        : '',
    title:
      typeof rawUpdate.title === 'string'
        ? stripControlChars(rawUpdate.title).trim().slice(0, 140)
        : '',
    message:
      typeof rawUpdate.message === 'string'
        ? stripControlChars(rawUpdate.message).trim().slice(0, 500)
        : '',
    buttonText:
      typeof rawUpdate.buttonText === 'string' && rawUpdate.buttonText.trim()
        ? stripControlChars(rawUpdate.buttonText).trim().slice(0, 60)
        : 'Update',
    url:
      typeof rawUpdate.url === 'string'
        ? stripControlChars(rawUpdate.url).trim().slice(0, 500)
        : '',
  };

  return {
    subscriptionMode: subMode,
    maintenanceMode: maintMode,
    maintenanceMessage: maintMsg,
    minAppVersion,
    minAppVersionMessage,
    geminiModel,
    announcementBannerEnabled: bannerEnabled,
    announcementBanner: bannerText,
    popupEnabled,
    popupTitle,
    popupMessage,
    dailyAiLimit: dailyLimit,
    guestDailyAiLimit: guestLimit,
    coinCostPerMessage,
    premiumOnlyFeatures,
    startingCoins,
    streakRewards,
    spinPrizes,
    missionRewards,
    supportLink,
    upiId,
    payeeName,
    upiName: payeeName,
    upiNote,
    characterOfTheDayId,
    plans,
    money: {
      upiId,
      payeeName,
      plans: plans.map((p) => ({ ...p, features: [...p.features] })),
    },
    features,
    update,
  };
}

// ==========================================
// 3. PAYMENTS ("payments/{utr}")
// ==========================================

export interface PaymentRecord {
  id: string;
  uid: string;
  userId: string;
  planId: string;
  planName: string;
  amountInr: number;
  amount?: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  utr: string;
  paymentCode: string;
  payerName?: string;
  rejectNote?: string;
  rejectionReason?: string;
}

export interface FirestorePaymentCreatePayload {
  uid: string;
  userId: string;
  planId: string;
  planName: string;
  amountInr: number;
  status: 'pending';
  createdAt: any;
  utr: string;
  paymentCode: string;
  payerName?: string;
}

export const MAX_PENDING_PAYMENTS = 3;
export const PAYMENT_COOLDOWN_MS = 60_000;
const PAYMENT_CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Validates that a UTR reference number is exactly 12 digits.
 */
export function isValidUtrNumber(utr: string): boolean {
  return /^[0-9]{12}$/.test((utr || '').trim());
}

/**
 * Validates that a payment code is 8 uppercase letters/digits (`[A-Z0-9]{8}`).
 */
export function isValidPaymentCode(code: string): boolean {
  return /^[A-Z0-9]{8}$/.test((code || '').trim());
}

/**
 * Generates a random 8-character code made only of capital letters and digits (e.g. 7KQ2MX9D).
 */
export function generatePaymentCode(): string {
  let result = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const randomBytes = new Uint32Array(8);
    crypto.getRandomValues(randomBytes);
    for (let i = 0; i < 8; i++) {
      result += PAYMENT_CODE_CHARS[randomBytes[i] % PAYMENT_CODE_CHARS.length];
    }
    return result;
  }
  for (let i = 0; i < 8; i++) {
    result += PAYMENT_CODE_CHARS[Math.floor(Math.random() * PAYMENT_CODE_CHARS.length)];
  }
  return result;
}

/**
 * Detects whether the user is on a phone/mobile device for opening `upi://pay` directly.
 */
export function isMobilePhoneDevice(userAgent?: string): boolean {
  const ua =
    userAgent !== undefined
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent || ''
        : '';
  return /Android|iPhone|iPad|iPod|Mobi|Mobile/i.test(ua);
}

/**
 * Returns the mandatory UPI safety warning text in the user's language,
 * along with the canonical English text.
 */
export const CANONICAL_UPI_SAFETY_TEXT =
  'Never share your UPI PIN, OTP, card details or screen with anyone. This app will never ask for them. Only pay to the UPI ID shown here. We do not ask you to send money to any other number.';

export function getUpiSafetyText(language?: AppLanguage | string): string {
  switch (language) {
    case 'Bengali':
      return 'আপনার UPI PIN, OTP, কার্ডের তথ্য বা স্ক্রিন কখনো কারো সাথে শেয়ার করবেন না। এই অ্যাপ কখনোই এগুলো চাইবে না। শুধুমাত্র এখানে দেখানো UPI ID-তেই পেমেন্ট করুন। অন্য কোনো নম্বরে আমরা টাকা পাঠাতে বলি না।';
    case 'Banglish':
      return 'Tomar UPI PIN, OTP, card details ba screen kokhono karo sathe share korbe na. Ei app kokhono egulo chaibe na. Shudhu ekhane dekhano UPI ID-tei pay koro. Amra onno kono number-e taka pathate boli na.';
    case 'Hindi':
      return 'अपना UPI PIN, OTP, कार्ड विवरण या स्क्रीन कभी किसी के साथ साझा न करें। यह ऐप कभी भी इन्हें नहीं मांगेगा। केवल यहाँ दिखाई गई UPI ID पर ही भुगतान करें। हम किसी अन्य नंबर पर पैसे भेजने के लिए नहीं कहते हैं।';
    case 'Hinglish':
      return 'Apna UPI PIN, OTP, card details ya screen kabhi kisi ke saath share mat karo. Yeh app kabhi yeh sab nahi maangega. Sirf yahan dikhaye gaye UPI ID par hi pay karo. Hum kisi aur number par paise bhejne ko nahi kehte.';
    case 'English':
    default:
      return CANONICAL_UPI_SAFETY_TEXT;
  }
}

/**
 * Builds the UPI deep link:
 * `upi://pay?pa={upiId}&pn={payeeName}&am={price}&cu=INR&tn={code}` (all values URL-encoded)
 * so the 8-character code appears as the payment note.
 */
export function buildUpiIntentUri(params: {
  upiId: string;
  payeeName?: string;
  upiName?: string;
  price?: number;
  amount?: number;
  code?: string;
  paymentCode?: string;
  planName?: string;
  upiNote?: string;
}): string {
  const pa = encodeURIComponent((params.upiId || '').trim());
  const rawPayee = (params.payeeName ?? params.upiName ?? 'Kahani AI').trim() || 'Kahani AI';
  const pn = encodeURIComponent(rawPayee);
  const rawPrice = params.price ?? params.amount ?? 99;
  const am = encodeURIComponent(String(Math.max(1, Math.floor(Number(rawPrice)))));
  const rawCode = (params.code ?? params.paymentCode ?? '').trim();
  const tn = encodeURIComponent(rawCode);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

/**
 * Builds the exact Firestore payment document for `payments/{utr}` containing ONLY:
 * uid, userId, planId, planName, amountInr, status ("pending"), createdAt, utr, paymentCode,
 * and payerName (only if the user typed one).
 */
export function buildPaymentCreatePayload(params: {
  uid?: string;
  userId: string;
  planId: string;
  planName: string;
  amountInr?: number;
  amount?: number;
  utr: string;
  paymentCode: string;
  payerName?: string;
  timestampValue: any;
}): FirestorePaymentCreatePayload {
  const cleanUtr = (params.utr || '').trim();
  if (!isValidUtrNumber(cleanUtr)) {
    throw new Error('Please enter a valid 12-digit UTR number (digits only).');
  }
  const cleanCode = (params.paymentCode || '').trim().toUpperCase();
  if (!isValidPaymentCode(cleanCode)) {
    throw new Error('Invalid 8-character payment code.');
  }
  const resolvedUid = (params.uid || params.userId || '').trim().slice(0, 128);
  if (!resolvedUid) {
    throw new Error('Sign in with Google to continue');
  }
  const rawPrice = params.amountInr ?? params.amount;
  const cleanAmountInr = Math.max(1, Math.min(100000, Math.floor(Number(rawPrice) || 99)));
  const cleanPlanId =
    (params.planId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'plan_1';
  const cleanPlanName = (params.planName || '').trim().slice(0, 80) || 'Kahani Plus';

  const payload: FirestorePaymentCreatePayload = {
    uid: resolvedUid,
    userId: resolvedUid,
    planId: cleanPlanId,
    planName: cleanPlanName,
    amountInr: cleanAmountInr,
    status: 'pending',
    createdAt: params.timestampValue,
    utr: cleanUtr,
    paymentCode: cleanCode,
  };

  const trimmedPayerName = (params.payerName || '').trim();
  if (trimmedPayerName.length > 60) {
    throw new Error('Name shown in your UPI app must be 60 characters or less.');
  }
  if (trimmedPayerName.length > 0) {
    payload.payerName = trimmedPayerName;
  }

  return payload;
}

/**
 * Checks whether the user is allowed to submit a new payment right now:
 * - At most 3 pending payments at the same time
 * - At least 60 seconds between two submissions
 */
export function checkPaymentSubmissionLimits(params: {
  payments: Pick<PaymentRecord, 'status' | 'createdAt'>[];
  lastLocalSubmitMs?: number;
  nowMs?: number;
}): {
  allowed: boolean;
  reason: 'max_pending' | 'cooldown' | null;
  pendingCount: number;
  cooldownRemainingSeconds: number;
  message: string | null;
} {
  const now = params.nowMs ?? Date.now();
  const list = params.payments || [];
  const pendingCount = list.filter(
    (p) => String(p.status || '').toLowerCase() === 'pending'
  ).length;

  if (pendingCount >= MAX_PENDING_PAYMENTS) {
    return {
      allowed: false,
      reason: 'max_pending',
      pendingCount,
      cooldownRemainingSeconds: 0,
      message: 'You can have at most 3 pending payments at the same time.',
    };
  }

  let latestCreatedMs = params.lastLocalSubmitMs || 0;
  for (const p of list) {
    const ms = toMillisSafe(p.createdAt);
    if (ms > latestCreatedMs) {
      latestCreatedMs = ms;
    }
  }

  if (latestCreatedMs > 0 && now - latestCreatedMs < PAYMENT_COOLDOWN_MS) {
    const remainingSeconds = Math.max(
      1,
      Math.ceil((PAYMENT_COOLDOWN_MS - (now - latestCreatedMs)) / 1000)
    );
    return {
      allowed: false,
      reason: 'cooldown',
      pendingCount,
      cooldownRemainingSeconds: remainingSeconds,
      message: `Please wait ${remainingSeconds}s before submitting another payment.`,
    };
  }

  return {
    allowed: true,
    reason: null,
    pendingCount,
    cooldownRemainingSeconds: 0,
    message: null,
  };
}

// ==========================================
// 4. COMMUNITY CHARACTERS ("characters/{characterId}")
// ==========================================

export interface FirestoreCharacterRecord {
  id: string;
  creatorUid: string;
  creatorName: string;
  name: string;
  displayName?: string;
  fullName?: string;
  roleLabel?: string;
  title: string;
  avatar: string;
  description: string;
  openingLine: string;
  personality: string;
  genre: string;
  language: AppLanguage;
  isNatok: boolean;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string;
  hidden: boolean;
  isFeatured: boolean;
  isTop50: boolean;
  isBengaliTab: boolean;
  isCharacterOfTheDay: boolean;
  createdAt: any;
  updatedAt: any;
}

export function buildCharacterCreatePayload(params: {
  char: Character;
  creatorUid: string;
  creatorName: string;
  timestampValue: any;
}): FirestoreCharacterRecord {
  const cleanId = params.char.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `char_${Date.now()}`;
  const cleanLang = sanitizeLanguageForFirestore(params.char.language);
  const isBengali = cleanLang === 'Bengali' || cleanLang === 'Banglish';
  const resolved = resolveCharacterNames(params.char);
  const finalFullName = sanitizeName(resolved.fullName || 'Unnamed') || 'Unnamed';
  const finalDisplayName = sanitizeName(resolved.displayName || 'Friend') || 'Friend';
  const finalRoleLabel = sanitizeName(resolved.roleLabel || params.char.role || 'Companion') || 'Companion';

  return {
    id: cleanId,
    creatorUid: params.creatorUid.trim().slice(0, 128),
    creatorName: sanitizeName(params.creatorName || 'Creator') || 'Creator',
    name: finalFullName,
    displayName: finalDisplayName,
    fullName: finalFullName,
    roleLabel: finalRoleLabel,
    title: sanitizeTagline(params.char.tagline || finalRoleLabel || 'Companion') || 'Companion',
    avatar: sanitizeAvatarForFirestore(params.char.avatarUrl || params.char.avatar || params.char.avatarEmoji),
    description: sanitizeBio(params.char.backstory || params.char.tagline || params.char.personality || 'Interactive story character') || 'Interactive story character',
    openingLine: sanitizeBio(params.char.greeting || 'Hello!') || 'Hello!',
    personality: sanitizeBio(params.char.personality || 'Warm and expressive') || 'Warm and expressive',
    genre: stripControlChars(params.char.genre || 'Friendship').trim().slice(0, 40) || 'Friendship',
    language: cleanLang,
    isNatok: Boolean(params.char.isNatok),
    status: 'pending',
    rejectionReason: '',
    hidden: false,
    isFeatured: false,
    isTop50: false,
    isBengaliTab: isBengali,
    isCharacterOfTheDay: false,
    createdAt: params.timestampValue,
    updatedAt: params.timestampValue,
  };
}

export function firestoreRecordToCharacter(rec: FirestoreCharacterRecord): Character {
  const emojiVal = rec.avatar && !rec.avatar.startsWith('http') ? stripControlChars(rec.avatar).slice(0, 16) : '🎭';
  const resolved = resolveCharacterNames({
    name: sanitizeName(rec.name),
    displayName: sanitizeName(rec.displayName),
    fullName: sanitizeName(rec.fullName),
    roleLabel: sanitizeName(rec.roleLabel),
    role: sanitizeTagline(rec.title),
    isNatok: rec.isNatok,
  });
  const roleLabel = sanitizeName(resolved.roleLabel || rec.title) || 'Companion';
  const safeAvatarUrl = rec.avatar && isSafeImageSource(rec.avatar) ? rec.avatar : undefined;
  return {
    id: rec.id,
    name: sanitizeName(resolved.fullName) || 'Character',
    displayName: sanitizeName(resolved.displayName) || 'Friend',
    fullName: sanitizeName(resolved.fullName) || 'Character',
    roleLabel,
    tagline: sanitizeTagline(rec.title),
    avatarEmoji: emojiVal,
    avatar: emojiVal,
    avatarUrl: safeAvatarUrl,
    personality: sanitizeBio(rec.personality),
    backstory: sanitizeBio(rec.description),
    role: roleLabel,
    speakingStyle: 'Natural and expressive',
    greeting: sanitizeBio(rec.openingLine),
    genre: (stripControlChars(rec.genre).slice(0, 40) as any) || 'Friendship',
    language: rec.language,
    tags: [
      stripControlChars(rec.genre).slice(0, 40),
      rec.language,
      ...(rec.isFeatured ? ['Featured'] : []),
      ...(rec.isTop50 ? ['Top 50'] : []),
      ...(rec.isBengaliTab ? ['Bengali'] : []),
    ],
    accentColor: '#E5173F',
    isCustom: true,
    isNatok: rec.isNatok,
    creatorName: sanitizeName(rec.creatorName),
  };
}

// ==========================================
// 5. REPORTS ("reports/{reportId}")
// ==========================================

export interface FirestoreReportRecord {
  id: string;
  reporterUid: string;
  reporterName: string;
  targetType: 'character' | 'message';
  characterId: string;
  characterName: string;
  messageText: string;
  reason: string;
  details: string;
  status: 'pending' | 'resolved';
  createdAt: any;
}

// ==========================================
// 6. FIREBASE AUTH HELPERS
// ==========================================

/**
 * Extracts the canonical Firebase Auth error code (e.g. "auth/unauthorized-domain")
 * from an error object or error message string.
 */
export function extractFirebaseAuthErrorCode(error: unknown): string {
  if (error && typeof error === 'object') {
    const codeProp = (error as { code?: unknown }).code;
    if (typeof codeProp === 'string' && codeProp.trim()) {
      return codeProp.trim();
    }
  }
  const raw = error instanceof Error ? error.message : String(error || '');
  const match = raw.match(/\b(auth\/[a-z0-9-]+)\b/i);
  if (match && match[1]) {
    return match[1].toLowerCase();
  }
  return 'auth/unknown-error';
}

/**
 * Determines whether a failed `signInWithPopup` attempt was caused by a popup or iframe
 * restriction and should fall back to `signInWithRedirect`.
 */
export function shouldFallbackToRedirect(error: unknown): boolean {
  const code = extractFirebaseAuthErrorCode(error);
  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return true;
  }
  const raw = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    raw.includes('popup-blocked') ||
    raw.includes('operation-not-supported-in-this-environment') ||
    raw.includes('unable to establish a connection with the popup') ||
    raw.includes('cross-origin-opener-policy') ||
    raw.includes('iframe')
  );
}

/**
 * Robust Google sign-in:
 * 1. Tries `signInWithPopup` first (with one quick retry if a transient `auth/network-request-failed`
 *    occurs while the browser is online during Firebase's hidden auth-iframe ping).
 * 2. If it fails with a popup or iframe restriction, falls back to `signInWithRedirect`.
 */
export async function signInWithGooglePopup(): Promise<FirebaseUser | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const attemptPopupSignIn = async () => {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  };

  try {
    return await attemptPopupSignIn();
  } catch (firstError) {
    const firstCode = extractFirebaseAuthErrorCode(firstError);
    const isBrowserOnline = typeof navigator === 'undefined' || navigator.onLine !== false;

    if (firstCode === 'auth/network-request-failed' && isBrowserOnline) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      try {
        return await attemptPopupSignIn();
      } catch (retryError) {
        if (shouldFallbackToRedirect(retryError)) {
          try {
            await signInWithRedirect(auth, provider);
            return null;
          } catch {
            throw retryError;
          }
        }
        throw retryError;
      }
    }

    if (shouldFallbackToRedirect(firstError)) {
      try {
        await signInWithRedirect(auth, provider);
        return null;
      } catch {
        throw firstError;
      }
    }
    throw firstError;
  }
}

/**
 * Handles any pending `signInWithRedirect` result when the page loads.
 */
export async function consumeGoogleRedirectResult(): Promise<{
  user: FirebaseUser | null;
  error: unknown | null;
}> {
  try {
    const result = await getRedirectResult(auth);
    return {
      user: result?.user ?? null,
      error: null,
    };
  } catch (error) {
    return {
      user: null,
      error,
    };
  }
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged, type FirebaseUser, Timestamp };

/**
 * Creates or updates `users/{uid}` in Firestore upon sign-in without ever overwriting
 * `banned` or `premiumUntil` on an existing document.
 */
export async function ensureUserRecordInFirestore(
  user: FirebaseUser,
  localProfile: UserProfile,
  coins: number = localProfile.coins ?? 500,
  streak: number = localProfile.streak ?? 1
): Promise<FirestoreUserRecord | null> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    const createPayload = buildUserCreatePayload({
      name:
        localProfile.name && localProfile.name !== 'Friend'
          ? localProfile.name
          : user.displayName || 'Friend',
      email: user.email || 'user@example.com',
      avatar:
        localProfile.avatar && !localProfile.avatar.startsWith('data:')
          ? localProfile.avatar
          : user.photoURL || '🌟',
      coins,
      streak,
      language: localProfile.preferredLanguage,
      gender: localProfile.gender,
      timestampValue: serverTimestamp(),
    });

    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return createPayload;
  } else {
    const existingData = snap.data() as FirestoreUserRecord;
    if (existingData.banned === true) {
      return existingData;
    }

    const updatePayload = buildUserUpdatePayload({
      name:
        localProfile.name && localProfile.name !== 'Friend'
          ? localProfile.name
          : existingData.name || user.displayName || 'Friend',
      avatar:
        localProfile.avatar && !localProfile.avatar.startsWith('data:')
          ? localProfile.avatar
          : existingData.avatar || user.photoURL || '🌟',
      coins: Math.max(coins, Number(existingData.coins) || 0),
      streak: Math.max(streak, Number(existingData.streak) || 0),
      language: existingData.language || localProfile.preferredLanguage,
      gender:
        localProfile.gender && localProfile.gender !== 'unspecified'
          ? localProfile.gender
          : existingData.gender || 'unspecified',
      timestampValue: serverTimestamp(),
    });

    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
    return {
      ...existingData,
      ...updatePayload,
    };
  }
}

/**
 * Updates allowed fields on `users/{uid}` in Firestore. Never touches `banned` or `premiumUntil`.
 */
export async function syncUserRecordToFirestore(
  uid: string,
  updates: {
    name?: string;
    avatar?: string;
    coins?: number;
    streak?: number;
    language?: string;
    gender?: string;
  }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const payload = buildUserUpdatePayload({
    ...updates,
    timestampValue: serverTimestamp(),
  });

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

/**
 * Listens in real time to `users/{uid}` so changes to `banned`, `premiumUntil`, or `coins` take effect immediately.
 */
export function subscribeToUserRecord(
  uid: string,
  onRecord: (record: FirestoreUserRecord | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      if (snap.exists()) {
        onRecord({ uid: snap.id, ...(snap.data() as FirestoreUserRecord) });
      } else {
        onRecord(null);
      }
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch {
        // Caught after structured logging so UI does not crash
      }
    }
  );
}

/**
 * Listens in real time to `config/app`.
 * If missing or unreadable, applies safe defaults (`DEFAULT_REMOTE_CONFIG`).
 */
export function subscribeToRemoteAppConfig(
  onConfig: (config: RemoteAppConfig) => void
): Unsubscribe {
  const configRef = doc(db, 'config', 'app');
  return onSnapshot(
    configRef,
    (snap) => {
      if (snap.exists()) {
        onConfig(normalizeRemoteAppConfig(snap.data()));
      } else {
        onConfig(normalizeRemoteAppConfig(null));
      }
    },
    () => {
      onConfig(normalizeRemoteAppConfig(null));
    }
  );
}

const LAST_PAYMENT_SUBMIT_STORAGE_KEY = 'kahani_last_payment_submit_ms';
let inMemoryLastPaymentSubmitMs = 0;

export function getLastPaymentSubmitTimestamp(): number {
  let stored = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      stored = Number(localStorage.getItem(LAST_PAYMENT_SUBMIT_STORAGE_KEY)) || 0;
    }
  } catch {
    stored = 0;
  }
  return Math.max(inMemoryLastPaymentSubmitMs, stored);
}

export function recordPaymentSubmitTimestamp(ms: number = Date.now()): void {
  inMemoryLastPaymentSubmitMs = ms;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LAST_PAYMENT_SUBMIT_STORAGE_KEY, String(ms));
    }
  } catch {
    // Ignore storage write errors
  }
}

/**
 * Submits a manual UPI payment with a 12-digit UTR to `payments/{utr}`.
 * Enforces:
 * - Signed-in Google users only (not guests)
 * - Max 3 pending payments at the same time & 60s cooldown between submissions
 * - Exact document shape: uid, userId, planId, planName, amountInr, status ("pending"), createdAt, utr, paymentCode, payerName (optional)
 * - Duplicate UTR shows "This UTR was already submitted" and reveals nothing else
 * - Denied write shows "We could not save this. Try again later or contact support."
 */
export async function submitUtrPaymentToFirestore(params: {
  user: FirebaseUser | null;
  planId: string;
  planName: string;
  amountInr?: number;
  amount?: number;
  utr: string;
  paymentCode: string;
  payerName?: string;
  existingPayments?: Pick<PaymentRecord, 'id' | 'utr' | 'status' | 'createdAt'>[];
  paymentsBlocked?: boolean;
}): Promise<string> {
  if (!params.user || params.user.isAnonymous) {
    throw new Error('Sign in with Google to continue');
  }

  if (params.paymentsBlocked === true) {
    throw new Error('We could not save this. Try again later or contact support.');
  }

  const cleanUtr = (params.utr || '').trim();
  if (!isValidUtrNumber(cleanUtr)) {
    throw new Error('Please enter a valid 12-digit UTR number (digits only).');
  }

  // Check if this UTR already exists in user's loaded payments
  if ((params.existingPayments || []).some((p) => p.utr === cleanUtr || p.id === cleanUtr)) {
    throw new Error('This UTR was already submitted');
  }

  // Abuse limits: max 3 pending payments and 60s cooldown
  const limitCheck = checkPaymentSubmissionLimits({
    payments: params.existingPayments || [],
    lastLocalSubmitMs: getLastPaymentSubmitTimestamp(),
  });
  if (!limitCheck.allowed && limitCheck.message) {
    throw new Error(limitCheck.message);
  }

  // Document ID is the 12-digit UTR itself
  const paymentRef = doc(db, 'payments', cleanUtr);

  // Check if this UTR already exists in Firestore without revealing any document details
  try {
    const existingSnap = await getDoc(paymentRef);
    if (existingSnap.exists()) {
      throw new Error('This UTR was already submitted');
    }
  } catch (err: any) {
    if (err instanceof Error && err.message === 'This UTR was already submitted') {
      throw err;
    }
    const msg = String(err?.message || err?.code || '').toLowerCase();
    if (msg.includes('permission-denied') || msg.includes('insufficient permissions')) {
      throw new Error('This UTR was already submitted');
    }
  }

  const payload = buildPaymentCreatePayload({
    uid: params.user.uid,
    userId: params.user.uid,
    planId: params.planId,
    planName: params.planName,
    amountInr: params.amountInr ?? params.amount,
    utr: cleanUtr,
    paymentCode: params.paymentCode,
    payerName: params.payerName,
    timestampValue: serverTimestamp(),
  });

  try {
    await setDoc(paymentRef, payload);
    recordPaymentSubmitTimestamp(Date.now());
    return cleanUtr;
  } catch {
    throw new Error('We could not save this. Try again later or contact support.');
  }
}

/**
 * Listens in real time to the current user's own payment records (`where('userId', '==', uid)`).
 */
export function subscribeToUserPayments(
  uid: string,
  onPayments: (payments: PaymentRecord[]) => void
): Unsubscribe {
  const paymentsQuery = query(collection(db, 'payments'), where('userId', '==', uid));
  return onSnapshot(
    paymentsQuery,
    (snap) => {
      const list: PaymentRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PaymentRecord, 'id'>),
      }));
      list.sort((a, b) => toMillisSafe(b.createdAt) - toMillisSafe(a.createdAt));
      onPayments(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'payments');
      } catch {
        onPayments([]);
      }
    }
  );
}

/**
 * Submits a user-created character or natok to Firestore `characters/{charId}` with `status: 'pending'`.
 */
export async function submitCharacterToFirestore(
  char: Character,
  user: FirebaseUser,
  creatorName: string
): Promise<void> {
  const payload = buildCharacterCreatePayload({
    char,
    creatorUid: user.uid,
    creatorName,
    timestampValue: serverTimestamp(),
  });
  const charPath = `characters/${payload.id}`;
  try {
    await setDoc(doc(db, 'characters', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, charPath);
  }
}

/**
 * Subscribes to approved, non-hidden community characters in Firestore `characters`.
 */
export function subscribeToApprovedCharacters(
  onCharacters: (records: FirestoreCharacterRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'characters'),
    where('status', '==', 'approved'),
    where('hidden', '==', false)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as FirestoreCharacterRecord);
      list.sort((a, b) => toMillisSafe(b.createdAt) - toMillisSafe(a.createdAt));
      onCharacters(list);
    },
    () => {
      onCharacters([]);
    }
  );
}

/**
 * Submits a safety report from a signed-in user to Firestore `reports/{reportId}`.
 */
export async function submitReportToFirestore(params: {
  user: FirebaseUser;
  reporterName: string;
  targetType: 'character' | 'message';
  characterId: string;
  characterName: string;
  messageText?: string;
  reason: string;
  details?: string;
}): Promise<void> {
  const reportId = `rep_${params.user.uid.slice(0, 8)}_${Date.now()}`;
  const reportPath = `reports/${reportId}`;
  const cleanCharId = params.characterId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'unknown_char';

  const payload = {
    reporterUid: params.user.uid,
    reporterName: sanitizeName(params.reporterName || params.user.displayName || 'User') || 'User',
    targetType: params.targetType,
    characterId: cleanCharId,
    characterName: sanitizeName(params.characterName || cleanCharId) || cleanCharId,
    messageText: sanitizeChatMessage(params.messageText || '').slice(0, 1000),
    reason: sanitizeReportReason(params.reason || 'Safety concern').slice(0, 120) || 'Safety concern',
    details: sanitizeReportReason(params.details || ''),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reports', reportId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reportPath);
  }
}

/**
 * Deletes the currently signed-in user's own Firestore record `users/{uid}` when they click "Delete all my data".
 */
export async function deleteOwnUserRecordFromFirestore(uid: string): Promise<void> {
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) return;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch {
    // Best-effort deletion of user record before signing out
  }
}
