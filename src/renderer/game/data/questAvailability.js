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

/**
 * Hidden entirely: not shown anywhere until it ships.
 *
 * one_sided_forest (the Mobius Cave): its enter_cave and navigate_loop
 * steps cannot be finished, and there is no cave in the Mountain to enter
 * or walk round (owner playtest, 2026-11-29).
 */
export const HELD_BACK_QUESTS = new Set(['one_sided_forest']);

/**
 * Shown on the quest board as locked, with this label, and not startable.
 *
 * The biology chain that ends in the stated final goal. Six of its steps
 * wait for lab work no scene offers yet. Owner decision, 2026-11-29: do
 * NOT hide them - show them as "Coming in Act 2" so the goal stays in
 * view and nobody walks into a dead end. The molecular biology bench
 * (a separate PR) wires them; remove a quest from here when its steps
 * can be finished.
 */
export const COMING_LATER_LABEL = 'Coming in Act 2';
export const COMING_LATER_QUESTS = new Set([
  'extract_dna',
  'understand_expression',
  'engineer_bacteria',
  'bio_battery_integration',
]);

/** May this quest be started right now, by any route? */
export function isQuestStartable(questId) {
  return !HELD_BACK_QUESTS.has(questId) && !COMING_LATER_QUESTS.has(questId);
}
