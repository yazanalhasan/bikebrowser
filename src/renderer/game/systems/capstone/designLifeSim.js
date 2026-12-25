/**
 * Design Life Sim (CAP-S1, board card #372).
 *
 * A PURE directed-evolution selection loop for the capstone, following
 * docs/SPACE_CAPSTONE.md s4. No scene code, no clock, no Math.random; the
 * same seed gives the same run and inputs are never mutated. Every number
 * here is a GAME UNIT, not a biological measurement.
 *
 * Each lineage has a tolerance per condition. Modules add to it. Evolution
 * on its own stops at SIM.ceiling: that is what makes the modules matter (a
 * game rule added to the s4.2 sketch, without which an empty design wins).
 *   stress  = max(0, harshness - tolerance)
 *   fitness = max(0, 1 - sum(weight * stress) / 100) * (1 - upkeep/100) * (1 - load)
 * Selection keeps the fittest fraction; their offspring vary by the mutation
 * knob and pick up a little harmful load. One generation is one day/night
 * cycle, so a `swing` world tests cold and heat in turn. A lineage has to
 * live through both halves, so their fitness multiplies.
 */

import { mulberry32, normal } from '../husbandry/selectionSim.js';
import { CONDITION_IDS } from '../../data/targetWorlds.js';
import { getGeneModule } from '../../data/geneModules.js';
import { getOrganismType } from '../../data/biology.js';

/** Game-balance constants. */
export const SIM = Object.freeze({
  baseTolerance: 30,
  startOffset: 5,          // lineages start within +/- this of the baseline
  ceiling: 50,             // evolution alone stops here; modules add on top
  cultureSize: 100,
  minViable: 2,            // fewer living lineages than this is a collapse
  nearZeroFitness: 0.02,
  nearZeroStreak: 3,       // generations near zero before a collapse
  loadPerSigma: 0.003,
  maxLoad: 0.9,
  rampStart: 0.3,          // stepwise pressure starts at this share of full
  rampShare: 0.6,          // and reaches full after this share of the budget
  hazardAt: 0.7,           // the world's hazard hits at this share of the budget
  hazardDiversity: 4,      // spread needed to live through it
  hazardKeep: 0.5,
  bottleneck: 0.25,        // living share that counts as a crash
  recovered: 0.75,         // living share that counts as back again
});

export const KNOB_LIMITS = Object.freeze({
  selection: [0.1, 0.8],   // fraction of lineages kept: smaller is stronger
  mutation: [0, 10],
  generations: [1, 100],
});

export const RAMPS = Object.freeze(['steps', 'jump']);

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function spread(xs) {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}

/** A seed for generation `g` of run `seed`. */
const mix = (seed, g) => (Math.imul(seed >>> 0, 0x9E3779B1) ^ Math.imul(g + 1, 0x85EBCA6B)) >>> 0;

export function checkKnobs(knobs) {
  if (!knobs || typeof knobs !== 'object') throw new TypeError('knobs must be an object');
  for (const [key, [lo, hi]] of Object.entries(KNOB_LIMITS)) {
    const v = knobs[key];
    if (!Number.isFinite(v) || v < lo || v > hi) throw new RangeError(`knobs.${key} must be in [${lo}, ${hi}]`);
  }
  if (!Number.isInteger(knobs.generations)) throw new RangeError('knobs.generations must be an integer');
  if (!RAMPS.includes(knobs.ramp)) throw new RangeError(`knobs.ramp must be one of ${RAMPS.join(', ')}`);
}

/** Module records for a design; rejects unknown, repeated or too many. */
export function designModules(chassis, moduleIds) {
  const organism = getOrganismType(chassis);
  const slots = chassis === 'bacteria' || chassis === 'yeast' ? organism.properties.genetic_capacity : 0;
  if (!slots) throw new RangeError(`unknown chassis: ${chassis}`);
  if (!Array.isArray(moduleIds)) throw new TypeError('modules must be an array of module ids');
  if (new Set(moduleIds).size !== moduleIds.length) throw new RangeError('a module can be picked once');
  if (moduleIds.length > slots) throw new RangeError(`${chassis} holds at most ${slots} modules`);
  return moduleIds.map((id) => {
    const m = getGeneModule(id);
    if (!m) throw new RangeError(`unknown module: ${id}`);
    return m;
  });
}

/** A fresh starting culture. */
export function createCulture({ chassis = 'bacteria', modules = [], size = SIM.cultureSize, seed = 1 } = {}) {
  designModules(chassis, modules);
  if (!Number.isInteger(size) || size < SIM.minViable || size > 1000) {
    throw new RangeError(`size must be an integer ${SIM.minViable}..1000`);
  }
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
  const rand = mulberry32(seed);
  const lineages = Array.from({ length: size }, () => ({
    t: Object.fromEntries(CONDITION_IDS.map((c) => [c, SIM.baseTolerance + (2 * rand() - 1) * SIM.startOffset])),
    load: 0,
  }));
  return {
    chassis, modules: [...modules], size, generation: 0, lineages,
    partnerShare: 1, nearZero: 0, crashed: false, collapsed: null,
  };
}

/** Share of the world's full harshness that applies in generation `g`. */
export function pressureAt(g, knobs) {
  if (knobs.ramp === 'jump') return 1;
  const reach = Math.max(1, SIM.rampShare * knobs.generations);
  return Math.min(1, SIM.rampStart + (1 - SIM.rampStart) * (g / reach));
}

/** The halves of one day/night cycle, as harshness per condition. */
function halves(world, pressure) {
  const h = Object.fromEntries(CONDITION_IDS.map((c) => [c, world.conditions[c] * pressure]));
  return world.swing ? [{ ...h, heat: 0 }, { ...h, cold: 0 }] : [h];
}

function moduleEffects(modules, partnerShare) {
  const gain = Object.fromEntries(CONDITION_IDS.map((c) => [c, 0]));
  let upkeep = 0;
  for (const m of modules) {
    const faded = m.partnerRisk && partnerShare < m.partnerRisk.threshold;
    for (const [c, v] of Object.entries(m.gains)) {
      if (!(faded && m.partnerRisk.loses.includes(c))) gain[c] += v;
    }
    upkeep += m.upkeep;
  }
  return { gain, upkeep };
}

/** One lineage against the world: fitness 0-1 and the condition that hurts most. */
function assess(lineage, world, effects, pressure) {
  let worst = null;
  let fitness = 1;
  for (const h of halves(world, pressure)) {
    let total = 0;
    for (const c of CONDITION_IDS) {
      const stress = Math.max(0, h[c] - clamp(lineage.t[c] + effects.gain[c], 0, 100));
      const weighted = stress * (world.weights?.[c] ?? 1);
      total += weighted;
      if (weighted > 0 && (!worst || weighted > worst.stress)) worst = { id: c, stress: weighted };
    }
    fitness *= Math.max(0, 1 - total / 100);
  }
  fitness *= Math.max(0, 1 - effects.upkeep / 100) * (1 - lineage.load);
  return { fitness, worst: worst?.id ?? null };
}

/**
 * Mean fitness of a culture at a given pressure (default: the full world).
 * `modules` may override the culture's own, to ask "what if I left one out?".
 */
export function evaluate(state, world, { pressure = 1, modules = state.modules } = {}) {
  const effects = moduleEffects(designModules(state.chassis, modules), state.partnerShare);
  return mean(state.lineages.map((l) => assess(l, world, effects, pressure).fitness));
}

/** Spread of tolerance across lineages, averaged over the conditions. */
export function diversityOf(lineages) {
  if (!lineages.length) return 0;
  return mean(CONDITION_IDS.map((c) => spread(lineages.map((l) => l.t[c]))));
}

const HAZARD_CONDITION = Object.freeze({
  dust_storm: 'dim_light', salt_storm: 'salt', flare: 'radiation', radiation_burst: 'radiation',
});

const record = (state, extra) => ({
  generation: state.generation,
  alive: state.lineages.length,
  diversity: diversityOf(state.lineages),
  load: mean(state.lineages.map((l) => l.load)),
  ...extra,
});

/**
 * One generation: face the world, select, multiply, vary.
 * Returns {state, entry, events}; the input state is not changed.
 */
export function runGeneration(state, world, knobs, seed = 1) {
  checkKnobs(knobs);
  if (!world?.conditions) throw new TypeError('world must be a target world');
  if (!state?.lineages) throw new TypeError('state must come from createCulture()');
  if (state.collapsed) return { state, entry: null, events: [] };

  const generation = state.generation + 1;
  const rand = mulberry32(mix(seed, generation));
  const pressure = pressureAt(generation, knobs);
  const effects = moduleEffects(designModules(state.chassis, state.modules), state.partnerShare);
  const scored = state.lineages.map((l) => ({ l, ...assess(l, world, effects, pressure) }));
  const living = scored.filter((s) => s.fitness > 0);
  const meanFitness = mean(scored.map((s) => s.fitness));
  const aliveShare = living.length / scored.length;

  const killedBy = {};
  for (const s of scored) {
    if (s.fitness <= 0 && s.worst) killedBy[s.worst] = (killedBy[s.worst] ?? 0) + 1;
  }
  const stress = {};
  for (const s of scored) if (s.worst) stress[s.worst] = (stress[s.worst] ?? 0) + 1;
  const hardest = Object.keys(stress).sort((a, b) => stress[b] - stress[a])[0] ?? null;

  const events = [];
  let { crashed, nearZero } = state;
  let collapsed = null;
  nearZero = meanFitness < SIM.nearZeroFitness ? nearZero + 1 : 0;
  if (living.length < SIM.minViable) collapsed = { reason: 'too_few', condition: hardest };
  else if (nearZero >= SIM.nearZeroStreak) collapsed = { reason: 'near_zero', condition: hardest };

  if (!crashed && aliveShare < SIM.bottleneck) {
    crashed = true;
    events.push({ type: 'bottleneck', generation, condition: hardest });
  } else if (crashed && aliveShare >= SIM.recovered) {
    crashed = false;
    events.push({ type: 'recovery', generation });
  }

  // Selection: the fittest fraction of the culture, from the living ones.
  let parents = [...living]
    .sort((a, b) => b.fitness - a.fitness)
    .slice(0, Math.max(SIM.minViable, Math.round(knobs.selection * state.size)))
    .map((s) => s.l);

  const hazard = world.hazards?.[0];
  if (!collapsed && hazard && generation === Math.max(1, Math.round(SIM.hazardAt * knobs.generations))) {
    const condition = HAZARD_CONDITION[hazard] ?? null;
    if (diversityOf(state.lineages) < SIM.hazardDiversity) {
      collapsed = { reason: 'hazard', condition, hazard };
    } else {
      // A varied culture has some lineages that can take it.
      if (condition) {
        parents = [...parents]
          .sort((a, b) => b.t[condition] - a.t[condition])
          .slice(0, Math.max(SIM.minViable, Math.ceil(parents.length * SIM.hazardKeep)));
      }
      events.push({ type: 'hazard_survived', generation, hazard, condition });
    }
  }

  let lineages = [];
  if (!collapsed) {
    lineages = Array.from({ length: state.size }, () => {
      const parent = parents[Math.floor(rand() * parents.length)];
      return {
        t: Object.fromEntries(CONDITION_IDS.map((c) => [c, clamp(parent.t[c] + knobs.mutation * normal(rand), 0, SIM.ceiling)])),
        load: Math.min(SIM.maxLoad, parent.load + rand() * knobs.mutation * SIM.loadPerSigma),
      };
    });
  } else {
    events.push({ type: 'collapse', generation, ...collapsed });
    lineages = parents.map((l) => ({ t: { ...l.t }, load: l.load }));
  }

  const next = {
    ...state,
    modules: [...state.modules],
    generation,
    lineages,
    // Partners fade when their hosts struggle and come back when they thrive.
    partnerShare: (state.partnerShare + aliveShare) / 2,
    nearZero,
    crashed,
    collapsed,
  };
  const entry = record(next, {
    pressure,
    meanFitness: collapsed ? 0 : meanFitness,
    alive: living.length,
    partnerShare: next.partnerShare,
    killedBy,
    hardest,
  });
  return { state: next, entry, events };
}

/**
 * Run `knobs.generations` generations from a culture (see createCulture).
 * Returns {history, endState, events}. history[0] is the start.
 */
export function runGenerations(state, world, knobs, seed = 1) {
  checkKnobs(knobs);
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
  let current = state;
  const history = [record(state, {
    pressure: 0, meanFitness: null, partnerShare: state.partnerShare, killedBy: {}, hardest: null,
  })];
  const events = [];
  for (let i = 0; i < knobs.generations && !current.collapsed; i++) {
    const step = runGeneration(current, world, knobs, seed);
    current = step.state;
    history.push(step.entry);
    events.push(...step.events);
  }
  return { history, endState: current, events };
}
