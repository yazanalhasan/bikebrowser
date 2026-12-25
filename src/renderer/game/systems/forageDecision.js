/**
 * What does a plant give when Zuzu touches it?
 *
 * The decision half of `systems/foragingScenery.js`, with no scene and no
 * Phaser in it, so it can be tested as plain data in, plain data out.
 *
 * Four reasons to hand over an item, tried in this order:
 *   step   - the current quest step is a forage step wanting an item this
 *            plant produces. This is the one that advances the quest.
 *   quest  - the active quest has SOME forage step wanting an item this
 *            plant produces and the child does not have it yet (a save
 *            where an observe step ran ahead of a gather step).
 *   puzzle - an unsolved puzzle ANYWHERE still needs an item this plant
 *            produces. It used to look only at puzzles in the same scene,
 *            so the creosote bush in the Dog Park gave nothing while the
 *            Dirty Spring at Lake Edge was waiting for its leaves.
 *   free   - nobody asked. A child who picks a plant gets the plant's first
 *            item if they have none, once per visit per plant (owner brief,
 *            2026-11-29). Before this, Yerba Mansa in the Dog Park was a
 *            prop: no quest in the game asks for its root.
 *
 * Primitive declarations (arc.md section 8.1):
 * - Environmental primitives consulted: none.
 * - Progression primitives read: inventory, active quest step, solved
 *   obstacles. None written here; the caller writes inventory.
 * - Act 1 -> Act 3 scaling: one path for every scene; a new puzzle or plant
 *   is a data row.
 */

import QUESTS from '../data/quests.js';
import { getForageItems } from '../data/foragePlants.js';
import { SCENE_OBSTACLES } from '../data/obstacles.js';

/** The active quest's current step, but only if it is a forage step. */
export function currentForageStep(state) {
  if (!state?.activeQuest) return null;
  const quest = QUESTS[state.activeQuest.id];
  const step = quest?.steps?.[state.activeQuest.stepIndex];
  return step?.type === 'forage' ? step : null;
}

/**
 * Items that would solve a puzzle the child has not solved yet, in any
 * scene.
 *
 * A puzzle that takes any one of several items (`itemAny`) wants nothing
 * more once the child is carrying one of them.
 */
export function unsolvedPuzzleItems(state) {
  const solved = new Set(state?.solvedObstacles || []);
  const inventory = state?.inventory || [];
  const wanted = new Set();
  for (const scene of Object.values(SCENE_OBSTACLES)) {
    for (const puzzle of scene.puzzles || []) {
      if (solved.has(puzzle.id)) continue;
      const cond = puzzle.solveCondition;
      if (cond?.type === 'item' && cond.item) {
        wanted.add(cond.item);
      } else if (cond?.type === 'itemAny' && Array.isArray(cond.items)) {
        if (cond.items.some((id) => inventory.includes(id))) continue;
        for (const id of cond.items) wanted.add(id);
      }
    }
  }
  return wanted;
}

/**
 * @param {object} args
 * @param {object} args.state - game state
 * @param {string} args.species - plant species key
 * @param {boolean} [args.pickedThisVisit] - a free pick was already taken
 *   from this very plant since the scene was entered
 * @returns {{ item: string|null, reason: 'step'|'quest'|'puzzle'|'free'|null,
 *   advancesStep: boolean, declined: 'have'|'picked'|null }}
 *   `declined` says why a plant that has something gave nothing.
 */
export function decideForage({ state, species, pickedThisVisit = false }) {
  const items = getForageItems(species);
  const inventory = state?.inventory || [];
  const none = { item: null, reason: null, advancesStep: false, declined: null };
  if (!items.length) return none;
  // Desert Survival calls the barrel cactus emergency-only and asks the child
  // to look at it, so looking must not put its pulp in the pack (card #418).
  if (species === 'barrel_cactus' && state?.activeQuest?.id === 'desert_survival') return none;

  const step = currentForageStep(state);
  if (step && items.includes(step.requiredItem)) {
    return { item: step.requiredItem, reason: 'step', advancesStep: true, declined: null };
  }

  const quest = state?.activeQuest ? QUESTS[state.activeQuest.id] : null;
  if (quest) {
    const wanted = items.find((item) => !inventory.includes(item)
      && quest.steps.some((s) => s.type === 'forage' && s.requiredItem === item));
    if (wanted) return { item: wanted, reason: 'quest', advancesStep: false, declined: null };
  }

  const puzzleWants = unsolvedPuzzleItems(state);
  const forPuzzle = items.find((item) => puzzleWants.has(item) && !inventory.includes(item));
  if (forPuzzle) return { item: forPuzzle, reason: 'puzzle', advancesStep: false, declined: null };

  const first = items[0];
  if (inventory.includes(first)) return { ...none, declined: 'have' };
  // Barrel cactus has sharp spines, so players should be able to retry
  // harvesting carefully instead of being locked out for the rest of the day.
  if (pickedThisVisit && species === 'barrel_cactus') {
    return { item: first, reason: 'free', advancesStep: false, declined: null, retried: true };
  }
  if (pickedThisVisit) return { ...none, declined: 'picked' };
  return { item: first, reason: 'free', advancesStep: false, declined: null };
}

/**
 * Format a clear, kid-safe explanation when a plant does not hand over an
 * item (never a bare warning symbol without guidance).
 */
export function describeForageDecline({ species, label, declined, firstItemName, desc }) {
  const itemLabel = (firstItemName || label || 'this plant').toLowerCase();
  if (species === 'barrel_cactus') {
    if (declined === 'have') {
      return `Careful around the sharp spines! You already have ${itemLabel} in your bag — use or craft with it first, then you can try harvesting again anytime.\n\n${desc}`;
    }
    return `Watch out for the sharp spines on the barrel cactus! Take a slow breath and try harvesting carefully again.\n\n${desc}`;
  }
  if (declined === 'have') {
    return `You already have some ${itemLabel}.\n\n${desc}`;
  }
  if (declined === 'picked') {
    return `You already picked from this one. Let it grow back.\n\n${desc}`;
  }
  return desc;
}
