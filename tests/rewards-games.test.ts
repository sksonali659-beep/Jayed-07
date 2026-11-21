import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  DEFAULT_PROGRESS,
  DEFAULT_PROFILE,
  getDailyMissions,
  updateMissionProgress,
  STREAK_REWARDS,
  getSpinWheelStatus,
} from '../src/storage.ts';
import { ALL_BADGES } from '../src/badges.ts';

test('Default coins start at 500 for fun (100% free)', () => {
  assert.equal(DEFAULT_PROFILE.coins, 500, 'Profile starts with 500 coins');
  assert.equal(DEFAULT_PROGRESS.coins, 500, 'Progress starts with 500 coins');
});

test('Level calculation scales properly from 1 to 50', () => {
  assert.equal(calculateLevel(0), 1);
  assert.equal(calculateLevel(99), 1);
  assert.equal(calculateLevel(100), 2);
  assert.equal(calculateLevel(950), 10);
  assert.equal(calculateLevel(4900), 50);
  assert.equal(calculateLevel(100000), 50, 'Max level is capped at 50');
});

test('7-Day Streak Rewards match requirements from Day 1 (10) to Day 7 (100)', () => {
  assert.equal(STREAK_REWARDS[0], 10, 'Day 1 reward is 10 coins');
  assert.equal(STREAK_REWARDS[6], 100, 'Day 7 reward is 100 coins');
  assert.equal(STREAK_REWARDS.length, 7, '7 days of streak rewards');
});

test('ALL_BADGES has 12 distinct collectible badges', () => {
  assert.equal(ALL_BADGES.length, 12, '12 badges present');
  const badgeIds = ALL_BADGES.map((b) => b.id);
  assert.ok(badgeIds.includes('first_chat'), 'Has first_chat badge');
  assert.ok(badgeIds.includes('streak_7'), 'Has streak_7 badge');
  assert.ok(badgeIds.includes('story_creator'), 'Has story_creator badge');
  assert.ok(badgeIds.includes('night_owl'), 'Has night_owl badge');
  assert.ok(badgeIds.includes('quiz_master'), 'Has quiz_master badge');
});
