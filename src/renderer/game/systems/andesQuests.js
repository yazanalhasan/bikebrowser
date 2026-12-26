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
  NEXT_REGION_MARKER, ANDES_DONE_LINE, ANDES_HUSBANDRY_QUEST, ANDES_MASTERED_LINE,
} from '../data/andes.js';
import { completeRegion, completeRegionQuest, getRegionRecord, getRegionStatus } from './regionSystem.js';
import { verifiedRoute } from './altiplanoQuest.js';
import { getHusbandrySpecies } from '../data/husbandryProgress.js';
import { conceptIdFor } from './husbandry/selectionSim.js';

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

/** The husbandry save slice (#301). Missing on old saves, so it reads as empty. */
export function getHusbandryState(state) {
  const h = state?.husbandry;
  return { done: h?.done || {}, predicted: h?.predicted || {}, designLife: h?.designLife || {} };
}

/** Keep the bench result. Only the right concept counts, and the first finish is the one remembered. */
export function recordHusbandry(state, { speciesId, conceptId, predictedCorrect } = {}, now = Date.now()) {
  const record = getHusbandrySpecies(speciesId);
  const h = getHusbandryState(state);
  if (!record || conceptId !== conceptIdFor(record) || h.done[speciesId]) return state;
  return {
    ...state,
    husbandry: {
      ...h,
      done: { ...h.done, [speciesId]: { conceptId, at: now } },
      predicted: { ...h.predicted, [speciesId]: predictedCorrect === true },
    },
  };
}

const DONE = {
  [ANDES_HUSBANDRY_QUEST.id]: (state) => Boolean(getHusbandryState(state).done[ANDES_HUSBANDRY_QUEST.speciesId]),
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
  const jobs = [
    ...ANDES_QUESTS.map((q) => ({ ...q, arm: 'engineering' })),
    { ...ANDES_HUSBANDRY_QUEST, arm: 'husbandry' },
  ];
  for (const quest of jobs) {
    if (!isAndesQuestDone(next, quest.id)) continue;
    const recorded = completeRegionQuest(next, 'andes', quest.id, quest.arm);
    if (recorded === next) continue;
    next = { ...recorded, journal: [...(recorded.journal || []), quest.journal] };
  }
  // Three engineering jobs finish the region. Llama husbandry is optional (#296).
  next = completeRegion(next, 'andes');
  const note = (line) => {
    if (!(next.journal || []).includes(line)) next = { ...next, journal: [...(next.journal || []), line] };
  };
  if (getRegionRecord(next, 'andes').completed) {
    note(ANDES_DONE_LINE);
    const done = next.completedQuests || [];
    if (!done.includes('andes_biology')) {
      next = { ...next, completedQuests: [...done, 'andes_biology'] };
    }
  }
  if (jobs.every((q) => getRegionRecord(next, 'andes').quests.some((r) => r.id === q.id))) note(ANDES_MASTERED_LINE);
  return next;
}

/**
 * The next region as the map shows it, or null before three jobs are done.
 * There is no scene for it yet, so it is always shown locked.
 */
export function nextRegionMarker(state) {
  if (getRegionStatus(state, NEXT_REGION_MARKER.region).status === 'locked') return null;
  if (getRegionRecord(state, 'andes').completed) return NEXT_REGION_MARKER;
  return { ...NEXT_REGION_MARKER, hint: NEXT_REGION_MARKER.hint };
}
