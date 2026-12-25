/**
 * The shared shape of airplane quests 2-6: intro, predict, test, name.
 *
 * A quest says what its sliders are, what one test does, and what the child
 * has to SEE before the name step opens. Progress lives in `plane[id]`.
 *
 * Pure. No Phaser, no storage, no screen text.
 */

import { PLANE_QUEST_IDS } from './planeFlight.js';
import { getPlaneState, recordPlaneQuest } from './planeProgress.js';

/** Scene key of each quest, in teaching order. */
export const PLANE_SCENE_KEYS = Object.freeze({
  runway: 'PlaneRunwayScene',
  stall: 'PlaneStallScene',
  balance: 'PlaneBalanceScene',
  drag: 'PlaneDragScene',
  engine: 'PlaneEngineScene',
  controls: 'PlaneControlsScene',
});

/** True when finishing `id` would be the sixth quest. */
export function completesPlane(state, id) {
  const { quests } = getPlaneState(state);
  return !quests[id]?.done
    && PLANE_QUEST_IDS.every((other) => other === id || quests[other]?.done === true);
}

/**
 * @param {object} def
 *   id, choices, rightChoice, evidence
 *   controls  { name: { min, max, start } | { values, start } }
 *   run(q)    one test -> { line, seen: [evidence ids], flags?, ... }
 *   solved    the slider values a finished quest is left on
 *   failed(r) true when a test result must not sit under the "you did it" line
 *   onSet(q)  optional, after a slider moves -> { line, seen, flags } | null
 *   plan      optional step after testing:
 *             { choices, rightChoice, ready(q), apply: { controls, flags, seen } }
 */
export function definePlaneQuest(def) {
  const { id, choices, rightChoice, evidence, controls } = def;

  const clean = (name, value) => {
    const c = controls[name];
    if (c.values) return c.values.includes(value) ? value : c.start;
    return Number.isFinite(value) ? Math.min(c.max, Math.max(c.min, Math.round(value))) : c.start;
  };

  function get(state) {
    const saved = getPlaneState(state)[id] || {};
    return {
      prediction: choices.includes(saved.prediction) ? saved.prediction : null,
      introSeen: saved.introSeen === true,
      ...Object.fromEntries(Object.keys(controls).map((n) => [n, clean(n, saved[n])])),
      seen: Object.fromEntries(evidence.map((e) => [e, saved.seen?.[e] === true])),
      flags: { ...saved.flags },
      done: getPlaneState(state).quests[id]?.done === true,
    };
  }

  function patch(state, changes) {
    const { done, ...quest } = { ...get(state), ...changes };
    return { ...state, plane: { ...getPlaneState(state), [id]: quest } };
  }

  function apply(state, outcome) {
    const q = get(state);
    const seen = { ...q.seen };
    for (const e of outcome.seen || []) seen[e] = true;
    return patch(state, { seen, flags: { ...q.flags, ...outcome.flags } });
  }

  const canName = (state) => {
    const q = get(state);
    return Boolean(q.prediction) && evidence.every((e) => q.seen[e]);
  };

  return Object.freeze({
    ...def,
    get,
    apply,
    canName,
    phase(state) {
      const q = get(state);
      if (q.done) return 'done';
      if (!q.introSeen) return 'intro';
      return q.prediction ? 'test' : 'predict';
    },
    seeIntro: (state) => patch(state, { introSeen: true }),
    /** A prediction is locked once made. */
    predict(state, choice) {
      if (!choices.includes(choice)) throw new RangeError(`unknown prediction: ${choice}`);
      return get(state).prediction ? state : patch(state, { prediction: choice });
    },
    set(state, name, value) {
      let next = patch(state, { [name]: clean(name, value) });
      const outcome = def.onSet?.(get(next)) || null;
      if (outcome) next = apply(next, outcome);
      return { state: next, line: outcome?.line || null };
    },
    /** No test before a prediction. */
    test(state) {
      const q = get(state);
      if (!q.prediction) return { state, result: null };
      const result = def.run(q);
      return { state: apply(state, result), result };
    },
    /** Choose a plan. Only the right one changes anything. */
    choosePlan(state, choice) {
      const { plan } = def;
      if (!plan?.choices.includes(choice)) throw new RangeError(`unknown plan: ${choice}`);
      if (!plan.ready(get(state)) || choice !== plan.rightChoice) return { state, right: false };
      const next = apply(patch(state, plan.apply.controls), plan.apply);
      return { state: next, right: true };
    },
    /** A no-op without the evidence. */
    finish(state) {
      if (!canName(state)) return state;
      return recordPlaneQuest(patch(state, def.solved), id, { predictedRight: get(state).prediction === rightChoice });
    },
  });
}
