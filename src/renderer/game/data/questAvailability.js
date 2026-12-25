/**
 * Quests that are written but cannot be played yet.
 *
 * A quest step that waits for an observation nothing in the game records
 * can never be finished. Until the thing it needs is built, such a quest
 * must not be startable by any route: the board, its giver, an "unlocked!"
 * toast, or a discovery. This file is the one list; `data/questBoard.js`
 * and `systems/questSystem.js` both read it, and
 * tests/quest-observations-have-writers.test.mjs fails if a startable
 * quest has a step nothing can finish.
 *
 * (The observation names are deliberately not spelled out in this file:
 * scripts/audit-quest-observations.mjs is a text search and would take a
 * comment for a writer.)
 */

import { evaluateAct1 } from '../systems/act1Progress.js';

/**
 * Hidden entirely: not shown anywhere until it ships.
 *
 * one_sided_forest (the Mobius Cave): its enter_cave and navigate_loop
 * steps cannot be finished, and there is no cave in the Mountain to enter
 * or walk round (owner playtest, 2026-11-29).
 */
export const HELD_BACK_QUESTS = new Set(['one_sided_forest']);

/**
 * Shown on the quest board as locked, with this label, and not startable
 * DURING ACT 1.
 *
 * The biology chain that ends in the stated final goal. Owner decision,
 * 2026-11-29: do NOT hide them - show them as "Coming in Act 2" so the
 * goal stays in view and nobody walks into a dead end.
 *
 * Owner approval, 2026-12-24 (t26u): unlock these four quests in Act 2.
 * Once Act 1 is complete (Act 2 reached) they follow the normal board
 * rules (prerequisites, giver, "unlocked!" toast). Their lab steps are
 * written by systems/biology/act2BiologyLab.js. Act 1 behavior, the Act 1
 * board, and existing Act 1 saves are unchanged: the list itself stays.
 */
export const COMING_LATER_LABEL = 'Coming in Act 2';
export const COMING_LATER_QUESTS = new Set([
  'extract_dna',
  'understand_expression',
  'engineer_bacteria',
  'bio_battery_integration',
]);

/**
 * Board prerequisites of the Act 2 biology chain (mirrors QUEST_TREE in
 * data/questBoard.js; a test keeps the two in step). Enforced by
 * startQuest only once Act 2 is reached, so a later link can never be
 * started before the one before it is done.
 */
export const ACT2_BIOLOGY_PREREQUISITES = Object.freeze({
  extract_dna: Object.freeze(['food_chain_tracker']),
  understand_expression: Object.freeze(['extract_dna']),
  engineer_bacteria: Object.freeze(['understand_expression']),
  bio_battery_integration: Object.freeze(['engineer_bacteria']),
});

/**
 * Has the player reached Act 2? Act 2 begins when Act 1 is complete
 * (the Wider Earth gate opens on the same condition).
 */
export function isAct2BiologyUnlocked(state) {
  if (!state || typeof state !== 'object') return false;
  try {
    return evaluateAct1(state).complete === true;
  } catch {
    return false;
  }
}

/** Is this one of the four Act 2 biology quests, unlocked, with its prerequisites done? */
export function areAct2BiologyPrerequisitesMet(questId, state) {
  // Own keys only: prototype names ('constructor', 'toString', '__proto__')
  // are not quests and must not be looked up as prerequisite lists.
  if (typeof questId !== 'string' || !Object.hasOwn(ACT2_BIOLOGY_PREREQUISITES, questId)) return true;
  const need = ACT2_BIOLOGY_PREREQUISITES[questId];
  if (!Array.isArray(need)) return true;
  const done = new Set(state?.completedQuests || []);
  return need.every((id) => done.has(id));
}

/**
 * May this quest be started right now, by any route?
 *
 * Without `state` the answer is the Act 1 answer (the biology chain is
 * locked), which keeps every existing no-state caller and test unchanged.
 */
export function isQuestStartable(questId, state) {
  if (HELD_BACK_QUESTS.has(questId)) return false;
  if (COMING_LATER_QUESTS.has(questId)) return isAct2BiologyUnlocked(state);
  return true;
}

/** Is this coming-later quest still shown as locked "Coming in Act 2" for this state? */
export function isComingLaterLocked(questId, state) {
  return COMING_LATER_QUESTS.has(questId) && !isAct2BiologyUnlocked(state);
}
