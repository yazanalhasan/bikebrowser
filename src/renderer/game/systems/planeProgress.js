/**
 * Airplane progress and its two save fields (PLANE-3).
 *
 *   plane            { quests: { [questId]: { done, predictedRight } }, runway }
 *   spaceship_thrust null until the child finishes a flight lesson; then
 *                    { source: 'airplane', complete, lessons } — what the
 *                    spaceship's thrust vs. weight quest will read.
 *
 * The migration here does not bump the save version: it only adds the two
 * fields when they are missing, so it runs safely on a save of any version
 * and in any order next to other vehicles' migrations.
 *
 * Pure. No Phaser, no storage.
 */

import { PLANE_QUEST_IDS } from './planeFlight.js';

export function emptyPlaneState() {
  return { quests: {}, runway: null };
}

const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function getPlaneState(state) {
  const plane = isRecord(state?.plane) ? state.plane : {};
  return {
    ...emptyPlaneState(),
    ...plane,
    quests: isRecord(plane.quests) ? plane.quests : {},
  };
}

/** Add the airplane fields to a save. Idempotent; nothing else is touched. */
export function migratePlaneFields(data) {
  return {
    ...data,
    plane: getPlaneState(data),
    spaceship_thrust: isRecord(data?.spaceship_thrust) ? data.spaceship_thrust : null,
  };
}

export function questsDone(state) {
  const { quests } = getPlaneState(state);
  return PLANE_QUEST_IDS.filter((id) => quests[id]?.done === true);
}

/** The plane is complete only when all six quests are. */
export function planeComplete(state) {
  return questsDone(state).length === PLANE_QUEST_IDS.length;
}

/** Record a finished quest and refresh what the spaceship will read. */
export function recordPlaneQuest(state, questId, { predictedRight = false } = {}) {
  if (!PLANE_QUEST_IDS.includes(questId)) throw new RangeError(`unknown plane quest: ${questId}`);
  const plane = getPlaneState(state);
  // The first prediction is the honest one; a replay does not rewrite it.
  const record = plane.quests[questId]?.done
    ? plane.quests[questId]
    : { done: true, predictedRight: Boolean(predictedRight) };
  const next = { ...state, plane: { ...plane, quests: { ...plane.quests, [questId]: record } } };
  const lessons = {};
  for (const id of questsDone(next)) lessons[id] = next.plane.quests[id];
  next.spaceship_thrust = { source: 'airplane', complete: planeComplete(next), lessons };
  return next;
}
