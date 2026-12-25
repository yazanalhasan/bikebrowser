import test from 'node:test';
import assert from 'node:assert/strict';

import { answerRaft, raftDialog } from '../src/renderer/game/systems/raftTrial.js';

const pick = (dialog, correct) => answerRaft(dialog, dialog.choices.findIndex((c) => c.correct === correct));

test('the raft passes only after a right hull and then a right cargo placement', () => {
  const hull = raftDialog('hull');
  const sunk = pick(hull, false);
  assert.equal(sunk.passed, false);
  assert.equal(sunk.dialog.step.stage, 'hull');
  assert.equal(sunk.dialog.quizFeedbackTone, 'wrong');

  const cargo = pick(hull, true);
  assert.equal(cargo.passed, false, 'a floating hull alone is not a finished test');
  assert.equal(cargo.dialog.step.stage, 'cargo');

  const tipped = pick(cargo.dialog, false);
  assert.equal(tipped.passed, false);
  assert.equal(tipped.dialog.step.stage, 'cargo');

  assert.deepEqual(pick(cargo.dialog, true), { passed: true });
});

test('closing the box or a foreign dialog passes nothing', () => {
  assert.equal(answerRaft(raftDialog('cargo'), null), null);
  assert.equal(answerRaft({ step: { type: 'quiz' }, choices: [{ correct: true }] }, 0), null);
});
