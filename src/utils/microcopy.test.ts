import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getHomeGreetingData,
  getLoadingLines,
  getStreakDayCopy,
  getUiCopy,
  detectFestival,
  hasRainTheme,
} from './microcopy';
import { AppLanguage } from '../types';

const ALL_LANGUAGES: AppLanguage[] = ['Bengali', 'Banglish', 'Hinglish', 'Hindi', 'English'];
const BANNED_WORDS = [
  'welcome to',
  'experience',
  'unlock',
  'seamless',
  'powerful',
  'journey',
  'generating',
  'loading data',
  'fetching',
];

function assertNoBannedWords(text: string, context: string) {
  const lower = text.toLowerCase();
  for (const banned of BANNED_WORDS) {
    assert.equal(
      lower.includes(banned),
      false,
      `Found banned phrase "${banned}" in ${context}: "${text}"`
    );
  }
}

describe('Indian Gen Z Microcopy & Localization', () => {
  it('generates time-of-day and day-of-week greetings across all 5 languages', () => {
    const morningDate = new Date(2026, 5, 15, 8, 30); // Monday morning
    const nightDate = new Date(2026, 5, 19, 23, 45); // Friday late night

    for (const lang of ALL_LANGUAGES) {
      const m = getHomeGreetingData({ language: lang, userName: 'Aarav', now: morningDate });
      const n = getHomeGreetingData({ language: lang, userName: 'Aarav', now: nightDate });

      assert.equal(m.timeSlot, 'morning');
      assert.equal(n.timeSlot, 'late_night');
      assert.notEqual(m.headline, n.headline);
      assert.notEqual(m.dayLine, n.dayLine);
      assert.ok(m.storyTip.length > 10);

      assertNoBannedWords(m.headline, `${lang} morning headline`);
      assertNoBannedWords(m.warmLine, `${lang} morning warmLine`);
      assertNoBannedWords(m.dayLine, `${lang} Monday dayLine`);
      assertNoBannedWords(m.storyTip, `${lang} storyTip`);
    }
  });

  it('detects all 7 required festivals on their dates and returns localized lines', () => {
    const festivalDates: Array<{ date: Date; key: string }> = [
      { date: new Date(2026, 9, 19, 10, 0), key: 'durga_pujo' }, // Oct 19
      { date: new Date(2026, 10, 8, 19, 0), key: 'diwali' }, // Nov 8
      { date: new Date(2026, 2, 14, 11, 0), key: 'holi' }, // Mar 14
      { date: new Date(2026, 2, 20, 12, 0), key: 'eid' }, // Mar 20
      { date: new Date(2026, 11, 25, 10, 0), key: 'christmas' }, // Dec 25
      { date: new Date(2026, 3, 15, 9, 0), key: 'poila_boishakh' }, // Apr 15
      { date: new Date(2026, 0, 1, 10, 0), key: 'new_year' }, // Jan 1
    ];

    for (const item of festivalDates) {
      assert.equal(detectFestival(item.date), item.key);
      for (const lang of ALL_LANGUAGES) {
        const res = getHomeGreetingData({ language: lang, userName: 'Riya', now: item.date });
        assert.equal(res.festivalKey, item.key);
        assert.ok(res.festivalLine && res.festivalLine.length > 10);
        assertNoBannedWords(res.festivalLine!, `${lang} ${item.key}`);
      }
    }
  });

  it('detects monsoon/rain story themes and adds a localized monsoon line', () => {
    const rainyStory: any = {
      id: 'gz_02',
      name: 'Bheegi Raat & Cutting Chai',
      description: 'Heavy Mumbai monsoon rain traps both of you under a tapri shed.',
      greeting: 'Baarish rukne ka naam nahi le rahi.',
      backstory: '',
      tags: ['Monsoon', 'Romance'],
    };
    assert.equal(hasRainTheme(rainyStory), true);

    for (const lang of ALL_LANGUAGES) {
      const res = getHomeGreetingData({
        language: lang,
        userName: 'Kabir',
        heroCharacter: rainyStory,
      });
      assert.equal(res.isRainTheme, true);
      assert.ok(res.monsoonLine && res.monsoonLine.length > 10);
      assertNoBannedWords(res.monsoonLine!, `${lang} monsoonLine`);
    }
  });

  it('provides 8 rotating funny loading lines per language with zero technical words', () => {
    for (const lang of ALL_LANGUAGES) {
      const lines = getLoadingLines(lang);
      assert.ok(lines.length >= 6 && lines.length <= 8);
      for (const line of lines) {
        assertNoBannedWords(line, `${lang} loading line`);
      }
    }
  });

  it('provides 7 distinct celebration lines across the 7-day streak cycle per language', () => {
    for (const lang of ALL_LANGUAGES) {
      const seenLines = new Set<string>();
      for (let day = 1; day <= 7; day++) {
        const copy = getStreakDayCopy(day, lang);
        assert.equal(copy.day, day);
        seenLines.add(copy.celebrationLine);
        assertNoBannedWords(copy.title, `${lang} streak day ${day} title`);
        assertNoBannedWords(copy.celebrationLine, `${lang} streak day ${day} celebrationLine`);
        assertNoBannedWords(copy.toastLine, `${lang} streak day ${day} toastLine`);
      }
      assert.equal(seenLines.size, 7, `Expected 7 distinct streak lines for ${lang}`);
    }
  });

  it('provides natural buttons, friendly errors, empty states, and toasts with zero banned words', () => {
    for (const lang of ALL_LANGUAGES) {
      const copy = getUiCopy(lang);
      for (const [key, val] of Object.entries(copy)) {
        assert.ok(typeof val === 'string' && val.length > 0, `Empty value for ${lang}.${key}`);
        assertNoBannedWords(val, `${lang}.${key}`);
      }
    }
  });
});
