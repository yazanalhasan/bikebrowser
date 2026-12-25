import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PLANE_QUEST_IDS, RUNWAY, liftAt, takeoff, takeoffSpeed, runwayNeeded,
  noseAngle, cargoBalance, streamlining, enginePower, controlSurface,
} from '../src/renderer/game/systems/planeFlight.js';

const lengths = Array.from({ length: RUNWAY.max }, (_, i) => i + 1);
const goodAt = (place) => lengths.filter((length) => takeoff({ length, place }).outcome === 'good');

test('there are exactly six tradeoffs', () => {
  assert.deepEqual([...PLANE_QUEST_IDS], ['runway', 'stall', 'balance', 'drag', 'engine', 'controls']);
});

test('lift grows with speed squared and shrinks in thin air', () => {
  assert.equal(liftAt(20, 'low'), 4 * liftAt(10, 'low'));
  assert.ok(liftAt(10, 'high') < liftAt(10, 'low'));
});

test('a high airfield needs more speed and a longer runway', () => {
  assert.ok(takeoffSpeed('high') > takeoffSpeed('low'));
  assert.ok(runwayNeeded('high') > runwayNeeded('low'));
  assert.equal(takeoff({ length: 3, place: 'low' }).outcome, 'good');
  assert.equal(takeoff({ length: 3, place: 'high' }).outcome, 'ran_off');
});

test('a longer runway costs farmland, so the longest does not win', () => {
  const longest = takeoff({ length: RUNWAY.max, place: 'high' });
  assert.equal(longest.liftsOff, true);
  assert.equal(longest.outcome, 'too_costly');
  assert.ok(longest.terraces > takeoff({ length: 5, place: 'high' }).terraces);
  assert.ok(longest.workDays > takeoff({ length: 5, place: 'high' }).workDays);
  assert.deepEqual(goodAt('high'), [5, 6]);
  assert.deepEqual(goodAt('low'), [3, 4, 5, 6]);
});

test('lift climbs with nose angle, then the wing stalls', () => {
  const lifts = [0, 1, 2, 3, 4, 5, 6].map((angle) => noseAngle({ angle }).lift);
  assert.ok(lifts[4] > lifts[3] && lifts[3] > lifts[0]);
  assert.ok(lifts[5] < lifts[4], 'lift falls past the peak');
  assert.equal(noseAngle({ angle: 1 }).outcome, 'slow_climb');
  assert.equal(noseAngle({ angle: 4 }).outcome, 'climb');
  assert.equal(noseAngle({ angle: 5 }).outcome, 'stall');
});

test('cargo must sit in the middle range', () => {
  assert.equal(cargoBalance({ position: 0 }).outcome, 'nose_down');
  assert.equal(cargoBalance({ position: 3 }).outcome, 'level');
  assert.equal(cargoBalance({ position: 6 }).outcome, 'pitch_up');
});

test('sleeker is faster but holds less, and neither end does the job', () => {
  const boxy = streamlining({ shape: 0 });
  const sleek = streamlining({ shape: 4 });
  assert.ok(sleek.speed > boxy.speed && sleek.boxes < boxy.boxes && sleek.fuel < boxy.fuel);
  assert.equal(boxy.outcome, 'too_slow');
  assert.equal(sleek.outcome, 'too_small');
  assert.equal(streamlining({ shape: 1 }).outcome, 'good');
  assert.equal(streamlining({ shape: 1 }).boxes, 6, 'all six crates, exactly');
});

test('full throttle gives less power up high', () => {
  const low = enginePower({ throttle: 4, place: 'low' });
  const high = enginePower({ throttle: 4, place: 'high' });
  assert.ok(high.power < low.power);
  assert.equal(enginePower({ throttle: 4, place: 'low' }).outcome, 'enough');
  assert.equal(enginePower({ throttle: 3, place: 'high' }).outcome, 'too_weak');
  assert.equal(enginePower({ throttle: 4, place: 'high' }).outcome, 'too_weak', 'full load stays put');
  assert.equal(enginePower({ throttle: 4, place: 'high', load: 'light' }).outcome, 'enough');
});

test('a bigger deflection turns faster and costs speed; it stalls only when slow', () => {
  const small = controlSurface({ deflection: 1, airspeed: 'cruise' });
  const big = controlSurface({ deflection: 4, airspeed: 'cruise' });
  assert.ok(big.turnRate > small.turnRate && big.speedLost > small.speedLost);
  assert.equal(big.outcome, 'turn', 'no stall or spiral at cruise speed');
  assert.equal(controlSurface({ deflection: 4, airspeed: 'slow' }).outcome, 'stall');
  assert.equal(controlSurface({ deflection: 2, airspeed: 'slow' }).outcome, 'turn');
});

test('a value off the slider is an error, not a silent answer', () => {
  assert.throws(() => takeoff({ length: 0, place: 'high' }), RangeError);
  assert.throws(() => takeoff({ length: 5, place: 'moon' }), RangeError);
  assert.throws(() => noseAngle({ angle: 1.5 }), RangeError);
  assert.throws(() => controlSurface({ deflection: 1, airspeed: 'fast' }), RangeError);
});
