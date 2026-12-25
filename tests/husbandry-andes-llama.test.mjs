/**
 * Boards #303 and #304: Jamilla's llama job in the Altiplano, and the rule that
 * a region is complete only with a job from each arm (#390).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { getHusbandrySpecies, curveFraction } from '../src/renderer/game/data/husbandryProgress.js';
import { createBench, reduceBench, completionPayload, altitudeFor } from '../src/renderer/game/systems/husbandry/benchModel.js';
import { openStation, applyAction } from '../src/renderer/game/systems/altiplanoFlow.js';
import { getHusbandryState, nextRegionMarker } from '../src/renderer/game/systems/andesQuests.js';
import { getRegionRecord, isRegionUnlocked } from '../src/renderer/game/systems/regionSystem.js';
import { COUNTING_ROUNDS, ANDES_DONE_LINE, ANDES_MASTERED_LINE } from '../src/renderer/game/data/andes.js';
import { readyState, riddenState } from './helpers/andesState.mjs';

const llama = getHusbandrySpecies('llama');
const act = (state, action) => applyAction(state, action).state;
const run = (s, a) => reduceBench(s, a, llama);
const motorbike = { milestones: { completed: ['ms_motorcycle_complete'] } };

/** The bench played the way the panel sends it. */
function playBench(slider = 8) {
  let s = run(createBench(llama), { type: 'predict', choice: 'drops' });
  s = run(run(s, { type: 'setSlider', value: slider }), { type: 'run' });
  s = run(run(s, { type: 'toName' }), { type: 'name', choice: llama.concept });
  return completionPayload(s, llama);
}

const herd = (state) => act(state, { t: 'andes_herd_done', ...playBench() });
const counting = (state) => COUNTING_ROUNDS.reduce((s, value) => act(s, { t: 'andes_number', value }), state);
function altitude(state) {
  return [[0, 1], [1, 0], [2, 2]].reduce((s, [index, choice]) => act(s, { t: 'andes_answer', index, choice }), state);
}
function repair(state) {
  const s = [[4, 'side'], [8, 'side'], [8, 'twisted']].reduce((n, [strands, lay]) => act(n, { t: 'andes_pull', strands, lay }), state);
  return act(s, { t: 'andes_tie', strands: 8, lay: 'twisted' });
}

test('the herd post offers the bench, and the button asks the scene to open it', () => {
  const dialog = openStation(readyState(), 'herd');
  assert.equal(dialog.speaker, 'Jamilla');
  const res = applyAction(readyState(), dialog.choices[0].action);
  assert.deepEqual(res.effects, [{ type: 'husbandryBench', speciesId: 'llama' }]);
});

test('the slider moves both bars down the higher the path goes', () => {
  const bars = [0, 5, 10].map((v) => {
    let s = run(createBench(llama), { type: 'predict', choice: 'drops' });
    s = run(run(s, { type: 'setSlider', value: v }), { type: 'run' });
    return s.result.history.at(-1);
  });
  assert.equal(bars[0].a, 1);
  assert.ok(bars[1].a < bars[0].a && bars[2].a < bars[1].a);
  assert.ok(bars.every((p) => p.a === p.b));
});

test('a path that never climbed shows nothing to name', () => {
  let s = run(createBench(llama), { type: 'predict', choice: 'drops' });
  s = run(run(s, { type: 'setSlider', value: 0 }), { type: 'run' });
  assert.equal(run(s, { type: 'toName' }).step, 'compare');
  assert.equal(altitudeFor(llama, 0), llama.bench.baseM);
  assert.ok(curveFraction('andes_altitude_load', altitudeFor(llama, 1)) < 1);
});

test('the result is saved once, with the right concept only', () => {
  const s = herd(readyState());
  assert.equal(getHusbandryState(s).done.llama.conceptId, playBench().conceptId);
  assert.equal(getHusbandryState(s).predicted.llama, true);
  assert.deepEqual(getRegionRecord(s, 'andes').quests, [{ id: 'husbandry_andes_llama', arm: 'husbandry' }]);
  assert.deepEqual(herd(s).husbandry, s.husbandry);
  const wrong = act(readyState(), { t: 'andes_herd_done', ...playBench(), conceptId: 'guess' });
  assert.equal(wrong.husbandry, undefined);
  assert.deepEqual(getHusbandryState({}), { done: {}, predicted: {}, designLife: {} });
});

test('shorter path: two of Zuzu\'s jobs and Jamilla\'s finish the region', () => {
  const two = counting(altitude(riddenState()));
  assert.equal(getRegionRecord(two, 'andes').completed, false);
  const s = herd(two);
  assert.equal(getRegionRecord(s, 'andes').completed, true);
  assert.ok(s.journal.includes(ANDES_DONE_LINE));
  assert.ok(!s.journal.includes(ANDES_MASTERED_LINE));
  assert.ok(openStation(s, 'machu_picchu').choices);
  assert.equal(nextRegionMarker(s).hint, 'Needs a finished motorcycle.');
  assert.equal(isRegionUnlocked(s, 'turkish'), false);
  assert.equal(isRegionUnlocked({ ...s, ...motorbike }, 'turkish'), true);
});

test('full path: every job earns the mastered line once', () => {
  const s = repair(counting(altitude(herd(riddenState()))));
  assert.equal(getRegionRecord(s, 'andes').quests.length, 4);
  assert.equal(s.journal.filter((l) => l === ANDES_MASTERED_LINE).length, 1);
  assert.equal(s.journal.filter((l) => l === ANDES_DONE_LINE).length, 1);
});

test('one arm alone never finishes it', () => {
  const zuzu = repair(counting(altitude(riddenState())));
  assert.equal(getRegionRecord(zuzu, 'andes').completed, false);
  assert.equal(isRegionUnlocked({ ...zuzu, ...motorbike }, 'turkish'), false);
  assert.equal(getRegionRecord(herd(readyState()), 'andes').completed, false);
});

test('kid copy: thin air is never said to drain the battery', () => {
  const words = [openStation(readyState(), 'herd').text, openStation(herd(readyState()), 'herd').text,
    llama.lesson, llama.concept, llama.zuzuParallel, llama.bench.question].join(' ');
  assert.doesNotMatch(words, /thin air[^.]*(drain|empt)/i);
});
