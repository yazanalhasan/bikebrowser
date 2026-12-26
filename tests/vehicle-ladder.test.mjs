import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VEHICLE_LADDER, isTierUnlocked, isTierComplete, isStandVisible, currentTier,
} from '../src/renderer/game/systems/vehicleLadder.js';

test('the ladder is bike, e-bike, motorcycle, car, boat, plane, spacecraft', () => {
  assert.deepEqual([...VEHICLE_LADDER], ['bike', 'ebike', 'motorcycle', 'car', 'boat', 'plane', 'spacecraft']);
});

test('a new game only opens the bike tier and the bike stand', () => {
  const state = { completedQuests: [] };
  assert.equal(isTierUnlocked('bike', state), true);
  assert.equal(isTierUnlocked('ebike', state), false);
  assert.equal(isTierUnlocked('spacecraft', state), false);
  assert.equal(isStandVisible('BicycleDemoScene', state), true);
  assert.equal(isStandVisible('EbikeDemoScene', state), false);
  assert.equal(isStandVisible('SpaceshipDemoScene', state), false);
  assert.equal(currentTier(state), 'bike');
});

test('each later tier waits for the one before it', () => {
  const bike = { completedQuests: ['flat_tire_repair'] };
  assert.equal(isTierComplete('bike', bike), true);
  assert.equal(isTierUnlocked('ebike', bike), true);
  assert.equal(isTierUnlocked('motorcycle', bike), false);

  const ebike = { ...bike, ebike: { proven: true }, builds: { ebike: { designKey: 'x' } } };
  assert.equal(isTierUnlocked('motorcycle', ebike), true);
  assert.equal(isStandVisible('MotorcycleDemoScene', ebike), true);
  assert.equal(isStandVisible('CarDemoScene', ebike), false);
  assert.equal(isStandVisible('SpaceshipDemoScene', ebike), false);
});
