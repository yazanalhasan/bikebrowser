/**
 * Board #303 meeting point: the llama bench and Zuzu's ride read ONE curve.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { getHusbandrySpecies } from '../src/renderer/game/data/husbandryProgress.js';
import { createBench, reduceBench, altitudeFor } from '../src/renderer/game/systems/husbandry/benchModel.js';
import { riderPower } from '../src/renderer/game/systems/altiplanoRoute.js';

const llama = getHusbandrySpecies('llama');
const SEA_LEVEL_W = riderPower(0);

test('llama load and rider push agree at three heights', () => {
  assert.deepEqual(llama.meetingPoint, { zuzuSystem: 'altiplanoRoute.riderPower', curveId: 'andes_altitude_load' });
  for (const value of [2, 5, 9]) {
    let s = reduceBench(createBench(llama), { type: 'predict', choice: 'drops' }, llama);
    s = reduceBench(s, { type: 'setSlider', value }, llama);
    s = reduceBench(s, { type: 'run' }, llama);
    const zuzu = riderPower(altitudeFor(llama, value)) / SEA_LEVEL_W;
    assert.ok(Math.abs(s.result.history.at(-1).a - zuzu) < 1e-9, `slider ${value}`);
  }
});

test('the ride still loses 7 percent for each 1000 m above 1500 m', () => {
  assert.equal(SEA_LEVEL_W, 90);
  assert.ok(Math.abs(riderPower(4000) - 90 * 0.825) < 1e-9);
});
