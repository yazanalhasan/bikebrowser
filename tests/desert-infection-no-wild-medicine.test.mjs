// Card #285 (PT25): Desert Infection must never reward a child for using a
// wild plant on a sick person. The quest teaches: tell a grown-up, who calls
// a doctor.
import test from 'node:test';
import assert from 'node:assert/strict';

import QUESTS from '../src/renderer/game/data/quests.js';
import { KNOWLEDGE_CONCEPTS } from '../src/renderer/game/data/knowledgeConcepts.js';
import { advanceQuest, startQuest } from '../src/renderer/game/systems/questSystem.js';
import { shownChoices } from '../src/renderer/game/systems/quiz/quizOrder.js';

const quest = QUESTS.desert_infection;
const PLANT_AS_MEDICINE = /creosote|antimicrobial|germ-fighting|fights? (germs|bacteria)|plants? can fight|kills? bacteria/i;

const allText = [
  quest.description,
  ...quest.steps.flatMap((s) => [s.text, s.hint]),
].filter(Boolean).join('\n');

test('no step asks for a plant or item, and none presents a plant as medicine', () => {
  for (const step of quest.steps) {
    assert.ok(!['forage', 'use_item', 'craft'].includes(step.type), `${step.id} is ${step.type}`);
    assert.equal(step.requiredItem, undefined, step.id);
  }
  assert.doesNotMatch(allText, PLANT_AS_MEDICINE);
});

test('the recovery comes from a grown-up and a doctor', () => {
  assert.match(quest.steps.at(-1).text, /grown-up.*doctor/is);
});

test('only "tell a grown-up" moves the quest on; then it can be finished', () => {
  let state = startQuest({
    inventory: [], upgrades: [], completedQuests: [], activeQuest: null,
    journal: [], zuzubucks: 0, reputation: 0,
  }, 'desert_infection');
  let askedForHelp = false;
  while (state.activeQuest) {
    const step = quest.steps[state.activeQuest.stepIndex];
    let index;
    if (step.type === 'quiz') {
      const choices = shownChoices(step);
      index = choices.findIndex((c) => c.correct);
      if (step.id === 'get_help') {
        askedForHelp = true;
        assert.match(choices[index].label, /grown-up.*doctor/i);
        choices.forEach((c, i) => {
          if (!c.correct) assert.equal(advanceQuest(state, i).ok, false, c.label);
        });
      }
    }
    const result = advanceQuest(state, index);
    assert.equal(result.ok, true, step.id);
    state = result.state;
  }
  assert.equal(askedForHelp, true);
  assert.deepEqual(state.completedQuests, ['desert_infection']);
  assert.deepEqual(state.inventory, []);
});

// Saves only run the step migration once (v6 to v7), so a child part way
// through keeps a bare number. The steps must stay where they were.
test('the quest keeps six steps, so a saved step number still fits', () => {
  assert.equal(quest.steps.length, 6);
  assert.equal(quest.steps[2].id, 'quiz_contamination');
  assert.equal(quest.steps[3].id, 'learn_no_wild_medicine');
  assert.equal(quest.steps[4].id, 'get_help');
  assert.equal(quest.steps[5].id, 'complete_infection');
});

test('the notebook entry this quest unlocks does not teach plant cures', () => {
  const concept = KNOWLEDGE_CONCEPTS.food_contamination;
  assert.ok(concept);
  assert.doesNotMatch(`${concept.description} ${concept.explanation}`, PLANT_AS_MEDICINE);
});
