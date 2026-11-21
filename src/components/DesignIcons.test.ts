import test from 'node:test';
import assert from 'node:assert/strict';
import { getCleanShortTitle } from './DesignIcons';

test('getCleanShortTitle removes bracketed roles, parenthetical descriptors, and trailing role labels', () => {
  assert.equal(
    getCleanShortTitle({ name: 'Riya [Best Friend]', storyTitle: undefined }),
    'Riya'
  );
  assert.equal(
    getCleanShortTitle({ name: 'Rohit Sharma • Mentor ( Mumbai )', storyTitle: undefined }),
    'Rohit Sharma'
  );
  assert.equal(
    getCleanShortTitle({
      name: 'Meher (Cafe Account Lead)',
      storyTitle: 'Chai Aur Chaos Cafe (Bengaluru)',
    }),
    'Chai Aur Chaos Cafe'
  );
  assert.equal(
    getCleanShortTitle({
      name: 'Somesh Sanyal — Private Detective',
      storyTitle: 'রহস্য সন্ধানী সোমেশ • গোয়েন্দা গল্প',
    }),
    'রহস্য সন্ধানী সোমেশ'
  );
});
