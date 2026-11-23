import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolvePublicPageFromPath,
  isKnownAppRoute,
  extractSupportContactFromConfig,
  shouldServiceWorkerNeverCache,
  computeAndroidBackStep,
} from './twaSupport';

test('resolvePublicPageFromPath and isKnownAppRoute recognize /privacy, /terms, and /support without login', () => {
  assert.equal(resolvePublicPageFromPath('/privacy', ''), 'privacy');
  assert.equal(resolvePublicPageFromPath('/privacy/', ''), 'privacy');
  assert.equal(resolvePublicPageFromPath('/terms', ''), 'terms');
  assert.equal(resolvePublicPageFromPath('/support', ''), 'support');
  assert.equal(resolvePublicPageFromPath('/', '#/privacy'), 'privacy');
  assert.equal(resolvePublicPageFromPath('/', ''), null);
  assert.equal(resolvePublicPageFromPath('/unknown', ''), null);

  assert.equal(isKnownAppRoute('/', ''), true);
  assert.equal(isKnownAppRoute('/index.html', ''), true);
  assert.equal(isKnownAppRoute('/privacy', ''), true);
  assert.equal(isKnownAppRoute('/terms', ''), true);
  assert.equal(isKnownAppRoute('/support', ''), true);
  assert.equal(isKnownAppRoute('/random-404', ''), false);
});

test('extractSupportContactFromConfig normalizes mailto and raw email links from config', () => {
  const c1 = extractSupportContactFromConfig('mailto:support@kahaniai.app');
  assert.equal(c1.email, 'support@kahaniai.app');
  assert.equal(c1.href, 'mailto:support@kahaniai.app');

  const c2 = extractSupportContactFromConfig('help@kahani.in');
  assert.equal(c2.email, 'help@kahani.in');
  assert.equal(c2.href, 'mailto:help@kahani.in');
});

test('shouldServiceWorkerNeverCache blocks API calls, Firestore, sign-in, and chat requests while allowing app shell and offline.html', () => {
  assert.equal(shouldServiceWorkerNeverCache('/api/chat', 'POST'), true);
  assert.equal(shouldServiceWorkerNeverCache('/api/chat', 'GET'), true);
  assert.equal(shouldServiceWorkerNeverCache('/api/models/image-models', 'GET'), true);
  assert.equal(
    shouldServiceWorkerNeverCache('https://firestore.googleapis.com/v1/projects/kahani-ai-77/databases/(default)/documents/config/app'),
    true
  );
  assert.equal(
    shouldServiceWorkerNeverCache('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp'),
    true
  );
  assert.equal(
    shouldServiceWorkerNeverCache('https://accounts.google.com/o/oauth2/auth'),
    true
  );
  assert.equal(
    shouldServiceWorkerNeverCache('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'),
    true
  );
  assert.equal(shouldServiceWorkerNeverCache('/__/auth/handler', 'GET'), true);

  // App shell and offline page ARE allowed to be cached
  assert.equal(shouldServiceWorkerNeverCache('/index.html', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/offline.html', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/manifest.json', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/pwa-192x192.png', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/pwa-512x512.png', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/pwa-maskable-512x512.png', 'GET'), false);
  assert.equal(shouldServiceWorkerNeverCache('/apple-touch-icon.png', 'GET'), false);
});

test('computeAndroidBackStep goes to the previous screen and only exits from Home', () => {
  // 1. Open modal closes first
  const stepModal = computeAndroidBackStep({
    hasOpenModal: true,
    hasActiveChat: true,
    activeTab: 'search',
    previousTabs: ['home'],
  });
  assert.deepEqual(stepModal, { action: 'close-modal' });

  // 2. Open chat closes next
  const stepChat = computeAndroidBackStep({
    hasOpenModal: false,
    hasActiveChat: true,
    activeTab: 'search',
    previousTabs: ['home'],
  });
  assert.deepEqual(stepChat, { action: 'close-chat' });

  // 3. Non-home tab goes back to previous tab
  const stepTab = computeAndroidBackStep({
    hasOpenModal: false,
    hasActiveChat: false,
    activeTab: 'profile',
    previousTabs: ['home', 'search'],
  });
  assert.deepEqual(stepTab, {
    action: 'navigate-tab',
    targetTab: 'search',
    remainingTabs: ['home'],
  });

  // 4. Non-home tab with empty history falls back to Home
  const stepFallbackHome = computeAndroidBackStep({
    hasOpenModal: false,
    hasActiveChat: false,
    activeTab: 'search',
    previousTabs: [],
  });
  assert.deepEqual(stepFallbackHome, {
    action: 'navigate-tab',
    targetTab: 'home',
    remainingTabs: [],
  });

  // 5. Home with no modal and no chat exits app
  const stepExit = computeAndroidBackStep({
    hasOpenModal: false,
    hasActiveChat: false,
    activeTab: 'home',
    previousTabs: [],
  });
  assert.deepEqual(stepExit, { action: 'exit-app' });
});
