/**
 * Mexico & Andes quest rules (boards #258 to #263). Pure state rules, no
 * Phaser and no dialog text. Everything lives in `state.andes`; a change
 * returns a new state.
 *
 * A quest is done when its own rule says so. `syncAndesQuests` then records it
 * once with regionSystem, which owns unlocking and completion.
 */

import {
  ALTITUDE_QUESTIONS, ANDES_QUESTS, COUNTING_ROUNDS, QUECHUA_NUMBERS, REPAIR,
  NEXT_REGION_MARKER, ANDES_DONE_LINE,
} from '../data/andes.js';
import { completeRegion, completeRegionQuest, getRegionStatus, isRegionExposed } from './regionSystem.js';
import { verifiedRoute } from './altiplanoQuest.js';

export function getAndesState(state) {
  const s = state?.andes;
  return {
    legendSeen: s?.legendSeen === true,
    altitude: { answered: s?.altitude?.answered || 0 },
    counting: { round: s?.counting?.round || 0 },
    repair: {
      tests: Array.isArray(s?.repair?.tests) ? s.repair.tests : [],
      done: s?.repair?.done === true,
    },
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

/** The number on the tray now, or null when every tray is counted. */
export function countingTarget(state) {
  return COUNTING_ROUNDS[getAndesState(state).counting.round] ?? null;
}

/** Three number signs for a tray: the right one among two near neighbours. */
export function countingSigns(value) {
  const near = [value - 1, value + 1, value - 2, value + 2]
    .filter((v) => v >= 1 && v <= QUECHUA_NUMBERS.length).slice(0, 2);
  const signs = [...near];
  signs.splice(value % 3, 0, value);
  return signs.map((v) => QUECHUA_NUMBERS[v - 1]);
}

/** Match the tray. A wrong sign costs nothing. */
export function answerCounting(state, value) {
  if (value !== countingTarget(state)) return { right: false, state };
  const { round } = getAndesState(state).counting;
  return { right: true, state: withAndes(state, { counting: { round: round + 1 } }) };
}

/** Pull (N) a cord of this make holds before it gives way. */
export function ropeStrength(strands, lay) {
  return Math.round(strands * REPAIR.strandN * (lay === 'twisted' ? REPAIR.twistGain : 1));
}

/** Pull (N) the loaded rack asks of the cord, margin included. */
export function ropeNeed() {
  return Math.round(REPAIR.crateKg * 9.81 * REPAIR.margin);
}

const validRope = (strands, lay) => REPAIR.strands.includes(strands) && REPAIR.lays.some((l) => l.id === lay);
const sameRope = (t, strands, lay) => t.strands === strands && t.lay === lay;

export function testRope(state, strands, lay) {
  const cur = getAndesState(state).repair;
  if (!validRope(strands, lay) || cur.tests.some((t) => sameRope(t, strands, lay))) return state;
  return withAndes(state, { repair: { ...cur, tests: [...cur.tests, { strands, lay }] } });
}

/** Has each variable been changed on its own at least once? */
export function ropeVariablesTested(state) {
  const { tests } = getAndesState(state).repair;
  const pair = (same, differs) => tests.some((a) => tests.some((b) => a[same] === b[same] && a[differs] !== b[differs]));
  return { strands: pair('lay', 'strands'), lay: pair('strands', 'lay') };
}

/** Tie the rack with a cord already pull-tested. A weak one frays and can be redone. */
export function tieRack(state, strands, lay) {
  const cur = getAndesState(state).repair;
  const tested = ropeVariablesTested(state);
  if (!tested.strands || !tested.lay || !cur.tests.some((t) => sameRope(t, strands, lay))) return { ok: false, holds: false, state };
  if (ropeStrength(strands, lay) < ropeNeed()) return { ok: true, holds: false, state };
  return { ok: true, holds: true, state: withAndes(state, { repair: { ...cur, done: true } }) };
}

const DONE = {
  andes_repair: (state) => {
    const tested = ropeVariablesTested(state);
    return getAndesState(state).repair.done && tested.strands && tested.lay;
  },
  andes_counting: (state) => countingTarget(state) === null,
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
  if (next !== state && isRegionExposed(next, NEXT_REGION_MARKER.region) && !next.journal.includes(ANDES_DONE_LINE)) {
    next = { ...next, journal: [...next.journal, ANDES_DONE_LINE] };
  }
  // Marks the region complete only when its own rule is met: that needs a
  // husbandry job too (#390, #304), so engineering alone never completes it.
  return completeRegion(next, 'andes');
}

/**
 * The next region as the map shows it, or null before the three jobs are
 * done. There is no scene for it yet, so it is always shown locked.
 */
export function nextRegionMarker(state) {
  if (getRegionStatus(state, NEXT_REGION_MARKER.region).status === 'locked') return null;
  return NEXT_REGION_MARKER;
}
