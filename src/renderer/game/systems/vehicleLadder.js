/**
 * Act 2 vehicle engineering ladder (owner ruling).
 *
 * Strict order: bike -> e-bike -> motorcycle -> car -> boat -> plane -> spacecraft.
 * Spacecraft stays locked until the plane is finished, at the end of Act 2.
 *
 * Pure. No Phaser.
 */

import { showsProvenBuild } from './ebikeBench.js';
import { isMotorcycleComplete } from './motorcycleBench.js';
import { isCarComplete, getCarState } from './carModel.js';
import { isBoatComplete } from './boatProgress.js';
import { planeComplete } from './planeProgress.js';
import { shipComplete } from './shipProgress.js';

export const VEHICLE_LADDER = Object.freeze([
  'bike', 'ebike', 'motorcycle', 'car', 'boat', 'plane', 'spacecraft',
]);

export const LADDER_LABELS = Object.freeze({
  bike: 'Bike',
  ebike: 'E-bike',
  motorcycle: 'Motorcycle',
  car: 'Car',
  boat: 'Boat',
  plane: 'Plane',
  spacecraft: 'Spacecraft',
});

function bikeComplete(state) {
  const done = state?.completedQuests || [];
  return done.includes('flat_tire_repair') || done.includes('chain_repair')
    || Boolean(state?.builds?.bicycle);
}

function ebikeComplete(state) {
  return showsProvenBuild(state) || Boolean(state?.builds?.ebike) || state?.ebike?.proven === true;
}

function carComplete(state) {
  const car = getCarState(state);
  return isCarComplete(state) && Boolean(car.frame) && car.shape !== null;
}

const COMPLETE = Object.freeze({
  bike: bikeComplete,
  ebike: ebikeComplete,
  motorcycle: isMotorcycleComplete,
  car: carComplete,
  boat: isBoatComplete,
  plane: planeComplete,
  spacecraft: shipComplete,
});

export function isTierComplete(tier, state) {
  return COMPLETE[tier]?.(state) === true;
}

/** A tier opens when the one before it is finished. The bike is always open. */
export function isTierUnlocked(tier, state) {
  const i = VEHICLE_LADDER.indexOf(tier);
  if (i < 0) return false;
  if (i === 0) return true;
  return isTierComplete(VEHICLE_LADDER[i - 1], state);
}

export function currentTier(state) {
  for (const tier of VEHICLE_LADDER) {
    if (!isTierComplete(tier, state)) return tier;
  }
  return 'spacecraft';
}

export function ladderStatus(state) {
  return VEHICLE_LADDER.map((tier) => ({
    tier,
    label: LADDER_LABELS[tier],
    unlocked: isTierUnlocked(tier, state),
    complete: isTierComplete(tier, state),
  }));
}

/** Repair-stand scene -> ladder tier. Bike practice is the Act 1 stand. */
export const STAND_TIERS = Object.freeze({
  BicycleDemoScene: 'bike',
  EbikeDemoScene: 'ebike',
  MotorcycleDemoScene: 'motorcycle',
  CarDemoScene: 'car',
  DhowDemoScene: 'boat',
  MotorboatDemoScene: 'boat',
  AirplaneDemoScene: 'plane',
  SpaceshipDemoScene: 'spacecraft',
});

export function isStandVisible(sceneKey, state) {
  const tier = STAND_TIERS[sceneKey];
  if (!tier) return false;
  // Act 1 shows the bike practice stand. Later stands wait for their tier.
  if (tier === 'bike') return true;
  return isTierUnlocked(tier, state);
}
