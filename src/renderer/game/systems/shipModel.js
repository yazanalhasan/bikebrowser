/**
 * The spaceship model: six tradeoffs, "thrust has a cost" (SHIP-2).
 *
 * Pure and deterministic. No Phaser, no save, no screen text.
 *
 * Every number is a game tuning value on a small slider scale. None of them
 * is a measured spaceflight figure. Only the SHAPE of each tradeoff is real:
 *   propellant    more fuel: a slower start, a higher final speed, and past a
 *                 limit the ship cannot lift off at all
 *   oxidizer      a rocket carries what it burns with; there is a best mix
 *   staging       dropping empty tanks helps; every stage adds parts that
 *                 can fail
 *   heatShield    an ablative shield wears away; a thick one is heavy
 *   lifeSupport   closing the loop costs mass and power; never fully closed
 *   launchWindow  the target is only reachable inside the window
 *
 * What the other vehicles and Jamilla contribute arrives as `inputs`, always
 * with a safe default, because those are built separately.
 *
 * The spacecraft planner (feat/act2-e2-spacecraft-planner) certifies the
 * materials of each module; it holds none of these tradeoffs.
 */

export const SHIP_QUESTS = Object.freeze([
  'propellant', 'oxidizer', 'staging', 'heatShield', 'lifeSupport', 'launchWindow',
]);

/** Nothing finished elsewhere: the ship still works. */
export const DEFAULT_INPUTS = Object.freeze({
  carVolts: 400,
  planeThrust: 1,
  jamillaStages: 0,
});

export const INPUT_LIMITS = Object.freeze({
  carVolts: Object.freeze({ min: 400, max: 800 }),
  planeThrust: Object.freeze({ min: 1, max: 1.1 }),
  jamillaStages: Object.freeze({ min: 0, max: 8 }),
});

export const SETTING_RANGE = Object.freeze({
  propellant: Object.freeze({ min: 1, max: 10 }),
  oxidizer: Object.freeze({ min: 0, max: 10 }),
  staging: Object.freeze({ min: 1, max: 3 }),
  heatShield: Object.freeze({ min: 0, max: 10 }),
  lifeSupport: Object.freeze({ min: 0, max: 10 }),
  launchWindow: Object.freeze({ min: 0, max: 10 }),
});

/** A missing or unreadable input falls back to its default; others are held in range. */
export function resolveInputs(inputs) {
  const out = {};
  for (const [key, fallback] of Object.entries(DEFAULT_INPUTS)) {
    const { min, max } = INPUT_LIMITS[key];
    const value = inputs?.[key];
    out[key] = Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  }
  return out;
}

/** A slider position: a whole number inside the quest's range. */
export function clampSetting(quest, value) {
  const range = SETTING_RANGE[quest];
  if (!range) throw new RangeError(`unknown ship quest: ${quest}`);
  const n = Number.isFinite(value) ? Math.round(value) : range.min;
  return Math.max(range.min, Math.min(range.max, n));
}

const reading = (values, status) => Object.freeze({ ...values, status, ok: status === 'just_right' });

// ── 1. propellant ──────────────────────────────────────────────────────────

export const PROPELLANT = Object.freeze({
  dryMass: 4,
  thrust: 125,
  gravity: 10,
  exhaust: 200,
  startScale: 4,
  speedNeeded: 80,
  startNeeded: 8,
});

/**
 * One load of propellant, one stage. `startPush` is how hard the ship speeds
 * up as it leaves the pad; `finalSpeed` is what it has when the tank is dry.
 * Thrust no greater than weight means it never leaves: that is the limit.
 */
export function readPropellant(amount, inputs) {
  const load = clampSetting('propellant', amount);
  const P = PROPELLANT;
  const thrust = P.thrust * resolveInputs(inputs).planeThrust;
  const mass = P.dryMass + load;
  const push = thrust / mass - P.gravity;
  if (push <= 0) return reading({ load, liftsOff: false, startPush: 0, finalSpeed: 0 }, 'too_heavy');
  const burnSeconds = (load * P.exhaust) / thrust;
  const finalSpeed = Math.round(P.exhaust * Math.log(mass / P.dryMass) - P.gravity * burnSeconds);
  const startPush = Math.max(1, Math.round(push * P.startScale));
  const status = finalSpeed < P.speedNeeded ? 'short' : startPush < P.startNeeded ? 'slow_start' : 'just_right';
  return reading({ load, liftsOff: true, startPush, finalSpeed }, status);
}

// ── 2. oxidizer ────────────────────────────────────────────────────────────

export const OXIDIZER_BEST = Object.freeze({ min: 6, max: 7 });

/** Out in vacuum: the only oxygen is what the ship carries. Best in the middle. */
export function readOxidizer(amount) {
  const ratio = clampSetting('oxidizer', amount);
  const { min, max } = OXIDIZER_BEST;
  const short = Math.max(0, min - ratio);
  const spare = Math.max(0, ratio - max);
  const thrust = ratio === 0 ? 0 : Math.max(0, 100 - 16 * short - 12 * spare);
  const status = ratio === 0 ? 'no_burn' : short ? 'too_little' : spare ? 'too_much' : 'just_right';
  return reading({ ratio, thrust }, status);
}

// ── 3. staging ─────────────────────────────────────────────────────────────

/** Final speed by stage count (game units), and the joins that can fail. */
export const STAGING = Object.freeze({
  speed: Object.freeze({ 1: 55, 2: 100, 3: 115 }),
  partsThatCanFail: Object.freeze({ 1: 1, 2: 3, 3: 5 }),
  speedNeeded: 100,
});

/** Two stages get there. A third goes a bit faster with more that can break. */
export function readStaging(count) {
  const stages = clampSetting('staging', count);
  const speed = STAGING.speed[stages];
  const partsThatCanFail = STAGING.partsThatCanFail[stages];
  const status = speed < STAGING.speedNeeded ? 'short' : stages > 2 ? 'extra_parts' : 'just_right';
  return reading({ stages, speed, partsThatCanFail }, status);
}

// ── 4. heat shield (ablative) ──────────────────────────────────────────────

export const HEAT_SHIELD = Object.freeze({ wornByReentry: 5, spareMax: 2, weightPerStep: 8 });

/** The shield wears away on the way down. What is left is what protected you. */
export function readHeatShield(amount) {
  const thickness = clampSetting('heatShield', amount);
  const left = Math.max(0, thickness - HEAT_SHIELD.wornByReentry);
  const weight = thickness * HEAT_SHIELD.weightPerStep;
  const status = left < 1 ? 'burns_through' : left > HEAT_SHIELD.spareMax ? 'too_heavy' : 'just_right';
  // Heat that reaches the inside: high once the shield is gone, low otherwise.
  const heat = left < 1 ? 100 - 8 * thickness : 20;
  return reading({ thickness, left, weight, heat }, status);
}

// ── 5. life support ────────────────────────────────────────────────────────

export const LIFE_SUPPORT = Object.freeze({
  tripNeeds: 100,
  stores: 40,
  recycledPerStep: 9,
  perJamillaStage: 0.5,
  recycledMax: 95,
  massPerStep: 6,
  powerPerStep: 10,
  basePower: 70,
});

/**
 * Closing the loop stretches the stores but costs mass and power. Jamilla's
 * stages make each step recycle a little more; the car's voltage lesson loses
 * less power as heat, so there is more to spend. Never a full 100.
 */
export function readLifeSupport(amount, inputs) {
  const closure = clampSetting('lifeSupport', amount);
  const { carVolts, jamillaStages } = resolveInputs(inputs);
  const L = LIFE_SUPPORT;
  const recycled = Math.min(
    L.recycledMax,
    Math.round(closure * (L.recycledPerStep + jamillaStages * L.perJamillaStage)),
  );
  const lasts = Math.round(L.stores / (1 - recycled / 100));
  const mass = closure * L.massPerStep;
  const power = closure * L.powerPerStep;
  // 400 V keeps the base supply; 800 V wins back a little of the heat loss.
  const powerAvailable = Math.round(L.basePower + (carVolts - DEFAULT_INPUTS.carVolts) / 40);
  const status = lasts < L.tripNeeds ? 'runs_out' : power > powerAvailable ? 'too_costly' : 'just_right';
  return reading({ closure, recycled, lasts, mass, power, powerAvailable }, status);
}

// ── 6. launch window ───────────────────────────────────────────────────────

export const LAUNCH_WINDOW = Object.freeze({ min: 4, max: 6 });

/** Early or late, the target is somewhere else when the ship gets there. */
export function readLaunchWindow(position) {
  const timing = clampSetting('launchWindow', position);
  const { min, max } = LAUNCH_WINDOW;
  const status = timing < min ? 'too_early' : timing > max ? 'too_late' : 'just_right';
  const miss = Math.max(0, min - timing, timing - max);
  return reading({ timing, miss, reaches: miss === 0 }, status);
}

const READERS = Object.freeze({
  propellant: readPropellant,
  oxidizer: readOxidizer,
  staging: readStaging,
  heatShield: readHeatShield,
  lifeSupport: readLifeSupport,
  launchWindow: readLaunchWindow,
});

export function readShip(quest, setting, inputs) {
  const read = READERS[quest];
  if (!read) throw new RangeError(`unknown ship quest: ${quest}`);
  return read(setting, inputs);
}
