// HUS-D3 (#299): benchModel.js is the pure state machine behind TradeoffBench.jsx.
// predict -> adjust -> (run) -> compare -> name -> done, with retry that never restarts the page.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STEPS, PREDICTIONS, createBench, reduceBench, nameOptions, actualOutcome,
  safeLines, completionPayload,
} from '../src/renderer/game/systems/husbandry/benchModel.js';
import { HUSBANDRY_SPECIES, getHusbandrySpecies } from '../src/renderer/game/data/husbandryProgress.js';

const rec = getHusbandrySpecies('fruit_fly');
const cattle = HUSBANDRY_SPECIES.find((r) => r.layer === 'flagship');
const step = (s, action, r = rec) => reduceBench(s, action, r);
const ids = (r) => HUSBANDRY_SPECIES.map((x) => x.id);

test('starts at predict with the slider in the middle and nothing run', () => {
  const s = createBench(rec);
  assert.equal(s.step, 'predict');
  assert.equal(s.sliderValue, (rec.slider.min + rec.slider.max) / 2);
  assert.equal(s.prediction, null);
  assert.equal(s.result, null);
  assert.deepEqual(STEPS, ['predict', 'adjust', 'compare', 'name', 'done']);
});

test('PREDICT FIRST: running before a guess is refused (state unchanged)', () => {
  const s = createBench(rec);
  assert.equal(step(s, { type: 'run' }), s);
  assert.equal(step(s, { type: 'setSlider', value: 9 }).step, 'predict');
  const g = step(s, { type: 'predict', choice: PREDICTIONS[0].id });
  assert.equal(g.step, 'adjust');
  assert.equal(step(g, { type: 'run' }).step, 'compare');
});

test('an unknown prediction is ignored', () => {
  const s = createBench(rec);
  assert.equal(step(s, { type: 'predict', choice: 'banana' }), s);
});

test('slider is clamped to the record range and snapped to whole steps', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'drops' });
  s = step(s, { type: 'setSlider', value: 999 });
  assert.equal(s.sliderValue, rec.slider.max);
  s = step(s, { type: 'setSlider', value: -4 });
  assert.equal(s.sliderValue, rec.slider.min);
  s = step(s, { type: 'setSlider', value: 'x' });
  assert.equal(s.sliderValue, rec.slider.min);
});

test('TRADE-OFF shows in the run: pushing to the high end lifts A and lowers B', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'drops' });
  s = step(s, { type: 'setSlider', value: rec.slider.max });
  s = step(s, { type: 'run' });
  assert.ok(s.result.shift.a > 0.01);
  assert.ok(s.result.shift.b < -0.01);
  assert.equal(actualOutcome(s.result, s.sliderValue, rec), 'drops');
  assert.equal(s.predictedCorrect, true);
});

test('low end pushes the other way, and a wrong guess is recorded as wrong', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'rises' });
  s = step(s, { type: 'setSlider', value: rec.slider.min });
  s = step(s, { type: 'run' });
  assert.equal(actualOutcome(s.result, s.sliderValue, rec), 'drops');
  assert.equal(s.predictedCorrect, false);
});

test('no push (middle) means the other trait stays about the same', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'same' });
  s = step(s, { type: 'run' });
  assert.equal(actualOutcome(s.result, s.sliderValue, rec), 'same');
  assert.equal(s.predictedCorrect, true);
});

test('NAME: wrong names keep you on the step; the right one finishes', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'drops' });
  s = step(s, { type: 'setSlider', value: 10 });
  s = step(s, { type: 'run' });
  s = step(s, { type: 'toName' });
  assert.equal(s.step, 'name');
  const opts = nameOptions(rec, HUSBANDRY_SPECIES);
  const wrong = opts.find((o) => o !== rec.concept);
  s = step(s, { type: 'name', choice: wrong });
  assert.equal(s.step, 'name');
  assert.equal(s.wrongNames, 1);
  s = step(s, { type: 'name', choice: rec.concept });
  assert.equal(s.step, 'done');
  assert.deepEqual(completionPayload(s, rec), {
    speciesId: 'fruit_fly', conceptId: 'temperature_sets_the_pace_of_development', predictedCorrect: true,
  });
});

test('completionPayload is refused before the concept is named', () => {
  const s = createBench(rec);
  assert.equal(completionPayload(s, rec), null);
});

test('RETRY without restart: back to predict, slider kept, attempts counted, prediction cleared', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'drops' });
  s = step(s, { type: 'setSlider', value: 8 });
  s = step(s, { type: 'run' });
  const r = step(s, { type: 'retry' });
  assert.equal(r.step, 'predict');
  assert.equal(r.sliderValue, 8);
  assert.equal(r.attempts, 1);
  assert.equal(r.prediction, null);
  assert.equal(r.result, null);
  assert.equal(step(createBench(rec), { type: 'retry' }).step, 'predict');
});

test('a guess can be changed until you run', () => {
  let s = step(createBench(rec), { type: 'predict', choice: 'drops' });
  s = step(s, { type: 'changeGuess' });
  assert.equal(s.step, 'predict');
  s = step(s, { type: 'predict', choice: 'rises' });
  assert.equal(s.prediction, 'rises');
});

test('reducer is pure: input state is never mutated', () => {
  const s = Object.freeze(createBench(rec));
  const s2 = step(s, { type: 'predict', choice: 'drops' });
  assert.notEqual(s, s2);
  assert.equal(s.step, 'predict');
});

test('nameOptions: exactly 3, includes the record concept, deterministic, no duplicates', () => {
  for (const r of HUSBANDRY_SPECIES) {
    const o = nameOptions(r, HUSBANDRY_SPECIES);
    assert.equal(o.length, 3, r.id);
    assert.ok(o.includes(r.concept), r.id);
    assert.equal(new Set(o).size, 3, r.id);
    assert.deepEqual(o, nameOptions(r, HUSBANDRY_SPECIES));
  }
});

test('SPECIES-AGNOSTIC: every record opens and runs end to end with no species named in the model', () => {
  for (const r of HUSBANDRY_SPECIES) {
    let s = createBench(r);
    s = reduceBench(s, { type: 'predict', choice: 'drops' }, r);
    s = reduceBench(s, { type: 'setSlider', value: r.slider.max }, r);
    s = reduceBench(s, { type: 'run' }, r);
    assert.equal(s.step, 'compare', r.id);
    assert.ok(s.result.history.length > 2, r.id);
    assert.equal(s.result.conceptId, completionPayload({ ...s, step: 'done', named: true }, r).conceptId);
  }
});

test('KID TEXT: only verified records show a real-world line; others show none', () => {
  assert.equal(rec.verified, false);
  const lines = safeLines(rec);
  assert.equal(lines.anchor, null);
  const fake = { ...rec, verified: true };
  assert.equal(safeLines(fake).anchor, rec.culturalAnchor);
  assert.equal(safeLines(rec).lesson, rec.lesson);
  assert.ok(safeLines(cattle).lesson);
});

test('KID-SAFE copy: no harsh words in any text the model produces', () => {
  const bad = /\b(kill|slaughter|cull|die|dead|blood|hurt|injur|dose|mg\b)/i;
  for (const r of HUSBANDRY_SPECIES) {
    const l = safeLines(r);
    for (const t of [l.lesson, l.observable, l.concept, l.lowLabel, l.highLabel]) {
      assert.ok(!bad.test(t), `${r.id}: ${t}`);
    }
  }
  for (const p of PREDICTIONS) assert.ok(!bad.test(p.label));
});

test('PREDICT FIRST holds even for a forged adjust state with no guess', () => {
  const forged = { ...createBench(rec), step: 'adjust', prediction: null };
  assert.equal(reduceBench(forged, { type: 'run' }, rec), forged);
});
