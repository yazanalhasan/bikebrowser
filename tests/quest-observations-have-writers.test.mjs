/**
 * No quest that can be started has a step nothing can finish.
 *
 * A step that waits for an observation nothing in the game records is a
 * dead end. Owner playtest, 2026-11-29: the Mobius Cave quest
 * (one_sided_forest) was one. The audit (scripts/audit-quest-observations.mjs)
 * found eight such steps in five quests.
 *
 * Owner decisions, 2026-11-29:
 *   - the cave quest is held back (hidden) until there is a cave;
 *   - the biology chain is NOT hidden: its four quests are shown on the
 *     board as locked, "Coming in Act 2", not startable, with the stated
 *     final goal still in view. The molecular biology bench wires them.
 *
 * The lists are in data/questAvailability.js. The audit is a text search,
 * so the rule here is stated over quests: every quest the audit cannot
 * finish must be unstartable, and nothing playable may be locked away.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { auditQuestObservations } from '../scripts/audit-quest-observations.mjs';
import {
  HELD_BACK_QUESTS,
  COMING_LATER_QUESTS,
  COMING_LATER_LABEL,
  getQuestBoard,
  getNextQuestForNPC,
  getNewlyUnlocked,
  getQuestTree,
} from '../src/renderer/game/data/questBoard.js';
import { isQuestStartable } from '../src/renderer/game/data/questAvailability.js';
import { startQuest } from '../src/renderer/game/systems/questSystem.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const orphans = (await auditQuestObservations()).filter((r) => r.writers.length === 0);
const unfinishable = [...new Set(orphans.map((r) => r.quest))].sort();
const BIOLOGY = ['bio_battery_integration', 'engineer_bacteria', 'extract_dna', 'understand_expression'];
const everyQuestDone = (except) => ({
  completedQuests: Object.keys(QUESTS).filter((id) => !except.includes(id)),
  inventory: [],
});

// ── the rule ───────────────────────────────────────────────────────────────

test('no startable quest has a step that waits for an observation nothing writes', () => {
  const startableDeadEnds = orphans
    .filter((r) => isQuestStartable(r.quest))
    .map((r) => `${r.quest}/${r.step} waits for ${r.observation}`);
  assert.deepEqual(startableDeadEnds, []);
});

test('the audit still finds the cave steps (so the lists are not hiding a blind audit)', () => {
  // Card #73 (owner approval 2026-12-24, t26u): the six biology lab steps now
  // have a writer (systems/biology/act2BiologyLab.js). Only the cave is left.
  assert.equal(orphans.length, 2);
  assert.deepEqual(unfinishable, ['one_sided_forest']);
});

test('nothing playable is locked away: every unstartable quest is one the audit cannot finish', () => {
  for (const id of [...HELD_BACK_QUESTS]) {
    assert.ok(unfinishable.includes(id), `${id} is unstartable but every step has a writer`);
    assert.ok(QUESTS[id], `${id} is a real quest`);
  }
  // The biology chain is locked only during Act 1 ("Coming in Act 2"); once
  // Act 2 is reached it is startable, and every one of its steps has a writer.
  for (const id of [...COMING_LATER_QUESTS]) {
    assert.ok(!unfinishable.includes(id), `${id} is unlocked in Act 2 but a step has no writer`);
    assert.ok(QUESTS[id], `${id} is a real quest`);
  }
  assert.deepEqual([...COMING_LATER_QUESTS].sort(), BIOLOGY);
  assert.deepEqual([...HELD_BACK_QUESTS], ['one_sided_forest']);
});

// ── no route starts one ────────────────────────────────────────────────────

test('startQuest refuses every unstartable quest, even with all its prerequisites done', () => {
  for (const id of [...HELD_BACK_QUESTS, ...COMING_LATER_QUESTS]) {
    const state = { ...everyQuestDone([id]), activeQuest: null };
    assert.equal(startQuest(state, id), null, `${id} must not start`);
  }
});

test('no giver hands one out, however far the child has got', () => {
  const givers = [...new Set(getQuestTree().map((q) => q.giver).filter(Boolean))];
  assert.ok(givers.length >= 2);
  // Walk everything each giver would ever offer, completing as we go.
  for (const giver of givers) {
    const done = new Set();
    for (let i = 0; i < 80; i += 1) {
      const offer = getNextQuestForNPC(giver, { completedQuests: [...done] }, { ignoreActive: true });
      if (!offer) break;
      assert.ok(isQuestStartable(offer), `${giver} offered ${offer}`);
      done.add(offer);
    }
  }
  // And with everything else finished, still nothing.
  const state = everyQuestDone([...HELD_BACK_QUESTS, ...COMING_LATER_QUESTS]);
  for (const giver of givers) {
    assert.equal(getNextQuestForNPC(giver, state, { ignoreActive: true }), null, giver);
  }
});

test('finishing a quest never announces an unstartable one as unlocked', () => {
  for (const entry of getQuestTree()) {
    const state = everyQuestDone([entry.id, ...HELD_BACK_QUESTS, ...COMING_LATER_QUESTS]);
    for (const unlocked of getNewlyUnlocked(entry.id, state)) {
      assert.ok(isQuestStartable(unlocked.id), `${entry.id} announced ${unlocked.id}`);
    }
  }
});

// ── what the board shows ───────────────────────────────────────────────────

for (const [name, state] of [
  ['a new game', { completedQuests: [] }],
  ['a save with every playable quest done', everyQuestDone([...HELD_BACK_QUESTS, ...COMING_LATER_QUESTS])],
]) {
  test(`on ${name}, the biology quests are on the board as locked "${COMING_LATER_LABEL}"`, () => {
    const board = getQuestBoard(state);
    assert.deepEqual(board.comingLater.map((q) => q.id).sort(), BIOLOGY);
    for (const q of board.comingLater) {
      assert.equal(q.hint, 'Coming in Act 2');
      assert.equal(q.status, 'coming_later');
      assert.equal(q.title, QUESTS[q.id].title);
    }
    const offered = [...board.available, ...board.suggested, ...board.upcoming].map((q) => q.id);
    for (const id of [...BIOLOGY, 'one_sided_forest']) {
      assert.ok(!offered.includes(id), `${id} is not offered or teased as upcoming`);
    }
    // The cave is hidden, not listed as coming.
    assert.ok(!board.comingLater.some((q) => q.id === 'one_sided_forest'));
  });
}

test('the stated final goal stays in view', () => {
  const board = getQuestBoard({ completedQuests: [] });
  assert.equal(board.capstone.title, 'Final Goal: Biology Meets Engineering');
  assert.ok(board.locked.some((slot) => /Biology Meets Engineering/.test(slot.hint)));
  assert.ok(board.comingLater.some((q) => q.title === 'Biology Meets Engineering'));
});

test('a save already on one of these quests, or done with it, still shows it', () => {
  for (const id of [...BIOLOGY, 'one_sided_forest']) {
    const active = getQuestBoard({ completedQuests: [], activeQuest: { id, stepIndex: 1 } });
    assert.equal(active.active?.id, id);
    assert.ok(!active.comingLater.some((q) => q.id === id), `${id} is not also listed as coming`);
    const done = getQuestBoard({ completedQuests: [id] });
    assert.ok(done.completed.some((q) => q.id === id));
  }
});

test('there are no dead ends: with everything playable done, nothing is offered and nothing is waiting', () => {
  const board = getQuestBoard(everyQuestDone([...HELD_BACK_QUESTS, ...COMING_LATER_QUESTS]));
  assert.deepEqual(board.available, []);
  assert.deepEqual(board.upcoming, []);
  assert.equal(board.active, null);
});

test('the board component draws the coming-later list', async () => {
  const { readFileSync } = await import('node:fs');
  const jsx = readFileSync(new URL('../src/renderer/game/GameContainer.jsx', import.meta.url), 'utf8');
  assert.match(jsx, /board\.comingLater\.map\(/);
  assert.match(jsx, /data-testid="quest-coming-later"/);
});

// ── Round 2: a writer only counts if the live game can reach it ─────────────
//
// The text audit above counts an observation as written when its name
// appears anywhere in src. Card #73 Round 1 passed that way while the only
// writer (the Act 2 biology lab) was imported by nothing and tree-shaken
// out of the production bundle, so the lab steps were still dead ends.
// This check follows imports from the live app entry (src/renderer/main.jsx)
// and ignores files the running game never loads.

import { existsSync, statSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_ROOT = fileURLToPath(new URL('../src/', import.meta.url));

function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), spec);
  for (const cand of [base, base + '.js', base + '.jsx', base + '.mjs', base + '/index.js', base + '/index.jsx']) {
    if (/\.(js|jsx|mjs)$/.test(cand) && existsSync(cand) && statSync(cand).isFile()) return cand;
  }
  return null;
}

export function liveModuleGraph(entries = ['renderer/main.jsx']) {
  const seen = new Set();
  const stack = entries.map((e) => resolve(SRC_ROOT, e));
  const re = /(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g;
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(re)) {
      const next = resolveImport(f, m[1] || m[2] || m[3]);
      if (next) stack.push(next);
    }
  }
  return seen;
}

test('every observation writer of a startable quest is reachable from the live app entry', async () => {
  const graph = liveModuleGraph();
  assert.ok(graph.has(resolve(SRC_ROOT, 'renderer/game/GameContainer.jsx')), 'graph reaches the game');
  const rows = await auditQuestObservations();
  const act2 = {
    completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'desert_healer', 'medicine_balance', 'food_chain_tracker'],
    reputation: 45,
  };
  const unreachable = [];
  for (const row of rows) {
    if (!isQuestStartable(row.quest) && !isQuestStartable(row.quest, act2)) continue;
    const reachable = row.writers.filter((rel) => graph.has(resolve(SRC_ROOT, rel.replace(/^src\//, ''))));
    if (reachable.length === 0) unreachable.push(row.quest + '/' + row.step + ' waits for ' + row.observation + ' (writers: ' + (row.writers.join(', ') || 'none') + ')');
  }
  assert.deepEqual(unreachable, []);
});

test('the six Act 2 biology lab observations are written by the reachable Biology Workbench', async () => {
  const graph = liveModuleGraph();
  const rows = await auditQuestObservations();
  for (const obs of ['dna_extracted', 'rna_extracted', 'expression_simulated', 'gene_inserted', 'bio_production_complete', 'bio_electrolyte_created']) {
    const row = rows.find((r) => r.observation === obs);
    assert.ok(row, obs);
    assert.ok(row.writers.some((rel) => rel.endsWith('systems/biology/biologyWorkbench.js')), obs + ' written by the workbench');
    assert.ok(row.writers.some((rel) => graph.has(resolve(SRC_ROOT, rel.replace(/^src\//, '')))), obs + ' has a reachable writer');
  }
  assert.ok(graph.has(resolve(SRC_ROOT, 'renderer/game/components/BiologyWorkbenchModal.jsx')));
});
