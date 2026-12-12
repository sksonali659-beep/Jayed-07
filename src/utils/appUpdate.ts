import { AppLanguage } from '../types';
import { APP_VERSION, APP_BUILD_NUMBER, APP_VERSION_LABEL, SW_CACHE_PREFIX } from '../version';

export { APP_VERSION, APP_BUILD_NUMBER, APP_VERSION_LABEL, SW_CACHE_PREFIX };

export const SW_UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

export interface RemoteUpdateNoticeConfig {
  enabled: boolean;
  messageId: string;
  title: string;
  message: string;
  buttonText: string;
  url: string;
}

export const DEFAULT_REMOTE_UPDATE_NOTICE: RemoteUpdateNoticeConfig = {
  enabled: false,
  messageId: '',
  title: '',
  message: '',
  buttonText: '',
  url: '',
};

export interface UpdateToastCopy {
  message: string;
  buttonText: string;
}

/**
 * Requirement 2: Non-blocking bottom update toast copy in the user's language.
 */
export function getUpdateToastCopy(language?: AppLanguage | string | null): UpdateToastCopy {
  switch (language) {
    case 'Bengali':
      return {
        message: 'নতুন ভার্সন তৈরি আছে। রিফ্রেশ করতে ট্যাপ করো',
        buttonText: 'রিফ্রেশ',
      };
    case 'Banglish':
      return {
        message: 'Notun version ready ache. Refresh korte tap koro',
        buttonText: 'Refresh',
      };
    case 'Hindi':
      return {
        message: 'नया वर्ज़न तैयार है। रिफ्रेश करने के लिए टैप करें',
        buttonText: 'रिफ्रेश',
      };
    case 'English':
      return {
        message: 'New version is ready. Tap to refresh',
        buttonText: 'Refresh',
      };
    case 'Hinglish':
    default:
      return {
        message: 'Naya version ready hai. Refresh karne ke liye tap karo',
        buttonText: 'Refresh',
      };
  }
}

/**
 * Requirement 4: Validates that the config update URL is a valid https:// address.
 * If not, the action button on the update card must be hidden.
 */
export function isValidHttpsUpdateUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.toLowerCase().startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

const DISMISSED_UPDATE_NOTICES_KEY_PREFIX = 'kahani_dismissed_update_notices_';

function getDismissedStorageKey(userKey?: string | null): string {
  const cleanUser = (userKey || 'guest').trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'guest';
  return `${DISMISSED_UPDATE_NOTICES_KEY_PREFIX}${cleanUser}`;
}

export function getDismissedUpdateMessageIds(userKey?: string | null): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(getDismissedStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function isUpdateNoticeDismissed(messageId: string, userKey?: string | null): boolean {
  const cleanId = (messageId || '').trim();
  if (!cleanId) return false;
  const userList = getDismissedUpdateMessageIds(userKey);
  if (userList.includes(cleanId)) return true;
  if (userKey && userKey !== 'guest') {
    const guestList = getDismissedUpdateMessageIds('guest');
    if (guestList.includes(cleanId)) return true;
  }
  return false;
}

export function dismissUpdateNoticeMessageId(messageId: string, userKey?: string | null): void {
  const cleanId = (messageId || '').trim();
  if (!cleanId) return;
  try {
    if (typeof localStorage === 'undefined') return;
    const key = getDismissedStorageKey(userKey);
    const existing = getDismissedUpdateMessageIds(userKey);
    if (!existing.includes(cleanId)) {
      const updated = [...existing.slice(-49), cleanId];
      localStorage.setItem(key, JSON.stringify(updated));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Determines whether the config/app `update` card should be shown on Home.
 */
export function shouldShowConfigUpdateNotice(
  update: RemoteUpdateNoticeConfig | null | undefined,
  userKey?: string | null
): boolean {
  if (!update || update.enabled !== true) return false;
  const hasContent = Boolean((update.title || '').trim() || (update.message || '').trim());
  if (!hasContent) return false;
  const effectiveId = (update.messageId || '').trim() || (update.title || '').trim();
  if (!effectiveId) return false;
  return !isUpdateNoticeDismissed(effectiveId, userKey);
}

/**
 * Requirement 1 & 2:
 * Checks for a new Service Worker version on every app start and every 30 minutes while the app stays open.
 * Never reloads automatically; instead notifies `onUpdateReady` so the user can tap the bottom toast when ready.
 */
export function startServiceWorkerUpdateLoop(
  onUpdateReady: (activateAndReload: () => void) => void
): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  let isDisposed = false;
  let reloading = false;
  let activeRegistration: ServiceWorkerRegistration | null = null;

  const triggerActivateAndReload = () => {
    const waitingWorker = activeRegistration?.waiting;
    if (waitingWorker) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          if (!reloading) {
            reloading = true;
            window.location.reload();
          }
        },
        { once: true }
      );
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => {
        if (!reloading) {
          reloading = true;
          window.location.reload();
        }
      }, 600);
    } else {
      window.location.reload();
    }
  };

  const notifyIfWaiting = (reg: ServiceWorkerRegistration) => {
    if (isDisposed) return;
    if (reg.waiting) {
      onUpdateReady(triggerActivateAndReload);
    }
  };

  const watchInstallingWorker = (reg: ServiceWorkerRegistration, worker: ServiceWorker | null) => {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (isDisposed) return;
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        notifyIfWaiting(reg);
      }
    });
  };

  const checkForUpdate = async () => {
    try {
      let reg = activeRegistration || (await navigator.serviceWorker.getRegistration('/'));
      if (!reg && (import.meta as any).env?.PROD) {
        reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      }
      if (!reg || isDisposed) return;
      activeRegistration = reg;

      notifyIfWaiting(reg);
      if (reg.installing) {
        watchInstallingWorker(reg, reg.installing);
      }
      reg.onupdatefound = () => {
        watchInstallingWorker(reg, reg.installing);
      };

      await reg.update().catch(() => {});
      notifyIfWaiting(reg);
    } catch {
      // Service worker registration or update check failed silently
    }
  };

  // 1. Check on app start
  checkForUpdate();

  // 2. Check every 30 minutes while the app stays open
  const intervalId = window.setInterval(() => {
    checkForUpdate();
  }, SW_UPDATE_CHECK_INTERVAL_MS);

  // Allow deterministic testing via custom event
  const handleManualUpdateEvent = () => {
    if (!isDisposed) {
      onUpdateReady(triggerActivateAndReload);
    }
  };
  window.addEventListener('kahani-sw-update-ready', handleManualUpdateEvent);

  return () => {
    isDisposed = true;
    window.clearInterval(intervalId);
    window.removeEventListener('kahani-sw-update-ready', handleManualUpdateEvent);
  };
}
