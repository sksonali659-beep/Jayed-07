import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDailyRewardStatus, getTimeGreeting, formatRelativeTime, PRESET_SCENES } from '../src/storage.ts';
import { UserProfile } from '../src/types.ts';

test('getTimeGreeting returns greeting and icon based on time', () => {
  const result = getTimeGreeting();
  assert.ok(result.greeting);
  assert.ok(result.icon);
  assert.match(result.greeting, /Good morning|Good afternoon|Good evening|Good night/);
});

test('checkDailyRewardStatus handles first-time claim', () => {
  const profile: UserProfile = {
    name: 'Test',
    avatar: '🌟',
    isAdult: true,
    preferredLanguage: 'English',
    theme: 'dark',
    coins: 100,
    streak: 1,
    lastClaimDate: '',
    onboardingCompleted: true,
    ttsVoiceEnabled: false,
  };

  const status = checkDailyRewardStatus(profile);
  assert.equal(status.canClaim, true);
  assert.equal(status.isConsecutive, true);
});

test('checkDailyRewardStatus blocks same-day double claim', () => {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const profile: UserProfile = {
    name: 'Test',
    avatar: '🌟',
    isAdult: true,
    preferredLanguage: 'English',
    theme: 'dark',
    coins: 150,
    streak: 2,
    lastClaimDate: todayStr,
    onboardingCompleted: true,
    ttsVoiceEnabled: false,
  };

  const status = checkDailyRewardStatus(profile);
  assert.equal(status.canClaim, false);
});

test('formatRelativeTime produces accurate human-readable strings', () => {
  const now = Date.now();
  assert.equal(formatRelativeTime(now - 10000), 'Just now');
  assert.equal(formatRelativeTime(now - 5 * 60 * 1000), '5m');
  assert.equal(formatRelativeTime(now - 2 * 60 * 60 * 1000), '2h');
  assert.equal(formatRelativeTime(now - 25 * 60 * 60 * 1000), 'Yesterday');
});

test('PRESET_SCENES contains required environments (cafe, rainy night, college, train journey, custom)', () => {
  const ids = PRESET_SCENES.map((s) => s.id);
  assert.ok(ids.includes('cafe'), 'Contains cafe');
  assert.ok(ids.includes('rainy_night'), 'Contains rainy night');
  assert.ok(ids.includes('college'), 'Contains college');
  assert.ok(ids.includes('train_journey'), 'Contains train journey');
  assert.ok(ids.includes('custom'), 'Contains custom');
});

test('getKolkataDateString returns valid YYYY-MM-DD format for Asia/Kolkata', async () => {
  const { getKolkataDateString } = await import('../src/storage.ts');
  const dateStr = getKolkataDateString();
  assert.match(dateStr, /^\d{4}-\d{2}-\d{2}$/);
});

test('formatTime12Hour returns 12-hour format with AM/PM for Asia/Kolkata', async () => {
  const { formatTime12Hour } = await import('../src/storage.ts');
  const sampleTime = new Date('2026-11-09T08:30:00Z').getTime();
  const formatted = formatTime12Hour(sampleTime);
  assert.match(formatted, /\d{1,2}:\d{2}\s?(AM|PM)/i);
});

