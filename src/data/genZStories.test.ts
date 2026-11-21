import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEN_Z_STORIES,
  getGenZCharacters,
  getGenZStoryById,
  resolveGenZVariant,
  resolveInitialPartnerPreference,
  getStoryAudience,
  getAudienceBadgeLabel,
  matchesAudienceSection,
  sortCharactersByUserGender,
  getGenZInitialMeters,
  evaluateGenZStoryEnding,
  buildGenZStoryRoll,
} from './genZStories';
import { SEED_CHARACTERS } from '../characters';

test('all 30 Hinglish stories (gz01-gz20, hm01-hm05, hr01-hr05) exist with required metadata, audience tags, and Hinglish tags', () => {
  assert.equal(GEN_Z_STORIES.length, 30);
  const expectedGzIds = Array.from({ length: 20 }, (_, i) => `gz${String(i + 1).padStart(2, '0')}`);
  const expectedHmIds = Array.from({ length: 5 }, (_, i) => `hm${String(i + 1).padStart(2, '0')}`);
  const expectedHrIds = Array.from({ length: 5 }, (_, i) => `hr${String(i + 1).padStart(2, '0')}`);
  assert.deepEqual(
    GEN_Z_STORIES.map((s) => s.id),
    [...expectedGzIds, ...expectedHmIds, ...expectedHrIds]
  );

  // Verify audience tags
  for (const id of expectedGzIds) {
    assert.equal(getGenZStoryById(id)?.audience, 'both');
  }
  for (const id of expectedHmIds) {
    assert.equal(getGenZStoryById(id)?.audience, 'male');
  }
  for (const id of expectedHrIds) {
    assert.equal(getGenZStoryById(id)?.audience, 'female');
  }

  const chars = getGenZCharacters();
  assert.equal(chars.length, 30);
  for (const c of chars) {
    assert.equal(c.language, 'Hinglish');
    assert.ok(c.tags.includes('Gen Z Romance'), `Missing Gen Z Romance tag on ${c.id}`);
    assert.ok(c.tags.includes('Hinglish'), `Missing Hinglish tag on ${c.id}`);
    assert.ok(c.isGenZRomance, `Missing isGenZRomance flag on ${c.id}`);
  }

  assert.equal(
    getGenZStoryById('gz03')?.posterUrl,
    '/assets/aistudio/gz03_Chai_Aur_Chaos_Cafe_78e89001.png'
  );
});

test('audience adaptation and resolveInitialPartnerPreference skip choice card when user gender is known or story is For Him / For Her', () => {
  const gz01 = getGenZStoryById('gz01')!;
  const hm01 = getGenZStoryById('hm01')!;
  const hr01 = getGenZStoryById('hr01')!;

  // hm01 (For Him) always starts directly with Naina ('ladki')
  assert.equal(resolveInitialPartnerPreference(hm01, 'male'), 'ladki');
  assert.equal(resolveInitialPartnerPreference(hm01, 'unspecified'), 'ladki');
  assert.equal(resolveGenZVariant(hm01, undefined, 'male').name, 'Naina');

  // hr01 (For Her) always starts directly with Aarav ('ladka')
  assert.equal(resolveInitialPartnerPreference(hr01, 'female'), 'ladka');
  assert.equal(resolveInitialPartnerPreference(hr01, 'unspecified'), 'ladka');
  assert.equal(resolveGenZVariant(hr01, undefined, 'female').name, 'Aarav');

  // gz01 (audience: 'both') adapts automatically for male/female and asks only for 'unspecified'
  assert.equal(resolveInitialPartnerPreference(gz01, 'male'), 'ladki');
  assert.equal(resolveInitialPartnerPreference(gz01, 'female'), 'ladka');
  assert.equal(resolveInitialPartnerPreference(gz01, 'unspecified'), null);
  assert.equal(resolveInitialPartnerPreference(gz01, undefined), null);

  assert.equal(resolveGenZVariant(gz01, undefined, 'male').name, 'Aanya');
  assert.equal(resolveGenZVariant(gz01, undefined, 'female').name, 'Aarav');
});

test('both For Him and For Her sections contain all required genres and badge labels match audience', () => {
  const forHimStories = SEED_CHARACTERS.filter((c) => matchesAudienceSection(c, 'for_him'));
  const forHerStories = SEED_CHARACTERS.filter((c) => matchesAudienceSection(c, 'for_her'));

  assert.ok(forHimStories.some((c) => c.id === 'hm01'));
  assert.ok(!forHimStories.some((c) => c.id === 'hr01'));
  assert.ok(forHerStories.some((c) => c.id === 'hr01'));
  assert.ok(!forHerStories.some((c) => c.id === 'hm01'));

  const requiredGenres = [
    'comedy',
    'mystery',
    'fantasy',
    'sports',
    'slow burn',
    'workplace',
    'road trip',
    'small town',
  ];

  const hasGenre = (list: typeof SEED_CHARACTERS, g: string) =>
    list.some(
      (c) =>
        c.genre.toLowerCase().includes(g) ||
        c.tags.some((t) => t.toLowerCase().includes(g))
    );

  for (const g of requiredGenres) {
    assert.ok(hasGenre(forHimStories, g), `For Him section missing genre ${g}`);
    assert.ok(hasGenre(forHerStories, g), `For Her section missing genre ${g}`);
  }

  // Verify badge labels
  assert.equal(getAudienceBadgeLabel({ id: 'hm01', audience: 'male' }), 'For Him');
  assert.equal(getAudienceBadgeLabel({ id: 'hr01', audience: 'female' }), 'For Her');
  assert.equal(getAudienceBadgeLabel({ id: 'gz01', audience: 'both' }), 'For Everyone');

  // Verify sorting puts matching gender stories first when showAllStories is false
  const sortedForMale = sortCharactersByUserGender(SEED_CHARACTERS, 'male', false);
  assert.equal(getStoryAudience(sortedForMale[0]), 'male');

  const sortedForFemale = sortCharactersByUserGender(SEED_CHARACTERS, 'female', false);
  assert.equal(getStoryAudience(sortedForFemale[0]), 'female');
});

test('partner preference adapts love interest name and opening scene for Ladka, Ladki, and Koi bhi', () => {
  const gz01 = getGenZStoryById('gz01')!;
  assert.equal(resolveGenZVariant(gz01, 'ladka').name, 'Aarav');
  assert.equal(resolveGenZVariant(gz01, 'ladki').name, 'Aanya');
  assert.equal(resolveGenZVariant(gz01, 'koi_bhi').name, 'Aanya');

  const gz11 = getGenZStoryById('gz11')!;
  const rollBoy = buildGenZStoryRoll(gz11, 'Riya', 'ladka');
  assert.equal(rollBoy.startingScene.speaker, 'Neil');
  assert.ok(rollBoy.startingScene.dialogue.includes('Team mein swagat hai, Riya'));
  assert.ok(rollBoy.startingScene.dialogue.includes("'sir'"));

  const rollGirl = buildGenZStoryRoll(gz11, 'Riya', 'ladki');
  assert.equal(rollGirl.startingScene.speaker, 'Neha');
  assert.ok(rollGirl.startingScene.dialogue.includes('Team mein swagat hai, Riya'));
  assert.ok(rollGirl.startingScene.dialogue.includes("'ma'am'"));
});

test('Gen Z initial meters start at Spark = 20 and Bharosa = 30, and evaluate happy, sad/friends, and surprise endings', () => {
  const initial = getGenZInitialMeters();
  assert.equal(initial.length, 2);
  assert.equal(initial[0].id, 'spark');
  assert.equal(initial[0].name, 'Spark');
  assert.equal(initial[0].value, 20);
  assert.equal(initial[1].id, 'bharosa');
  assert.equal(initial[1].name, 'Bharosa');
  assert.equal(initial[1].value, 30);

  // Ongoing state
  const ongoing = evaluateGenZStoryEnding(initial);
  assert.equal(ongoing.isEnded, false);

  // Happy ending when both Spark and Bharosa are high
  const happy = evaluateGenZStoryEnding([
    { id: 'spark', name: 'Spark', value: 85 },
    { id: 'bharosa', name: 'Bharosa', value: 82 },
  ]);
  assert.equal(happy.isEnded, true);
  assert.equal(happy.endingKind, 'happy');

  // Sad / Just friends ending when one meter is very low
  const sad = evaluateGenZStoryEnding([
    { id: 'spark', name: 'Spark', value: 4 },
    { id: 'bharosa', name: 'Bharosa', value: 35 },
  ]);
  assert.equal(sad.isEnded, true);
  assert.equal(sad.endingKind, 'sad_friends');

  // Surprise ending
  const surprise = evaluateGenZStoryEnding(
    [
      { id: 'spark', name: 'Spark', value: 55 },
      { id: 'bharosa', name: 'Bharosa', value: 55 },
    ],
    'surprise'
  );
  assert.equal(surprise.isEnded, true);
  assert.equal(surprise.endingKind, 'surprise');
});
