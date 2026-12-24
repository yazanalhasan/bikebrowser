/**
 * Quest Zone Hints — data-driven zone guidance and Overworld/WorldMap
 * quest marker resolution for forage & item steps (arc.md §4).
 *
 * Derives concrete zone names directly from `SCENE_ITEM_GRANTS` and
 * `sceneRegistry.js` so rare quest items like Ephedra always tell the
 * player which scene(s) to visit and light up Overworld/WorldMap markers.
 */

import QUESTS from '../data/quests.js';
import { SCENE_ITEM_GRANTS } from '../data/sceneItemGrants.js';
import { SCENE_MAP } from './sceneRegistry.js';

/**
 * Scenes reached through a direct neighbor when not themselves a top-level
 * Overworld marker (e.g. Desert Edge is directly south of Home Street).
 */
const OVERWORLD_GATEWAY = {
  DesertEdgeScene: 'StreetBlockScene',
};

const ZONE_DIRECTIONS = {
  DesertEdgeScene: 'Desert Edge (south of Home Street)',
  DogParkScene: 'Dog Park',
  DesertForagingScene: 'Sonoran Foraging Grounds',
  CopperMineScene: 'Abandoned Copper Mine',
  SaltRiverScene: 'Salt River Basin',
  MountainScene: 'Mountain Trail',
  ZuzuGarageScene: "Zuzu's Garage",
  StreetBlockScene: 'Home Street',
};

/**
 * Return the list of scenes that grant `itemId`.
 * @param {string} itemId
 * @returns {{ sceneKey: string, name: string, direction: string }[]}
 */
export function getZonesForItem(itemId) {
  if (!itemId) return [];
  const zones = [];
  for (const [sceneKey, grants] of Object.entries(SCENE_ITEM_GRANTS)) {
    if (!Array.isArray(grants)) continue;
    if (grants.some((g) => g.itemId === itemId)) {
      const name = SCENE_MAP[sceneKey]?.name || sceneKey;
      zones.push({
        sceneKey,
        name,
        direction: ZONE_DIRECTIONS[sceneKey] || name,
      });
    }
  }
  return zones;
}

/**
 * Enrich a quest step hint with concrete zone names when `baseHint` does
 * not already name them.
 * @param {string} itemId
 * @param {string|null} [baseHint]
 * @returns {string|null}
 */
export function formatZoneHintForItem(itemId, baseHint = null) {
  const zones = getZonesForItem(itemId);
  if (!zones.length) return baseHint || null;

  const trimmed = typeof baseHint === 'string' ? baseHint.trim() : '';
  const missing = zones.filter((z) => !new RegExp(z.name, 'i').test(trimmed));
  if (!missing.length) return trimmed;

  const list = zones.map((z) => z.direction).join(' or ');
  if (!trimmed) return `Look in ${list}.`;
  const sep = /[.!?]$/.test(trimmed) ? ' ' : '. ';
  return `${trimmed}${sep}Zones: ${list}.`;
}

/**
 * Return true if `sceneKey` (or a sub-zone entered directly through it)
 * is a target for the active quest's current step, or hosts the starter quest.
 * @param {string} sceneKey
 * @param {object} state
 * @returns {boolean}
 */
export function sceneHasActiveQuestTarget(sceneKey, state) {
  if (!sceneKey) return false;

  const active = state?.activeQuest;
  if (active?.id && QUESTS[active.id]) {
    const step = QUESTS[active.id].steps?.[active.stepIndex];
    if (step?.requiredItem && (step.type === 'forage' || step.type === 'use_item')) {
      const zones = getZonesForItem(step.requiredItem);
      if (zones.some((z) => z.sceneKey === sceneKey || OVERWORLD_GATEWAY[z.sceneKey] === sceneKey)) {
        return true;
      }
      return false;
    }
  }

  // Starter quest fallback when no forage/item step is active
  if (sceneKey === 'StreetBlockScene') {
    if (state?.activeQuest?.id === 'flat_tire_repair') return true;
    if (!state?.completedQuests?.includes('flat_tire_repair')) return true;
  }
  return false;
}
