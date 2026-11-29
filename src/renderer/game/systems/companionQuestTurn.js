/**
 * What a companion does when the child talks to her.
 *
 * Jamilla is Zuzu's older sister and gives the Act 1 biology quests
 * (owner decision, 2026-11-29). She is a companion, not a street NPC, so
 * she walks with him, and "talk to the quest giver" has to work wherever
 * she is. This is the decision, kept pure so it can be tested without
 * Phaser; `LocalSceneBase` does what it says.
 *
 * Primitive declarations (arc.md §8.1):
 * - Consults: the save state and the quest tree. Nothing environmental.
 * - Updates: nothing. Returns a description; the caller writes state.
 * - Scales Act 1 -> Act 3: any companion id that gives quests in
 *   `data/quests.js` gets the same turn; nothing here names Jamilla.
 *
 * No scene imports.
 */

import QUESTS from '../data/quests.js';
import { getNextQuestForNPC } from '../data/questBoard.js';

/**
 * @param {object} args
 * @param {string} args.companionId
 * @param {object} args.state save state
 * @param {boolean} [args.justOffered] she offered a quest on the last talk
 *   and the child said "not right now"; say a line this time instead of
 *   asking again straight away
 * @returns {{kind:'line'}|{kind:'step'}|{kind:'resume', questId:string}
 *   |{kind:'offer', questId:string, activeId:string|null}}
 */
export function companionTurn({ companionId, state, justOffered = false }) {
  // Meeting her comes first: one plain hello before anything is asked.
  if (!state?.companions?.[companionId]?.met) return { kind: 'line' };

  const activeId = state?.activeQuest?.id || null;
  if (activeId && QUESTS[activeId]?.giver === companionId) return { kind: 'step' };

  if (!activeId) {
    const parked = Object.keys(state?.pausedQuests || {})
      .find((id) => QUESTS[id]?.giver === companionId);
    if (parked) return { kind: 'resume', questId: parked };
  }

  if (!justOffered) {
    const offer = getNextQuestForNPC(companionId, state, { ignoreActive: true });
    if (offer && offer !== activeId) return { kind: 'offer', questId: offer, activeId };
  }
  return { kind: 'line' };
}
