/** Red means bad and green means good on every motorcycle meter. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { METER_TONES } from '../src/renderer/game/systems/motoMeterTones.js';
import { getMotorcycleSystem, SETTING_MAX } from '../src/renderer/game/systems/motorcycleBench.js';

test('every slider outcome has two tones', () => {
  for (const [id, table] of Object.entries(METER_TONES)) {
    const { run } = getMotorcycleSystem(id);
    const outcomes = new Set(Array.from({ length: SETTING_MAX + 1 }, (_, s) => run(s).outcome));
    assert.deepEqual(Object.keys(table).sort(), [...outcomes].sort(), id);
    for (const tones of Object.values(table)) {
      assert.equal(tones.length, 2);
      for (const tone of tones) assert.match(tone, /^(good|mid|bad)$/);
    }
  }
});

test('a bad result is red and the working setting is green', () => {
  assert.equal(METER_TONES.swingarm.squat[0], 'bad'); // the back sinks
  assert.equal(METER_TONES.clutch.stall[1], 'bad'); // stall danger
  assert.equal(METER_TONES.balancer.shaky[0], 'bad'); // shake
  for (const tones of [METER_TONES.clutch.smooth, METER_TONES.balancer.middle, METER_TONES.swingarm.sweet]) {
    assert.deepEqual(tones, ['good', 'good']);
  }
});

test('the benches colour their bars from the table', () => {
  for (const scene of ['MotoBenchScene', 'MotoSteeringScene']) {
    const code = readFileSync(new URL(`../src/renderer/game/scenes/${scene}.js`, import.meta.url), 'utf8');
    assert.match(code, /METER_TONES/, scene);
  }
});
