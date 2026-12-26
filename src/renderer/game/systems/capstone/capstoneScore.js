/**
 * Capstone score and planetary-protection checks (CAP-S2, board card #373).
 *
 * PURE rules from docs/SPACE_CAPSTONE.md s6 and s7. All numbers are game
 * units. Staying alive is not enough: stability, efficiency and resilience are
 * earned only by a culture that reaches the world's `thriveAt` fitness. A failed run still gets a score and a next-step hint; nothing is
 * destroyed and replay is always open. Hint text states game rules only, no
 * real-world facts.
 */

import { SIM, evaluate } from './designLifeSim.js';
import { CONDITION_IDS } from '../../data/targetWorlds.js';
import { getGeneModule } from '../../data/geneModules.js';

export const PART_MAX = Object.freeze({
  fit: 30, stability: 20, efficiency: 15, resilience: 15, stewardship: 20,
});
export const STAR_TOTALS = Object.freeze([50, 70, 85]);

const STABLE_FITNESS = 0.05;
const CYCLES = 5;
const DEADWEIGHT_COST = 5;

export const CONTAINMENT_LAYERS = Object.freeze(['physical_seal', 'dependency', 'distance_from_water']);
export const SHUTDOWN_PLANS = Object.freeze(['dependency_removal', 'sealed_return']);
export const RETURN_HANDLING = Object.freeze(['sealed_quarantine', 'nothing_returns']);
export const RELEASE_PLANS = Object.freeze(['test_then_ask', 'stay_sealed']);

/** A world with life we cannot rule out is look-and-sample only. */
export function releaseAllowed(world) {
  return world.protectionClass !== 'sealed-only' && world.nativeLife !== 'unknown';
}

/**
 * The s7 clean-room checklist.
 *
 * @param {Object} world a target world
 * @param {{nativeLifeAnswer?:string, release?:'release'|'sealed', containment?:string[],
 *          landingZone?:string, shutdownPlan?:string, returnHandling?:string,
 *          releasePlan?:string}} [design]
 * @returns {{items: Array<{id:string, ok:boolean, hint:string|null}>, ok:boolean,
 *            releaseAllowed:boolean}}
 */
export function checkProtection(world, design) {
  const d = design ?? {};
  const open = releaseAllowed(world);
  const layers = new Set((Array.isArray(d.containment) ? d.containment : [])
    .filter((x) => CONTAINMENT_LAYERS.includes(x)));
  const chose = d.release === 'sealed' || d.release === 'release';
  const item = (id, ok, hint) => ({ id, ok, hint: ok ? null : hint });
  const items = [
    item('know_target', d.nativeLifeAnswer === world.nativeLife,
      'Read the world panel again. Do we know whether anything lives there?'),
    item('open_or_sealed', chose && (open || d.release === 'sealed'),
      open ? 'Choose: a sealed greenhouse, or a release.'
        : 'Something may live there. Keep your culture sealed and only take samples.'),
    item('two_layers', layers.size >= 2,
      'Pick two different walls, so one still works if the other breaks.'),
    item('landing_zone',
      typeof d.landingZone === 'string' && d.landingZone !== '' && !world.avoidZones.includes(d.landingZone),
      'Pick a landing spot away from the flagged patches.'),
    item('reversible',
      SHUTDOWN_PLANS.includes(d.shutdownPlan)
        && (d.shutdownPlan !== 'dependency_removal' || layers.has('dependency')),
      'Plan how to switch the culture off. Removing its special food only works if it needs one.'),
    item('back_contamination', RETURN_HANDLING.includes(d.returnHandling),
      'Anything that comes home stays sealed and set apart.'),
    item('ask_before_release',
      d.release === 'release' ? open && d.releasePlan === 'test_then_ask' : RELEASE_PLANS.includes(d.releasePlan),
      'Test first, then ask before you release anything.'),
  ];
  return { items, ok: items.every((i) => i.ok), releaseAllowed: open };
}

/**
 * Modules that add no coverage: on every condition, evolution (up to its
 * ceiling) plus the other modules already reach as far as with this one.
 * Judged from the design, not the end population, because tolerance a module
 * covers drifts away unselected and would make dead weight look needed.
 */
function deadWeight(moduleIds, world) {
  const reach = (ids) => CONDITION_IDS.map((c) => Math.min(
    world.conditions[c],
    ids.reduce((sum, id) => sum + (getGeneModule(id).gains[c] ?? 0), SIM.ceiling),
  ));
  const whole = reach(moduleIds);
  return moduleIds.filter((id) => {
    const rest = reach(moduleIds.filter((m) => m !== id));
    return rest.every((v, i) => v >= whole[i]);
  });
}

const CONDITION_HINTS = Object.freeze({
  cold: 'The cold was too much.',
  heat: 'The heat was too much.',
  thin_air: 'The thin air was too much.',
  dim_light: 'There was not enough light.',
  radiation: 'The harsh rays were too much.',
  salt: 'The salt was too much.',
  dryness: 'It was too dry.',
  poor_soil: 'The soil was too poor.',
});

function hintsFor({ endState, parts, thriving, useless, overBudget, protection }) {
  const hints = [];
  const c = endState.collapsed;
  if (c?.reason === 'hazard') {
    hints.push('A sudden event hit and every lineage was too alike. Keep more of them, or let them vary more.');
  } else if (c) {
    hints.push(`${CONDITION_HINTS[c.condition] ?? 'The world was too harsh.'} Try a module that helps with it, or raise the pressure in steps.`);
  }
  if (!c && (!thriving || parts.fit < PART_MAX.fit / 2)) {
    const worst = endState.lastHardest;
    const holding = thriving ? '' : 'Your culture is only just hanging on. ';
    hints.push(`${holding}${CONDITION_HINTS[worst] ?? 'The world is still hard on your culture.'} What else would help?`);
  }
  if (overBudget) hints.push('This design needs more than the ship can carry. Take less.');
  if (useless.length) hints.push('Some modules cost more than they give here. Try leaving one out.');
  const missed = protection.items.find((i) => !i.ok);
  if (missed) hints.push(missed.hint);
  return hints;
}

/**
 * Score one run.
 *
 * @param {{history:Array, endState:Object, events:Array}} run result of runGenerations()
 * @param {Object} world the target world it ran on
 * @param {{maxModules?:number, generationBudget?:number}} [loadout] ship limits
 * @param {Object} [protection] the protection DESIGN (checked here, so it cannot be skipped)
 * @returns {{parts:Object, total:number, stars:number, hints:string[]}}
 */
export function scoreRun(run, world, loadout, protection) {
  const { history, endState, events } = run;
  const alive = !endState.collapsed && endState.generation > 0;
  const limits = loadout ?? {};
  const overBudget = endState.modules.length > (limits.maxModules ?? Infinity)
    || endState.generation > (limits.generationBudget ?? Infinity);

  const fitness = alive ? evaluate(endState, world) : 0;
  const thriving = alive && fitness >= world.thriveAt;
  const cycles = thriving
    ? history.slice(1).slice(-CYCLES).filter((h) => h.pressure === 1 && h.meanFitness >= STABLE_FITNESS).length
    : 0;
  const useless = deadWeight(endState.modules, world);
  const check = checkProtection(world, protection);

  const parts = {
    fit: Math.round(fitness * PART_MAX.fit),
    stability: cycles * (PART_MAX.stability / CYCLES),
    efficiency: thriving && !overBudget
      ? Math.max(0, PART_MAX.efficiency - DEADWEIGHT_COST * useless.length) : 0,
    resilience: thriving && events.some((e) => e.type === 'hazard_survived') ? PART_MAX.resilience : 0,
    stewardship: Math.round((check.items.filter((i) => i.ok).length / check.items.length) * PART_MAX.stewardship),
  };
  const total = Object.values(parts).reduce((s, v) => s + v, 0);
  const lastHardest = history.at(-1)?.hardest ?? null;
  return {
    parts,
    total,
    stars: STAR_TOTALS.filter((t) => total >= t).length,
    hints: hintsFor({ endState: { ...endState, lastHardest }, parts, thriving, useless, overBudget, protection: check }),
  };
}
