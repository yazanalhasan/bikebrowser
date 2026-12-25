/**
 * Board #262: the four region upgrades on the existing e-bike bench.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { getRegion } from '../src/renderer/game/data/regions.js';
import { VEHICLE_UPGRADES } from '../src/renderer/game/data/andes.js';
import {
  installUpgrade, installedUpgrades, getVehicleStats, upgradeLock,
} from '../src/renderer/game/systems/vehicleSystem.js';
import { simulateTrial } from '../src/renderer/game/systems/ebikeBench.js';
import { readyState } from './helpers/andesState.mjs';

const ids = getRegion('andes').vehicle.upgrades;

test('every upgrade the region lists is described', () => {
  assert.deepEqual(Object.keys(VEHICLE_UPGRADES), [...ids]);
});

test('each installs once, survives a save and shows in the stats', () => {
  let s = readyState();
  const before = getVehicleStats(s);
  for (const id of ids) {
    s = installUpgrade(s, id);
    assert.equal(installUpgrade(s, id), s, id);
  }
  s = JSON.parse(JSON.stringify(s));
  assert.deepEqual(installedUpgrades(s), [...ids]);
  const after = getVehicleStats(s);
  assert.ok(after.gravelComfort > before.gravelComfort);
  assert.ok(after.cargoKg > before.cargoKg);
  assert.ok(after.thinAirLossPct < before.thinAirLossPct);
  assert.ok(after.wheelLoadKg > before.wheelLoadKg);
});

test('locked until the e-bike is proven; unknown parts refused', () => {
  const s = { ...readyState(), ebike: { proven: false } };
  assert.ok(upgradeLock(s));
  assert.equal(installUpgrade(s, 'suspension'), s);
  const ok = readyState();
  assert.equal(installUpgrade(ok, 'rocket'), ok);
});

test('upgrades leave the proving-run model alone', () => {
  const s = readyState();
  const fitted = ids.reduce(installUpgrade, s);
  assert.deepEqual(simulateTrial(fitted.ebike.design, fitted.ebike.plan), simulateTrial(s.ebike.design, s.ebike.plan));
});

test('the bench layout places the upgrade tab in both orientations', () => {
  const layout = JSON.parse(readFileSync(new URL('../public/layouts/ebike-bench.layout.json', import.meta.url), 'utf8'));
  assert.ok(layout.objects.d_upgrades && layout.portrait.objects.d_upgrades);
});
