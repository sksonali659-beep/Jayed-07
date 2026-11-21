import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_VISIBLE_MESSAGES,
  getChatDraft,
  saveChatDraft,
  clearChatDraft,
  getVisibleMessagesSlice,
  computeNextVisibleCount,
  computeTextareaHeight,
  shouldSubmitOnEnter,
  shouldShowBottomTabs,
} from './chatMobileUtils';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('per-chat draft persistence saves, retrieves, and clears unsent text per character', () => {
  const storage = createMemoryStorage();
  assert.equal(getChatDraft('ananya-sen', storage), '');

  // Bengali + Hindi + English combined script preservation
  const draftText = 'আমি তোমাকে ভালোবাসি • नमस्ते यार • Hello!';
  saveChatDraft('ananya-sen', draftText, storage);
  saveChatDraft('riya-sharma', 'Arre Riya, kahan ho?', storage);

  assert.equal(getChatDraft('ananya-sen', storage), draftText);
  assert.equal(getChatDraft('riya-sharma', storage), 'Arre Riya, kahan ho?');

  clearChatDraft('ananya-sen', storage);
  assert.equal(getChatDraft('ananya-sen', storage), '');
  assert.equal(getChatDraft('riya-sharma', storage), 'Arre Riya, kahan ho?');
});

test('getVisibleMessagesSlice renders only the last 50 messages first and loads older ones on scroll up', () => {
  const allMessages = Array.from({ length: 120 }, (_, i) => ({ id: `msg-${i + 1}` }));

  const firstSlice = getVisibleMessagesSlice(allMessages, INITIAL_VISIBLE_MESSAGES);
  assert.equal(firstSlice.visibleMessages.length, 50);
  assert.equal(firstSlice.hiddenCount, 70);
  assert.equal(firstSlice.hasOlderMessages, true);
  assert.equal(firstSlice.visibleMessages[0].id, 'msg-71');
  assert.equal(firstSlice.visibleMessages[49].id, 'msg-120');

  const nextVisible = computeNextVisibleCount(allMessages.length, INITIAL_VISIBLE_MESSAGES, 30);
  assert.equal(nextVisible, 80);

  const secondSlice = getVisibleMessagesSlice(allMessages, nextVisible);
  assert.equal(secondSlice.visibleMessages.length, 80);
  assert.equal(secondSlice.hiddenCount, 40);
  assert.equal(secondSlice.visibleMessages[0].id, 'msg-41');
});

test('computeTextareaHeight grows up to 4 lines and then switches to internal scrolling', () => {
  // 1 line
  const oneLine = computeTextareaHeight(42, 22, 20, 4);
  assert.equal(oneLine.heightPx, 42);
  assert.equal(oneLine.overflowY, 'hidden');

  // 3 lines
  const threeLines = computeTextareaHeight(86, 22, 20, 4);
  assert.equal(threeLines.heightPx, 86);
  assert.equal(threeLines.overflowY, 'hidden');

  // > 4 lines (maxHeight = 22 * 4 + 20 = 108px)
  const sixLines = computeTextareaHeight(160, 22, 20, 4);
  assert.equal(sixLines.heightPx, 108);
  assert.equal(sixLines.overflowY, 'auto');
});

test('shouldSubmitOnEnter inserts newline on phone keyboard and sends only on hardware Enter without Shift', () => {
  // Phone keyboard: Enter inserts newline (does NOT submit)
  assert.equal(
    shouldSubmitOnEnter({ key: 'Enter', shiftKey: false, isComposing: false, isMobilePhone: true }),
    false
  );

  // Hardware keyboard: Enter sends
  assert.equal(
    shouldSubmitOnEnter({ key: 'Enter', shiftKey: false, isComposing: false, isMobilePhone: false }),
    true
  );

  // Hardware keyboard: Shift+Enter inserts newline
  assert.equal(
    shouldSubmitOnEnter({ key: 'Enter', shiftKey: true, isComposing: false, isMobilePhone: false }),
    false
  );

  // Indic IME composition: never submit mid-composition
  assert.equal(
    shouldSubmitOnEnter({ key: 'Enter', shiftKey: false, isComposing: true, isMobilePhone: false }),
    false
  );
});

test('shouldShowBottomTabs hides tabs on every chat screen and non-main views, showing only on main tabs', () => {
  assert.equal(shouldShowBottomTabs({ hasActiveChat: true, activeTab: 'home' }), false);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: true, activeTab: 'chats' }), false);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, isStudioTestChatOpen: true, activeTab: 'studio' }), false);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'profile' }), false);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'streak' }), false);

  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'home' }), true);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'search' }), true);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'chats' }), true);
  assert.equal(shouldShowBottomTabs({ hasActiveChat: false, activeTab: 'store' }), true);
});
