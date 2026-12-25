/**
 * Bench Model (HUS-D3, board card #299).
 *
 * The PURE state machine behind components/TradeoffBench.jsx. No React, no
 * Phaser, no clock, no randomness (the run is selectionSim.js, which is
 * seeded). It knows NO species names: every word a child reads comes from a
 * data/husbandryProgress.js record.
 *
 * Steps:  predict -> adjust -> [run] -> compare -> name -> done
 *   - predict : the child guesses what happens to the OTHER trait. Nothing
 *               can run until a guess is locked in (predict-before-test).
 *   - adjust  : move the slider. "changeGuess" goes back until a run happens.
 *   - run     : an action, not a resting step: adjust -> compare in one move.
 *   - compare : start vs end bars for both traits; was the guess right?
 *   - name    : pick the concept from three. A wrong pick keeps you here.
 *   - done    : onComplete payload is available.
 *   - retry   : from compare/name/done back to predict. The slider value is
 *               kept, the guess and result are cleared; the page never restarts.
 *
 * Real-world claims: safeLines() only returns the cultural anchor for
 * records with verified === true (ruling #286). Everything else is lesson
 * text written as in-game / imagination.
 */
import { runGenerations, configFromSpecies, conceptIdFor } from './selectionSim.js';

export const STEPS = Object.freeze(['predict', 'adjust', 'compare', 'name', 'done']);

/** What the child guesses happens to the trait that is NOT being pushed. */
export const PREDICTIONS = Object.freeze([
  { id: 'drops', label: 'It goes down' },
  { id: 'same', label: 'It stays the same' },
  { id: 'rises', label: 'It goes up' },
]);

const SAME_BAND = 0.02;   // game units; smaller than this counts as "about the same"

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function createBench(record) {
  const { min, max } = record.slider;
  return Object.freeze({
    speciesId: record.id,
    step: 'predict',
    prediction: null,
    sliderValue: Math.round((min + max) / 2),
    result: null,
    predictedCorrect: null,
    named: false,
    wrongNames: 0,
    attempts: 0,
  });
}

/** Which trait the slider pushes: 'a' (high end), 'b' (low end) or null (middle). */
export function pushedTrait(sliderValue, record) {
  const { min, max } = record.slider;
  const p = (sliderValue - min) / (max - min);
  if (p > 0.5) return 'a';
  if (p < 0.5) return 'b';
  return null;
}

/** 'drops' | 'rises' | 'same': what really happened to the trait that was not pushed. */
export function actualOutcome(result, sliderValue, record) {
  const pushed = pushedTrait(sliderValue, record);
  if (!pushed) return 'same';
  const other = pushed === 'a' ? result.shift.b : result.shift.a;
  if (other <= -SAME_BAND) return 'drops';
  if (other >= SAME_BAND) return 'rises';
  return 'same';
}

/** Three concept choices: the record's own plus two others, in a fixed record-dependent order. */
export function nameOptions(record, allRecords) {
  const others = [];
  for (const r of allRecords) {
    if (r.id !== record.id && r.concept !== record.concept && !others.includes(r.concept)) others.push(r.concept);
  }
  // Start offset comes from the species id so a record's distractors are stable and varied.
  let h = 0;
  for (const ch of record.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const picks = [];
  for (let i = 0; i < others.length && picks.length < 2; i++) {
    const c = others[(h + i * 7) % others.length];
    if (!picks.includes(c)) picks.push(c);
  }
  for (const c of others) { if (picks.length >= 2) break; if (!picks.includes(c)) picks.push(c); }
  const all = [record.concept, ...picks];
  const rot = h % 3;
  return all.map((_, i) => all[(i + rot) % 3]);
}

/** The only text the bench shows from a record. The anchor needs verified === true. */
export function safeLines(record) {
  return {
    species: record.species,
    lesson: record.lesson,
    observable: record.observable,
    concept: record.concept,
    lowLabel: record.slider.lowLabel,
    highLabel: record.slider.highLabel,
    unit: record.slider.unit,
    anchor: record.verified === true ? record.culturalAnchor : null,
  };
}

export function completionPayload(state, record) {
  if (state.step !== 'done' || !state.named || !state.result) return null;
  return { speciesId: record.id, conceptId: conceptIdFor(record), predictedCorrect: state.predictedCorrect === true };
}

export function reduceBench(state, action, record) {
  switch (action && action.type) {
    case 'predict': {
      if (state.step !== 'predict' || !PREDICTIONS.some((p) => p.id === action.choice)) return state;
      return Object.freeze({ ...state, prediction: action.choice, step: 'adjust' });
    }
    case 'changeGuess': {
      if (state.step !== 'adjust') return state;
      return Object.freeze({ ...state, step: 'predict' });
    }
    case 'setSlider': {
      if (state.step !== 'adjust' || typeof action.value !== 'number' || !Number.isFinite(action.value)) return state;
      const v = clamp(Math.round(action.value), record.slider.min, record.slider.max);
      return Object.freeze({ ...state, sliderValue: v });
    }
    case 'run': {
      if (state.step !== 'adjust' || !state.prediction) return state;
      const result = runGenerations(configFromSpecies(record, state.sliderValue));
      return Object.freeze({
        ...state,
        step: 'compare',
        result,
        predictedCorrect: state.prediction === actualOutcome(result, state.sliderValue, record),
      });
    }
    case 'toName': {
      if (state.step !== 'compare') return state;
      return Object.freeze({ ...state, step: 'name' });
    }
    case 'name': {
      if (state.step !== 'name') return state;
      if (action.choice === record.concept) return Object.freeze({ ...state, step: 'done', named: true });
      return Object.freeze({ ...state, wrongNames: state.wrongNames + 1 });
    }
    case 'retry': {
      return Object.freeze({
        ...state, step: 'predict', prediction: null, result: null, predictedCorrect: null,
        named: false, wrongNames: 0, attempts: state.attempts + 1,
      });
    }
    default:
      return state;
  }
}
