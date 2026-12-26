import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_INPUTS, SETTING_RANGE, SHIP_QUESTS, readHeatShield, readLaunchWindow,
  readLifeSupport, readOxidizer, readPropellant, readShip, readStaging, resolveInputs,
} from '../src/renderer/game/systems/shipModel.js';

const sweep = (quest, inputs) => {
  const { min, max } = SETTING_RANGE[quest];
  return Array.from({ length: max - min + 1 }, (_, i) => readShip(quest, min + i, inputs));
};

test('every tradeoff has a right setting and a wrong one, and no end of a slider wins', () => {
  assert.equal(SHIP_QUESTS.length, 6);
  for (const quest of SHIP_QUESTS) {
    const all = sweep(quest);
    assert.ok(all.some((r) => r.ok), `${quest} can be solved`);
    assert.ok(all.some((r) => !r.ok), `${quest} can be missed`);
    assert.equal(all.at(-1).ok, false, `${quest}: all the way up is not the answer`);
  }
});

test('more propellant: slower start, higher final speed, then no lift-off', () => {
  const all = sweep('propellant');
  const flying = all.filter((r) => r.liftsOff);
  for (let i = 1; i < flying.length; i += 1) {
    assert.ok(flying[i].startPush < flying[i - 1].startPush, `start at ${flying[i].load}`);
    assert.ok(flying[i].finalSpeed > flying[i - 1].finalSpeed, `final at ${flying[i].load}`);
  }
  assert.ok(flying.length < all.length, 'there is a limit');
  assert.ok(all.slice(flying.length).every((r) => r.status === 'too_heavy' && r.finalSpeed === 0));
  for (const status of ['short', 'just_right', 'slow_start', 'too_heavy']) {
    assert.ok(all.some((r) => r.status === status), status);
  }
});

test('the plane lesson gives more thrust and never takes a solution away', () => {
  const inputs = { planeThrust: 1.1 };
  for (let load = 1; load <= 10; load += 1) {
    assert.ok(readPropellant(load, inputs).startPush >= readPropellant(load).startPush);
    if (readPropellant(load).ok) assert.ok(readPropellant(load, inputs).ok, `load ${load}`);
  }
});

test('oxidizer: none means no burn, and too much is not better', () => {
  assert.equal(readOxidizer(0).thrust, 0);
  assert.equal(readOxidizer(0).status, 'no_burn');
  assert.ok(readOxidizer(6).thrust > readOxidizer(3).thrust);
  assert.ok(readOxidizer(6).thrust > readOxidizer(10).thrust);
  assert.equal(readOxidizer(10).status, 'too_much');
});

test('staging: one falls short, two is enough, three adds parts that can fail', () => {
  assert.equal(readStaging(1).status, 'short');
  assert.equal(readStaging(2).status, 'just_right');
  assert.equal(readStaging(3).status, 'extra_parts');
  assert.ok(readStaging(3).partsThatCanFail > readStaging(2).partsThatCanFail);
});

test('the shield wears away; thin burns through and thick is heavy', () => {
  assert.equal(readHeatShield(5).status, 'burns_through');
  assert.equal(readHeatShield(6).status, 'just_right');
  assert.ok(readHeatShield(6).left < 6, 'some of it is gone');
  assert.equal(readHeatShield(10).status, 'too_heavy');
  assert.ok(readHeatShield(10).weight > readHeatShield(6).weight);
});

test('life support: the loop costs mass and power and is never fully closed', () => {
  const best = { jamillaStages: 8, carVolts: 800 };
  for (const inputs of [undefined, best]) {
    const all = sweep('lifeSupport', inputs);
    assert.ok(all.every((r) => r.recycled < 100));
    for (let i = 1; i < all.length; i += 1) {
      assert.ok(all[i].mass > all[i - 1].mass);
      assert.ok(all[i].power > all[i - 1].power);
    }
    assert.equal(all[0].status, 'runs_out');
    assert.equal(all.at(-1).status, 'too_costly');
  }
  assert.ok(readLifeSupport(6, { jamillaStages: 8 }).lasts > readLifeSupport(6).lasts);
  assert.ok(readLifeSupport(6, { carVolts: 800 }).powerAvailable > readLifeSupport(6).powerAvailable);
});

test('the launch window: early and late both miss', () => {
  assert.equal(readLaunchWindow(0).status, 'too_early');
  assert.equal(readLaunchWindow(5).reaches, true);
  assert.equal(readLaunchWindow(10).status, 'too_late');
});

test('missing or broken inputs fall back to safe defaults', () => {
  assert.deepEqual(resolveInputs(), { ...DEFAULT_INPUTS });
  assert.deepEqual(resolveInputs({ carVolts: 'high', planeThrust: NaN, jamillaStages: null }), { ...DEFAULT_INPUTS });
  assert.deepEqual(resolveInputs({ carVolts: 9000, planeThrust: 50, jamillaStages: -3 }),
    { carVolts: 800, planeThrust: 1.1, jamillaStages: 0 });
});

test('settings are held in range and an unknown quest is refused', () => {
  assert.equal(readPropellant(999).load, 10);
  assert.equal(readPropellant(undefined).load, 1);
  assert.throws(() => readShip('warp', 1), RangeError);
});
