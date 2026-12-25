// Card #418: a plant the text calls emergency-only is looked at, never picked
// or prepared, and Desert Survival shows the grown-up safety line.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import QUESTS from '../src/renderer/game/data/quests.js';
import { RECIPES, craft } from '../src/renderer/game/systems/craftingSystem.js';
import { decideForage } from '../src/renderer/game/systems/forageDecision.js';
import { advanceQuest } from '../src/renderer/game/systems/questSystem.js';

const quest = QUESTS.desert_survival;
const at = (id) => quest.steps.findIndex((s) => s.id === id);
const on = (id, extra = {}) => ({
  activeQuest: { id: quest.id, stepIndex: at(id), stepId: id },
  inventory: [],
  observations: [],
  ...extra,
});

test('no quest has the child gather or prepare barrel cactus', () => {
  for (const q of Object.values(QUESTS)) {
    for (const s of q.steps) {
      assert.notEqual(s.requiredItem, 'barrel_cactus_pulp', `${q.id}/${s.id}`);
      for (const ingredient of RECIPES[s.requiredRecipe]?.ingredients ?? []) {
        assert.notEqual(ingredient, 'barrel_cactus_pulp', `${q.id}/${s.id}`);
      }
    }
  }
});

test('looking at it finishes the step and puts nothing in the pack', () => {
  const state = on('find_barrel');
  for (const pickedThisVisit of [false, true]) {
    assert.equal(decideForage({ state, species: 'barrel_cactus', pickedThisVisit }).item, null);
  }
  assert.equal(advanceQuest(state).ok, false, 'must actually look');
  const looked = advanceQuest({ ...state, observations: ['barrel_cactus'] });
  assert.equal(looked.state.activeQuest.stepIndex, at('learn_risk'));
});

test('the jelly is made from prickly pear alone', () => {
  const made = craft('hydration_jelly', ['prickly_pear_fruit']);
  assert.equal(made.success, true);
  assert.deepEqual(made.inventory, ['hydration_jelly']);
});

test('the grown-up line is in what the child reads', () => {
  const say = (id) => quest.steps[at(id)].text;
  assert.match(say('talk_survival'), /ask a grown-up before you touch or taste any wild plant/);
  assert.match(say('learn_risk'), /real emergency only.*We leave it growing/);
  assert.match(say('craft_jelly'), /Ask a grown-up/);
  assert.match(say('complete_survival'), /ask a grown-up before you taste a wild plant/);
});
