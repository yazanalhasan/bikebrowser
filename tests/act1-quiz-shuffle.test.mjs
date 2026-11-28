/**
 * The seeded shuffle, and the scorer that has to agree with it.
 *
 * The owner's MUST of 2026-11-28, points 2 and 5: shuffle at display
 * time with a seeded Fisher-Yates so the order is stable for one child
 * across reloads and varies between questions; track correctness by
 * option, never by index 0; and prove the correct answer lands in
 * every position roughly evenly across seeds.
 *
 * The dangerous half is the agreement. Every scorer in this game reads
 * `choices[choiceIndex].correct` — an index into the array the UI
 * rendered. If the publisher shuffles and the scorer indexes the file,
 * a child who taps the right answer is told he is wrong. So the last
 * test here drives the REAL quest scorer through a real quiz step.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  orderFor, mustKeepOrder, setQuizSalt, resetQuizOrder, shownChoices,
} from '../src/renderer/game/systems/quiz/quizOrder.js';
import { advanceQuest } from '../src/renderer/game/systems/questSystem.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const four = () => [
  { label: 'A hole lets the air out', correct: true },
  { label: 'The wheel is too heavy', correct: false },
  { label: 'The sun made the tire sleepy', correct: false },
  { label: 'The bell is too loud', correct: false },
];

test('the same child sees the same order every time', () => {
  resetQuizOrder();
  setQuizSalt('save-1');
  const first = orderFor('q1', four()).map((o) => o.label);
  const again = orderFor('q1', four()).map((o) => o.label);
  assert.deepEqual(again, first, 'a question that moves while he reads it is worse');
});

test('the publisher and the scorer get the identical array', () => {
  // Not merely equal: the same instance, which is what makes an index
  // from the UI mean the same thing to the scorer.
  resetQuizOrder();
  const step = { id: 'q_same', choices: four() };
  assert.equal(shownChoices(step), shownChoices(step));
});

test('two children see different orders', () => {
  // Across a handful of children, not one pair: with four answers
  // there are 24 orders, so two particular saves colliding is
  // arithmetic, not a bug. What would be a bug is every child
  // getting the same one.
  const seen = new Set();
  for (const child of ['child-a', 'child-b', 'child-c', 'child-d', 'child-e']) {
    resetQuizOrder();
    setQuizSalt(child);
    seen.add(orderFor('q1', four()).map((o) => o.label).join('|'));
  }
  assert.ok(seen.size >= 3,
    `only ${seen.size} distinct orders across five children`);
});

test('two questions for one child get different orders', () => {
  // Different QUESTIONS, which means different answers: the order is
  // keyed on the answers now, because two quests both calling their
  // step "quiz" used to share an order and the chain question was
  // shown the tyre question's answers.
  resetQuizOrder();
  setQuizSalt('save-1');
  const orders = new Set();
  for (let i = 0; i < 12; i += 1) {
    const options = four().map((o, k) => ({ ...o, label: `${o.label} ${i}${k}` }));
    orders.add(orderFor(`q${i}`, options)
      .map((o) => o.label.slice(-2)).join('|'));
  }
  assert.ok(orders.size >= 6,
    `only ${orders.size} distinct orders across 12 questions`);
});

test('two questions that share an id do not share an order', () => {
  // flat_tire_repair and chain_repair both name their step "quiz".
  resetQuizOrder();
  setQuizSalt('save-1');
  const tyre = [
    { label: 'A hole lets the air out', correct: true },
    { label: 'The wheel is too heavy', correct: false },
    { label: 'The sun made the tire sleepy', correct: false },
  ];
  const chain = [
    { label: 'The chain came off the sprocket', correct: true },
    { label: 'The pedals are too shiny', correct: false },
    { label: 'The bell is too loud', correct: false },
  ];
  const a = orderFor('quiz', tyre).map((o) => o.label);
  const b = orderFor('quiz', chain).map((o) => o.label);
  assert.ok(a.every((l) => tyre.some((o) => o.label === l)),
    'the tyre question kept its own answers');
  assert.ok(b.every((l) => chain.some((o) => o.label === l)),
    'the chain question kept its own answers');
});

test('across 200 seeds the correct answer lands in every position', () => {
  const counts = [0, 0, 0, 0];
  for (let seed = 0; seed < 200; seed += 1) {
    resetQuizOrder();
    setQuizSalt(`save-${seed}`);
    const shown = orderFor('tire_flat_quiz', four());
    counts[shown.findIndex((o) => o.correct)] += 1;
  }
  assert.equal(counts.reduce((a, b) => a + b, 0), 200);
  for (const [at, n] of counts.entries()) {
    // Even would be 50 of 200. A seeded shuffle is not a statistics
    // exam, so this only insists no position is starved or hogged.
    assert.ok(n >= 25,
      `position ${'ABCD'[at]} came up only ${n} times in 200: ${counts}`);
    assert.ok(n <= 90,
      `position ${'ABCD'[at]} came up ${n} times in 200: ${counts}`);
  }
});

test('marking works wherever the answer lands', () => {
  // The child taps the option he believes, by its words. Whatever
  // index that is, the array he was shown says whether it is right.
  for (let seed = 0; seed < 50; seed += 1) {
    resetQuizOrder();
    setQuizSalt(`save-${seed}`);
    const shown = orderFor('tire_flat_quiz', four());
    const tapped = shown.findIndex((o) => o.label === 'A hole lets the air out');
    assert.ok(tapped >= 0, 'the answer is still on the list');
    assert.equal(shown[tapped].correct, true);
    const wrong = shown.findIndex((o) => o.label === 'The bell is too loud');
    assert.equal(shown[wrong].correct, false);
  }
});

test('an order that carries meaning is never shuffled', () => {
  const ordered = [
    { label: '1-5 minutes', correct: false },
    { label: '6-10 minutes', correct: true },
    { label: '11-20 minutes', correct: false },
  ];
  const trueFalse = [
    { label: 'True', correct: true },
    { label: 'False', correct: false },
  ];
  const allOfThem = [
    { label: 'The tube', correct: false },
    { label: 'The casing', correct: false },
    { label: 'All of the above', correct: true },
  ];
  assert.ok(mustKeepOrder(ordered));
  assert.ok(mustKeepOrder(trueFalse));
  assert.ok(mustKeepOrder(allOfThem));
  assert.ok(!mustKeepOrder(four()), 'four plain answers are shufflable');

  for (let seed = 0; seed < 30; seed += 1) {
    resetQuizOrder();
    setQuizSalt(`save-${seed}`);
    assert.deepEqual(orderFor('ranges', ordered).map((o) => o.label),
      ordered.map((o) => o.label));
    assert.deepEqual(orderFor('tf', trueFalse).map((o) => o.label),
      trueFalse.map((o) => o.label));
    assert.deepEqual(orderFor('aota', allOfThem).map((o) => o.label),
      allOfThem.map((o) => o.label));
  }
});

test('the real quest scorer marks a shuffled answer correctly', () => {
  // A real quiz step out of the real bank, scored by the real
  // advanceQuest, at every seed. This is the test that fails if a
  // scorer goes back to indexing the file instead of what was shown.
  const quizQuests = Object.values(QUESTS).filter((q) => (q.steps || [])
    .some((s) => s.type === 'quiz' && Array.isArray(s.choices)));
  assert.ok(quizQuests.length > 0, 'the game has quest quizzes to score');

  const quest = quizQuests[0];
  const stepIndex = quest.steps.findIndex((s) => s.type === 'quiz');
  const step = quest.steps[stepIndex];

  for (let seed = 0; seed < 25; seed += 1) {
    resetQuizOrder();
    setQuizSalt(`save-${seed}`);
    const shown = shownChoices(step);
    const right = shown.findIndex((o) => o.correct);
    const wrong = shown.findIndex((o) => !o.correct);
    const state = {
      activeQuest: { id: quest.id, stepIndex },
      inventory: [],
      materialTestsCompleted: [],
    };

    const bad = advanceQuest(state, wrong);
    assert.equal(bad.ok, false,
      `seed ${seed}: a wrong answer at index ${wrong} was accepted`);

    const good = advanceQuest(state, right);
    assert.equal(good.ok, true,
      `seed ${seed}: the correct answer at index ${right} was marked wrong`);
  }
});
