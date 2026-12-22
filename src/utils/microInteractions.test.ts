import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNaturalTypingDelayMs,
  formatCharacterTypingLabel,
  splitReplyIntoBubbles,
  isBigMeterChange,
  computeMeterCountSteps,
  computeStaggerDelayMs,
  setSharedPosterOrigin,
  consumeSharedPosterOrigin,
} from './microInteractions';

test('Fast chat: computeNaturalTypingDelayMs returns 0ms (no artificial wait)', () => {
  assert.equal(computeNaturalTypingDelayMs('Haan bilkul!'), 0);
  assert.equal(
    computeNaturalTypingDelayMs(
      'Arre suno na, aaj shaam ko chai tapri pe milte hain aur poori baat karte hain.'
    ),
    0
  );
  assert.equal(computeNaturalTypingDelayMs('x'.repeat(1000)), 0);
});

test('Requirement 4: formatCharacterTypingLabel includes the character name', () => {
  assert.equal(formatCharacterTypingLabel('Isha'), 'Isha is typing...');
  assert.equal(formatCharacterTypingLabel('  Aarav  '), 'Aarav is typing...');
  assert.equal(formatCharacterTypingLabel(''), 'Friend is typing...');
});

test('Requirement 4: splitReplyIntoBubbles keeps short reply in 1 bubble and splits long reply into 2 or 3 bubbles', () => {
  const shortResult = splitReplyIntoBubbles({
    narration: 'She smiles over her cutting chai.',
    dialogue: 'Chalo phir aaj kuch naya try karte hain!',
    characterName: 'Isha',
  });
  assert.equal(shortResult.length, 1);
  assert.equal(shortResult[0].narration, 'She smiles over her cutting chai.');
  assert.equal(shortResult[0].dialogue, 'Chalo phir aaj kuch naya rapido try karte hain!'.replace(' rapido', ''));

  const twoBubbleResult = splitReplyIntoBubbles({
    narration: 'Rain taps against the cafe glass as she leans forward.',
    dialogue:
      'Sach bataun toh mujhe bilkul umeed nahi thi ki tum is waqt yahan aaoge! Jab se subah tumhara message dekha tha, tab se dimaag mein bas yahi chal raha tha ki aaj milkar saari baat clear kar lenge.',
    characterName: 'Isha',
  });
  assert.equal(twoBubbleResult.length, 2);
  assert.equal(twoBubbleResult[0].narration, 'Rain taps against the cafe glass as she leans forward.');
  assert.equal(twoBubbleResult[1].narration, undefined);
  assert.ok(twoBubbleResult[0].dialogue.length > 0);
  assert.ok(twoBubbleResult[1].dialogue.length > 0);

  const threeBubbleResult = splitReplyIntoBubbles({
    narration: 'The festival lights flicker across the rooftop.',
    dialogue:
      'Dekho yaar, main pichhle hafte se yeh baat chhupa rahi thi kyunki mujhe darr tha tum kya sochoge. Par aaj jab tumne khud pooch liya hai toh main jhooth nahi bolungi! Mujhe tumhare saath waqt bitana sabse zyada pasand hai, aur main chahti hoon hum is kahani ko aage le jaayein.',
    characterName: 'Isha',
  });
  assert.equal(threeBubbleResult.length, 3);
  assert.ok(threeBubbleResult[0].text.includes('Isha:'));
  assert.ok(threeBubbleResult[1].text.includes('Isha:'));
  assert.ok(threeBubbleResult[2].text.includes('Isha:'));
});

test('Requirement 5: meter count steps and big change flash detection', () => {
  assert.equal(isBigMeterChange(2), false);
  assert.equal(isBigMeterChange(-3), false);
  assert.equal(isBigMeterChange(4), true);
  assert.equal(isBigMeterChange(-5), true);

  const upSteps = computeMeterCountSteps(20, 24);
  assert.deepEqual(upSteps, [21, 22, 23, 24]);

  const downSteps = computeMeterCountSteps(30, 27);
  assert.deepEqual(downSteps, [29, 28, 27]);
});

test('Requirement 2 & 3: stagger delay (40ms apart) and shared poster origin consumption', () => {
  assert.equal(computeStaggerDelayMs(0), 0);
  assert.equal(computeStaggerDelayMs(1), 40);
  assert.equal(computeStaggerDelayMs(3), 120);
  assert.equal(computeStaggerDelayMs(15), 320); // capped at maxItems=8 -> 320ms

  setSharedPosterOrigin({
    characterId: 'gz03',
    rect: { left: 20, top: 100, width: 180, height: 240 },
    timestamp: Date.now(),
  });
  const matched = consumeSharedPosterOrigin('gz03');
  assert.ok(matched);
  assert.equal(matched?.characterId, 'gz03');
  const secondConsume = consumeSharedPosterOrigin('gz03');
  assert.equal(secondConsume, null);
});
