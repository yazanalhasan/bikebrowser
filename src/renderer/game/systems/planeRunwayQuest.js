/**
 * Airplane quest 1, the runway problem: predict, test, name (PLANE-4).
 *
 * Progress lives in `plane.runway`. The name step opens only after the
 * child has SEEN the tradeoff: a take-off low down, a plane running off the
 * end up high, and a runway up high that flies without taking too many
 * terraces.
 *
 * Pure. No Phaser, no storage, no screen text.
 */

import { RUNWAY, takeoff } from './planeFlight.js';
import { getPlaneState, recordPlaneQuest } from './planeProgress.js';

export const PREDICTIONS = Object.freeze(['longer', 'shorter']);
export const RIGHT_PREDICTION = 'longer';
export const EVIDENCE_IDS = Object.freeze(['lowFlew', 'highRanOff', 'highGood']);
/** What a finished quest is left showing: up high, flying, farms kept. */
export const RUNWAY_SOLVED = Object.freeze({ place: 'high', length: 5 });

export function getRunwayQuest(state) {
  const saved = getPlaneState(state).runway || {};
  return {
    prediction: PREDICTIONS.includes(saved.prediction) ? saved.prediction : null,
    place: saved.place === 'high' ? 'high' : 'low',
    length: Number.isInteger(saved.length)
      ? Math.min(RUNWAY.max, Math.max(RUNWAY.min, saved.length)) : RUNWAY.min,
    seen: Object.fromEntries(EVIDENCE_IDS.map((id) => [id, saved.seen?.[id] === true])),
    done: getPlaneState(state).quests.runway?.done === true,
  };
}

function withRunway(state, patch) {
  const plane = getPlaneState(state);
  const { done, ...quest } = { ...getRunwayQuest(state), ...patch };
  return { ...state, plane: { ...plane, runway: quest } };
}

/** 'predict' | 'test' | 'name' is the child's call, see canName | 'done' */
export function runwayPhase(state) {
  const q = getRunwayQuest(state);
  if (q.done) return 'done';
  return q.prediction ? 'test' : 'predict';
}

/** A prediction is locked once made. */
export function predictRunway(state, choice) {
  if (!PREDICTIONS.includes(choice)) throw new RangeError(`unknown prediction: ${choice}`);
  return getRunwayQuest(state).prediction ? state : withRunway(state, { prediction: choice });
}

export function setRunwayPlace(state, place) {
  return withRunway(state, { place: place === 'high' ? 'high' : 'low' });
}

export function setRunwayLength(state, length) {
  const clamped = Math.min(RUNWAY.max, Math.max(RUNWAY.min, Math.round(length)));
  return withRunway(state, { length: clamped });
}

/** Run the plane down the current runway. No test before a prediction. */
export function testRunway(state) {
  const q = getRunwayQuest(state);
  if (!q.prediction) return { state, result: null };
  const result = takeoff({ length: q.length, place: q.place });
  const seen = { ...q.seen };
  if (q.place === 'low' && result.liftsOff) seen.lowFlew = true;
  if (q.place === 'high' && result.outcome === 'ran_off') seen.highRanOff = true;
  if (q.place === 'high' && result.outcome === 'good') seen.highGood = true;
  return { state: withRunway(state, { seen }), result };
}

export function canName(state) {
  const q = getRunwayQuest(state);
  return Boolean(q.prediction) && EVIDENCE_IDS.every((id) => q.seen[id]);
}

/** Finish the quest from the name step. A no-op without the evidence. */
export function finishRunway(state) {
  if (!canName(state)) return state;
  return recordPlaneQuest(withRunway(state, RUNWAY_SOLVED), 'runway', {
    predictedRight: getRunwayQuest(state).prediction === RIGHT_PREDICTION,
  });
}
