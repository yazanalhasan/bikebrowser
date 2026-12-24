/**
 * Every question bank in the game, read out of the source.
 *
 * The owner's MUST of 2026-11-28: "the correct choice is always the
 * FIRST option. Fix it across EVERY question in the game." Finding
 * them all is the first half of that, and it cannot be done by
 * importing them: most banks are inline in Phaser scene files, which
 * will not load in node.
 *
 * So this reads the source. Every bank in this repo writes one option
 * per line in one of three shapes:
 *
 *   { label: 'A hole lets the air out', correct: true }
 *   { id: 'nail', label: 'Nail puncture', correct: true, ... }
 *   { text: '...', correct: false }
 *
 * grouped inside a `choices: [` / `options: [` / `answers: [` array.
 * A group is one question; its "correct position" is the index of the
 * option flagged correct. Groups with no flagged option (generated at
 * runtime, or scored another way) are reported separately rather than
 * silently dropped — a bank this cannot see is a bank the rule cannot
 * hold.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';

// The game's own rule, not a copy of it. Two copies drifted within
// an hour of being written: this file called four unordered
// measurements an ordered scale and the runtime did not.
export { mustKeepOrder } from '../../src/renderer/game/systems/quiz/quizOrder.js';

const ROOT = new URL('../../', import.meta.url);

/** Where game-facing questions live. */
const SEARCH_DIRS = [
  'src/renderer/game/',
  'src/game/',
  'src/renderer/data/',
];

const OPEN = /(choices|options|answers)\s*:\s*\[/;
const OPTION = /\{[^{}]*\bcorrect\s*:\s*(true|false)[^{}]*\}/;
const LABEL = /\b(?:label|text|answer)\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/;
const ID = /\bid\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/;

function sourceFiles(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(new URL(dir, ROOT));
  } catch {
    return out;
  }
  for (const name of entries) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, ROOT)).isDirectory()) sourceFiles(`${rel}/`, out);
    else if (/\.(js|jsx|json)$/.test(name)) out.push(rel);
  }
  return out;
}

/**
 * Pull the question groups out of one file's text.
 *
 * @param {string} src
 * @returns {Array<{line:number, options:Array<{label:string,id:string,correct:boolean}>}>}
 */
export function parseBanks(src) {
  const lines = src.split('\n');
  const groups = [];
  let current = null;

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;

    if (OPEN.test(line)) {
      // A new array of choices starts here. Options on the same line
      // as the opening bracket are read below like any other.
      current = { line: i + 1, options: [] };
      groups.push(current);
    }

    const m = line.match(OPTION);
    if (m && current) {
      const label = line.match(LABEL);
      const id = line.match(ID);
      current.options.push({
        label: label ? label[2] : '',
        id: id ? id[2] : '',
        correct: m[1] === 'true',
      });
      return;
    }

    // A closing bracket at this indentation ends the group.
    if (current && /^\]\s*[,)]?\s*$/.test(trimmed)) current = null;
  });

  return groups.filter((g) => g.options.length >= 2);
}

/**
 * Every bank in the repo, by file.
 *
 * @returns {Array<{file:string, questions:Array<{line:number, options:Array, correctAt:number}>, unscored:number}>}
 */
export function allBanks() {
  const banks = [];
  for (const dir of SEARCH_DIRS) {
    for (const rel of sourceFiles(dir)) {
      const src = readFileSync(new URL(rel, ROOT), 'utf8');
      if (!OPTION.test(src)) continue;
      const groups = parseBanks(src);
      const questions = [];
      let unscored = 0;
      for (const g of groups) {
        const at = g.options.findIndex((o) => o.correct);
        if (at < 0) { unscored += 1; continue; }
        // "Which three tools are the minimum viable repair kit?" has
        // three correct options and is scored against a set of ids, so
        // a position histogram says nothing about it.
        const multi = g.options.filter((o) => o.correct).length > 1;
        questions.push({
          line: g.line, options: g.options, correctAt: at, multi,
        });
      }
      if (questions.length || unscored) {
        banks.push({ file: rel, questions, unscored });
      }
    }
  }
  return banks.sort((a, b) => b.questions.length - a.questions.length);
}
