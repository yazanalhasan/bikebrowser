/**
 * The shape choice: boxy or streamlined. One number (drag); the cargo is drawn
 * as boxes. No guess and no animal here: the spec gives this one to Zuzu alone.
 */
import { readAero, getCarState, chooseShape } from '../carModel.js';
import { AERO_TEXT as T } from '../../data/carText.js';

const chosen = (state) => getCarState(state).shape !== null;

export default {
  id: 'aero',
  title: T.title,
  sliders: { shape: { title: T.sliderTitle, low: T.sliderLow, high: T.sliderHigh, start: 0 } },
  savedValue: (state) => getCarState(state).shape,
  intro: (state) => (chosen(state) ? [] : [T.offer]),
  view({ state, ui }) {
    const { drag, boxes, status } = readAero(ui.values.shape);
    const base = {
      readout: {
        title: T.gaugeTitle,
        value: String(drag),
        status: T.status[status],
        tone: status === 'just_right' ? 'good' : 'bad',
      },
      art: { kind: 'aero', shape: ui.values.shape / 100, boxes },
    };
    if (chosen(state)) return { ...base, speaker: 'Zuzu', text: T.name.text, done: true };
    return { ...base, text: T.hint, sliders: ['shape'], test: T.useButton };
  },
  test({ state, ui }) {
    const { status } = readAero(ui.values.shape);
    if (status === 'too_draggy') return { lines: [T.tooDraggy] };
    if (status === 'no_room') return { lines: [T.noRoom] };
    return { state: chooseShape(state, ui.values.shape), lines: [T.good, T.name, T.wind] };
  },
};
