import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { isStandVisible } from '../src/renderer/game/systems/vehicleLadder.js';

const garage = readFileSync(new URL('../src/renderer/game/scenes/ZuzuGarageScene.js', import.meta.url), 'utf8');

test('the garage hides a stand until its ladder tier is open', () => {
  assert.match(garage, /isStandVisible\(stand\.scene, state\)/);
  assert.match(garage, /VehicleLabScene/);
});

test('a clean Act 1 start never shows the spacecraft stand or later vehicle stands', () => {
  const act1 = { completedQuests: [] };
  for (const scene of ['EbikeDemoScene', 'MotorcycleDemoScene', 'CarDemoScene', 'DhowDemoScene',
    'MotorboatDemoScene', 'AirplaneDemoScene', 'SpaceshipDemoScene']) {
    assert.equal(isStandVisible(scene, act1), false, scene);
  }
  assert.equal(isStandVisible('BicycleDemoScene', act1), true);
});

test('finishing the bike opens the e-bike stand and still hides spacecraft', () => {
  const afterBike = { completedQuests: ['flat_tire_repair', 'chain_repair'] };
  assert.equal(isStandVisible('EbikeDemoScene', afterBike), true);
  assert.equal(isStandVisible('SpaceshipDemoScene', afterBike), false);
  assert.equal(isStandVisible('AirplaneDemoScene', afterBike), false);
});
