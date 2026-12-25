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

export function openAndesStation(state, id) {
  const mark = landmark(id);
  if (mark) return zoneDialog(state, mark);
  return null;
}

export function applyAndesAction(state, action) {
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
