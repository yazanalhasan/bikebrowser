/**
 * Steps of the capstone design-life bench (card #378): read a world, guess,
 * build, run, read the score, name the idea.
 *
 * PURE: no React, no storage, no clock. The run is designLifeSim.js and the
 * score is capstoneScore.js; this file only holds the child's choices.
 */

import { createCulture, designModules, runGenerations } from './designLifeSim.js';
import {
  CONTAINMENT_LAYERS, RELEASE_PLANS, RETURN_HANDLING, SHUTDOWN_PLANS, checkProtection, releaseAllowed, scoreRun,
} from './capstoneScore.js';
import { CONDITION_IDS, getTargetWorld } from '../../data/targetWorlds.js';
import { getGeneModule } from '../../data/geneModules.js';
import { getOrganismType } from '../../data/biology.js';

/** One fixed seed: the same design gives the same run, so a change is the child's own. */
export const BENCH_SEED = 7;

export const CHASSIS = Object.freeze(['bacteria', 'yeast']);

export const KNOB_CHOICES = Object.freeze({
  strength: Object.freeze({ most: 0.6, some: 0.4, few: 0.2 }),
  change: Object.freeze({ little: 1, medium: 3, lots: 6 }),
  time: Object.freeze({ short: 10, medium: 30, long: 60 }),
  ramp: Object.freeze({ steps: 'steps', jump: 'jump' }),
});

export const NAME_OPTIONS = Object.freeze(['wishing', 'selection', 'growing']);

export const slotsFor = (chassis) => getOrganismType(chassis).properties.genetic_capacity;

/** Which answer each checklist item is about. */
export const CHECK_FIELDS = Object.freeze({
  know_target: 'nativeLifeAnswer',
  open_or_sealed: 'release',
  two_layers: 'containment',
  landing_zone: 'landingZone',
  reversible: 'shutdownPlan',
  back_contamination: 'returnHandling',
  ask_before_release: 'releasePlan',
});

const SAFE_ZONES = Object.freeze(['dry_flat', 'rocky_rim']);

/**
 * What the clean-room panel offers for a world. A world that allows no release
 * never offers one. Each list may hold wrong answers: the check explains them.
 */
export function protectionOptions(world, protection) {
  const open = releaseAllowed(world);
  return {
    nativeLifeAnswer: ['none-known', 'unknown'],
    release: open ? ['sealed', 'release'] : ['sealed'],
    containment: [...CONTAINMENT_LAYERS],
    landingZone: [...world.avoidZones, ...SAFE_ZONES],
    shutdownPlan: [...SHUTDOWN_PLANS, 'none'],
    returnHandling: [...RETURN_HANDLING, 'open_it'],
    releasePlan: protection?.release === 'release'
      ? ['test_then_ask', 'release_now'] : [...RELEASE_PLANS],
  };
}

const emptyProtection = () => ({
  nativeLifeAnswer: null, release: null, containment: [], landingZone: null,
  shutdownPlan: null, returnHandling: null, releasePlan: null,
});

/** The checklist for the chosen world and the answers so far. */
export const roomCheck = (state) => checkProtection(getTargetWorld(state.worldId), state.protection);

/** Harshness 0-100 as a level 0-3, so no game figure has to be printed. */
export const levelOf = (h) => (h >= 70 ? 3 : h >= 40 ? 2 : h >= 20 ? 1 : 0);

export function createBench() {
  return {
    step: 'world',
    worldId: null,
    guess: null,
    chassis: 'bacteria',
    modules: [],
    knobs: { strength: 'some', change: 'medium', time: 'short', ramp: 'steps' },
    run: null,
    named: null,
    protection: emptyProtection(),
    checked: false,
  };
}

export function simKnobs(knobs) {
  return {
    selection: KNOB_CHOICES.strength[knobs.strength],
    mutation: KNOB_CHOICES.change[knobs.change],
    generations: KNOB_CHOICES.time[knobs.time],
    ramp: KNOB_CHOICES.ramp[knobs.ramp],
  };
}

/** Returns the next state, or the same object when the action is not allowed. */
export function reduceBench(state, action) {
  const { type, value } = action ?? {};
  switch (type) {
    case 'world':
      if (state.step !== 'world' || !getTargetWorld(value)) return state;
      return { ...createBench(), step: 'predict', worldId: value };
    case 'guess':
      if (state.step !== 'predict' || !CONDITION_IDS.includes(value)) return state;
      return { ...state, step: 'design', guess: value };
    case 'chassis': {
      if (state.step !== 'design' || !CHASSIS.includes(value)) return state;
      return { ...state, chassis: value, modules: state.modules.slice(0, slotsFor(value)) };
    }
    case 'module': {
      if (state.step !== 'design' || !getGeneModule(value)) return state;
      if (state.modules.includes(value)) return { ...state, modules: state.modules.filter((m) => m !== value) };
      if (state.modules.length >= slotsFor(state.chassis)) return state;
      return { ...state, modules: [...state.modules, value] };
    }
    case 'knob': {
      if (state.step !== 'design' || !Object.hasOwn(KNOB_CHOICES[action.knob] ?? {}, value)) return state;
      return { ...state, knobs: { ...state.knobs, [action.knob]: value } };
    }
    case 'run': {
      if (state.step !== 'design') return state;
      designModules(state.chassis, state.modules);
      const culture = createCulture({ chassis: state.chassis, modules: state.modules, seed: BENCH_SEED });
      const run = runGenerations(culture, getTargetWorld(state.worldId), simKnobs(state.knobs), BENCH_SEED);
      return { ...state, step: 'result', run, named: null, checked: false };
    }
    case 'name':
      if (state.step !== 'result' || !NAME_OPTIONS.includes(value)) return state;
      return { ...state, named: value };
    case 'protect':
      return state.step === 'result' ? { ...state, step: 'protect' } : state;
    case 'answer': {
      if (state.step !== 'protect') return state;
      const world = getTargetWorld(state.worldId);
      const { field } = action;
      const options = protectionOptions(world, state.protection);
      if (!Object.hasOwn(options, field) || !options[field].includes(value)) return state;
      const protection = { ...state.protection };
      if (field === 'containment') {
        protection.containment = protection.containment.includes(value)
          ? protection.containment.filter((v) => v !== value) : [...protection.containment, value];
      } else {
        protection[field] = value;
      }
      // A plan made for a sealed house is not a plan for letting it out.
      if (field === 'release' && value !== state.protection.release) protection.releasePlan = null;
      return { ...state, protection, checked: false };
    }
    case 'check':
      return state.step === 'protect' ? { ...state, checked: true } : state;
    case 'back':
      return state.step === 'protect' ? { ...state, step: 'result' } : state;
    case 'redesign':
      return state.step === 'result' ? { ...state, step: 'design', run: null, named: null } : state;
    case 'newWorld':
      return createBench();
    default:
      return state;
  }
}

/**
 * The first condition that got too hard, and whether the guess matched it. With
 * stepped pressure the early generations may stress nobody, so this looks for
 * the first one that does; `hardest` is null when nothing ever did.
 */
export function guessVerdict(state) {
  const hardest = state.run?.history.find((h) => h.hardest)?.hardest ?? null;
  return { hardest, right: hardest !== null && hardest === state.guess };
}

/**
 * The score of the finished run, or null before there is one. With no
 * protection design yet, its hint is left out: there is nothing to answer it
 * with.
 */
export function benchScore(state, protection) {
  if (!state.run) return null;
  const world = getTargetWorld(state.worldId);
  const score = scoreRun(state.run, world, undefined, protection);
  if (protection) return score;
  const unasked = new Set(checkProtection(world).items.map((i) => i.hint));
  return { ...score, hints: score.hints.filter((h) => !unasked.has(h)) };
}
