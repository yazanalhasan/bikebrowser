/**
 * Motorcycle bench rules (MOTO-2). Pure: no Phaser, no DOM, no storage.
 *
 * Five systems, each with one control and the same loop:
 *   predict  say what will happen, before anything has been run,
 *   test     run it at different settings and read the two indicators,
 *   name     pick the sentence that describes what the runs showed.
 * The motorcycle is complete only when all five have been through it.
 *
 * The numbers here are game tuning on 0..10 and 0..100 scales. They are not
 * real angles, widths or forces, and are never shown with a unit.
 *
 * Every sentence the child reads lives in data/motorcycleText.js, keyed by
 * the ids below.
 *
 * Saved under `gameState.motorcycleBench`; the finished bike is written to
 * `gameState.builds.motorcycle`. Saved "done" flags are never stored or
 * believed: progress is re-derived from the runs each time.
 */

export const MOTORCYCLE_BUILD_ID = 'motorcycle';
export const SETTING_MIN = 0;
export const SETTING_MAX = 10;

function clampSetting(value) {
  // Numbers only: Number(null) and Number('') are 0, which would count as a run.
  if (!Number.isFinite(value)) return null;
  return Math.min(SETTING_MAX, Math.max(SETTING_MIN, Math.round(value)));
}

// ── the five rules ───────────────────────────────────────────────────────────

/** Rake: 0 = steep fork, 10 = laid back. */
export function steeringResult(setting) {
  const s = clampSetting(setting);
  return {
    stability: 20 + s * 7,
    agility: 90 - s * 7,
    outcome: s <= 3 ? 'quick' : s >= 7 ? 'steady' : 'middle',
  };
}

/** Pulling away from a stop. 0 = lever held in, 10 = lever let go all at once. */
export function clutchResult(setting) {
  const s = clampSetting(setting);
  const outcome = s <= 2 ? 'still' : s <= 6 ? 'smooth' : 'stall';
  return {
    power: outcome === 'stall' ? 0 : s * 10,
    stallRisk: s <= 2 ? 0 : s <= 6 ? (s - 2) * 8 : Math.min(100, 40 + (s - 6) * 15),
    outcome,
  };
}

/**
 * Balance weights: 0 = very light, 10 = very heavy. Shake is lowest at the
 * matched middle weight and rises on both sides; engine weight only goes up.
 */
export function balancerResult(setting) {
  const s = clampSetting(setting);
  return {
    vibration: 20 + Math.abs(s - 5) * 14,
    weight: 20 + s * 6,
    outcome: s <= 3 ? 'shaky' : s >= 7 ? 'heavy' : 'middle',
  };
}

/**
 * Swingarm pivot height while speeding up: 0 = low, 10 = high.
 * `attitude` is how far the back moves: positive sinks (squat), negative
 * lifts. Grip is best in between and falls away toward both ends.
 */
export function swingarmResult(setting) {
  const s = clampSetting(setting);
  return {
    attitude: (5 - s) * 20,
    grip: Math.round(90 - (s - 5) ** 2 * 2.4),
    outcome: s <= 3 ? 'squat' : s >= 7 ? 'lift' : 'sweet',
  };
}

/**
 * Countersteering. `push` is the handlebar pushed forward ('left'|'right'),
 * `speed` is 'walking' or 'road'. Above walking pace, pushing one side turns
 * the front wheel the other way for a moment, the tyres move out from under
 * the rider, the bike leans toward the pushed side and turns that way. At
 * walking pace the bike simply goes where the front wheel points.
 */
export function countersteerResult({ push, speed } = {}) {
  if (push !== 'left' && push !== 'right') return null;
  if (speed !== 'walking' && speed !== 'road') return null;
  const other = push === 'left' ? 'right' : 'left';
  const road = speed === 'road';
  return {
    wheelFirst: other,
    lean: road ? push : null,
    turn: road ? push : other,
    outcome: road ? `road_${push}` : `walk_${push}`,
  };
}

// ── the systems ──────────────────────────────────────────────────────────────

/**
 * `needs` are the outcomes the child has to have seen before the sentence can
 * be named: both ends of a tradeoff, plus the working middle where there is
 * one. `predictions` and `names` are option ids; `answer` is the right name.
 */
export const MOTORCYCLE_SYSTEMS = Object.freeze([
  {
    id: 'steering',
    kind: 'slider',
    run: steeringResult,
    needs: ['quick', 'steady'],
    predictions: ['turns_quicker', 'turns_slower', 'turns_same'],
    names: ['stable_slower', 'stable_quicker', 'no_change'],
    answer: 'stable_slower',
  },
  {
    id: 'clutch',
    kind: 'slider',
    run: clutchResult,
    needs: ['still', 'smooth', 'stall'],
    predictions: ['ease_out', 'let_go_fast', 'keep_in'],
    names: ['little_at_a_time', 'only_on_off', 'makes_power'],
    answer: 'little_at_a_time',
  },
  {
    id: 'balancer',
    kind: 'slider',
    run: balancerResult,
    needs: ['shaky', 'middle', 'heavy'],
    predictions: ['big_shakes_again', 'bigger_smoother', 'engine_lighter'],
    names: ['calm_but_heavy', 'calm_and_light', 'bigger_smoother'],
    answer: 'calm_but_heavy',
  },
  {
    id: 'swingarm',
    kind: 'slider',
    run: swingarmResult,
    needs: ['squat', 'sweet', 'lift'],
    predictions: ['middle_best', 'higher_better', 'no_difference'],
    names: ['best_between', 'higher_better', 'lower_better'],
    answer: 'best_between',
  },
  {
    id: 'countersteer',
    kind: 'challenge',
    run: countersteerResult,
    needs: ['road_left', 'road_right'],
    predictions: ['push_left', 'push_right'],
    names: ['push_left_go_left', 'push_right_go_left', 'bars_do_nothing'],
    answer: 'push_left_go_left',
  },
]);

const BY_ID = Object.freeze(Object.fromEntries(MOTORCYCLE_SYSTEMS.map((s) => [s.id, s])));

export function getMotorcycleSystem(systemId) {
  return Object.prototype.hasOwnProperty.call(BY_ID, systemId) ? BY_ID[systemId] : null;
}

// ── saved progress ───────────────────────────────────────────────────────────

/** A usable test input for this system, or null. */
function cleanInput(system, input) {
  if (system.kind === 'slider') return clampSetting(input);
  return countersteerResult(input || {}) ? { push: input.push, speed: input.speed } : null;
}

const sameInput = (a, b) => (typeof a === 'object'
  ? a.push === b.push && a.speed === b.speed
  : a === b);

function cleanRecord(system, raw) {
  const prediction = system.predictions.includes(raw?.prediction) ? raw.prediction : null;
  const runs = [];
  // A run without a prediction before it cannot have happened.
  if (prediction && Array.isArray(raw.runs)) {
    raw.runs.forEach((input) => {
      const clean = cleanInput(system, input);
      if (clean !== null && !runs.some((r) => sameInput(r, clean))) runs.push(clean);
    });
  }
  const named = system.names.includes(raw?.named) ? raw.named : null;
  return { prediction, runs, named };
}

export function getMotorcycleState(gameState) {
  const saved = gameState?.motorcycleBench;
  return Object.fromEntries(MOTORCYCLE_SYSTEMS.map((s) => [s.id, cleanRecord(s, saved?.[s.id])]));
}

/**
 * Where one system stands: `step` is 'predict', 'test', 'name' or 'done',
 * `seen` the needed outcomes already run, `missing` the ones still to run.
 */
export function systemProgress(gameState, systemId) {
  const system = getMotorcycleSystem(systemId);
  if (!system) return null;
  const record = getMotorcycleState(gameState)[systemId];
  const outcomes = new Set(record.runs.map((input) => system.run(input).outcome));
  const seen = system.needs.filter((o) => outcomes.has(o));
  const missing = system.needs.filter((o) => !outcomes.has(o));
  let step = 'predict';
  if (record.prediction) step = missing.length ? 'test' : record.named === system.answer ? 'done' : 'name';
  return { ...record, step, seen, missing, done: step === 'done' };
}

export function completedSystems(gameState) {
  return MOTORCYCLE_SYSTEMS.map((s) => s.id).filter((id) => systemProgress(gameState, id).done);
}

export function isMotorcycleComplete(gameState) {
  return completedSystems(gameState).length === MOTORCYCLE_SYSTEMS.length;
}

function withRecord(gameState, systemId, record) {
  return {
    ...gameState,
    motorcycleBench: { ...(gameState?.motorcycleBench || {}), [systemId]: record },
  };
}

/** Record the guess. It is kept as first made once a test has been run. */
export function recordPrediction(gameState, systemId, predictionId) {
  const system = getMotorcycleSystem(systemId);
  if (!system) return { ok: false, reason: 'unknown_system', state: gameState };
  if (!system.predictions.includes(predictionId)) return { ok: false, reason: 'unknown_choice', state: gameState };
  const record = getMotorcycleState(gameState)[systemId];
  if (record.runs.length) return { ok: false, reason: 'already_tested', state: gameState };
  return { ok: true, reason: null, state: withRecord(gameState, systemId, { ...record, prediction: predictionId }) };
}

/** Run a test. `input` is a setting 0..10, or {push, speed} for countersteering. */
export function recordTest(gameState, systemId, input) {
  const system = getMotorcycleSystem(systemId);
  if (!system) return { ok: false, reason: 'unknown_system', state: gameState, result: null };
  const clean = cleanInput(system, input);
  if (clean === null) return { ok: false, reason: 'bad_input', state: gameState, result: null };
  const record = getMotorcycleState(gameState)[systemId];
  if (!record.prediction) return { ok: false, reason: 'predict_first', state: gameState, result: null };
  const runs = record.runs.some((r) => sameInput(r, clean)) ? record.runs : [...record.runs, clean];
  return {
    ok: true,
    reason: null,
    result: system.run(clean),
    state: withRecord(gameState, systemId, { ...record, runs }),
  };
}

/**
 * Name what the runs showed. When this finishes the fifth system the finished
 * motorcycle is written to `builds.motorcycle`, once. No milestone is fired
 * here: wiring into progression is a separate step.
 */
export function recordName(gameState, systemId, nameId, now = Date.now()) {
  const system = getMotorcycleSystem(systemId);
  if (!system) return { ok: false, reason: 'unknown_system', state: gameState };
  if (!system.names.includes(nameId)) return { ok: false, reason: 'unknown_choice', state: gameState };
  const progress = systemProgress(gameState, systemId);
  if (progress.step === 'predict') return { ok: false, reason: 'predict_first', state: gameState };
  if (progress.missing.length) return { ok: false, reason: 'test_first', state: gameState };
  if (progress.done) return { ok: true, reason: 'already_named', state: gameState };
  if (nameId !== system.answer) return { ok: false, reason: 'not_what_the_runs_showed', state: gameState };

  let state = withRecord(gameState, systemId, {
    prediction: progress.prediction, runs: progress.runs, named: nameId,
  });
  if (isMotorcycleComplete(state) && !state.builds?.[MOTORCYCLE_BUILD_ID]) {
    state = {
      ...state,
      builds: {
        ...(state.builds || {}),
        [MOTORCYCLE_BUILD_ID]: { systems: completedSystems(state), completedAt: now },
      },
    };
  }
  return { ok: true, reason: null, state };
}
