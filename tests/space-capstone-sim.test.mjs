import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCulture, evaluate, pressureAt, runGeneration, runGenerations,
} from '../src/renderer/game/systems/capstone/designLifeSim.js';
import { getTargetWorld } from '../src/renderer/game/data/targetWorlds.js';

const ember = getTargetWorld('ember_basin');
const tidewarm = getTargetWorld('tidewarm');
const KNOBS = { selection: 0.3, mutation: 3, generations: 30, ramp: 'steps' };
const GOOD = ['slow_burner', 'repair_crew', 'thin_air_leaf'];
const SEEDS = [1, 2, 3, 4, 5];

function run({ world = ember, modules = GOOD, chassis = 'yeast', knobs = {}, seed = 1 } = {}) {
  return runGenerations(createCulture({ chassis, modules, seed }), world, { ...KNOBS, ...knobs }, seed);
}
const last = (r) => r.history.at(-1);
const avg = (fn) => SEEDS.reduce((s, seed) => s + fn(seed), 0) / SEEDS.length;
const types = (r) => r.events.map((e) => e.type);

test('the same seed gives the same run, another seed differs', () => {
  assert.deepEqual(run({ seed: 7 }), run({ seed: 7 }));
  assert.notDeepEqual(run({ seed: 7 }).history, run({ seed: 8 }).history);
});

test('inputs are not changed', () => {
  const state = createCulture({ chassis: 'yeast', modules: GOOD, seed: 3 });
  const before = structuredClone(state);
  const knobs = Object.freeze({ ...KNOBS });
  runGeneration(state, ember, knobs, 3);
  runGenerations(state, ember, knobs, 3);
  assert.deepEqual(state, before);
});

test('stronger selection raises fitness faster and lowers diversity', () => {
  // Measured after a jump start and before the hazard, so only selection differs.
  const at = (selection, gen, key) => avg((seed) => run({ knobs: { selection, ramp: 'jump' }, seed }).history[gen][key]);
  assert.ok(at(0.15, 5, 'meanFitness') > at(0.7, 5, 'meanFitness'));
  assert.ok(at(0.15, 18, 'diversity') < at(0.7, 18, 'diversity'));
});

test('higher mutation raises variation and harmful load', () => {
  const end = (mutation, key) => avg((seed) => last(run({ knobs: { mutation }, seed }))[key]);
  assert.ok(end(7, 'diversity') > end(3, 'diversity'));
  assert.ok(end(7, 'load') > end(3, 'load'));
});

test('a narrow culture is lost to the hazard, a varied one is not', () => {
  const narrow = run({ knobs: { selection: 0.1 } });
  assert.equal(narrow.endState.collapsed.reason, 'hazard');
  assert.ok(types(narrow).includes('collapse'));
  const varied = run();
  assert.equal(varied.endState.collapsed, null);
  assert.ok(types(varied).includes('hazard_survived'));
});

test('upkeep cost caps the number of modules', () => {
  // Evolution already covers Ember's heat and soil, so these two only cost.
  const lean = avg((seed) => evaluate(run({ modules: GOOD, seed }).endState, ember));
  const full = avg((seed) => evaluate(run({ modules: [...GOOD, 'fold_keeper', 'reef_partner'], seed }).endState, ember));
  assert.ok(full < lean - 0.03, `full ${full} vs lean ${lean}`);
});

test('the chassis limits module slots', () => {
  assert.throws(() => createCulture({ chassis: 'bacteria', modules: [...GOOD, 'salt_shield'] }), /at most 3/);
  assert.throws(() => createCulture({ modules: ['nope'] }), /unknown module/);
  assert.throws(() => createCulture({ modules: ['slow_burner', 'slow_burner'] }), /once/);
  assert.throws(() => createCulture({ chassis: 'fly_cells' }), /unknown chassis/);
});

test('a sudden jump kills an empty design that steps keep alive longer', () => {
  const jump = run({ modules: [], knobs: { ramp: 'jump' } });
  const steps = run({ modules: [] });
  assert.equal(jump.endState.generation, 1);
  assert.ok(jump.endState.collapsed);
  assert.ok(steps.endState.generation > 10);
  assert.equal(pressureAt(1, { ...KNOBS, ramp: 'jump' }), 1);
  assert.ok(pressureAt(1, KNOBS) < pressureAt(10, KNOBS));
});

test('collapse stops the run and names a condition', () => {
  const r = run({ modules: [], world: getTargetWorld('saltglass') });
  assert.ok(r.endState.collapsed.condition);
  assert.equal(r.history.length, r.endState.generation + 1);
  assert.equal(runGeneration(r.endState, ember, KNOBS, 1).state, r.endState);
});

test('a culture can crash and recover', () => {
  const r = run({ modules: ['slow_burner', 'repair_crew', 'gate_pumps'], knobs: { ramp: 'jump' } });
  const t = types(r);
  assert.ok(t.indexOf('bottleneck') >= 0 && t.indexOf('recovery') > t.indexOf('bottleneck'), t.join());
  assert.equal(r.endState.collapsed, null);
});

test('a swinging world needs cold and heat together', () => {
  const state = createCulture({ chassis: 'yeast', modules: ['slow_burner'], seed: 1 });
  const onlyHeat = { ...tidewarm, swing: false, conditions: { ...tidewarm.conditions, cold: 0 } };
  assert.ok(evaluate(state, tidewarm, { pressure: 0.7 }) <= evaluate(state, onlyHeat, { pressure: 0.7 }));
  const combo = ['slow_burner', 'fold_keeper', 'thin_air_leaf', 'repair_crew'];
  const one = avg((seed) => evaluate(run({ world: tidewarm, modules: ['slow_burner'], seed }).endState, tidewarm));
  const both = avg((seed) => evaluate(run({ world: tidewarm, modules: combo, seed }).endState, tidewarm));
  assert.ok(both > one);
});

test('a swinging world charges for both halves, not only the worse one', () => {
  const state = createCulture({ chassis: 'yeast', seed: 1 });
  const without = (id) => ({ ...tidewarm, swing: false, conditions: { ...tidewarm.conditions, [id]: 0 } });
  const at = { pressure: 0.7 };
  const coldHalf = evaluate(state, without('heat'), at);
  const heatHalf = evaluate(state, without('cold'), at);
  assert.ok(evaluate(state, tidewarm, at) < Math.min(coldHalf, heatHalf) - 0.05);
});

test('a fading partner loses its bonus', () => {
  const state = createCulture({ chassis: 'yeast', modules: ['reef_partner'], seed: 1 });
  const soil = { ...ember, conditions: { ...ember.conditions, cold: 0, thin_air: 0, radiation: 0, dryness: 0, salt: 0, poor_soil: 80 } };
  const thriving = evaluate(state, soil);
  const faded = evaluate({ ...state, partnerShare: 0.1 }, soil);
  assert.ok(faded < thriving);
});

test('bad knobs are rejected', () => {
  for (const bad of [{ selection: 0.05 }, { mutation: -1 }, { generations: 2.5 }, { ramp: 'leap' }]) {
    assert.throws(() => run({ knobs: bad }), RangeError);
  }
});
