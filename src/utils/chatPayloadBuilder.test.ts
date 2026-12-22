import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatContents,
  buildChatSystemPrompt,
  buildChatModelConfig,
  buildStorySummary,
  createUniqueChatRequestId,
  CHAT_TEMPERATURE,
  MAX_CONVERSATION_HISTORY_MESSAGES,
} from './chatPayloadBuilder';

test('Requirement 1: createUniqueChatRequestId never produces the same ID and includes message count and latest text', () => {
  const id1 = createUniqueChatRequestId('Arre yaar kya chal raha hai?', 3);
  const id2 = createUniqueChatRequestId('Arre yaar kya chal raha hai?', 3);
  assert.notEqual(id1, id2);
  assert.ok(id1.includes('cnt3'));
  assert.ok(id1.includes('Arre_yaar_kya_chal_raha_hai?'));
});

test('Requirement 2: buildChatContents includes the last 8 messages in order and the exact latest user message as final user turn', () => {
  const allMessages = Array.from({ length: 12 }, (_, idx) => ({
    id: `m-${idx + 1}`,
    sender: idx % 2 === 0 ? 'character' : 'user',
    text: `Message number ${idx + 1}`,
  }));

  const latestTyped = 'Tumne meri kitaab kahan rakhi hai, Kabir?';
  const messagesWithLatest = [
    ...allMessages,
    { id: 'm-13', sender: 'user', text: latestTyped },
  ];

  const { contents, latestUserTextExact, historyWindowCount } = buildChatContents({
    messages: messagesWithLatest,
    latestUserMessage: latestTyped,
    isAutoStory: false,
    effectiveLanguage: 'Hinglish',
    langDescription: 'Hindi written in Roman letters',
    coreLanguageRule: 'Reply ONLY in Hinglish.',
    userName: 'Aarav',
  });

  // 8 history messages + 1 final user turn = 9 turns total
  assert.equal(historyWindowCount, MAX_CONVERSATION_HISTORY_MESSAGES);
  assert.equal(contents.length, MAX_CONVERSATION_HISTORY_MESSAGES + 1);

  // Check chronological order of the 8 history messages (messages 5..12)
  assert.equal(contents[0].parts[0].text, 'Message number 5');
  assert.equal(contents[7].parts[0].text, 'Message number 12');

  // Check final turn is role 'user' and first part is the EXACT latest user message
  const finalTurn = contents[contents.length - 1];
  assert.equal(finalTurn.role, 'user');
  assert.equal(finalTurn.parts[0].text, latestTyped);
  assert.equal(latestUserTextExact, latestTyped);
});

test('Requirement 2 & 5 & 6: buildChatSystemPrompt includes story summary, language rule, and anti-repetition instruction', () => {
  const summary = buildStorySummary({
    character: {
      name: 'Kabir',
      tagline: 'College Senior',
      personality: 'Charming and witty',
      genre: 'Romance',
    },
    userName: 'Aarav',
    userRole: 'Junior Student',
    scene: { name: 'Campus Rooftop', description: 'Warm evening breeze' },
    storyGoal: 'Discover Kabir secret notebook',
    metersContext: 'Pyaar: 25/100, Bharosa: 40/100',
    messages: [],
  });

  const systemPrompt = buildChatSystemPrompt({
    character: {
      name: 'Kabir',
      tagline: 'College Senior',
      personality: 'Charming and witty',
    },
    userName: 'Aarav',
    effectiveUserRole: 'Junior Student',
    effectiveLanguage: 'Hinglish',
    langDescription: 'Hindi written in Roman letters, the way young people in India chat, for example: Arre yaar, kya hua?',
    coreLanguageRule: 'Reply ONLY in Hinglish. Write the narration in Hinglish. Write all character dialogue in Hinglish. Do not switch to English unless the user writes in English or asks for it.',
    storySummary: summary,
    otherCast: 'Kabir (Companion)',
    nextPrefix: 'Aage:',
    isAutoStory: false,
    affinityLabel: 'Pyaar',
    trustLabel: 'Bharosa',
  });

  assert.ok(systemPrompt.includes('Do not repeat any earlier reply. React to the user\'s latest message specifically.'));
  assert.ok(systemPrompt.includes('Reply ONLY in Hinglish.'));
  assert.ok(systemPrompt.includes('STORY SUMMARY:'));
  assert.ok(systemPrompt.includes('Discover Kabir secret notebook'));
});

test('Requirement 5: buildChatModelConfig uses temperature ~0.9, no fixed seed, bounded maxOutputTokens, and minimal thinking', () => {
  const normalChatCfg = buildChatModelConfig('Test system instruction', {
    mode: 'chat',
    responseFormat: 'stream',
  });
  assert.equal(normalChatCfg.temperature, CHAT_TEMPERATURE);
  assert.equal(normalChatCfg.seed, undefined);
  assert.equal(normalChatCfg.maxOutputTokens, 320);
  assert.equal(normalChatCfg.responseMimeType, undefined);
  assert.ok(normalChatCfg.thinkingConfig);

  const storyCfg = buildChatModelConfig('Test system instruction', {
    mode: 'story',
    responseFormat: 'json',
  });
  assert.equal(storyCfg.maxOutputTokens, 550);
  assert.equal(storyCfg.responseMimeType, 'application/json');

  const longCfg = buildChatModelConfig('Test system instruction', {
    mode: 'chat',
    userMessage: 'Please tell me a long detailed story',
  });
  assert.equal(longCfg.maxOutputTokens, 750);
});
