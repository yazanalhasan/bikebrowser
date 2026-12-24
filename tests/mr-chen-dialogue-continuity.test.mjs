import test from 'node:test';
import assert from 'node:assert/strict';

import QUESTS from '../src/renderer/game/data/quests.js';
import { getFallbackDialogue } from '../src/renderer/game/data/npcDialogueTemplates.js';
import { dialogForStep } from '../src/renderer/game/systems/questDialog.js';

const BANDS = ['starter', 'guided', 'builder', 'advanced'];

test('Mr. Chen talk step does not claim Mrs. Ramirez tire is fixed before flat_tire_repair is completed', () => {
  const step = QUESTS.chain_repair.steps[0];
  assert.equal(step.id, 'talk');

  const beforeState = {
    activeQuest: { id: 'chain_repair', stepIndex: 0 },
    completedQuests: [],
  };
  const dialog = dialogForStep(step, beforeState, 'Mr. Chen', { giverPresent: true });
  assert.equal(dialog.speaker, 'Mr. Chen');
  assert.match(dialog.text, /chain/i);
  assert.doesNotMatch(
    dialog.text,
    /ramirez|fixed.*tire/i,
    'Mr. Chen must not mention fixing Mrs. Ramirez\'s tire before flat_tire_repair is completed',
  );
});

test('Mr. Chen talk step acknowledges Mrs. Ramirez tire repair once flat_tire_repair is completed', () => {
  const step = QUESTS.chain_repair.steps[0];
  const afterState = {
    activeQuest: { id: 'chain_repair', stepIndex: 0 },
    completedQuests: ['flat_tire_repair'],
  };
  const dialog = dialogForStep(step, afterState, 'Mr. Chen', { giverPresent: true });
  assert.equal(dialog.speaker, 'Mr. Chen');
  assert.match(dialog.text, /Mrs\. Ramirez's tire/i);
});

test('Mr. Chen fallback dialogue templates never unconditionally claim Mrs. Ramirez tire was fixed', () => {
  for (const band of BANDS) {
    const fb = getFallbackDialogue('chain_repair', 'talk', band);
    assert.ok(fb, `fallback exists for band ${band}`);
    assert.doesNotMatch(
      fb.spokenLine || '',
      /ramirez|fixed.*tire/i,
      `spokenLine for band ${band} must not assume flat_tire_repair is completed`,
    );
    assert.doesNotMatch(
      fb.captionLine || '',
      /ramirez|fixed.*tire/i,
      `captionLine for band ${band} must not assume flat_tire_repair is completed`,
    );
  }
});

test('dialogForStep leaves steps without textWhenCompleted unchanged', () => {
  const plainStep = { id: 'plain', type: 'dialogue', text: 'Hello Zuzu!' };
  const dialog = dialogForStep(
    plainStep,
    { activeQuest: { id: 'x', stepIndex: 0 }, completedQuests: ['flat_tire_repair'] },
    'Mr. Chen',
    { giverPresent: true },
  );
  assert.equal(dialog.text, 'Hello Zuzu!');
});
