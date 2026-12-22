import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SMART_RETRY_DELAYS_MS,
  STREAM_META_DELIMITER,
  StreamDelimiterSplitter,
  buildCompactRollingSummary,
  extractDisplayDraftFromStreamText,
  parseSseEvents,
  parseStreamMetaJson,
  shouldRefreshRollingSummary,
  shouldRetryStatus,
  userRequestedLongReply,
} from './chatSpeedUtils';

test('Smart retry: only retries 429 or temporary 5xx, waits 1s then 3s (max 2 retries)', () => {
  assert.deepEqual([...SMART_RETRY_DELAYS_MS], [1000, 3000]);
  assert.equal(shouldRetryStatus(429), true);
  assert.equal(shouldRetryStatus(500), true);
  assert.equal(shouldRetryStatus(502), true);
  assert.equal(shouldRetryStatus(503), true);
  assert.equal(shouldRetryStatus(504), true);
  assert.equal(shouldRetryStatus(400), false);
  assert.equal(shouldRetryStatus(401), false);
  assert.equal(shouldRetryStatus(403), false);
  assert.equal(shouldRetryStatus(404), false);
});

test('StreamDelimiterSplitter never leaks delimiter across chunk boundaries', () => {
  const splitter = new StreamDelimiterSplitter(STREAM_META_DELIMITER);
  const chunks = [
    '*She smiles.* ',
    'Isha: "Arre suno!"\n<<<M',
    'ETA>>>\n{"meters":[{"id":"spark","value":22,"delta":2}],',
    '"quickReplies":["Haan","Nahi","Batao"]}',
  ];

  let visible = '';
  for (const ch of chunks) {
    visible += splitter.push(ch);
  }
  const done = splitter.finish();
  visible += done.remainingStoryDelta;

  assert.equal(visible.includes('<<<'), false);
  assert.equal(visible.includes('META>>>'), false);
  assert.equal(done.storyText, '*She smiles.* Isha: "Arre suno!"');
  const parsed = parseStreamMetaJson(done.metaJsonText);
  assert.ok(parsed);
  assert.equal(parsed?.meters?.[0]?.value, 22);
  assert.deepEqual(parsed?.quickReplies, ['Haan', 'Nahi', 'Batao']);
});

test('parseSseEvents handles fragmented SSE chunks cleanly', () => {
  const first = parseSseEvents('event: delta\ndata: {"text":"Hello "}\n\nevent: del');
  assert.equal(first.events.length, 1);
  assert.equal(first.events[0].event, 'delta');
  assert.equal(first.events[0].data, '{"text":"Hello "}');

  const second = parseSseEvents(`${first.remainder}ta\ndata: {"text":"world"}\n\n`);
  assert.equal(second.events.length, 1);
  assert.equal(second.events[0].event, 'delta');
  assert.equal(second.events[0].data, '{"text":"world"}');
  assert.equal(second.remainder, '');
});

test('extractDisplayDraftFromStreamText formats partial narration and dialogue cleanly', () => {
  const partialNarration = extractDisplayDraftFromStreamText('*Isha laughs softly', 'Isha');
  assert.equal(partialNarration.narration, 'Isha laughs softly');
  assert.equal(partialNarration.dialogue, '');

  const fullDraft = extractDisplayDraftFromStreamText(
    '*Isha laughs softly.* Isha: "Chai peete hain?"',
    'Isha'
  );
  assert.equal(fullDraft.narration, 'Isha laughs softly.');
  assert.equal(fullDraft.dialogue, 'Chai peete hain?');
});

test('Rolling summary refresh triggers every 10 messages and compacts older lines', () => {
  assert.equal(shouldRefreshRollingSummary(5, 0), false);
  assert.equal(shouldRefreshRollingSummary(10, 0), true);
  assert.equal(shouldRefreshRollingSummary(15, 10), false);
  assert.equal(shouldRefreshRollingSummary(20, 10), true);

  const msgs = Array.from({ length: 12 }, (_, i) => ({
    sender: i % 2 === 0 ? 'user' : 'character',
    text: `Turn ${i + 1}`,
  }));
  const summary = buildCompactRollingSummary(msgs, '', 'Aarav', 'Isha', 8);
  assert.ok(summary.includes('Aarav: Turn 1'));
  assert.ok(!summary.includes('Turn 12'));
});

test('userRequestedLongReply detects explicit long/detailed requests', () => {
  assert.equal(userRequestedLongReply('Haan yaar kya hua?'), false);
  assert.equal(userRequestedLongReply('Tell me the full story in detail'), true);
  assert.equal(userRequestedLongReply('Thoda lamba jawab do'), true);
  assert.equal(userRequestedLongReply('বিস্তারিত বলো'), true);
});
