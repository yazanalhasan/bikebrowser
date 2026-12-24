/**
 * Where the correct answer sits, in every question bank in the game.
 *
 *   node scripts/audit-quiz-positions.mjs
 *
 * The owner's MUST of 2026-11-28: the correct choice was always the
 * first option, in every bank, so a child could score full marks by
 * tapping the top answer without reading it. This prints the position
 * histogram per bank so the fix can be checked by eye as well as by
 * tests/act1-quiz-positions.test.mjs.
 */
import { allBanks, mustKeepOrder } from './lib/questionBanks.mjs';

const banks = allBanks();
let total = 0;
let atFirst = 0;
let keepOrder = 0;
let unscored = 0;

const pad = (s, n) => String(s).padEnd(n);
process.stdout.write(`${pad('bank', 62)} ${pad('qs', 4)} positions\n`);
process.stdout.write(`${'-'.repeat(96)}\n`);

for (const bank of banks) {
  const hist = new Map();
  let keeps = 0;
  for (const q of bank.questions) {
    hist.set(q.correctAt, (hist.get(q.correctAt) || 0) + 1);
    if (mustKeepOrder(q.options)) keeps += 1;
  }
  total += bank.questions.length;
  atFirst += hist.get(0) || 0;
  keepOrder += keeps;
  unscored += bank.unscored;

  const shown = [...hist.entries()].sort((a, b) => a[0] - b[0])
    .map(([at, n]) => `${'ABCDEFGH'[at] || at}:${n}`).join(' ');
  process.stdout.write(`${pad(bank.file.replace('src/renderer/game/', ''), 62)} `
    + `${pad(bank.questions.length, 4)} ${shown}`
    + `${keeps ? `  (${keeps} must keep order)` : ''}`
    + `${bank.unscored ? `  (${bank.unscored} unscored groups)` : ''}\n`);
}

const pct = total ? Math.round((atFirst / total) * 100) : 0;
process.stdout.write(`\n${banks.length} banks, ${total} questions. `
  + `Correct answer first in ${atFirst} (${pct}%). `
  + `${keepOrder} questions must keep their order. `
  + `${unscored} option groups carry no correct flag.\n`);
