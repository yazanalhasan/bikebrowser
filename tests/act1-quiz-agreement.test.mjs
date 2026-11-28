/**
 * Every place that SHOWS a question and every place that SCORES it
 * must mean the same array.
 *
 * This is the test that should have existed before the shuffle
 * shipped. The review of 1421211 found a child being told his correct
 * answer was wrong, in two different ways:
 *
 *   (a) GameContainer's fallback quiz dialog published `step.choices`
 *       straight out of the file while questSystem scored
 *       `shownChoices(step)` — five quests, every time.
 *   (b) BaseSubScene published with one key (the config, which has no
 *       id) and scored with another (the challengeId), so the same
 *       question got two different orders — 7 of 9 scene challenges.
 *
 * Both were invisible to the unit tests because each side was tested
 * against ITSELF. What follows tests them against each other: for
 * every real question in the game, the published order and the scored
 * order are the same array, and the index of the correct answer in
 * the published order scores correct.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  orderFor, shownChoices, setQuizSalt, resetQuizOrder,
} from '../src/renderer/game/systems/quiz/quizOrder.js';
import { advanceQuest } from '../src/renderer/game/systems/questSystem.js';
import {
  SIDE_QUESTS, advanceSideQuest, startSideQuest,
} from '../src/renderer/game/systems/sideQuestSystem.js';
import { dialogForStep } from '../src/renderer/game/systems/questDialog.js';
import QUESTS from '../src/renderer/game/data/quests.js';

/** Every quiz step in the quest bank. */
function quizSteps() {
  const out = [];
  for (const quest of Object.values(QUESTS)) {
    (quest.steps || []).forEach((step, stepIndex) => {
      if (step.type === 'quiz' && Array.isArray(step.choices)) {
        out.push({ quest, step, stepIndex });
      }
    });
  }
  return out;
}

test('the game has quest quizzes to check', () => {
  assert.ok(quizSteps().length >= 5,
    `only ${quizSteps().length} quest quizzes found`);
});

test('the published order and the scored order are the same array', () => {
  for (const seed of ['save-a', 'save-b', 'save-c']) {
    resetQuizOrder();
    setQuizSalt(seed);
    for (const { quest, step, stepIndex } of quizSteps()) {
      const state = {
        activeQuest: { id: quest.id, stepIndex },
        inventory: [],
        materialTestsCompleted: [],
      };
      const published = dialogForStep(step, state, null)?.choices;
      assert.ok(Array.isArray(published),
        `${quest.id}/${step.id}: nothing was published`);
      // Not merely equal — the same instance. Equality would pass for
      // two arrays that happen to match at this seed.
      assert.equal(published, shownChoices(step),
        `${quest.id}/${step.id}: the scorer reads a different array`);
    }
  }
});

test('tapping the correct answer scores correct, in every quest quiz', () => {
  for (const seed of ['save-a', 'save-b', 'save-c', 'save-d']) {
    resetQuizOrder();
    setQuizSalt(seed);
    for (const { quest, step, stepIndex } of quizSteps()) {
      const state = {
        activeQuest: { id: quest.id, stepIndex },
        inventory: [],
        materialTestsCompleted: [],
      };
      const shown = dialogForStep(step, state, null).choices;
      const right = shown.findIndex((c) => c.correct);
      assert.ok(right >= 0, `${quest.id}/${step.id} has no correct answer`);

      const good = advanceQuest(state, right);
      assert.equal(good.ok, true,
        `${seed} ${quest.id}/${step.id}: the correct answer sat at index `
        + `${right} of the published order and was marked wrong`);

      const wrong = shown.findIndex((c) => !c.correct);
      if (wrong >= 0) {
        assert.equal(advanceQuest(state, wrong).ok, false,
          `${seed} ${quest.id}/${step.id}: a wrong answer was accepted`);
      }
    }
  }
});

test('two steps that share an id keep their own answers', () => {
  // flat_tire_repair and chain_repair both call their step "quiz".
  resetQuizOrder();
  setQuizSalt('save-a');
  const byId = new Map();
  for (const { quest, step } of quizSteps()) {
    const id = step.id || '(none)';
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push({ quest, step });
  }
  for (const [id, uses] of byId) {
    if (uses.length < 2) continue;
    for (const { quest, step } of uses) {
      const shown = shownChoices(step);
      const ownLabels = new Set(step.choices.map((c) => c.label));
      for (const c of shown) {
        assert.ok(ownLabels.has(c.label),
          `${quest.id}: step id "${id}" is shared and this question was `
          + `shown another question's answer: "${c.label}"`);
      }
    }
  }
});

test('a question shown through two different ids still agrees', () => {
  // BaseSubScene's shape: the publisher has the config (no id) and the
  // scorer has a challengeId. Same question, two ids, and before the
  // fix two different orders.
  resetQuizOrder();
  setQuizSalt('save-a');
  const choices = [
    { label: 'Copper, because it conducts', correct: true },
    { label: 'Mesquite, because it is light', correct: false },
    { label: 'Steel, because it is shiny', correct: false },
  ];
  const published = orderFor(null, choices);
  const scored = orderFor('challenge_copper_01', choices);
  assert.deepEqual(scored.map((c) => c.label), published.map((c) => c.label),
    'the same question got two orders because the call sites knew '
    + 'different ids');
});

test('a side quest quiz scores the answer the child was shown', () => {
  // The side-quest scorer reads `shownChoices(step)[choiceIndex]`.
  // Nothing drove it until now, so swapping it back to the file order
  // passed every test in the suite.
  const quizzes = [];
  for (const quest of Object.values(SIDE_QUESTS)) {
    (quest.steps || []).forEach((step, stepIndex) => {
      if (step.type === 'quiz' && Array.isArray(step.choices)) {
        quizzes.push({ quest, step, stepIndex });
      }
    });
  }
  assert.ok(quizzes.length >= 2,
    `only ${quizzes.length} side-quest quizzes found`);

  for (const seed of ['save-a', 'save-b', 'save-c']) {
    resetQuizOrder();
    setQuizSalt(seed);
    for (const { quest, step, stepIndex } of quizzes) {
      const shown = shownChoices(step);
      const right = shown.findIndex((c) => c.correct);
      const wrong = shown.findIndex((c) => !c.correct);
      assert.ok(right >= 0, `${quest.id}/${step.id} has no correct answer`);

      let state = startSideQuest({ inventory: [] }, quest.id).state
        || { sideQuests: { [quest.id]: { stepIndex } } };
      state = {
        ...state,
        inventory: ['surface_copper', 'deep_copper', 'water_bottle'],
        sideQuests: {
          ...(state.sideQuests || {}),
          [quest.id]: { ...(state.sideQuests?.[quest.id] || {}), stepIndex },
        },
      };

      const bad = advanceSideQuest(state, quest.id, wrong);
      assert.equal(bad.ok, false,
        `${seed} ${quest.id}/${step.id}: a wrong answer at index ${wrong} `
        + 'was accepted');

      const good = advanceSideQuest(state, quest.id, right);
      assert.equal(good.ok, true,
        `${seed} ${quest.id}/${step.id}: the correct answer sat at index `
        + `${right} of what the child was shown and was marked wrong`);
    }
  }
});
