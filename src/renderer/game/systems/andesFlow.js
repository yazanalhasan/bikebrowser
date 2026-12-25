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
import { getRegionRecord, visitLandmark, REGION_QUESTS_TO_ADVANCE } from './regionSystem.js';
import { GUIDE_BY_ROLE } from '../data/andesNpcs.js';
import { getPhrase } from './languageSystem.js';
import {
  getAndesState, withAndes, answerAltitude, altitudeAnswered, isAndesQuestDone,
  countingTarget, countingSigns, answerCounting,
} from './andesQuests.js';
import { ALTITUDE_QUESTIONS, RANGE_CARD, QUECHUA_NUMBERS, COUNTING_ROUNDS } from '../data/andes.js';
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
  return getRegionRecord(state, 'andes').quests.length >= REGION_QUESTS_TO_ADVANCE;
}

function zoneDialog(state, mark) {
  if (!isZoneOpen(state, mark.id)) {
    const done = getRegionRecord(state, 'andes').quests.length;
    return andesDialog(mark.name, `The path up is for later. Finish the three jobs of the guides first: ${done} of ${REGION_QUESTS_TO_ADVANCE} done.`, null, CLOSE);
  }
  // The visit is written by the action behind the button, so opening stays a read.
  const seen = getRegionRecord(state, 'andes').landmarks.includes(mark.id);
  return andesDialog(mark.name, `${mark.about}${seen ? '\n\nIt is already in your journal.' : ''}`,
    seen ? null : [{ label: 'Write it in my journal', action: { t: 'andes_visit', landmark: mark.id } }], CLOSE);
}

/** Dots in fives, so a child can count them at a glance. */
function dots(n) {
  return Array.from({ length: n }, (_, i) => `●${(i + 1) % 5 === 0 ? '  ' : ' '}`).join('').trim();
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
  if (GUIDE_BY_ROLE[id]) return guideDialog(state, GUIDE_BY_ROLE[id]);
  const mark = landmark(id);
  if (mark) return zoneDialog(state, mark);
  return null;
}

export function applyAndesAction(state, action) {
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
