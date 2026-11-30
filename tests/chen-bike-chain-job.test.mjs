// Repair-scenes brief, section 3.2 (code side): Mr. Chen's chain job can
// be worked on at his bike, and its open-job badge is painted art, not
// the words FIX and OIL. No quest step is added, renamed or reordered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import QUESTS from '../src/renderer/game/data/quests.js';
import ITEMS from '../src/renderer/game/data/items.js';
import { advanceQuest, getCurrentStep } from '../src/renderer/game/systems/questSystem.js';
import { shownChoices } from '../src/renderer/game/systems/quiz/quizOrder.js';
import {
  CHAIN_ASK_FIRST, CHAIN_QUEST_ID, CHAIN_TOOL_STEPS, chenBikeChainTurn,
} from '../src/renderer/game/systems/parkedBikeTurn.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const street = read('src/renderer/game/scenes/StreetBlockScene.js');
const stepById = (id) => QUESTS.chain_repair.steps.find((s) => s.id === id);
const at = (id) => ({
  activeQuest: { id: CHAIN_QUEST_ID, stepIndex: QUESTS.chain_repair.steps.findIndex((s) => s.id === id) },
  completedQuests: ['flat_tire_repair'],
});

test('the chain quest is the same seven steps in the same order', () => {
  assert.deepEqual(QUESTS.chain_repair.steps.map((s) => s.id),
    ['talk', 'inspect', 'reading', 'use_wrench', 'quiz', 'use_lube', 'complete']);
  assert.equal(stepById('use_wrench').requiredItem, 'wrench');
  assert.equal(stepById('use_lube').requiredItem, 'chain_lube');
  // The close-up does not exist yet, so the reading step is still words.
  assert.equal(stepById('reading').type, 'dialogue');
});

test('before the job is started, the bike says to ask Mr. Chen first', () => {
  assert.deepEqual(chenBikeChainTurn({ completedQuests: [] }, null), { kind: 'ask_first', line: CHAIN_ASK_FIRST });
  assert.match(CHAIN_ASK_FIRST, /ask him what happened first/);
});

test('during the job: look, then read, then use each tool at the bike', () => {
  assert.deepEqual(chenBikeChainTurn(at('talk'), stepById('talk')), { kind: 'advance' });
  assert.deepEqual(chenBikeChainTurn(at('inspect'), stepById('inspect')), { kind: 'advance' });
  assert.deepEqual(chenBikeChainTurn(at('reading'), stepById('reading')), { kind: 'show_step' });
  const wrench = chenBikeChainTurn(at('use_wrench'), stepById('use_wrench'));
  assert.deepEqual([wrench.kind, wrench.stepId, wrench.sfx], ['use_tool', 'use_wrench', 'wrench_turn']);
  assert.deepEqual(chenBikeChainTurn(at('quiz'), stepById('quiz')), { kind: 'show_step' });
  const lube = chenBikeChainTurn(at('use_lube'), stepById('use_lube'));
  assert.deepEqual([lube.kind, lube.stepId, lube.sfx], ['use_tool', 'use_lube', 'chain_click']);
  assert.deepEqual(chenBikeChainTurn(at('complete'), stepById('complete')), { kind: 'show_step' });
});

test('when the close-up exists, the bike opens it on the reading step', () => {
  const explainer = { id: 'reading', type: 'explainer', explainerId: 'chain_off' };
  assert.deepEqual(chenBikeChainTurn(at('reading'), explainer), { kind: 'explainer', explainerId: 'chain_off' });
});

test('the bike keeps out of it when the tap is not about the chain job', () => {
  // Done: the motor lines and the idle line take over, as before.
  assert.equal(chenBikeChainTurn({ completedQuests: ['chain_repair'] }, null), null);
  assert.equal(chenBikeChainTurn({ completedQuests: ['chain_repair'], activeQuest: { id: 'engine_cleaning', stepIndex: 0 } }, {}), null);
  // Busy with another job: not this bike's business.
  assert.equal(chenBikeChainTurn({ completedQuests: [], activeQuest: { id: 'flat_tire_repair', stepIndex: 2 } }, {}), null);
});

test('the tool lines are plain speech and the tools are real items with real sounds', () => {
  const audio = read('src/renderer/game/audio/audioManifest.js');
  for (const [stepId, tool] of Object.entries(CHAIN_TOOL_STEPS)) {
    assert.ok(ITEMS[stepById(stepId).requiredItem]);
    assert.ok(audio.includes(`'${tool.sfx}'`), `${tool.sfx} is not a sound`);
    assert.match(tool.line, /^[A-Za-z' ,.]+$/);
  }
});

test('the whole job can be done through the quest engine in the order the bike offers it', () => {
  // (startQuest reads the build environment, so the test starts from the
  // state it leaves: step 0 of the quest.)
  let state = {
    ...at('talk'), inventory: ['wrench', 'chain_lube'],
    zuzubucks: 0, xp: 0, reputation: 0, journal: [], observations: [], upgrades: [],
  };
  const seen = [];
  for (let guard = 0; guard < 12 && state.activeQuest; guard += 1) {
    const step = getCurrentStep(state);
    const turn = chenBikeChainTurn(state, step);
    seen.push(`${step.id}:${turn.kind}`);
    if (step.type === 'quiz') {
      // Answers are shown in a shuffled order; answer the way a child does.
      const correct = shownChoices(step).findIndex((c) => c.correct);
      const res = advanceQuest(state, correct);
      assert.ok(res.ok, res.message);
      state = res.state;
    } else {
      const res = advanceQuest(state);
      assert.ok(res.ok, `${step.id}: ${res.message}`);
      state = res.state;
    }
  }
  assert.deepEqual(seen, ['talk:advance', 'inspect:advance', 'reading:show_step', 'use_wrench:use_tool',
    'quiz:show_step', 'use_lube:use_tool', 'complete:show_step']);
  assert.ok(state.completedQuests.includes(CHAIN_QUEST_ID));
});

test('a tool step at the bike without the tool is refused by the engine, not skipped', () => {
  const state = { ...at('use_wrench'), inventory: [] };
  const res = advanceQuest(state);
  assert.equal(res.ok, false);
  assert.ok(res.message && res.message.length > 5);
});

test('the scene routes the bike through the turn, and the badge is the painted one', () => {
  assert.match(street, /const turn = chenBikeChainTurn\(state, step\);\s+if \(turn\) \{\s+this\._chenBikeChainTurn\(turn, state, step, audioMgr\);/);
  assert.match(street, /this\._chenBike = chenBikeOpenJob && hasArt\(this, ART\.ui_exclaim\)\s+\? addArt\(this, ART\.ui_exclaim, o\.x \+ 62, o\.y - 7, \{ anchor: 'icon', depth: 45, maxPx: 30 \}\)\s+: null;/);
  // The words are gone, and so is the function that set them in type.
  assert.equal(/'FIX'|'OIL'/.test(street), false);
  assert.equal(street.includes('_drawBikeBadge'), false);
  // Motor cleaning still works at the bike, ahead of the chain turn.
  assert.ok(street.indexOf("step?.id === 'clean_motor'") < street.indexOf('chenBikeChainTurn(state, step)'));
  // The badge comes off when the job is done.
  assert.match(street, /if \(state\.completedQuests\?\.includes\('chain_repair'\) && !motorStepOpen\) \{\s+this\._clearChenBikeBadge\(\);/);
});
