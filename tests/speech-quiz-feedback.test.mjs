/**
 * Card #531: quiz feedback and hints are spoken once per answer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { nextDialogSpeech } from '../src/renderer/game/services/dialogSpeech.js';

const choices = [{ label: 'Brakes' }, { label: 'Pedals' }];
const question = { text: 'What does the chain do?', choices, step: { type: 'quiz' } };
const wrong = (attempts, quizHint = null) => ({
  ...question, quizFeedback: 'Hmm, not quite', quizHint, quizAttempts: attempts,
});

test('a wrong answer says the feedback, and the hint from the second miss', () => {
  const asked = nextDialogSpeech(question);
  assert.equal(asked.text, 'What does the chain do? Option 1: Brakes. Option 2: Pedals.');

  const first = nextDialogSpeech(wrong(1), asked);
  assert.equal(first.text, 'Hmm, not quite');

  const second = nextDialogSpeech(wrong(2, 'Think about the wheel.'), first);
  assert.equal(second.text, 'Hmm, not quite. Think about the wheel.');

  const third = nextDialogSpeech(wrong(3, 'Think about the wheel.'), second);
  assert.equal(third.text, 'Hmm, not quite. Think about the wheel.');
  assert.equal(nextDialogSpeech(wrong(3, 'Think about the wheel.'), third), null);
});

test('a right answer says its feedback, then the next line', () => {
  const said = nextDialogSpeech(
    { text: 'Now apply lube.', quizFeedback: 'Correct! Nice thinking, Zuzu!' },
    nextDialogSpeech(question),
  );
  assert.equal(said.text, 'Correct! Nice thinking, Zuzu! Now apply lube.');
});

test('an explanation shown twice is said once', () => {
  const said = nextDialogSpeech({
    text: 'It drives the wheel.',
    quizFeedback: 'Correct! Nice thinking, Zuzu! It drives the wheel.',
  });
  assert.equal(said.text, 'Correct! Nice thinking, Zuzu! It drives the wheel.');
});
