/**
 * Mobile Chat Ergonomics, Draft Persistence, Message Windowing & Keyboard Helpers
 * Designed for one-hand phone use (Android Chrome first) and low-end phone performance.
 */

export const INITIAL_VISIBLE_MESSAGES = 50;
export const LOAD_OLDER_MESSAGES_STEP = 30;
export const MAX_TEXTAREA_LINES = 4;
export const DEFAULT_LINE_HEIGHT_PX = 22;
export const DEFAULT_VERTICAL_PADDING_PX = 20; // 10px top + 10px bottom

export function getChatDraftKey(characterId: string): string {
  return `kahani_chat_draft_${characterId}`;
}

export function getChatDraft(
  characterId: string,
  storage?: Pick<Storage, 'getItem'> | null
): string {
  if (!characterId) return '';
  try {
    const store = storage !== undefined ? storage : typeof window !== 'undefined' ? window.localStorage : null;
    if (!store) return '';
    return store.getItem(getChatDraftKey(characterId)) || '';
  } catch {
    return '';
  }
}

export function saveChatDraft(
  characterId: string,
  text: string,
  storage?: Pick<Storage, 'setItem' | 'removeItem'> | null
): void {
  if (!characterId) return;
  try {
    const store = storage !== undefined ? storage : typeof window !== 'undefined' ? window.localStorage : null;
    if (!store) return;
    const key = getChatDraftKey(characterId);
    if (!text) {
      store.removeItem(key);
    } else {
      store.setItem(key, text);
    }
  } catch {
    // Ignore storage quota errors on low-end devices
  }
}

export function clearChatDraft(
  characterId: string,
  storage?: Pick<Storage, 'removeItem'> | null
): void {
  if (!characterId) return;
  try {
    const store = storage !== undefined ? storage : typeof window !== 'undefined' ? window.localStorage : null;
    if (!store) return;
    store.removeItem(getChatDraftKey(characterId));
  } catch {
    // Ignore
  }
}

/**
 * Renders only the last `visibleCount` messages (default 50) at first
 * and reveals older messages when the user scrolls up.
 */
export function getVisibleMessagesSlice<T>(
  messages: T[],
  visibleCount: number = INITIAL_VISIBLE_MESSAGES
): {
  visibleMessages: T[];
  hiddenCount: number;
  hasOlderMessages: boolean;
} {
  const safeCount = Math.max(1, visibleCount);
  const total = Array.isArray(messages) ? messages.length : 0;
  if (total <= safeCount) {
    return {
      visibleMessages: messages || [],
      hiddenCount: 0,
      hasOlderMessages: false,
    };
  }
  const hiddenCount = total - safeCount;
  return {
    visibleMessages: messages.slice(hiddenCount),
    hiddenCount,
    hasOlderMessages: true,
  };
}

export function computeNextVisibleCount(
  totalMessages: number,
  currentVisibleCount: number,
  step: number = LOAD_OLDER_MESSAGES_STEP
): number {
  return Math.min(Math.max(totalMessages, INITIAL_VISIBLE_MESSAGES), currentVisibleCount + Math.max(1, step));
}

/**
 * Computes multi-line textarea height growing from 1 line up to 4 lines,
 * then scrolling inside once content exceeds 4 lines.
 */
export function computeTextareaHeight(
  scrollHeight: number,
  lineHeight: number = DEFAULT_LINE_HEIGHT_PX,
  verticalPadding: number = DEFAULT_VERTICAL_PADDING_PX,
  maxLines: number = MAX_TEXTAREA_LINES
): { heightPx: number; overflowY: 'hidden' | 'auto' } {
  const minHeightPx = lineHeight + verticalPadding; // 1 line (42-48px)
  const maxHeightPx = lineHeight * maxLines + verticalPadding; // 4 lines (~108px)
  const clamped = Math.max(minHeightPx, Math.min(scrollHeight || minHeightPx, maxHeightPx));
  return {
    heightPx: clamped,
    overflowY: scrollHeight > maxHeightPx ? 'auto' : 'hidden',
  };
}

/**
 * Enter key behavior:
 * - On phone keyboard (isMobilePhone === true): Enter inserts a new line (returns false).
 * - On hardware keyboard (isMobilePhone === false): Enter sends (returns true), Shift+Enter makes a new line (returns false).
 * - Never sends during Indic/Bengali/Hindi IME composition (isComposing === true).
 */
export function shouldSubmitOnEnter(params: {
  key: string;
  shiftKey: boolean;
  isComposing: boolean;
  isMobilePhone: boolean;
}): boolean {
  if (params.key !== 'Enter') return false;
  if (params.isComposing) return false;
  if (params.isMobilePhone) return false;
  if (params.shiftKey) return false;
  return true;
}

/**
 * Bottom navigation tabs visibility rule:
 * Hide bottom tabs on every chat screen (story chat, character chat, natok scene)
 * and show them only on main screens.
 */
export function shouldShowBottomTabs(params: {
  hasActiveChat: boolean;
  isStudioTestChatOpen?: boolean;
  activeTab: string;
}): boolean {
  if (params.hasActiveChat || params.isStudioTestChatOpen) {
    return false;
  }
  const mainTabs = new Set(['home', 'search', 'chats', 'store']);
  return mainTabs.has(params.activeTab);
}
