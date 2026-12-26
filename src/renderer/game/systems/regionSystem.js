/**
 * Region progression (board #252): which regions are open, the quests done and
 * landmarks visited in each, and where the player is.
 *
 * Rules:
 *  - 5 neighborhood quests open the first region, 3 quests in a region open the
 *    next one (#368 item 9).
 *  - The vehicle gate must be met too (#276). Until it is, the region is
 *    visible but locked. The gates are the existing ones: the Altiplano travel
 *    lock for the Andes, the region row's milestones for the rest.
 *  - A region is complete only with 3 quests and at least one from each arm,
 *    engineering and husbandry (#390, #304).
 *  - Zagros is different: all five car quests (systems/carModel.js) and a
 *    husbandry quest there (car build spec).
 *
 * Reads the `regionProgress` slice of the game state. Every function is pure:
 * a change returns a new state, a refused change returns the same object.
 * No scene imports.
 */

import QUESTS from '../data/quests.js';
import { REGION_ORDER, REGION_SPINE, resolveRegionId } from '../data/regionSpine.js';
import { isLocationUnlocked, WORLD_LOCATIONS } from '../data/worldMapData.js';
import { isRegionUnlocked as milestoneGateMet } from './miningSystem.js';
import { isCarComplete } from './carModel.js';

export const HOME_REGION = 'arizona';
export const NEIGHBORHOOD_QUESTS_TO_LEAVE = 5;
export const REGION_QUESTS_TO_ADVANCE = 3;
export const QUEST_ARMS = Object.freeze(['engineering', 'husbandry']);

const ANDES_LOCATION = 'andes_altiplano';
const CAR_REGION = 'persian';

function progressOf(state) {
  const p = state?.regionProgress;
  return { current: p?.current || null, unlocked: p?.unlocked || [], regions: p?.regions || {} };
}

/** Quests done, landmarks visited and completion for one region. */
export function getRegionRecord(state, id) {
  const record = progressOf(state).regions[resolveRegionId(id)];
  return {
    quests: record?.quests || [],
    landmarks: record?.landmarks || [],
    completed: record?.completed === true,
  };
}

function withProgress(state, patch) {
  return { ...state, regionProgress: { ...progressOf(state), ...patch } };
}

function withRecord(state, key, patch) {
  const { regions } = progressOf(state);
  return withProgress(state, { regions: { ...regions, [key]: { ...getRegionRecord(state, key), ...patch } } });
}

export function countNeighborhoodQuests(state) {
  return new Set((state?.completedQuests || []).filter((id) => Object.hasOwn(QUESTS, id))).size;
}

/** True once enough quests are done for the region to be shown as next. */
export function isRegionExposed(state, id) {
  const at = REGION_ORDER.indexOf(resolveRegionId(id));
  if (at < 0) return false;
  if (at === 0) return countNeighborhoodQuests(state) >= NEIGHBORHOOD_QUESTS_TO_LEAVE;
  return getRegionRecord(state, REGION_ORDER[at - 1]).quests.length >= REGION_QUESTS_TO_ADVANCE;
}

function vehicleGateMet(state, key) {
  if (key === REGION_ORDER[0]) return isLocationUnlocked(ANDES_LOCATION, state);
  return milestoneGateMet(key, state?.milestones);
}

export function isRegionUnlocked(state, id) {
  const key = resolveRegionId(id);
  if (key === HOME_REGION) return true;
  if (!REGION_ORDER.includes(key)) return false;
  if (progressOf(state).unlocked.includes(key)) return true;
  // Three jobs show the next region; opening it also needs the one before to
  // have a job from each arm (#390, #304).
  const at = REGION_ORDER.indexOf(key);
  if (at > 0 && !canCompleteRegion(state, REGION_ORDER[at - 1])) return false;
  return isRegionExposed(state, key) && vehicleGateMet(state, key);
}

/**
 * For a selector: status is 'unlocked', 'locked_visible' (quests done, vehicle
 * gate not met; `hint` says what to do) or 'locked'.
 */
export function getRegionStatus(state, id) {
  const key = resolveRegionId(id);
  if (isRegionUnlocked(state, key)) return { id: key, status: 'unlocked', hint: null };
  if (!isRegionExposed(state, key)) return { id: key, status: 'locked', hint: null };
  const hint = key === REGION_ORDER[0]
    ? WORLD_LOCATIONS[ANDES_LOCATION].lockHint
    : canCompleteRegion(state, REGION_ORDER[REGION_ORDER.indexOf(key) - 1])
      ? `Build your ${REGION_SPINE[key].vehicle.type} to travel there.`
      : `Finish a job for Zuzu and one for Jamilla, then build your ${REGION_SPINE[key].vehicle.type}.`;
  return { id: key, status: 'locked_visible', hint };
}

/** Open a region regardless of the rules (migration, grown-up tools). */
export function unlockRegion(state, id) {
  const key = resolveRegionId(id);
  const { unlocked } = progressOf(state);
  if (!REGION_ORDER.includes(key) || unlocked.includes(key)) return state;
  return withProgress(state, { unlocked: [...unlocked, key] });
}

/** Record a finished region quest. The region must be open. */
export function completeRegionQuest(state, id, questId, arm) {
  const key = resolveRegionId(id);
  if (!REGION_ORDER.includes(key) || !isRegionUnlocked(state, key)) return state;
  if (!questId || !QUEST_ARMS.includes(arm)) return state;
  const { quests } = getRegionRecord(state, key);
  if (quests.some((q) => q.id === questId)) return state;
  return withRecord(state, key, { quests: [...quests, { id: questId, arm }] });
}

/** Record a landmark visit. Where the region lists landmarks, it must be one. */
export function visitLandmark(state, id, landmarkId) {
  const key = resolveRegionId(id);
  if (!REGION_ORDER.includes(key) || !isRegionUnlocked(state, key) || !landmarkId) return state;
  const known = REGION_SPINE[key].landmarks;
  if (known && !known.some((l) => l.id === landmarkId)) return state;
  const { landmarks } = getRegionRecord(state, key);
  if (landmarks.includes(landmarkId)) return state;
  return withRecord(state, key, { landmarks: [...landmarks, landmarkId] });
}

export function canCompleteRegion(state, id) {
  const { quests } = getRegionRecord(state, id);
  if (resolveRegionId(id) === CAR_REGION) {
    return isCarComplete(state) && quests.some((q) => q.arm === 'husbandry');
  }
  return quests.length >= REGION_QUESTS_TO_ADVANCE
    && QUEST_ARMS.every((arm) => quests.some((q) => q.arm === arm));
}

export function completeRegion(state, id) {
  const key = resolveRegionId(id);
  if (!isRegionUnlocked(state, key) || !REGION_ORDER.includes(key)) return state;
  if (getRegionRecord(state, key).completed || !canCompleteRegion(state, key)) return state;
  return withRecord(state, key, { completed: true });
}

/** Where the player is: home unless an open region was chosen. */
export function getCurrentRegion(state) {
  const { current } = progressOf(state);
  return current && isRegionUnlocked(state, current) ? current : HOME_REGION;
}

export function setCurrentRegion(state, id) {
  const key = resolveRegionId(id);
  if (!isRegionUnlocked(state, key) || progressOf(state).current === key) return state;
  return withProgress(state, { current: key });
}
