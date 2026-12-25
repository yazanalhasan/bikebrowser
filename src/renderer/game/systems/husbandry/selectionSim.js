/**
 * Selection Sim (HUS-D2, board card #298).
 *
 * A PURE, shared trade-off breeding model: a slider value goes in, a
 * per-generation population trait history comes out, together with the
 * named concept. No scene code, no Phaser, no clock, no Math.random.
 * Style follows systems/biology/Stage1RecipeEngine.js (property-based,
 * numeric 0-1 values).
 *
 * The model knows NO species names. A species config comes from
 * data/husbandryProgress.js through configFromSpecies(): the slider's
 * high label names trait A, its low label names trait B, and the record's
 * `concept` becomes the concept id. Outputs are GAME UNITS, never real
 * measurements.
 *
 * Rules the model keeps (each has a test in tests/husbandry-selection-sim.test.mjs):
 *   - TRADE-OFF: two traits pull against each other. Raising A lowers B by
 *     `tradeoff` times as much (default 0.8). Remove that coupling and the
 *     monotonic test fails.
 *   - PRESSURE moves the mean: 0 = push B, 0.5 = no push, 1 = push A.
 *   - CEILING caps each trait; the climb flattens near it ("input sets
 *     output, but there is a ceiling"). Values stay in [0, ceiling].
 *   - VARIATION keeps a floor. Small populations lose variety faster
 *     (drift), which is how the founder-effect bench shows its lesson.
 *   - Seeded and deterministic: same input, same output. Inputs are never
 *     mutated; the result is freshly built.
 */

export const SIM_LIMITS = Object.freeze({
  minPopulation: 2,
  maxPopulation: 1e7,
  maxGenerations: 1000,
});

/** Game-balance constants (game units, not biology). */
const HERITABILITY = 0.5;
const INTENSITY = 0.8;        // how hard the breeder picks
const TRADEOFF = 0.8;         // A gained costs this much B
const VARIATION_LOSS = 0.05;  // per generation, scaled by |push|
const DRIFT = 0.5;            // random wobble, shrinks with population size
const DEFAULT_FLOOR = 0.02;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal from two uniform draws (Box-Muller). Always draws two. */
export function normal(rand) {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

function checkTrait(name, t) {
  if (!t || typeof t !== 'object') throw new TypeError(`${name} must be an object {id, start, ceiling}`);
  if (!isNum(t.ceiling) || t.ceiling <= 0 || t.ceiling > 1) throw new RangeError(`${name}.ceiling must be in (0, 1]`);
  if (!isNum(t.start) || t.start < 0 || t.start > t.ceiling) throw new RangeError(`${name}.start must be in [0, ceiling]`);
}

/**
 * Run the selection model.
 *
 * @param {Object} args
 * @param {{size:number, variation:number, variationFloor?:number}} args.population
 *        size 2..1e7; variation = starting spread (0-1) of the traits.
 * @param {{id:string, start:number, ceiling:number}} args.traitA  trait the slider's HIGH end favors
 * @param {{id:string, start:number, ceiling:number}} args.traitB  trait the slider's LOW end favors
 * @param {number} args.pressure     0..1 (0 pushes B, 0.5 none, 1 pushes A)
 * @param {number} args.generations  integer 0..1000
 * @param {number} [args.seed=1]     integer seed
 * @param {string} [args.conceptId]  concept to hand back (see configFromSpecies)
 * @param {number} [args.tradeoff]   coupling 0..1 (default 0.8)
 * @returns {{history: Array<{generation:number,a:number,b:number,variation:number}>,
 *            shift: {a:number, b:number}, conceptId: string|null}}
 */
export function runGenerations({
  population, traitA, traitB, pressure, generations, seed = 1, conceptId = null, tradeoff = TRADEOFF,
} = {}) {
  if (!population || typeof population !== 'object') throw new TypeError('population must be an object');
  const { size, variation } = population;
  if (!isNum(size) || size < SIM_LIMITS.minPopulation || size > SIM_LIMITS.maxPopulation) {
    throw new RangeError(`population.size must be ${SIM_LIMITS.minPopulation}..${SIM_LIMITS.maxPopulation}`);
  }
  if (!isNum(variation) || variation < 0 || variation > 1) throw new RangeError('population.variation must be in [0, 1]');
  const floorRaw = population.variationFloor ?? Math.min(DEFAULT_FLOOR, variation);
  if (!isNum(floorRaw) || floorRaw < 0 || floorRaw > variation) throw new RangeError('population.variationFloor must be in [0, variation]');
  checkTrait('traitA', traitA);
  checkTrait('traitB', traitB);
  if (!isNum(pressure) || pressure < 0 || pressure > 1) throw new RangeError('pressure must be in [0, 1]');
  if (!Number.isInteger(generations) || generations < 0 || generations > SIM_LIMITS.maxGenerations) {
    throw new RangeError(`generations must be an integer 0..${SIM_LIMITS.maxGenerations}`);
  }
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
  if (!isNum(tradeoff) || tradeoff < 0 || tradeoff > 1) throw new RangeError('tradeoff must be in [0, 1]');

  const rand = mulberry32(seed);
  const push = 2 * pressure - 1;               // -1 (all B) .. +1 (all A)
  const floor = floorRaw;
  let a = traitA.start;
  let b = traitB.start;
  let sd = variation;
  const history = [{ generation: 0, a, b, variation: sd }];

  for (let g = 1; g <= generations; g++) {
    // Headroom: how far each trait is from the end it is moving toward.
    const roomA = push >= 0 ? (traitA.ceiling - a) / traitA.ceiling : a / traitA.ceiling;
    const roomB = push >= 0 ? b / traitB.ceiling : (traitB.ceiling - b) / traitB.ceiling;
    const room = Math.max(0, Math.min(roomA, roomB));

    const dA = HERITABILITY * INTENSITY * sd * push * room;
    const dB = -tradeoff * dA;

    // Drift: always two draws per generation, so every pressure level sees the same wobble.
    const wob = (DRIFT * sd) / Math.sqrt(size);
    const nA = normal(rand) * wob;
    const nB = normal(rand) * wob;

    a = clamp(a + dA + nA, 0, traitA.ceiling);
    b = clamp(b + dB + nB, 0, traitB.ceiling);

    // Selection and drift thin the variety, but never below the floor.
    sd = Math.max(floor, sd * (1 - VARIATION_LOSS * Math.abs(push)) * (1 - 1 / (2 * size)));
    history.push({ generation: g, a, b, variation: sd });
  }

  const end = history[history.length - 1];
  return {
    history,
    shift: { a: end.a - traitA.start, b: end.b - traitB.start },
    conceptId,
  };
}

/** 'Selection for one job costs another.' -> 'selection_for_one_job_costs_another' */
export function conceptIdFor(record) {
  const text = record && typeof record.concept === 'string' ? record.concept : '';
  const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (!id) throw new TypeError('record has no concept to name');
  return id;
}

/**
 * Turn a husbandryProgress record plus a slider value into runGenerations()
 * arguments. The record supplies only labels, the slider range and the concept.
 * `over` may set population, generations, seed, traits' start/ceiling, tradeoff.
 */
export function configFromSpecies(record, sliderValue, over = {}) {
  if (!record || typeof record !== 'object' || !record.slider) throw new TypeError('record must be a husbandryProgress record');
  const { min, max, highLabel, lowLabel } = record.slider;
  if (!isNum(sliderValue) || sliderValue < min || sliderValue > max) {
    throw new RangeError(`slider value must be in [${min}, ${max}]`);
  }
  return {
    population: { size: 500, variation: 0.15 },
    traitA: { id: highLabel, start: 0.5, ceiling: 0.9 },
    traitB: { id: lowLabel, start: 0.5, ceiling: 0.9 },
    pressure: (sliderValue - min) / (max - min),
    generations: 20,
    seed: 1,
    ...over,
    conceptId: conceptIdFor(record),
  };
}
