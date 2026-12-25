/**
 * Balance of the capstone worlds: every legal module combination on every
 * world, scored the way the bench scores it (same seed, same knob choices).
 * Every world needs a combination of modules, and every world can be won.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { BENCH_SEED, KNOB_CHOICES, simKnobs, slotsFor } from '../src/renderer/game/systems/capstone/benchModel.js';
import { createCulture, runGenerations } from '../src/renderer/game/systems/capstone/designLifeSim.js';
import { STAR_TOTALS, releaseAllowed, scoreRun } from '../src/renderer/game/systems/capstone/capstoneScore.js';
import { listTargetWorlds, getTargetWorld } from '../src/renderer/game/data/targetWorlds.js';
import { listGeneModules } from '../src/renderer/game/data/geneModules.js';

const [ONE_STAR, TWO_STARS] = STAR_TOTALS;
const IDS = listGeneModules().map((m) => m.id);

/** Every design the bench allows: up to the yeast slot count. */
const DESIGNS = Array.from({ length: 2 ** IDS.length }, (_, mask) => IDS.filter((_id, i) => mask & (1 << i)))
  .filter((modules) => modules.length <= slotsFor('yeast'));

const EVERY_KNOB = Object.keys(KNOB_CHOICES).reduce(
  (list, knob) => list.flatMap((k) => Object.keys(KNOB_CHOICES[knob]).map((v) => ({ ...k, [knob]: v }))),
  [{}],
);
/** A patient, sensible player; enough to show a design can win. */
const CAREFUL_KNOBS = [
  { strength: 'some', change: 'medium', time: 'long', ramp: 'steps' },
  { strength: 'some', change: 'lots', time: 'long', ramp: 'steps' },
];

const fullCare = (world) => ({
  nativeLifeAnswer: world.nativeLife,
  release: releaseAllowed(world) ? 'release' : 'sealed',
  containment: ['physical_seal', 'dependency'],
  landingZone: 'dry_flat',
  shutdownPlan: 'dependency_removal',
  returnHandling: 'sealed_quarantine',
  releasePlan: releaseAllowed(world) ? 'test_then_ask' : 'stay_sealed',
});

/** The best total a design reaches over the given knob settings. */
function best(world, modules, knobs) {
  const chassis = modules.length <= slotsFor('bacteria') ? 'bacteria' : 'yeast';
  return Math.max(...knobs.map((k) => {
    const run = runGenerations(createCulture({ chassis, modules, seed: BENCH_SEED }), world, simKnobs(k), BENCH_SEED);
    return scoreRun(run, world, undefined, fullCare(world)).total;
  }));
}

test('the enumeration covers every design the bench allows', () => {
  assert.equal(DESIGNS.length, 219);
  assert.equal(EVERY_KNOB.length, 54);
});

for (const world of listTargetWorlds()) {
  test(`${world.id}: no empty or one-module design earns a star with any knobs`, () => {
    for (const modules of DESIGNS.filter((d) => d.length < 2)) {
      const total = best(world, modules, EVERY_KNOB);
      assert.ok(total < ONE_STAR, `${modules.join('+') || '(none)'} scored ${total}`);
    }
  });

  test(`${world.id}: winnable with a combination, also in the small cell, but not with any combination`, () => {
    const scored = DESIGNS.filter((d) => d.length >= 2).map((modules) => ({ modules, total: best(world, modules, CAREFUL_KNOBS) }));
    const winners = scored.filter((s) => s.total >= TWO_STARS);
    assert.ok(winners.some((s) => s.modules.length <= slotsFor('bacteria')), 'no bacteria design wins');
    for (const size of [2, 3]) {
      assert.ok(scored.some((s) => s.modules.length === size && s.total < ONE_STAR), `every ${size}-module design wins`);
    }
  });
}

test('the two Andes modules alone can clear Ember Basin', () => {
  assert.ok(best(getTargetWorld('ember_basin'), ['slow_burner', 'repair_crew'], CAREFUL_KNOBS) >= ONE_STAR);
});
