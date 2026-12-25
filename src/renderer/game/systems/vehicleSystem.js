/**
 * Region upgrades on the child's own e-bike (first part of board #255, used by
 * #262). Installed ids live in `state.vehicles[base].upgrades`. This changes
 * the upgrade stats only: the bench test and proving run (#115, #152) and the
 * recorded Altiplano ride are untouched.
 */

import { getRegion } from '../data/regions.js';
import { VEHICLE_BASE_STATS, VEHICLE_UPGRADES } from '../data/andes.js';
import { isRegionUnlocked } from './regionSystem.js';

const vehicle = () => getRegion('andes').vehicle;

export function installedUpgrades(state) {
  const list = state?.vehicles?.[vehicle().base]?.upgrades;
  return Array.isArray(list) ? list.filter((id) => vehicle().upgrades.includes(id)) : [];
}

/** Why nothing can be fitted yet, or null. */
export function upgradeLock(state) {
  if (state?.ebike?.proven !== true) return 'Prove your e-bike on the road first (tab 3).';
  if (!isRegionUnlocked(state, 'andes')) return 'These open with the road to the Andes.';
  return null;
}

/** Fit one upgrade, once. A refused change returns the same state object. */
export function installUpgrade(state, id) {
  const have = installedUpgrades(state);
  if (upgradeLock(state) || !vehicle().upgrades.includes(id) || have.includes(id)) return state;
  const { base } = vehicle();
  return {
    ...state,
    vehicles: { ...(state.vehicles || {}), [base]: { ...(state.vehicles?.[base] || {}), upgrades: [...have, id] } },
  };
}

export function getVehicleStats(state) {
  const stats = { ...VEHICLE_BASE_STATS };
  for (const id of installedUpgrades(state)) stats[VEHICLE_UPGRADES[id].stat] = VEHICLE_UPGRADES[id].value;
  return stats;
}
