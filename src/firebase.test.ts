import test from 'node:test';
import assert from 'node:assert/strict';
import {
  firebaseConfig,
  buildUserCreatePayload,
  buildUserUpdatePayload,
  normalizeRemoteAppConfig,
  DEFAULT_REMOTE_CONFIG,
  isValidUtrNumber,
  generatePaymentCode,
  isValidPaymentCode,
  buildPaymentCreatePayload,
  buildUpiIntentUri,
  checkPaymentSubmissionLimits,
  getFriendlyPaymentError,
  CANONICAL_UPI_SAFETY_TEXT,
  isPremiumActive,
  getFriendlyFirebaseError,
  isTimestampTodayIST,
  extractFirebaseAuthErrorCode,
  shouldFallbackToRedirect,
} from './firebase';

test('firebaseConfig matches the exact kahani-ai-77 web config', () => {
  assert.equal(firebaseConfig.projectId, 'kahani-ai-77');
  assert.equal(firebaseConfig.authDomain, 'kahani-ai-77.firebaseapp.com');
  assert.equal(firebaseConfig.storageBucket, 'kahani-ai-77.firebasestorage.app');
  assert.equal(firebaseConfig.messagingSenderId, '1096478993922');
  assert.equal(firebaseConfig.appId, '1:1096478993922:web:48f2b017fde2c91760011b');
});

test('buildUserCreatePayload sets banned to false and premiumUntil to null', () => {
  const payload = buildUserCreatePayload({
    name: 'Aarav',
    email: 'aarav@example.com',
    avatar: '✨',
    coins: 500,
    streak: 1,
    language: 'Hinglish',
    gender: 'male',
    timestampValue: 'SERVER_TS',
  });

  assert.equal(payload.name, 'Aarav');
  assert.equal(payload.email, 'aarav@example.com');
  assert.equal(payload.banned, false);
  assert.equal(payload.premiumUntil, null);
  assert.equal(payload.gender, 'male');
  assert.equal(payload.language, 'Hinglish');
  assert.equal(payload.coins, 500);
});

test('buildUserUpdatePayload never includes banned, premiumUntil, createdAt, or email', () => {
  const payload = buildUserUpdatePayload({
    name: 'Riya',
    coins: 750,
    streak: 4,
    language: 'Bengali',
    gender: 'female',
    timestampValue: 'SERVER_TS',
  });

  assert.equal(payload.name, 'Riya');
  assert.equal(payload.coins, 750);
  assert.equal(payload.streak, 4);
  assert.equal(payload.language, 'Bengali');
  assert.equal(payload.gender, 'female');
  assert.equal('banned' in payload, false);
  assert.equal('premiumUntil' in payload, false);
  assert.equal('email' in payload, false);
  assert.equal('createdAt' in payload, false);
});

test('normalizeRemoteAppConfig returns safe defaults when config/app is missing or null', () => {
  const cfg = normalizeRemoteAppConfig(null);
  assert.equal(cfg.subscriptionMode, false);
  assert.equal(cfg.maintenanceMode, false);
  assert.equal(cfg.maintenanceMessage, 'We will be back soon');
  assert.equal(cfg.announcementBanner, '');
  assert.equal(cfg.features.chat, true);
  assert.equal(cfg.features.voice, true);
  assert.equal(cfg.features.voiceCall, true);
  assert.equal(cfg.features.studio, true);
  assert.equal(cfg.features.miniGames, true);
  assert.equal(cfg.features.spinWheel, true);
  assert.equal(cfg.features.storyMode, true);
  assert.equal(cfg.features.autoStory, true);
  assert.equal(cfg.features.natok, true);
  assert.equal(cfg.features.imageGeneration, true);
  assert.equal(cfg.features.search, true);
  assert.equal(cfg.features.store, true);
  assert.deepEqual(cfg.streakRewards, DEFAULT_REMOTE_CONFIG.streakRewards);
});

test('normalizeRemoteAppConfig applies remote config switches, money settings, and announcements', () => {
  const cfg = normalizeRemoteAppConfig({
    subscriptionMode: true,
    maintenanceMode: true,
    maintenanceMessage: 'We will be back soon',
    announcementBannerEnabled: true,
    announcementBanner: 'New Gen Z stories live!',
    popupEnabled: true,
    popupTitle: 'Festival Special',
    popupMessage: 'Enjoy 2x streak rewards!',
    dailyAiLimit: 60,
    coinCostPerMessage: 5,
    streakRewards: [15, 25, 35, 45, 55, 65, 150],
    supportLink: 'https://t.me/kahaniai',
    money: {
      upiId: 'merchant@okaxis',
      payeeName: 'Kahani Studio Pvt Ltd',
      plans: [
        { id: 'plus_1m', name: 'Plus 1 Month', price: 149, durationDays: 30 },
      ],
    },
    upiNote: 'Kahani Plus Plan',
    geminiModel: 'gemini-3-flash-preview',
    features: {
      chat: true,
      voice: false,
      voiceCall: false,
      studio: false,
      miniGames: true,
      spinWheel: false,
      storyMode: true,
      autoStory: true,
      natok: false,
      imageGeneration: false,
      search: true,
      store: true,
    },
  });

  assert.equal(cfg.subscriptionMode, true);
  assert.equal(cfg.maintenanceMode, true);
  assert.equal(cfg.announcementBanner, 'New Gen Z stories live!');
  assert.equal(cfg.popupEnabled, true);
  assert.equal(cfg.dailyAiLimit, 60);
  assert.equal(cfg.coinCostPerMessage, 5);
  assert.deepEqual(cfg.streakRewards, [15, 25, 35, 45, 55, 65, 150]);
  assert.equal(cfg.supportLink, 'https://t.me/kahaniai');
  assert.equal(cfg.upiId, 'merchant@okaxis');
  assert.equal(cfg.payeeName, 'Kahani Studio Pvt Ltd');
  assert.equal(cfg.money.upiId, 'merchant@okaxis');
  assert.equal(cfg.money.payeeName, 'Kahani Studio Pvt Ltd');
  assert.equal(cfg.money.plans.length, 1);
  assert.equal(cfg.money.plans[0].price, 149);
  assert.equal(cfg.upiNote, 'Kahani Plus Plan');
  assert.equal(cfg.geminiModel, 'gemini-3-flash-preview');
  assert.equal(cfg.features.voice, false);
  assert.equal(cfg.features.voiceCall, false);
  assert.equal(cfg.features.studio, false);
  assert.equal(cfg.features.spinWheel, false);
  assert.equal(cfg.features.natok, false);
  assert.equal(cfg.features.imageGeneration, false);
});

test('generatePaymentCode, isValidUtrNumber, buildPaymentCreatePayload, and buildUpiIntentUri match hardened specification', () => {
  assert.equal(isValidUtrNumber('412345678901'), true);
  assert.equal(isValidUtrNumber('12345'), false);
  assert.equal(isValidUtrNumber('41234567890A'), false);

  const code = generatePaymentCode();
  assert.equal(code.length, 8);
  assert.equal(isValidPaymentCode(code), true);
  assert.equal(isValidPaymentCode('7KQ2MX9D'), true);
  assert.equal(isValidPaymentCode('7kq2mx9d'), false);
  assert.equal(isValidPaymentCode('SHORT'), false);

  const paymentWithoutPayer = buildPaymentCreatePayload({
    uid: 'user_123',
    userId: 'user_123',
    planId: 'plus_monthly',
    planName: 'Kahani Plus (1 Month)',
    amountInr: 99,
    utr: '412345678901',
    paymentCode: '7KQ2MX9D',
    payerName: '   ',
    timestampValue: 'SERVER_TS',
  });

  assert.deepEqual(Object.keys(paymentWithoutPayer).sort(), [
    'amountInr',
    'createdAt',
    'paymentCode',
    'planId',
    'planName',
    'status',
    'uid',
    'userId',
    'utr',
  ]);
  assert.equal(paymentWithoutPayer.uid, 'user_123');
  assert.equal(paymentWithoutPayer.userId, 'user_123');
  assert.equal(paymentWithoutPayer.status, 'pending');
  assert.equal(paymentWithoutPayer.utr, '412345678901');
  assert.equal(paymentWithoutPayer.amountInr, 99);
  assert.equal(paymentWithoutPayer.paymentCode, '7KQ2MX9D');
  assert.equal('payerName' in paymentWithoutPayer, false);

  const paymentWithPayer = buildPaymentCreatePayload({
    uid: 'user_123',
    userId: 'user_123',
    planId: 'plus_monthly',
    planName: 'Kahani Plus (1 Month)',
    amountInr: 99,
    utr: '412345678901',
    paymentCode: '7KQ2MX9D',
    payerName: 'Kabir Sharma',
    timestampValue: 'SERVER_TS',
  });
  assert.equal(paymentWithPayer.payerName, 'Kabir Sharma');

  const upiUri = buildUpiIntentUri({
    upiId: 'kahaniai@upi',
    payeeName: 'Kahani AI',
    price: 99,
    code: '7KQ2MX9D',
  });
  assert.equal(
    upiUri,
    'upi://pay?pa=kahaniai%40upi&pn=Kahani%20AI&am=99&cu=INR&tn=7KQ2MX9D'
  );
  assert.equal(
    CANONICAL_UPI_SAFETY_TEXT,
    'Never share your UPI PIN, OTP, card details or screen with anyone. This app will never ask for them. Only pay to the UPI ID shown here. We do not ask you to send money to any other number.'
  );
});

test('checkPaymentSubmissionLimits enforces max 3 pending payments and 60s cooldown', () => {
  const limitPending = checkPaymentSubmissionLimits({
    payments: [
      { status: 'pending', createdAt: 1000 },
      { status: 'pending', createdAt: 2000 },
      { status: 'pending', createdAt: 3000 },
    ],
    lastLocalSubmitMs: 0,
    nowMs: 100000,
  });
  assert.equal(limitPending.allowed, false);
  assert.equal(limitPending.reason, 'max_pending');
  assert.equal(limitPending.message, 'You can have at most 3 pending payments at the same time.');

  const limitCooldown = checkPaymentSubmissionLimits({
    payments: [{ status: 'pending', createdAt: 75000 }],
    lastLocalSubmitMs: 75000,
    nowMs: 100000,
  });
  assert.equal(limitCooldown.allowed, false);
  assert.equal(limitCooldown.reason, 'cooldown');
  assert.equal(limitCooldown.cooldownRemainingSeconds, 35);

  const allowed = checkPaymentSubmissionLimits({
    payments: [
      { status: 'pending', createdAt: 1000 },
      { status: 'pending', createdAt: 10000 },
    ],
    lastLocalSubmitMs: 10000,
    nowMs: 100000,
  });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.reason, null);
});

test('isPremiumActive and isTimestampTodayIST work as expected', () => {
  assert.equal(isPremiumActive(null), false);
  assert.equal(isPremiumActive({ toMillis: () => Date.now() + 86400000 }), true);
  assert.equal(isPremiumActive({ toMillis: () => Date.now() - 86400000 }), false);
  assert.equal(isTimestampTodayIST(Date.now()), true);
});

test('getFriendlyFirebaseError and getFriendlyPaymentError return clear non-technical messages including duplicate UTR', () => {
  const msg1 = getFriendlyFirebaseError(new Error('Firebase: Error (auth/popup-closed-by-user).'));
  assert.equal(msg1.includes('Google sign-in window'), true);
  const msg2 = getFriendlyPaymentError(new Error('This UTR was already submitted'));
  assert.equal(msg2, 'This UTR was already submitted');
  const msg3 = getFriendlyPaymentError(new Error('FirebaseError: Missing or insufficient permissions'));
  assert.equal(msg3, 'We could not save this. Try again later or contact support.');
});

test('shouldFallbackToRedirect and extractFirebaseAuthErrorCode detect popup and iframe problems', () => {
  assert.equal(shouldFallbackToRedirect({ code: 'auth/popup-blocked' }), true);
  assert.equal(
    shouldFallbackToRedirect(new Error('Firebase: Error (auth/operation-not-supported-in-this-environment).')),
    true
  );
  assert.equal(
    shouldFallbackToRedirect(new Error('Cross-Origin-Opener-Policy blocked the iframe popup')),
    true
  );
  assert.equal(shouldFallbackToRedirect({ code: 'auth/unauthorized-domain' }), false);
  assert.equal(shouldFallbackToRedirect({ code: 'auth/popup-closed-by-user' }), false);
  assert.equal(extractFirebaseAuthErrorCode({ code: 'auth/network-request-failed' }), 'auth/network-request-failed');
});
