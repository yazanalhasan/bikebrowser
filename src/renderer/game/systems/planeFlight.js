/**
 * The airplane flight model: six tradeoffs, "lift is a tradeoff" (PLANE-3).
 *
 * Pure and deterministic. No Phaser, no save, no screen text.
 *
 * Every number here is a game tuning value on a small slider scale. None of
 * them is a measured aviation figure, and none is shown to the child (lead
 * note 6: real figures such as engine power at altitude or the stall angle
 * stay off screen until they are checked). Only the SHAPE of each tradeoff
 * is real:
 *   runway    thinner air needs more speed, so more runway; runway costs land
 *   stall     lift rises with nose angle, then drops sharply
 *   balance   cargo too far forward or back upsets the plane
 *   drag      sleeker is faster but holds less
 *   engine    the engine gives less power in thinner air
 *   controls  a bigger deflection turns faster, costs speed, and can stall a
 *             plane that is already slow (it does not by itself cause a spiral)
 */

export const PLANE_QUEST_IDS = Object.freeze([
  'runway', 'stall', 'balance', 'drag', 'engine', 'controls',
]);

/** 'low' is a warm southern valley, 'high' the northwest Yunnan airfield. */
export const AIR_DENSITY = Object.freeze({ low: 1, high: 0.75 });

function level(value, min, max, name) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a whole number from ${min} to ${max}, got ${value}`);
  }
  return value;
}

function density(place) {
  if (!(place in AIR_DENSITY)) throw new RangeError(`unknown place: ${place}`);
  return AIR_DENSITY[place];
}

/** Lift grows with the square of speed, and with how thick the air is. */
export function liftAt(speed, place) {
  return density(place) * speed * speed;
}

// ── 1. Runway length vs. altitude ──────────────────────────────────────────

export const RUNWAY = Object.freeze({
  min: 1,
  max: 8,
  /** The village can spare this many terraces and no more. */
  terraceBudget: 6,
  workDaysPerStep: 2,
  weight: 100,
  thrust: 100 / 5.2,
});

/** The speed at which lift equals weight. Thinner air: a higher speed. */
export function takeoffSpeed(place) {
  return Math.sqrt(RUNWAY.weight / density(place));
}

/** Runway needed to reach take-off speed. Thin air also weakens the push. */
export function runwayNeeded(place) {
  const accel = RUNWAY.thrust * density(place);
  return takeoffSpeed(place) ** 2 / (2 * accel);
}

/**
 * @param {{ length: number, place: 'low'|'high' }} run
 * @returns outcome 'ran_off' | 'too_costly' (flies, but takes too much
 *          farmland) | 'good'
 */
export function takeoff({ length, place }) {
  level(length, RUNWAY.min, RUNWAY.max, 'runway length');
  const needed = runwayNeeded(place);
  const liftsOff = length >= needed;
  const withinBudget = length <= RUNWAY.terraceBudget;
  let outcome = 'good';
  if (!liftsOff) outcome = 'ran_off';
  else if (!withinBudget) outcome = 'too_costly';
  return {
    outcome,
    liftsOff,
    withinBudget,
    needed,
    terraces: length,
    workDays: length * RUNWAY.workDaysPerStep,
    /** How close to take-off speed the plane gets by the end (0..1). */
    speedFraction: Math.min(1, Math.sqrt(length / needed)),
  };
}

// ── 2. Angle of attack ─────────────────────────────────────────────────────

const LIFT_BY_ANGLE = Object.freeze([1, 2, 3, 4, 5, 2, 1]);
export const STALL_FROM = 5;

export function noseAngle({ angle }) {
  level(angle, 0, LIFT_BY_ANGLE.length - 1, 'nose angle');
  const stalled = angle >= STALL_FROM;
  let outcome = 'climb';
  if (stalled) outcome = 'stall';
  else if (angle <= 1) outcome = 'slow_climb';
  return { outcome, stalled, lift: LIFT_BY_ANGLE[angle] };
}

// ── 3. Weight and balance ──────────────────────────────────────────────────

/** Cargo position 0 (far front) to 6 (far back). */
export function cargoBalance({ position }) {
  level(position, 0, 6, 'cargo position');
  let outcome = 'level';
  if (position < 2) outcome = 'nose_down';
  else if (position > 4) outcome = 'pitch_up';
  return { outcome, stable: outcome === 'level' };
}

// ── 4. Drag vs. space ──────────────────────────────────────────────────────

/** The job: carry six tea crates before the rain. */
export const DRAG_MISSION = Object.freeze({ speedNeeded: 3, boxesNeeded: 6 });
const CRATE_ROOM = Object.freeze([8, 6, 5, 3, 2]);

/** Streamlining 0 (boxy) to 4 (sleek). */
export function streamlining({ shape }) {
  level(shape, 0, 4, 'streamlining');
  const speed = 2 + shape;
  const boxes = CRATE_ROOM[shape];
  const fuel = 6 - shape;
  let outcome = 'good';
  if (speed < DRAG_MISSION.speedNeeded) outcome = 'too_slow';
  else if (boxes < DRAG_MISSION.boxesNeeded) outcome = 'too_small';
  return { outcome, speed, boxes, fuel };
}

// ── 5. Engine power vs. altitude ───────────────────────────────────────────

/** Power the climb over the pass takes, on the throttle's own scale. */
export const PASS_POWER_NEEDED = Object.freeze({ full: 3.5, light: 2.5 });

/** Throttle 0 to 4. */
export function enginePower({ throttle, place, load = 'full' }) {
  level(throttle, 0, 4, 'throttle');
  const power = throttle * density(place);
  if (!(load in PASS_POWER_NEEDED)) throw new RangeError(`unknown load: ${load}`);
  return { power, outcome: power >= PASS_POWER_NEEDED[load] ? 'enough' : 'too_weak' };
}

// ── 6. Control surfaces ────────────────────────────────────────────────────

export const SLOW_STALL_FROM = 3;

/** Deflection 0 to 4, while flying 'slow' or at 'cruise' speed. */
export function controlSurface({ deflection, airspeed }) {
  level(deflection, 0, 4, 'deflection');
  if (airspeed !== 'slow' && airspeed !== 'cruise') {
    throw new RangeError(`unknown airspeed: ${airspeed}`);
  }
  const stalled = airspeed === 'slow' && deflection >= SLOW_STALL_FROM;
  let outcome = 'turn';
  if (stalled) outcome = 'stall';
  else if (deflection === 0) outcome = 'straight';
  return { outcome, stalled, turnRate: deflection, speedLost: deflection };
}
