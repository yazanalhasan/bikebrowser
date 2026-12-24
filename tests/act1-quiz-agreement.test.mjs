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

test('the video quiz bank scores by the flag, not by correctIndex', async () => {
  // 51 questions stored as `choices: [string]` + `correctIndex`. The
  // audit never saw them because it looks for a `correct` flag, and
  // the component scored `answers[i] === question.correctIndex` —
  // an index into the FILE. VideoQuiz now shuffles with the same
  // seeded order and scores the flag; this holds the data side of
  // that bargain: every question still has exactly one correct
  // answer, and shuffling never loses or duplicates one.
  const { videoQuizzes } = await import('../src/renderer/data/videoQuizzes.js');
  const banks = Object.values(videoQuizzes)
    .filter((v) => v && Array.isArray(v.questions));
  assert.ok(banks.length >= 1, 'the video quiz bank is importable');

  let questions = 0;
  for (const seed of ['save-a', 'save-b']) {
    resetQuizOrder();
    setQuizSalt(seed);
    for (const quiz of banks) {
      for (const q of quiz.questions) {
        assert.ok(Array.isArray(q.choices) && q.choices.length >= 2,
          `"${q.prompt}" has fewer than two choices`);
        assert.ok(q.correctIndex >= 0 && q.correctIndex < q.choices.length,
          `"${q.prompt}" has correctIndex ${q.correctIndex} out of range`);

        const options = q.choices.map((label, i) => ({
          label, correct: i === q.correctIndex,
        }));
        const shown = orderFor(null, options);
        assert.equal(shown.length, options.length,
          `"${q.prompt}" lost a choice in the shuffle`);
        assert.equal(shown.filter((o) => o.correct).length, 1,
          `"${q.prompt}" has ${shown.filter((o) => o.correct).length} correct answers`);
        assert.equal(shown.find((o) => o.correct).label,
          q.choices[q.correctIndex],
          `"${q.prompt}" marked a different answer correct after shuffling`);
        questions += 1;
      }
    }
  }
  assert.ok(questions >= 40, `only ${questions / 2} video-quiz questions checked`);
});

/**
 * Every quiz publisher in the game, found by reading the source.
 *
 * The unit tests above drive the publishers they know about. Thirteen
 * more existed — LocalSceneBase's wrong-answer retry, four in
 * ZuzuGarageScene, three in StreetBlockScene, two in LakeEdgeScene,
 * LabRigBase, interactiveExplainerSystem and interactionManager — and
 * every one of them published the FILE order into a dialog the scorer
 * then indexed as the shuffled one. 19 of 24 quest quizzes marked a
 * correct tap wrong on the real build.
 *
 * A test that only knows the doors it was told about cannot find the
 * fourteenth. This reads every `choices:` that publishes something
 * from a step and insists it went through shownChoices.
 */
test('no publisher hands out a raw choices array', async () => {
  const { readFileSync, readdirSync, statSync } = await import('node:fs');
  const repo = new URL('../', import.meta.url);
  const NL = String.fromCharCode(10);

  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(new URL(dir, repo))) {
      const rel = `${dir}${name}`;
      if (statSync(new URL(rel, repo)).isDirectory()) { walk(`${rel}/`); continue; }
      if (/\.(js|jsx)$/.test(name)) files.push(rel);
    }
  };
  walk('src/renderer/game/');

  // `choices: <something>.choices` — a publisher handing on an array
  // it did not shuffle. A literal array is a BANK, not a publisher,
  // and is left alone.
  const RAW = /choices:\s*[^[\n]*\.choices\b/;
  const offenders = [];
  for (const rel of files) {
    // The data files ARE the banks.
    if (rel.includes('/data/')) continue;
    const src = readFileSync(new URL(rel, repo), 'utf8');
    src.split(NL).forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      if (!RAW.test(line)) return;
      if (/shownChoices|orderFor/.test(line)) return;
      // GameContainer re-publishes the array it was already given,
      // which is the shuffled one; it never reads a step.
      if (/choices:\s*dialog\.choices/.test(line)) return;
      // `.map(...)` BUILDS a bank out of another shape — the AI
      // question generator turning a response into {label, correct}
      // objects — and its output is shuffled where it is published.
      if (/\.map\(/.test(line)) return;
      offenders.push(`${rel}:${i + 1}  ${t.slice(0, 64)}`);
    });
  }

  assert.deepEqual(offenders, [],
    'a publisher that skips shownChoices shows the child one order and '
    + 'scores another');
});
