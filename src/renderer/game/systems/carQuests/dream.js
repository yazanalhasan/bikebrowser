/**
 * Buildable or ideal: a choice, not a slider. The tools on the wall light up,
 * and only the frame that can be made with them is kept.
 */
import { GARAGE_TOOLS, getCarState, chooseFrame } from '../carModel.js';
import { DREAM_TEXT as T, CAR_UI } from '../../data/carText.js';

export default {
  id: 'dream',
  title: T.title,
  sliders: {},
  intro: (state) => (getCarState(state).frame ? [] : [...T.intro]),
  view({ state }) {
    const base = {
      art: { kind: 'frame', built: Boolean(getCarState(state).frame) },
      captions: T.captions,
      checklist: T.tools.map(([id, label]) => ({ label, on: GARAGE_TOOLS.includes(id), yes: T.have, no: T.missing })),
    };
    if (getCarState(state).frame) return { ...base, speaker: 'Zuzu', text: T.feedback.buildable[2].text, done: true };
    return { ...base, speaker: CAR_UI.thinking, text: T.question, choices: T.options };
  },
  choose({ state, id }) {
    // chooseFrame keeps only a frame the garage can build
    const next = chooseFrame(state, id);
    return { state: next, lines: next === state ? [...T.feedback[id], T.again] : T.feedback[id] };
  },
};
