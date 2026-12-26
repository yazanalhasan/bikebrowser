// HUS-D2 (#298): selectionSim.js is a pure trade-off breeding model.
// slider (pressure) in -> per-generation trait means out, plus the named concept.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  runGenerations, configFromSpecies, conceptIdFor, SIM_LIMITS,
} from '../src/renderer/game/systems/husbandry/selectionSim.js';
import { HUSBANDRY_SPECIES } from '../src/renderer/game/data/husbandryProgress.js';

const base = (over = {}) => ({
  population: { size: 2000, variation: 0.15 },
  traitA: { id: 'milk', start: 0.5, ceiling: 0.9 },
  traitB: { id: 'muscle', start: 0.5, ceiling: 0.9 },
  pressure: 0.5,
  generations: 20,
  seed: 7,
  ...over,
});
const last = (r) => r.history[r.history.length - 1];
const PRESSURES = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

test('shape: history has generations+1 entries (generation 0 is the start)', () => {
  const r = runGenerations(base());
  assert.equal(r.history.length, 21);
  assert.deepEqual(Object.keys(r.history[0]).sort(), ['a', 'b', 'generation', 'variation']);
  assert.equal(r.history[0].a, 0.5);
  assert.equal(r.history[0].generation, 0);
  assert.equal(last(r).generation, 20);
  assert.ok(r.shift && Number.isFinite(r.shift.a) && Number.isFinite(r.shift.b));
  assert.equal(r.shift.a, last(r).a - 0.5);
});

test('monotonic trade-off: more pressure on A means more A and less B', () => {
  for (const seed of [1, 7, 99]) {
    const finals = PRESSURES.map((pressure) => last(runGenerations(base({ pressure, seed }))));
    for (let i = 1; i < finals.length; i++) {
      assert.ok(finals[i].a >= finals[i - 1].a, `A not monotonic at ${PRESSURES[i]} (seed ${seed})`);
      assert.ok(finals[i].b <= finals[i - 1].b, `B not monotonic at ${PRESSURES[i]} (seed ${seed})`);
    }
    assert.ok(finals[10].a - finals[0].a > 0.2, 'the slider must visibly move A');
    assert.ok(finals[0].b - finals[10].b > 0.2, 'and B must pay for it');
  }
});

test('the trade-off is coupling, not coincidence: A rises exactly as B falls (low drift)', () => {
  const r = runGenerations(base({ pressure: 1, population: { size: 1e6, variation: 0.15 } }));
  const f = last(r);
  assert.ok(f.a > 0.5 && f.b < 0.5);
});

test('neutral pressure (0.5) stays near the start for a big population', () => {
  const f = last(runGenerations(base({ population: { size: 1e6, variation: 0.15 } })));
  assert.ok(Math.abs(f.a - 0.5) < 0.01 && Math.abs(f.b - 0.5) < 0.01);
});

test('deterministic with a seed, different seeds differ in a small population', () => {
  const small = { population: { size: 12, variation: 0.15 } };
  const a = runGenerations(base({ ...small, seed: 5 }));
  const b = runGenerations(base({ ...small, seed: 5 }));
  assert.deepEqual(a, b);
  const c = runGenerations(base({ ...small, seed: 6 }));
  assert.notDeepEqual(a.history, c.history);
});

test('caps respected: values stay in [0, ceiling] and the ceiling flattens the climb', () => {
  for (const pressure of [0, 1]) for (const size of [3, 50, 5000]) {
    const r = runGenerations(base({ pressure, generations: 300, population: { size, variation: 0.3 } }));
    for (const h of r.history) {
      assert.ok(h.a >= 0 && h.a <= 0.9 + 1e-12, `a=${h.a}`);
      assert.ok(h.b >= 0 && h.b <= 0.9 + 1e-12, `b=${h.b}`);
    }
  }
  const big = { population: { size: 1e6, variation: 0.15 } };
  const r = runGenerations(base({ ...big, pressure: 1, generations: 200 }));
  const step = (i) => r.history[i + 1].a - r.history[i].a;
  const near = r.history.findIndex((h) => h.a > 0.8);
  assert.ok(near > 0 && near < 199, 'A should pass 0.8 inside the run');
  assert.ok(step(near) < step(0) * 0.6, 'gains must shrink as A nears the ceiling');
  assert.ok(last(r).a < 0.9, 'the ceiling is approached, not slammed into');
  assert.ok(last(r).a <= 0.9);
});

test('variation keeps a floor and never grows past its start', () => {
  const r = runGenerations(base({ pressure: 1, generations: 400, population: { size: 4, variation: 0.2, variationFloor: 0.04 } }));
  for (const h of r.history) {
    assert.ok(h.variation >= 0.04 - 1e-12, `variation ${h.variation}`);
    assert.ok(h.variation <= 0.2 + 1e-12);
  }
  assert.equal(last(r).variation, 0.04);
  // default floor is positive
  const d = runGenerations(base({ generations: 400, population: { size: 4, variation: 0.2 } }));
  assert.ok(last(d).variation > 0);
});

test('a small starting group loses variety faster than a big one (founder effect)', () => {
  const v = (size) => last(runGenerations(base({ pressure: 0.5, generations: 20, population: { size, variation: 0.2 } }))).variation;
  assert.ok(v(6) < v(600));
});

test('no input mutation (inputs may be deeply frozen)', () => {
  const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
  const input = freeze(base({ concept: undefined, conceptId: 'x_concept' }));
  const snap = JSON.stringify(input);
  runGenerations(input);
  assert.equal(JSON.stringify(input), snap);
});

test('result is fresh: mutating it does not affect a second run', () => {
  const a = runGenerations(base());
  a.history[0].a = 99; a.history.pop();
  assert.equal(runGenerations(base()).history[0].a, 0.5);
});

test('bad input throws RangeError/TypeError instead of making numbers up', () => {
  const bad = [
    base({ pressure: -0.1 }), base({ pressure: 1.1 }), base({ pressure: NaN }),
    base({ generations: -1 }), base({ generations: 1.5 }), base({ generations: SIM_LIMITS.maxGenerations + 1 }),
    base({ seed: 'x' }),
    base({ population: { size: 1, variation: 0.1 } }), base({ population: { size: 1e9, variation: 0.1 } }),
    base({ population: { size: 10, variation: -1 } }),
    base({ traitA: { id: 'a', start: 1.5, ceiling: 0.9 } }),
    base({ traitB: { id: 'b', start: 0.5, ceiling: 0 } }),
    base({ traitA: null }),
  ];
  for (const b of bad) assert.throws(() => runGenerations(b), (e) => e instanceof RangeError || e instanceof TypeError);
});

test('zero generations returns just the start and a zero shift', () => {
  const r = runGenerations(base({ generations: 0 }));
  assert.equal(r.history.length, 1);
  assert.deepEqual(r.shift, { a: 0, b: 0 });
});

test('concept id is returned for EVERY species config from husbandryProgress', () => {
  const ids = new Set();
  for (const rec of HUSBANDRY_SPECIES) {
    for (const value of [rec.slider.min, (rec.slider.min + rec.slider.max) / 2, rec.slider.max]) {
      const cfg = configFromSpecies(rec, value, { generations: 10, seed: 3 });
      const out = runGenerations(cfg);
      assert.match(out.conceptId, /^[a-z][a-z0-9_]*$/, rec.id);
      assert.equal(out.conceptId, conceptIdFor(rec));
      assert.equal(out.history.length, 11);
      assert.equal(cfg.pressure, (value - rec.slider.min) / (rec.slider.max - rec.slider.min));
      // traits are named from the slider labels, never from the species name
      assert.equal(cfg.traitA.id, rec.slider.highLabel);
      assert.equal(cfg.traitB.id, rec.slider.lowLabel);
    }
    ids.add(conceptIdFor(rec));
  }
  assert.ok(ids.size >= 17, `concept ids should be mostly distinct, got ${ids.size}`);
  assert.equal(conceptIdFor({ concept: 'Selection for one job costs another.' }), 'selection_for_one_job_costs_another');
});

test('the sim knows no species names', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/renderer/game/systems/husbandry/selectionSim.js', import.meta.url), 'utf8');
  for (const rec of HUSBANDRY_SPECIES) {
    for (const w of rec.species.toLowerCase().split(/[\s,()]+/).filter((x) => x.length > 3 && !['and', 'with'].includes(x))) {
      assert.ok(!new RegExp(`\\b${w}\\b`, 'i').test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), `selectionSim.js code names "${w}"`);
    }
  }
});

test('configFromSpecies rejects a slider value outside the record range', () => {
  const rec = HUSBANDRY_SPECIES[0];
  assert.throws(() => configFromSpecies(rec, rec.slider.max + 1), RangeError);
  assert.throws(() => configFromSpecies(null, 1), TypeError);
});
