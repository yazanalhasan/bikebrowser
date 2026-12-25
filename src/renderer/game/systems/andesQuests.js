/**
 * Mexico & Andes quest rules (boards #258 to #263). Pure state rules, no
 * Phaser and no dialog text. Everything lives in `state.andes`; a change
 * returns a new state.
 *
 * A quest is done when its own rule says so. `syncAndesQuests` then records it
 * once with regionSystem, which owns unlocking and completion.
 */

import { ALTITUDE_QUESTIONS, ANDES_QUESTS } from '../data/andes.js';
import { completeRegion, completeRegionQuest } from './regionSystem.js';
import { verifiedRoute } from './altiplanoQuest.js';

export function getAndesState(state) {
  const s = state?.andes;
  return {
    legendSeen: s?.legendSeen === true,
    altitude: { answered: s?.altitude?.answered || 0 },
  };
}

export function withAndes(state, patch) {
  return { ...state, andes: { ...(state?.andes || {}), ...patch } };
}

/** Answer question `index`. Only the next open question counts; a wrong answer costs nothing. */
export function answerAltitude(state, index, choice) {
  const { answered } = getAndesState(state).altitude;
  const q = ALTITUDE_QUESTIONS[index];
  if (!q || index !== answered || q.answer !== choice) return { right: false, state };
  return { right: true, state: withAndes(state, { altitude: { answered: answered + 1 } }) };
}

export function altitudeAnswered(state) {
  return getAndesState(state).altitude.answered >= ALTITUDE_QUESTIONS.length;
}

const DONE = {
  // A quiz never stands in for the run: the proven ride is half the job.
  andes_altitude: (state) => altitudeAnswered(state) && verifiedRoute(state) !== null,
};

export function isAndesQuestDone(state, id) {
  return DONE[id]?.(state) === true;
}

/** Record newly finished quests (and the region, if its rule is met). Safe to call any time. */
export function syncAndesQuests(state) {
  let next = state;
  for (const quest of ANDES_QUESTS) {
    if (!isAndesQuestDone(next, quest.id)) continue;
    const recorded = completeRegionQuest(next, 'andes', quest.id, 'engineering');
    if (recorded === next) continue;
    next = { ...recorded, journal: [...(recorded.journal || []), quest.journal] };
  }
  return completeRegion(next, 'andes');
}
