/**
 * A quest step that waits for an observation nothing records can never be
 * finished.
 *
 * Owner playtest, 2026-11-29: the Mobius Cave quest (one_sided_forest)
 * was unwinnable. Its steps wait for `topology_zone_entered` and
 * `topology_loop_completed`, and nothing in the game writes either: there
 * is no cave to walk into. The quest is held back from the board and from
 * its giver until the cave ships (HELD_BACK_QUESTS in questBoard.js).
 *
 * The audit (scripts/audit-quest-observations.mjs) is a text search, so
 * the lists below are explicit. A NEW step that waits for an observation
 * with no writer fails here until it is wired, held back, or listed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { auditQuestObservations } from '../scripts/audit-quest-observations.mjs';
import {
  HELD_BACK_QUESTS,
  getQuestBoard,
  getNextQuestForNPC,
  getNewlyUnlocked,
} from '../src/renderer/game/data/questBoard.js';

// Unwinnable today and still offered: the biology chain that ends in the
// capstone. Hiding the capstone is the owner's call (status.md, 2026-11-29),
// so these are listed, not hidden. Remove a line when its step is wired.
const KNOWN_UNWIRED_AND_STILL_OFFERED = [
  'extract_dna/extract_dna_step:dna_extracted',
  'understand_expression/extract_rna_step:rna_extracted',
  'understand_expression/simulate_expression:expression_simulated',
  'engineer_bacteria/insert_gene:gene_inserted',
  'engineer_bacteria/run_production:bio_production_complete',
  'bio_battery_integration/produce_bio_electrolyte:bio_electrolyte_created',
];

const orphans = (await auditQuestObservations()).filter((r) => r.writers.length === 0);
const key = (r) => `${r.quest}/${r.step}:${r.observation}`;

test('the audit still sees the cave quest as unwinnable (so holding it back is still right)', () => {
  const cave = orphans.filter((r) => r.quest === 'one_sided_forest').map((r) => r.observation).sort();
  assert.deepEqual(cave, ['topology_loop_completed', 'topology_zone_entered']);
});

test('every quest with a step nothing can finish is held back or on the known list', () => {
  const unexplained = orphans
    .filter((r) => !HELD_BACK_QUESTS.has(r.quest))
    .map(key)
    .filter((k) => !KNOWN_UNWIRED_AND_STILL_OFFERED.includes(k));
  assert.deepEqual(unexplained, [], 'a quest step waits for an observation that nothing writes');
});

test('the known list has no stale lines', () => {
  const live = new Set(orphans.map(key));
  assert.deepEqual(KNOWN_UNWIRED_AND_STILL_OFFERED.filter((k) => !live.has(k)), []);
});

test('a held-back quest is one the audit cannot finish, not a working quest hidden by mistake', () => {
  for (const id of HELD_BACK_QUESTS) {
    assert.ok(orphans.some((r) => r.quest === id), `${id} is held back but every step has a writer`);
  }
});

// A save that has finished everything the cave quest asks for.
const ready = { completedQuests: ['flat_tire_repair', 'food_chain_tracker', 'the_living_fluid', 'invisible_map'] };

test('the board does not offer or tease the Mobius Cave quest', () => {
  const board = getQuestBoard(ready);
  const everywhere = [...board.available, ...board.suggested, ...board.upcoming].map((q) => q.id);
  assert.ok(!everywhere.includes('one_sided_forest'));
  assert.ok(!getQuestBoard({ completedQuests: [] }).upcoming.some((q) => q.id === 'one_sided_forest'));
});

test('Mr. Chen does not hand out the Mobius Cave quest', () => {
  const seen = new Set(ready.completedQuests);
  let state = { completedQuests: [...seen] };
  // Walk everything he would offer from here; the cave must never come up.
  for (let i = 0; i < 40; i += 1) {
    const offer = getNextQuestForNPC('mr_chen', state, { ignoreActive: true });
    if (!offer) break;
    assert.notEqual(offer, 'one_sided_forest');
    seen.add(offer);
    state = { completedQuests: [...seen] };
  }
});

test('finishing The Living Fluid does not announce the cave quest as unlocked', () => {
  const unlocked = getNewlyUnlocked('the_living_fluid', { completedQuests: ['food_chain_tracker'] });
  assert.ok(!unlocked.some((q) => q.id === 'one_sided_forest'));
});

test('a save already on the cave quest, or done with it, still shows it', () => {
  const active = getQuestBoard({ completedQuests: ready.completedQuests, activeQuest: { id: 'one_sided_forest', stepIndex: 2 } });
  assert.equal(active.active?.id, 'one_sided_forest');
  const done = getQuestBoard({ completedQuests: [...ready.completedQuests, 'one_sided_forest'] });
  assert.ok(done.completed.some((q) => q.id === 'one_sided_forest'));
});

test('holding the cave back does not strand the quest behind it', () => {
  // engineer_bacteria is reached through understand_expression; the cave
  // only pointed at it.
  const state = { completedQuests: ['food_chain_tracker', 'extract_dna', 'understand_expression'] };
  assert.ok(getQuestBoard(state).available.some((q) => q.id === 'engineer_bacteria'));
});
