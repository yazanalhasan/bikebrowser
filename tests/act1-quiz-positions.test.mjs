/**
 * The correct answer is not always in the same place.
 *
 * The owner's MUST of 2026-11-28: "the correct choice is always the
 * FIRST option. Fix it across EVERY question in the game." The audit
 * (scripts/audit-quiz-positions.mjs) found it in 79 of 80 questions —
 * a child could score full marks by tapping the top answer without
 * reading any of them, which teaches exactly the wrong lesson.
 *
 * Two defences, and this is the one on the DATA: whatever any renderer
 * does, the stored banks are spread across the positions. The other is
 * the seeded shuffle at display time, held by
 * tests/act1-quiz-shuffle.test.mjs.
 *
 * Thresholds are the owner's: no position may hold more than 40% of a
 * bank, and no three questions in a row may share a position. Banks
 * smaller than five questions are exempt from the percentage — one
 * question in a one-question bank is 100% of it whatever you do — but
 * not from the run rule.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { allBanks, mustKeepOrder } from '../scripts/lib/questionBanks.mjs';

/** Below this, a percentage says nothing. */
const MIN_FOR_PERCENTAGE = 5;

/** The owner's ceiling for one position's share of a bank. */
const MAX_SHARE = 0.4;

/** How many questions the game had when this was written. */
const KNOWN_TOTAL = 80;

const banks = allBanks();

test('every bank in the game is found', () => {
  assert.ok(banks.length >= 12,
    `only ${banks.length} banks found — the parser has gone blind, which `
    + 'would make every assertion below pass for the wrong reason');
  const total = banks.reduce((n, b) => n + b.questions.length, 0);
  assert.ok(total >= KNOWN_TOTAL - 4,
    `only ${total} questions found, expected about ${KNOWN_TOTAL}`);
  // Nothing may be silently unreadable: a group with options but no
  // correct flag is a question this rule cannot hold.
  const unscored = banks.reduce((n, b) => n + b.unscored, 0);
  assert.equal(unscored, 0,
    `${unscored} option groups carry no correct flag, so their position `
    + 'cannot be checked — give them a flag or score them another way');
});

test('no position holds more than 40% of a bank', () => {
  const offenders = [];
  for (const bank of banks) {
    if (bank.questions.length < MIN_FOR_PERCENTAGE) continue;
    const counts = new Map();
    for (const q of bank.questions.filter((x) => !x.multi)) {
      counts.set(q.correctAt, (counts.get(q.correctAt) || 0) + 1);
    }
    for (const [at, n] of counts) {
      const share = n / bank.questions.length;
      if (share > MAX_SHARE + 1e-9) {
        offenders.push(`${bank.file}: position ${'ABCDEFGH'[at] || at} holds `
          + `${n} of ${bank.questions.length} (${Math.round(share * 100)}%)`);
      }
    }
  }
  assert.deepEqual(offenders, [],
    'run: node scripts/spread-quiz-answers.mjs --write');
});

test('no three questions in a row share a position', () => {
  const offenders = [];
  for (const bank of banks) {
    // A question that must keep its order cannot be moved, so a run
    // through one is not evidence of anything.
    const movable = bank.questions
      .filter((q) => !q.multi && !mustKeepOrder(q.options));
    let run = 1;
    for (let i = 1; i < movable.length; i += 1) {
      if (movable[i].correctAt === movable[i - 1].correctAt) run += 1;
      else run = 1;
      if (run >= 3) {
        offenders.push(`${bank.file}: ${run} questions in a row with the `
          + `correct answer at ${'ABCDEFGH'[movable[i].correctAt]} `
          + `(around line ${movable[i].line})`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('the game as a whole is not an always-first quiz', () => {
  const all = banks.flatMap((b) => b.questions).filter((q) => !q.multi);
  const first = all.filter((q) => q.correctAt === 0).length;
  const share = first / all.length;
  assert.ok(share < MAX_SHARE,
    `${first} of ${all.length} questions (${Math.round(share * 100)}%) still `
    + 'have the correct answer first; it was 99% before the sweep');
});

test('a question that must keep its order still has every option', () => {
  // The keep-order rule is the one place this sweep could lose an
  // answer: if it decided to "keep order" by dropping options, nobody
  // would notice from a position histogram.
  for (const bank of banks) {
    for (const q of bank.questions) {
      assert.ok(q.options.length >= 2,
        `${bank.file}:${q.line} has fewer than two options`);
      const right = q.options.filter((o) => o.correct).length;
      assert.ok(right >= 1,
        `${bank.file}:${q.line} has no correct option`);
      // A multi-select question says so by having more than one, and
      // is scored against a set of ids rather than a position.
      assert.equal(right > 1, Boolean(q.multi),
        `${bank.file}:${q.line} is inconsistent about being multi-select`);
    }
  }
});
