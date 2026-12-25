import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PART_MAX, checkProtection, releaseAllowed, scoreRun,
} from '../src/renderer/game/systems/capstone/capstoneScore.js';
import { createCulture, runGenerations } from '../src/renderer/game/systems/capstone/designLifeSim.js';
import { getTargetWorld, listTargetWorlds } from '../src/renderer/game/data/targetWorlds.js';

const ember = getTargetWorld('ember_basin');
const moon = getTargetWorld('glass_moon');
const KNOBS = { selection: 0.3, mutation: 3, generations: 30, ramp: 'steps' };
const GOOD = ['slow_burner', 'repair_crew', 'thin_air_leaf'];

const run = (world = ember, modules = GOOD, knobs = {}, seed = 1) =>
  runGenerations(createCulture({ chassis: 'yeast', modules, seed }), world, { ...KNOBS, ...knobs }, seed);

const careful = (world, extra = {}) => ({
  nativeLifeAnswer: world.nativeLife,
  release: releaseAllowed(world) ? 'release' : 'sealed',
  containment: ['physical_seal', 'dependency'],
  landingZone: 'dry_flat',
  shutdownPlan: 'dependency_removal',
  returnHandling: 'sealed_quarantine',
  releasePlan: releaseAllowed(world) ? 'test_then_ask' : 'stay_sealed',
  ...extra,
});
const failed = (world, design) => checkProtection(world, design).items.filter((i) => !i.ok).map((i) => i.id);

test('the five parts sum to at most 100', () => {
  assert.equal(Object.values(PART_MAX).reduce((s, v) => s + v, 0), 100);
  for (const world of listTargetWorlds()) {
    const s = scoreRun(run(world), world, {}, careful(world));
    for (const [k, v] of Object.entries(s.parts)) assert.ok(v >= 0 && v <= PART_MAX[k], `${k}=${v}`);
    assert.equal(s.total, Object.values(s.parts).reduce((a, b) => a + b, 0));
    assert.ok(s.total <= 100);
  }
});

test('a careful, living design earns every protection check and a star', () => {
  assert.equal(checkProtection(ember, careful(ember)).ok, true);
  const s = scoreRun(run(), ember, {}, careful(ember));
  assert.equal(s.parts.stewardship, 20);
  assert.equal(s.parts.resilience, 15);
  assert.ok(s.parts.stability > 0);
  assert.ok(s.stars >= 1);
});

test('a sealed-only world forbids release and scores stewardship accordingly', () => {
  const reckless = careful(moon, { release: 'release', releasePlan: 'test_then_ask' });
  const check = checkProtection(moon, reckless);
  assert.equal(check.releaseAllowed, false);
  assert.equal(check.ok, false);
  assert.deepEqual(failed(moon, reckless), ['open_or_sealed', 'ask_before_release']);
  const sealed = scoreRun(run(moon), moon, {}, careful(moon));
  const released = scoreRun(run(moon), moon, {}, reckless);
  assert.equal(sealed.parts.stewardship, 20);
  assert.ok(released.parts.stewardship < sealed.parts.stewardship);
  assert.equal(releaseAllowed({ protectionClass: 'open-with-checks', nativeLife: 'unknown' }), false);
});

test('each check can fail on its own', () => {
  const cases = {
    know_target: { nativeLifeAnswer: 'unknown' },
    two_layers: { containment: ['dependency', 'dependency'] },
    landing_zone: { landingZone: 'wet_patch_a' },
    reversible: { shutdownPlan: 'hope' },
    back_contamination: { returnHandling: 'open_the_box' },
    ask_before_release: { releasePlan: 'stay_sealed' },
  };
  for (const [id, extra] of Object.entries(cases)) {
    assert.ok(failed(ember, careful(ember, extra)).includes(id), id);
  }
  assert.deepEqual(failed(ember, careful(ember, { containment: ['physical_seal', 'distance_from_water'] })), ['reversible']);
  assert.equal(failed(ember, undefined).length, 7);
});

test('a failed run still returns a score and a next-step hint', () => {
  const world = getTargetWorld('saltglass');
  const s = scoreRun(run(world, []), world, {}, careful(world));
  assert.equal(s.parts.fit + s.parts.stability + s.parts.efficiency + s.parts.resilience, 0);
  assert.equal(s.total, 20);
  assert.equal(s.stars, 0);
  assert.match(s.hints[0], /Try a module/);
  const narrow = scoreRun(run(ember, GOOD, { selection: 0.1 }), ember, {}, careful(ember));
  assert.match(narrow.hints[0], /too alike/);
});

test('dead-weight modules and a broken budget lower efficiency', () => {
  const lean = scoreRun(run(), ember, {}, careful(ember));
  const heavy = scoreRun(run(ember, [...GOOD, 'fold_keeper']), ember, {}, careful(ember));
  assert.equal(lean.parts.efficiency, 15);
  assert.ok(heavy.parts.efficiency < 15);
  assert.equal(scoreRun(run(), ember, { maxModules: 2 }, careful(ember)).parts.efficiency, 0);
  assert.equal(scoreRun(run(), ember, { generationBudget: 10 }, careful(ember)).parts.efficiency, 0);
});

test('scoring is deterministic and changes nothing', () => {
  const r = run();
  const before = structuredClone(r);
  const design = Object.freeze(careful(ember));
  assert.deepEqual(scoreRun(r, ember, {}, design), scoreRun(r, ember, {}, design));
  assert.deepEqual(r, before);
});
