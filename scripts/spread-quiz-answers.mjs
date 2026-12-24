/**
 * Move the stored correct answer around, in the source itself.
 *
 *   node scripts/spread-quiz-answers.mjs            # report
 *   node scripts/spread-quiz-answers.mjs --write
 *
 * The seeded shuffle in src/renderer/game/systems/quiz/quizOrder.js is
 * what a child actually sees. This is the owner's point 3: fix the
 * data too, so a path that never calls the shuffle — a new renderer, a
 * fallback, a bank read straight out of the file by something written
 * later — is not always-first either. Belt and braces, and the braces
 * are the ones you can read in the diff.
 *
 * How it works: every bank in this repo writes one option per line, so
 * a question is a contiguous run of option lines. The run is ROTATED
 * so the correct answer lands at a chosen position; rotation keeps the
 * distractors in the order the author wrote them, which matters when
 * one distractor sets up the next.
 *
 * Positions are spread round-robin by question number, so a bank of 24
 * ends up evenly across A/B/C/D rather than randomly clumped.
 *
 * Questions whose order carries meaning are left alone — "All of the
 * above", true/false, ranges, ordered scales — by the same rule the
 * game uses at runtime (mustKeepOrder).
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';

import { mustKeepOrder } from '../src/renderer/game/systems/quiz/quizOrder.js';

const ROOT = new URL('../', import.meta.url);
const SEARCH_DIRS = ['src/renderer/game/', 'src/game/', 'src/renderer/data/'];

const OPTION = /\{[^{}]*\bcorrect\s*:\s*(true|false)[^{}]*\}/;
const LABEL = /\b(?:label|text|answer)\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/;
const write = process.argv.includes('--write');

function sourceFiles(dir, out = []) {
  let entries;
  try { entries = readdirSync(new URL(dir, ROOT)); } catch { return out; }
  for (const name of entries) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, ROOT)).isDirectory()) sourceFiles(`${rel}/`, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(rel);
  }
  return out;
}

/** Contiguous runs of option lines: one run is one question. */
function optionRuns(lines) {
  const runs = [];
  let run = null;
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const isOption = OPTION.test(line) && !trimmed.startsWith('//')
      && !trimmed.startsWith('*');
    if (isOption) {
      if (!run) { run = { start: i, lines: [] }; runs.push(run); }
      run.lines.push(line);
      return;
    }
    run = null;
  });
  return runs.filter((r) => r.lines.length >= 2);
}

let touched = 0;
let left = 0;
let files = 0;
const report = [];

for (const dir of SEARCH_DIRS) {
  for (const rel of sourceFiles(dir)) {
    const src = readFileSync(new URL(rel, ROOT), 'utf8');
    if (!OPTION.test(src)) continue;

    const lines = src.split('\n');
    const runs = optionRuns(lines);
    if (!runs.length) continue;

    let moved = 0;
    let kept = 0;
    // How often each position has been used in THIS bank, so the
    // spread is balanced rather than merely rotated: round-robin by
    // question number left one 9-question bank at 4/2/3 because its
    // questions do not all have the same number of options.
    const used = new Map();
    let lastPicked = -1;
    let runLength = 0;
    runs.forEach((run) => {
      const options = run.lines.map((l) => {
        const m = l.match(LABEL);
        return { label: m ? m[2] : '', correct: /correct\s*:\s*true/.test(l) };
      });
      const correctAt = options.findIndex((o) => o.correct);
      if (correctAt < 0) return;
      if (mustKeepOrder(options)) { kept += 1; return; }

      const n = run.lines.length;
      // The least-used position this bank has, and among ties the one
      // after the last pick, so three-option and four-option
      // questions share the load instead of both favouring A.
      let target = 0;
      let best = Infinity;
      for (let step = 1; step <= n; step += 1) {
        const p = (lastPicked + step) % n;
        // Never a third in a row, even if that position is the least
        // used: "no three questions in a row with the same position"
        // is the owner's rule and a balanced count alone broke it
        // three times in quests.js.
        if (p === lastPicked && runLength >= 2) continue;
        const count = used.get(p) || 0;
        if (count < best) { best = count; target = p; }
      }
      runLength = target === lastPicked ? runLength + 1 : 1;
      used.set(target, (used.get(target) || 0) + 1);
      lastPicked = target;
      const shift = ((target - correctAt) % n + n) % n;
      if (shift === 0) return;
      const rotated = run.lines.slice(n - shift).concat(run.lines.slice(0, n - shift));
      for (let k = 0; k < n; k += 1) lines[run.start + k] = rotated[k];
      moved += 1;
    });

    if (moved) {
      files += 1;
      touched += moved;
      left += kept;
      report.push(`${rel}: ${moved} questions moved`
        + `${kept ? `, ${kept} kept in order` : ''}`);
      if (write) writeFileSync(new URL(rel, ROOT), lines.join('\n'), 'utf8');
    } else if (kept) {
      left += kept;
      report.push(`${rel}: 0 moved, ${kept} kept in order`);
    }
  }
}

for (const line of report) process.stdout.write(`${line}\n`);
process.stdout.write(`\n${touched} questions rewritten in ${files} files, `
  + `${left} left in their authored order`
  + `${write ? '' : ' (report only; pass --write)'}\n`);
