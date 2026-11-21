import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CHARACTERS } from '../characters';
import { GEN_Z_STORIES, getGenZCharacters, buildGenZStoryRoll } from '../data/genZStories';
import { getStoryRoll } from '../types';
import {
  stripBracketedRole,
  getFirstWord,
  deriveDefaultDisplayName,
  resolveCharacterNames,
  cleanSpeakerName,
  parseMessageToCleanParts,
} from './characterNames';
import { buildChatSystemPrompt, buildStorySummary } from './chatPayloadBuilder';

test('all 30 classic seed characters have clean displayName, fullName, roleLabel and zero brackets in names', () => {
  const classicSeed = SEED_CHARACTERS.filter((c) => !c.isGenZRomance);
  assert.equal(classicSeed.length, 30);

  for (const char of classicSeed) {
    assert.ok(char.displayName && char.displayName.trim().length > 0, `${char.id} missing displayName`);
    assert.ok(char.fullName && char.fullName.trim().length > 0, `${char.id} missing fullName`);
    assert.ok(char.roleLabel && char.roleLabel.trim().length > 0, `${char.id} missing roleLabel`);

    assert.ok(!/[()[\]]/.test(char.name), `${char.id} name has brackets: ${char.name}`);
    assert.ok(!/[()[\]]/.test(char.fullName!), `${char.id} fullName has brackets: ${char.fullName}`);
    assert.ok(!/[()[\]]/.test(char.displayName!), `${char.id} displayName has brackets: ${char.displayName}`);

    const roll = getStoryRoll(char, 'Jayed', 'English');
    assert.equal(roll.startingScene.speaker, char.displayName);
    for (const member of roll.otherCharacters) {
      assert.ok(!/[()[\]]/.test(member), `${char.id} storyRoll.otherCharacters has brackets: ${member}`);
    }
  }

  const priya = classicSeed.find((c) => c.id === 'dr-priya-nair')!;
  assert.equal(priya.displayName, 'Priya');
  assert.equal(priya.fullName, 'Dr. Priya Nair');
  assert.equal(priya.roleLabel, 'Pan-India Study Coach');
});

test('all 30 Gen Z stories and variants have clean displayName, fullName, roleLabel and storyTitle separation', () => {
  assert.equal(GEN_Z_STORIES.length, 30);
  const genZChars = getGenZCharacters();
  assert.equal(genZChars.length, 30);

  for (const story of GEN_Z_STORIES) {
    for (const variant of [story.ladka, story.ladki]) {
      assert.ok(variant.displayName && !/[()[\]]/.test(variant.displayName), `${story.id} variant missing clean displayName`);
      assert.ok(variant.fullName && !/[()[\]]/.test(variant.fullName), `${story.id} variant missing clean fullName`);
      assert.ok(variant.roleLabel, `${story.id} variant missing roleLabel`);
    }
    const roll = buildGenZStoryRoll(story, 'Riya', 'ladki');
    assert.equal(roll.startingScene.speaker, story.ladki.displayName || story.ladki.name);
    for (const member of roll.otherCharacters) {
      assert.ok(!/[()[\]]/.test(member), `${story.id} roll.otherCharacters has brackets: ${member}`);
    }
  }

  for (const c of genZChars) {
    assert.ok(c.storyTitle, `${c.id} missing storyTitle`);
    assert.ok(c.displayName, `${c.id} missing displayName`);
    assert.ok(c.fullName, `${c.id} missing fullName`);
    assert.ok(c.roleLabel, `${c.id} missing roleLabel`);
    assert.notEqual(c.name, c.storyTitle, `${c.id} name should be character name, not story title`);
  }
});

test('stripBracketedRole, getFirstWord, and deriveDefaultDisplayName behave accurately', () => {
  assert.deepEqual(stripBracketedRole('Dr. Priya Nair (Pan-India Study Coach)'), {
    cleanName: 'Dr. Priya Nair',
    extractedRole: 'Pan-India Study Coach',
  });
  assert.equal(getFirstWord('Debu Sen'), 'Debu');
  assert.equal(getFirstWord('Dr. Priya Nair'), 'Dr.');
  assert.equal(deriveDefaultDisplayName('Dr. Priya Nair'), 'Priya');
  assert.equal(deriveDefaultDisplayName('Debabrata "Debu" Sen'), 'Debu');
});

test('cleanSpeakerName and parseMessageToCleanParts strip story titles, role brackets, and full names from old and AI messages', () => {
  const ctx = {
    displayName: 'Priya',
    fullName: 'Dr. Priya Nair',
    characterName: 'Dr. Priya Nair (Pan-India Study Coach)',
    storyTitle: 'Midnight Study Session',
    storyRollTitle: 'Midnight Study Session',
    isNatok: false,
    knownSpeakers: [{ displayName: 'Priya', fullName: 'Dr. Priya Nair', name: 'Dr. Priya Nair' }],
  };

  assert.equal(cleanSpeakerName('Dr. Priya Nair (Pan-India Study Coach):', ctx), 'Priya');
  assert.equal(cleanSpeakerName('Dr. Priya Nair', ctx), 'Priya');
  assert.equal(cleanSpeakerName('Midnight Study Session', ctx), 'Priya');
  assert.equal(cleanSpeakerName('Priya (Study Coach)', ctx), 'Priya');

  const legacyBracketMsg = parseMessageToCleanParts(
    {
      text: '*She taps her pen.* Dr. Priya Nair (Pan-India Study Coach): "Let us revise chapter 3!"',
    },
    ctx
  );
  assert.equal(legacyBracketMsg.narration, 'She taps her pen.');
  assert.equal(legacyBracketMsg.turns[0].speaker, 'Priya');
  assert.equal(legacyBracketMsg.turns[0].dialogue, 'Let us revise chapter 3!');

  const legacyTitleMsg = parseMessageToCleanParts(
    {
      narration: 'Aanya smiles softly.',
      dialogue: 'Situationship 2.0: "Chalo coffee peete hain!"',
      characterName: 'Situationship 2.0',
    },
    {
      displayName: 'Aanya',
      fullName: 'Aanya Verma',
      characterName: 'Situationship 2.0',
      storyTitle: 'Situationship 2.0',
      storyRollTitle: 'Situationship 2.0',
      isNatok: false,
    }
  );
  assert.equal(legacyTitleMsg.turns[0].speaker, 'Aanya');
  assert.equal(legacyTitleMsg.turns[0].dialogue, 'Chalo coffee peete hain!');

  // Guard: regular dialogue starting with "RULE 1: ..." must NOT be treated as a speaker prefix
  const ruleLineMsg = parseMessageToCleanParts(
    {
      narration: 'Tanya points to the whiteboard.',
      dialogue: 'RULE 1: Mera dahi mat khao.',
      characterName: 'Tanya',
    },
    {
      displayName: 'Tanya',
      fullName: 'Tanya',
      storyTitle: 'Roommate Wala Rule',
    }
  );
  assert.equal(ruleLineMsg.turns[0].speaker, 'Tanya');
  assert.equal(ruleLineMsg.turns[0].dialogue, 'RULE 1: Mera dahi mat khao.');
});

test('natok mode maps narrator to Sutradhar and preserves multi-speaker short displayNames', () => {
  const natokCtx = {
    displayName: 'Isha',
    fullName: 'Isha Chatterjee',
    storyTitle: 'Borshar Raat Natok',
    isNatok: true,
    knownSpeakers: [
      { displayName: 'Isha', fullName: 'Isha Chatterjee' },
      { displayName: 'Rohan', fullName: 'Rohan Sen' },
    ],
  };

  const parsed = parseMessageToCleanParts(
    {
      narration: 'Narrator: Stage lights dim softly.',
      dialogue:
        'Narrator (Voice): "Baire brishti shuru holo."\nIsha Chatterjee (Lead): "Rohan, tumi ki shunte paccho?"\nRohan (Friend): "Hyan Isha, shunchi."',
    },
    natokCtx
  );

  assert.equal(parsed.narration, 'Stage lights dim softly.');
  assert.equal(parsed.turns.length, 3);
  assert.deepEqual(
    parsed.turns.map((t) => ({ speaker: t.speaker, isNarrator: t.isNarrator })),
    [
      { speaker: 'Sutradhar', isNarrator: true },
      { speaker: 'Isha', isNarrator: false },
      { speaker: 'Rohan', isNarrator: false },
    ]
  );
});

test('system prompt includes displayName, DisplayName: "line" rule, no story title rule, and Sutradhar for natoks', () => {
  const priya = SEED_CHARACTERS.find((c) => c.id === 'dr-priya-nair')!;
  const summary = buildStorySummary({
    character: priya,
    userName: 'Jayed',
    userRole: 'Student',
    scene: { name: 'Library', description: 'Quiet study desk' },
    metersContext: 'Affinity: 20/100',
    messages: [],
  });
  const prompt = buildChatSystemPrompt({
    character: { ...priya, isNatok: true },
    userName: 'Jayed',
    effectiveUserRole: 'Student',
    effectiveLanguage: 'English',
    langDescription: 'natural everyday English',
    coreLanguageRule: 'Reply ONLY in English.',
    storySummary: summary,
    otherCast: 'Priya, Rohan',
    nextPrefix: 'Next:',
    isAutoStory: false,
    affinityLabel: 'Affinity',
    trustLabel: 'Trust',
  });

  assert.ok(prompt.includes('displayName: "Priya"'));
  assert.ok(prompt.includes('DisplayName: "line"'));
  assert.ok(prompt.includes('Never write the story title as a speaker name.'));
  assert.ok(prompt.includes('Sutradhar'));
  assert.ok(!prompt.includes('Priya (Pan-India Study Coach):'));

  // Legacy name resolution fallback
  const legacyResolved = resolveCharacterNames({ name: 'Riya Sharma (College Senior)' });
  assert.equal(legacyResolved.displayName, 'Riya');
  assert.equal(legacyResolved.fullName, 'Riya Sharma');
  assert.equal(legacyResolved.roleLabel, 'College Senior');
});
