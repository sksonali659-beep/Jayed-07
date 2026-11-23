import { TabType } from '../components/BottomNavBar';

export type PublicPageType = 'privacy' | 'terms' | 'support';

/**
 * Resolves whether the current pathname or hash corresponds to one of the three
 * public pages (/privacy, /terms, /support) that open without login.
 */
export function resolvePublicPageFromPath(
  pathname: string = '/',
  hash: string = ''
): PublicPageType | null {
  const cleanPath = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (cleanPath === '/privacy') return 'privacy';
  if (cleanPath === '/terms') return 'terms';
  if (cleanPath === '/support') return 'support';

  const cleanHash = (hash || '').trim().toLowerCase().replace(/^#\/?/, '').replace(/\/+$/, '');
  if (cleanHash === 'privacy') return 'privacy';
  if (cleanHash === 'terms') return 'terms';
  if (cleanHash === 'support') return 'support';

  return null;
}

/**
 * Returns true if the current pathname + hash is a known app route
 * (root '/', '/index.html', or one of the public pages '/privacy', '/terms', '/support').
 */
export function isKnownAppRoute(pathname: string = '/', hash: string = ''): boolean {
  if (resolvePublicPageFromPath(pathname, hash) !== null) {
    return true;
  }
  const cleanPath = (pathname || '/').trim() || '/';
  const cleanHash = (hash || '').trim();
  if (cleanHash && cleanHash !== '#' && cleanHash !== '#/') {
    return false;
  }
  return cleanPath === '/' || cleanPath === '/index.html';
}

/**
 * Extracts a clean support email address and mailto/http href from config/app `supportLink`.
 */
export function extractSupportContactFromConfig(supportLink?: string | null): {
  email: string;
  href: string;
} {
  const raw = (supportLink || '').trim() || 'mailto:support@kahaniai.app';
  const email = raw.replace(/^mailto:/i, '').split('?')[0].trim() || 'support@kahaniai.app';
  const href =
    raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('mailto:')
      ? raw
      : `mailto:${email}`;
  return { email, href };
}

/**
 * Service Worker cache exclusion check (Requirement 2):
 * Returns true if a request MUST NEVER be cached by the service worker
 * (API calls, Firestore, sign-in, or chat requests).
 */
export function shouldServiceWorkerNeverCache(urlStr: string, method: string = 'GET'): boolean {
  if ((method || 'GET').toUpperCase() !== 'GET') {
    return true;
  }
  try {
    const parsed = new URL(urlStr, 'https://kahani-ai-77.web.app');
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    // Never cache API calls, chat endpoints, assetlinks, or Firebase Auth handler paths
    if (
      pathname.startsWith('/api/') ||
      pathname === '/api' ||
      pathname.startsWith('/__/auth/') ||
      pathname.startsWith('/.well-known/')
    ) {
      return true;
    }

    // Never cache Firestore, Google/Firebase sign-in, or Gemini AI chat domains
    if (
      host === 'firestore.googleapis.com' ||
      host.endsWith('.firebaseio.com') ||
      host === 'identitytoolkit.googleapis.com' ||
      host === 'securetoken.googleapis.com' ||
      host === 'accounts.google.com' ||
      host === 'apis.google.com' ||
      host === 'generativelanguage.googleapis.com' ||
      host.endsWith('.googleapis.com')
    ) {
      return true;
    }

    return false;
  } catch {
    return true;
  }
}

export interface AndroidBackNavigationState {
  hasOpenModal: boolean;
  hasActiveChat: boolean;
  activeTab: TabType;
  previousTabs: TabType[];
}

export type AndroidBackAction =
  | { action: 'close-modal' }
  | { action: 'close-chat' }
  | { action: 'navigate-tab'; targetTab: TabType; remainingTabs: TabType[] }
  | { action: 'exit-app' };

/**
 * Pure state machine for Requirement 5:
 * The Android back button goes to the previous screen (closing modals -> closing chat -> previous tab -> Home)
 * and only exits from Home.
 */
export function computeAndroidBackStep(state: AndroidBackNavigationState): AndroidBackAction {
  if (state.hasOpenModal) {
    return { action: 'close-modal' };
  }
  if (state.hasActiveChat) {
    return { action: 'close-chat' };
  }
  if (state.activeTab !== 'home') {
    const historyCopy = [...state.previousTabs];
    while (historyCopy.length > 0) {
      const candidate = historyCopy.pop()!;
      if (candidate !== state.activeTab) {
        return {
          action: 'navigate-tab',
          targetTab: candidate,
          remainingTabs: historyCopy,
        };
      }
    }
    return {
      action: 'navigate-tab',
      targetTab: 'home',
      remainingTabs: [],
    };
  }
  return { action: 'exit-app' };
}
