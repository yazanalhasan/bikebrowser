/**
 * Quest 4, the narrow pass. Two controls, because one car needs two different
 * stiffnesses. Pictures show the jolt and the bent cabin: no numbers.
 */
import { questDef } from './flow.js';
import { readBody, getQuestRecord } from '../carModel.js';
import { CAR_QUEST_TEXT, STIFFNESS_TEXT as T, CAR_UI } from '../../data/carText.js';

const setting = (ui) => ({ crumple: ui.values.crumple, cabin: ui.values.cabin });

function lineFor({ crumple, cabin }) {
  const { status } = readBody({ crumple, cabin });
  // is the cabin itself weak, whatever the front does?
  const weak = readBody({ crumple: 40, cabin }).status === 'cabin_too_soft';
  if (status === 'crumple_too_hard') return weak ? T.backward : T.allStiff;
  if (status === 'crumple_too_soft') return weak ? T.allSoft : T.tooSoftFront;
  if (status === 'cabin_too_soft') return T.allSoft;
  if (status === 'too_heavy') return T.tooHeavy;
  return T.good;
}

export default questDef({
  id: 'stiffness',
  text: CAR_QUEST_TEXT.stiffness,
  sliders: { crumple: { ...T.front, start: 95 }, cabin: { ...T.cabin, start: 15 } }, // backwards
  savedValue: (state, key) => getQuestRecord(state, 'stiffness').setting?.[key] ?? null,
  slid(ui) { ui.crashed = false; },
  testView: () => ({ text: T.hint, sliders: ['crumple', 'cabin'], test: T.crashButton }),
  test({ ui }) {
    ui.crashed = true;
    const value = setting(ui);
    return { lines: [lineFor(value)], pass: readBody(value).ok ? value : undefined };
  },
  readout({ hidden }) {
    return { title: hidden ? '' : T.readTitle, value: hidden ? CAR_UI.unknown : '', status: '', tone: 'plain' };
  },
  extra({ ui, phase }) {
    const shown = phase === 'name' || phase === 'done' || (phase === 'test' && ui.crashed);
    return { captions: shown ? T.captions : {} };
  },
  art({ ui, hidden, phase }) {
    const { absorbed, intrusionCm } = readBody(setting(ui));
    const shown = !hidden && (ui.crashed || phase !== 'test');
    return {
      kind: 'crash',
      // how much of the front folds up: a soft front gives more
      squash: shown ? 1 - ui.values.crumple / 100 : null,
      jolt: shown ? 1 - absorbed / 90 : null,
      bend: shown ? Math.min(1, intrusionCm / 25) : null,
    };
  },
});
