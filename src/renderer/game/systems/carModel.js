/**
 * The car build (board #474): the desert car as a stack of compromises.
 *
 * Five quests (cooling, brakes, suspension, body stiffness, battery voltage),
 * plus body shape and "buildable or ideal". Every setting has a window or a
 * real cost: pushing anything to its end never wins.
 *
 * All numbers are game numbers, simplified to show the direction of each
 * tradeoff. They are not design data.
 *
 * Every function is pure: a change returns a new state, a refused change
 * returns the same object. No scene imports.
 */

export const CAR_QUESTS = Object.freeze(['cooling', 'braking', 'suspension', 'stiffness', 'voltage']);

/** The right answer to each quest's opening prediction. A wrong one costs nothing. */
export const PREDICTION_ANSWERS = Object.freeze({
  cooling: 'false', // "more cooling is always better"
  braking: 'front',
  suspension: 'no',
  stiffness: 'parts',
  voltage: 'quarter',
});

export const ENGINE_WINDOW_C = Object.freeze({ min: 80, max: 95 });
export const BRAKE_FRONT_WINDOW = Object.freeze({ min: 66, max: 74 });
export const SUSPENSION_FLOOR = 55;
export const BODY_LIMITS = Object.freeze({ absorbedMin: 75, intrusionMaxCm: 5, cabinMax: 85 });
export const VOLTAGE_RANGE = Object.freeze({ min: 400, max: 800, step: 50 });
export const VOLTAGE_LIMITS = Object.freeze({ heatMaxKw: 2, priceMax: 150 });
export const AERO_LIMITS = Object.freeze({ dragMax: 70, boxesMin: 5 });
export const CAMEL_RESERVE_WINDOW = Object.freeze({ min: 30, max: 60 });

export const GARAGE_TOOLS = Object.freeze(['saw', 'drill', 'bolts', 'welder']);
export const FRAME_OPTIONS = Object.freeze({
  ideal: Object.freeze({ kg: 60, needs: Object.freeze(['giant_oven']) }),
  buildable: Object.freeze({ kg: 95, needs: Object.freeze(['saw', 'drill', 'bolts', 'welder']) }),
});

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const pct = (n) => clamp(n, 0, 100);
const reading = (values, status) => ({ ...values, status, ok: status === 'just_right' });

/** Cooling strength 0..100 (thermostat opening and airflow) on a long climb. */
export function readCooling(strength) {
  const tempC = Math.round(128 - 0.7 * pct(strength));
  const status = tempC > ENGINE_WINDOW_C.max ? 'too_hot' : tempC < ENGINE_WINDOW_C.min ? 'too_cold' : 'just_right';
  return reading({ tempC }, status);
}

/** Brake bias 0 (all toward the front) .. 100 (toward the rear). */
export function readBrakes(bias) {
  const frontShare = Math.round(90 - 0.5 * pct(bias));
  const off = frontShare - 70;
  const stopM = Math.round(30 + (off > 0 ? off * 0.5 : -off * 0.8));
  const status = frontShare > BRAKE_FRONT_WINDOW.max ? 'front_locks'
    : frontShare < BRAKE_FRONT_WINDOW.min ? 'rear_locks' : 'just_right';
  return reading({ frontShare, stopM }, status);
}

/** Suspension 0 (soft) .. 100 (hard). Very hard loses grip too: wheels hop. */
export function readSuspension(stiffness) {
  const s = pct(stiffness);
  const comfort = Math.round(100 - 0.75 * s);
  const grip = Math.round(s <= 70 ? 30 + 0.8 * s : 86 - 1.2 * (s - 70));
  const status = comfort < SUSPENSION_FLOOR ? 'shaky' : grip < SUSPENSION_FLOOR ? 'slides' : 'just_right';
  return reading({ comfort, grip }, status);
}

/** Two controls: the crumple zone at the ends and the cabin around the people. */
export function readBody({ crumple, cabin } = {}) {
  const c = pct(crumple);
  const k = pct(cabin);
  const absorbed = Math.round(clamp(90 - Math.abs(c - 40) * 1.1, 0, 90));
  // a weak cabin bends; a front that squashes flat lets a little more through.
  // A stiff front jolts the people but does not bend a strong cabin.
  const intrusionCm = Math.round(Math.max(0, 75 - k) * 0.4 + Math.max(0, 40 - c) * 0.1);
  let status = 'just_right';
  if (absorbed < BODY_LIMITS.absorbedMin) status = c > 40 ? 'crumple_too_hard' : 'crumple_too_soft';
  else if (intrusionCm > BODY_LIMITS.intrusionMaxCm) status = 'cabin_too_soft';
  else if (k > BODY_LIMITS.cabinMax) status = 'too_heavy';
  return reading({ absorbed, intrusionCm }, status);
}

/** Charging at the SAME power: double the volts, half the current, a quarter of the heat. */
export function readVoltage(volts) {
  const v = clamp(volts, VOLTAGE_RANGE.min, VOLTAGE_RANGE.max);
  const heatKw = Math.round(40 * (VOLTAGE_RANGE.min / v) ** 2) / 10;
  const price = Math.round(100 + (v - VOLTAGE_RANGE.min) / 5); // rarer parts, stricter cells
  const status = heatKw > VOLTAGE_LIMITS.heatMaxKw ? 'too_much_heat'
    : price > VOLTAGE_LIMITS.priceMax ? 'too_costly' : 'just_right';
  return reading({ heatKw, price }, status);
}

/** Body shape 0 (boxy) .. 100 (streamlined). */
export function readAero(shape) {
  const a = pct(shape);
  const drag = Math.round(100 - 0.6 * a);
  const boxes = Math.floor(8 - a / 20);
  const status = drag > AERO_LIMITS.dragMax ? 'too_draggy' : boxes < AERO_LIMITS.boxesMin ? 'no_room' : 'just_right';
  return reading({ drag, boxes }, status);
}

export function readBuild(choice) {
  const frame = Object.hasOwn(FRAME_OPTIONS, choice) ? FRAME_OPTIONS[choice] : null;
  if (!frame) return reading({ kg: null, missing: [] }, 'not_chosen');
  const missing = frame.needs.filter((tool) => !GARAGE_TOOLS.includes(tool));
  return reading({ kg: frame.kg, missing }, missing.length ? 'cannot_build' : 'just_right');
}

/** Jamilla's side: how long the camel walks between drinks, 0 (short) .. 100 (long). */
export function readCamel(walk) {
  const reserve = 100 - pct(walk);
  const status = reserve > CAMEL_RESERVE_WINDOW.max ? 'too_many_stops'
    : reserve < CAMEL_RESERVE_WINDOW.min ? 'too_thirsty' : 'just_right';
  return reading({ reserve }, status);
}

const READERS = {
  cooling: readCooling,
  braking: readBrakes,
  suspension: readSuspension,
  stiffness: readBody,
  voltage: readVoltage,
};

export function readQuest(id, setting) {
  return READERS[id]?.(setting) || null;
}

// ── saved progress ───────────────────────────────────────────────────────────

export function emptyCarBuild() {
  return { quests: {}, shape: null, frame: null };
}

export function getCarState(state) {
  const saved = state?.carBuild;
  return {
    quests: saved?.quests && typeof saved.quests === 'object' ? saved.quests : {},
    shape: Number.isFinite(saved?.shape) ? saved.shape : null,
    frame: typeof saved?.frame === 'string' ? saved.frame : null,
  };
}

export function getQuestRecord(state, id) {
  const record = getCarState(state).quests[id];
  return {
    prediction: record?.prediction ?? null,
    setting: record?.setting ?? null,
    named: record?.named === true,
  };
}

function withCar(state, patch) {
  return { ...state, carBuild: { ...getCarState(state), ...patch } };
}

function withQuest(state, id, patch) {
  const { quests } = getCarState(state);
  return withCar(state, { quests: { ...quests, [id]: { ...getQuestRecord(state, id), ...patch } } });
}

/** Predict first. The first prediction is kept, right or wrong. */
export function predictCar(state, id, choice) {
  if (!CAR_QUESTS.includes(id) || !choice || getQuestRecord(state, id).prediction) return state;
  return withQuest(state, id, { prediction: choice });
}

/** Keep a setting once it works. Needs a prediction first. */
export function testCar(state, id, setting) {
  if (!CAR_QUESTS.includes(id) || !getQuestRecord(state, id).prediction) return state;
  if (!readQuest(id, setting)?.ok) return state;
  return withQuest(state, id, { setting });
}

/**
 * Name the idea after a working test. Text ids: 'right' is the true sentence.
 * The voltage lesson is also what the spaceship's power system reads later.
 */
export function nameCar(state, id, choice) {
  const record = getQuestRecord(state, id);
  if (!CAR_QUESTS.includes(id) || record.setting === null || record.named || choice !== 'right') return state;
  const next = withQuest(state, id, { named: true });
  if (id !== 'voltage') return next;
  return {
    ...next,
    spaceship_power: {
      volts: record.setting,
      heatKw: readVoltage(record.setting).heatKw,
      predictedQuarter: record.prediction === PREDICTION_ANSWERS.voltage,
    },
  };
}

export function chooseShape(state, shape) {
  return readAero(shape).ok ? withCar(state, { shape }) : state;
}

export function chooseFrame(state, choice) {
  return readBuild(choice).ok ? withCar(state, { frame: choice }) : state;
}

export function isCarQuestDone(state, id) {
  return getQuestRecord(state, id).named;
}

export function isCarComplete(state) {
  return CAR_QUESTS.every((id) => isCarQuestDone(state, id));
}
