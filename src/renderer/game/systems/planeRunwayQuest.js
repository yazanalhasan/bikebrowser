/**
 * Airplane quest 1, the runway problem: intro, speed warm-up, predict, test,
 * name (PLANE-4). The order is docs/airplane/DIALOGUE.md.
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

export const PREDICTIONS = Object.freeze(['longer', 'shorter', 'same']);
export const RIGHT_PREDICTION = 'longer';
export const EVIDENCE_IDS = Object.freeze(['lowFlew', 'highRanOff', 'highGood']);
/** What a finished quest is left showing: up high, flying, farms kept. */
export const RUNWAY_SOLVED = Object.freeze({ place: 'high', length: 5 });

/** The warm-up slider. `felt` is twice the start: four times the lift. */
export const WARMUP = Object.freeze({ min: 1, max: 4, felt: 2 });

/** The three answers in a fresh order, so none is "always the first one". */
export function shuffledPredictions(random = Math.random) {
  const list = [...PREDICTIONS];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function getRunwayQuest(state) {
  const saved = getPlaneState(state).runway || {};
  return {
    prediction: PREDICTIONS.includes(saved.prediction) ? saved.prediction : null,
    introSeen: saved.introSeen === true,
    warmedUp: saved.warmedUp === true,
    place: saved.place === 'low' ? 'low' : 'high',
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

/** 'intro' | 'warmup' | 'predict' | 'test' | 'done'. Naming: see canName. */
export function runwayPhase(state) {
  const q = getRunwayQuest(state);
  if (q.done) return 'done';
  if (q.prediction) return 'test';
  if (!q.introSeen) return 'intro';
  return q.warmedUp ? 'predict' : 'warmup';
}

export const seeRunwayIntro = (state) => withRunway(state, { introSeen: true });
export const finishRunwayWarmup = (state) => withRunway(state, { warmedUp: true });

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
