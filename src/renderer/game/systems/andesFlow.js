/**
 * Mexico & Andes region stations (boards #257 to #263): the landmark zones,
 * the guides and their quests, as dialogs for the Altiplano scene.
 *
 * Same contract as altiplanoFlow.js, which hands over every station and
 * action it does not know: `openAndesStation` returns a dialog or null,
 * `applyAndesAction` returns `{ state, dialog, effects }` or null. Pure, no
 * Phaser. A state change is saved by the scene like any other.
 */

import { getRegion } from '../data/regions.js';
import { getRegionRecord, visitLandmark, canCompleteRegion, REGION_QUESTS_TO_ADVANCE } from './regionSystem.js';
import { GUIDE_BY_ROLE } from '../data/andesNpcs.js';
import { getPhrase } from './languageSystem.js';
import {
  getAndesState, withAndes, answerAltitude, altitudeAnswered, isAndesQuestDone,
  countingTarget, countingSigns, answerCounting,
  testRope, tieRack, ropeStrength, ropeNeed, ropeVariablesTested, recordHusbandry, syncAndesQuests,
} from './andesQuests.js';
import {
  ALTITUDE_QUESTIONS, RANGE_CARD, QUECHUA_NUMBERS, COUNTING_ROUNDS, REPAIR, ANDES_HUSBANDRY_QUEST,
} from '../data/andes.js';
import { getHusbandrySpecies } from '../data/husbandryProgress.js';
import { rideAltiplano } from './altiplanoRoute.js';
import { verifiedRoute } from './altiplanoQuest.js';
import { STORY_BEATS } from '../data/andesNpcs.js';

const STEP = (next = null) => ({ type: 'altiplano', next });
export const CLOSE = { t: 'close' };
export function andesDialog(speaker, text, choices = null, next = null) {
  return { speaker, text, choices, step: STEP(next) };
}

const landmark = (id) => getRegion('andes').landmarks.find((l) => l.id === id) || null;

export function zoneLabel(id) {
  return landmark(id)?.name || id;
}

/** The final-challenge zone opens once the region's quests are done. */
export function isZoneOpen(state, id) {
  if (landmark(id)?.role !== 'final_challenge') return true;
  return canCompleteRegion(state, 'andes');
}

const layLabel = (id) => REPAIR.lays.find((l) => l.id === id)?.label || id;

/** The recorded ride replayed with the crate and cord on the rack. */
function loadedRideLine(state) {
  const ride = verifiedRoute(state);
  if (!ride) return 'A heavier load costs range. Ride the route at the route board to see how much this bike has to spare.';
  const loaded = rideAltiplano(ride.design, ride.plan, ride.hasSleeve, REPAIR.crateKg + REPAIR.ropeKg);
  const pct = (x) => `${Math.round(Math.max(0, x) * 100)}%`;
  return `Your recorded ride ended with ${pct(ride.reserve)} of the pack left. With ${REPAIR.crateKg} kg on the rack it would end with ${pct(loaded.reserve)}.`;
}

function repairDialog(state, rope = { strands: 2, lay: 'side' }, note = '') {
  const speaker = 'Cracked cargo rack';
  if (isAndesQuestDone(state, 'andes_repair')) {
    return andesDialog(speaker, `${note}The rack is tied and the crate sits still. ${loadedRideLine(state)}${beatText('andes_repair')}`, null, CLOSE);
  }
  const { tests } = getAndesState(state).repair;
  const tested = ropeVariablesTested(state);
  const list = tests.map((t) => `  ${t.strands} strand${t.strands > 1 ? 's' : ''}, ${layLabel(t.lay)}: holds ${ropeStrength(t.strands, t.lay)} N`).join('\n') || '  none yet';
  const intro = `The rack bolt snapped on the rough road and the crate slides. There is no spare bolt, but there is wool.\nThe crate and a safety margin need a cord that holds ${ropeNeed()} N (game numbers).`;
  const todo = tested.strands && tested.lay ? 'You changed each thing on its own. Pick a cord that is strong enough and tie the rack.'
    : 'Change ONE thing at a time: first the number of strands, then twisted or not.';
  const setTo = (patch) => ({ t: 'andes_rope', ...rope, ...patch });
  const nextStrands = REPAIR.strands[(REPAIR.strands.indexOf(rope.strands) + 1) % REPAIR.strands.length];
  const otherLay = REPAIR.lays.find((l) => l.id !== rope.lay).id;
  const choices = [
    { label: `Pull test: ${rope.strands} strand${rope.strands > 1 ? 's' : ''}, ${layLabel(rope.lay)}`, action: { t: 'andes_pull', ...rope } },
    { label: `Change strands to ${nextStrands}`, action: setTo({ strands: nextStrands }) },
    { label: `Lay them ${layLabel(otherLay)}`, action: setTo({ lay: otherLay }) },
    ...(tested.strands && tested.lay ? [{ label: 'Tie the rack with this cord', action: { t: 'andes_tie', ...rope } }] : []),
    { label: 'Later', action: CLOSE },
  ];
  return andesDialog(speaker, `${note}${intro}\n\nTests so far:\n${list}\n\n${todo}`, choices);
}

function zoneDialog(state, mark) {
  if (!isZoneOpen(state, mark.id)) {
    const done = getRegionRecord(state, 'andes').quests.length;
    const need = done >= REGION_QUESTS_TO_ADVANCE
      ? "Jamilla's herd job is still waiting."
      : `Finish three jobs first, and one must be Jamilla's herd job: ${done} of ${REGION_QUESTS_TO_ADVANCE} done.`;
    return andesDialog(mark.name, `The path up is for later. ${need}`, null, CLOSE);
  }
  // The visit is written by the action behind the button, so opening stays a read.
  const seen = getRegionRecord(state, 'andes').landmarks.includes(mark.id);
  const choices = [
    ...(seen ? [] : [{ label: 'Write it in my journal', action: { t: 'andes_visit', landmark: mark.id } }]),
    ...(mark.role === 'road_framework' ? [{ label: 'Look at the cracked rack', action: { t: 'andes_rope', strands: 2, lay: 'side' } }] : []),
  ];
  return andesDialog(mark.name, `${mark.about}${seen ? '\n\nIt is already in your journal.' : ''}`,
    choices.length ? [...choices, { label: 'Close', action: CLOSE }] : null, CLOSE);
}

/** Dots in fives, so a child can count them at a glance. */
function dots(n) {
  return Array.from({ length: n }, (_, i) => `●${(i + 1) % 5 === 0 ? '   ' : ' '}`).join('').trim();
}

function countingDialog(state, note = '') {
  const speaker = GUIDE_BY_ROLE.counting_guide.name;
  const target = countingTarget(state);
  if (target === null) {
    const list = QUECHUA_NUMBERS.map((n) => `${n.value} ${n.quechua} (${n.spanish})`).join('\n');
    return andesDialog(speaker, `${note}You counted every tray.\n\n${list}${beatText('andes_counting')}`, null, CLOSE);
  }
  const round = getAndesState(state).counting.round;
  return andesDialog(speaker, `${note}Tray ${round + 1} of ${COUNTING_ROUNDS.length}:\n\n${dots(target)}\n\nWhich sign says how many?`, [
    ...countingSigns(target).map((n) => ({ label: `${n.quechua}  (Spanish: ${n.spanish})`, action: { t: 'andes_number', value: n.value } })),
    { label: 'Later', action: CLOSE },
  ]);
}

export function guideLabel(role) {
  return GUIDE_BY_ROLE[role]?.name || role;
}

function phraseLine(key) {
  const p = getPhrase('andes', key);
  return p ? `"${p.text}" (${p.sound}) means ${p.meaning}.` : '';
}

/** What a guide offers besides talk. Quest boards add their entries here. */
const GUIDE_CHOICES = {
  counting_guide: (state) => [{ label: countingTarget(state) === null ? 'Show me the numbers' : 'Count the trays', action: { t: 'andes_count' } }],
  altitude_guide: () => [{ label: 'Three questions about range', action: { t: 'andes_quiz' } }],
};

/** The siblings' words once a job is finished. */
function beatText(questId) {
  const beat = STORY_BEATS[questId];
  return `\n\nZuzu: ${beat.zuzu}\nJamilla: ${beat.jamilla}`;
}

function quizDialog(state, note = '') {
  if (altitudeAnswered(state)) {
    const done = isAndesQuestDone(state, 'andes_altitude');
    const tail = done ? beatText('andes_altitude') : '\n\nNow prove it on the road: plan the ride at the route board and make it home.';
    return andesDialog('Sumaq', `${note}All three answered.${tail}`, null, CLOSE);
  }
  const i = getAndesState(state).altitude.answered;
  const q = ALTITUDE_QUESTIONS[i];
  return andesDialog('Sumaq', `${note}${RANGE_CARD}\n\nQuestion ${i + 1} of ${ALTITUDE_QUESTIONS.length}: ${q.ask}`, [
    ...q.options.map((label, choice) => ({ label, action: { t: 'andes_answer', index: i, choice } })),
    { label: 'Later', action: CLOSE },
  ]);
}

function guideDialog(state, guide) {
  const text = `${phraseLine(guide.lines.greeting)}\n\n${guide.story}`;
  const choices = [
    ...(GUIDE_CHOICES[guide.role]?.(state) || []),
    { label: 'Say thank you', action: { t: 'andes_say', role: guide.role, line: 'thanks' } },
    { label: 'Ask how to say "help me"', action: { t: 'andes_say', role: guide.role, line: 'help' } },
    { label: 'Goodbye', action: CLOSE },
  ];
  return andesDialog(guide.name, text, choices);
}

/** The post where Jamilla waits with the herd bench (husbandry job, #303). */
function herdDialog(state) {
  const speaker = 'Jamilla';
  if (isAndesQuestDone(state, ANDES_HUSBANDRY_QUEST.id)) {
    const { concept } = getHusbandrySpecies(ANDES_HUSBANDRY_QUEST.speciesId);
    return andesDialog(speaker, `${concept}${beatText(ANDES_HUSBANDRY_QUEST.id)}`, null, CLOSE);
  }
  return andesDialog(speaker, 'The herders are taking the llamas and alpacas up to high grass, and a llama will carry the packs. Help me find out what the climb does to its load. Guess first, then test it at the herd bench.', [
    { label: 'Open the herd bench', action: { t: 'andes_bench' } },
    { label: 'Later', action: CLOSE },
  ]);
}

/** The legend, shown once on the first visit to the region. Null afterwards. */
export function arrivalDialog(state) {
  if (getAndesState(state).legendSeen) return null;
  const guide = GUIDE_BY_ROLE.legend_guide;
  return {
    state: withAndes(state, { legendSeen: true }),
    dialog: andesDialog(guide.name, `${phraseLine(guide.lines.greeting)}\n\n${guide.story}`, null, CLOSE),
  };
}

export function openAndesStation(state, id) {
  if (id === 'herd') return herdDialog(state);
  if (GUIDE_BY_ROLE[id]) return guideDialog(state, GUIDE_BY_ROLE[id]);
  const mark = landmark(id);
  if (mark) return zoneDialog(state, mark);
  return null;
}

export function applyAndesAction(state, action, now) {
  if (action.t === 'andes_bench') {
    return { state, dialog: null, effects: [{ type: 'husbandryBench', speciesId: ANDES_HUSBANDRY_QUEST.speciesId }] };
  }
  if (action.t === 'andes_herd_done') {
    const next = syncAndesQuests(recordHusbandry(state, action, now));
    return { state: next, dialog: herdDialog(next), effects: [{ type: 'sfx', key: 'ui_success' }] };
  }
  if (action.t === 'andes_say') {
    const guide = GUIDE_BY_ROLE[action.role];
    if (!guide) return null;
    return {
      state,
      dialog: andesDialog(guide.name, phraseLine(guide.lines[action.line]), [
        { label: 'Back', action: { t: 'open', station: guide.role } }, { label: 'Goodbye', action: CLOSE },
      ]),
      effects: [],
    };
  }
  if (action.t === 'andes_rope') return { state, dialog: repairDialog(state, { strands: action.strands, lay: action.lay }), effects: [] };
  if (action.t === 'andes_pull') {
    const rope = { strands: action.strands, lay: action.lay };
    const next = testRope(state, rope.strands, rope.lay);
    const note = `The cord gave way at ${ropeStrength(rope.strands, rope.lay)} N.\n\n`;
    return { state: next, dialog: repairDialog(next, rope, note), effects: [{ type: 'sfx', key: 'ui_tap' }] };
  }
  if (action.t === 'andes_tie') {
    const rope = { strands: action.strands, lay: action.lay };
    const res = tieRack(state, rope.strands, rope.lay);
    const note = res.holds ? '' : res.ok ? 'The cord frayed on the bumps. Nothing broke: try a stronger one.\n\n' : 'Pull test that cord first.\n\n';
    return { state: res.state, dialog: repairDialog(res.state, rope, note), effects: [{ type: 'sfx', key: res.holds ? 'ui_success' : 'ui_error' }] };
  }
  if (action.t === 'andes_count') return { state, dialog: countingDialog(state), effects: [] };
  if (action.t === 'andes_number') {
    const said = QUECHUA_NUMBERS[action.value - 1];
    const res = answerCounting(state, action.value);
    const note = res.right ? `Yes: ${said.quechua} is ${said.value}.\n\n` : 'Not that sign. Count the dots again.\n\n';
    return { state: res.state, dialog: countingDialog(res.state, note), effects: [{ type: 'sfx', key: res.right ? 'ui_success' : 'ui_error' }] };
  }
  if (action.t === 'andes_quiz') return { state, dialog: quizDialog(state), effects: [] };
  if (action.t === 'andes_answer') {
    const res = answerAltitude(state, action.index, action.choice);
    const note = res.right ? `Yes. ${ALTITUDE_QUESTIONS[action.index].why}\n\n` : 'Not that one. Read the card again.\n\n';
    return { state: res.state, dialog: quizDialog(res.state, note), effects: [{ type: 'sfx', key: res.right ? 'ui_success' : 'ui_error' }] };
  }
  if (action.t === 'andes_visit') {
    const mark = landmark(action.landmark);
    if (!mark || !isZoneOpen(state, mark.id)) return { state, dialog: null, effects: [] };
    let next = visitLandmark(state, 'andes', mark.id);
    if (next === state) return { state, dialog: null, effects: [] };
    next = { ...next, journal: [...(next.journal || []), `Andes: I visited ${mark.name} (${mark.localName}).`] };
    return {
      state: next,
      dialog: andesDialog(mark.name, `Written down: ${mark.name}.`, null, CLOSE),
      effects: [{ type: 'sfx', key: 'ui_success' }],
    };
  }
  return null;
}
