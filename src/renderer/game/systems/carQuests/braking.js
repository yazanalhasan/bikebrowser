/** Quest 2, the downhill stop. One number: how far the car needs to stop. */
import { questDef } from './flow.js';
import { readBrakes } from '../carModel.js';
import { CAR_QUEST_TEXT, BRAKING_TEXT as T, CAR_UI } from '../../data/carText.js';

export default questDef({
  id: 'braking',
  text: CAR_QUEST_TEXT.braking,
  sliders: { braking: { title: T.sliderTitle, low: T.sliderLow, high: T.sliderHigh, start: 95 } }, // the back locks
  slid(ui) { ui.tried = false; },
  testView: () => ({ text: CAR_UI.testHint, sliders: ['braking'], test: CAR_UI.testButton }),
  test({ ui }) {
    ui.tried = true; // the skid marks and the distance are of this setting
    const { status } = readBrakes(ui.values.braking);
    if (status === 'rear_locks') return { lines: [T.rear] };
    if (status === 'front_locks') return { lines: [T.front] };
    return { lines: [T.good, T.real], pass: ui.values.braking };
  },
  readout({ ui, hidden, phase }) {
    const { stopM, status } = readBrakes(ui.values.braking);
    const shown = !hidden && (ui.tried || phase !== 'test');
    return {
      title: T.gaugeTitle,
      value: shown ? `${stopM} ${T.metres}` : CAR_UI.unknown,
      status: shown ? T.status[status] : '',
      tone: status === 'just_right' ? 'good' : 'bad',
    };
  },
  extra({ ui, phase }) {
    const shown = phase === 'name' || phase === 'done' || (phase === 'test' && ui.tried);
    return { captions: shown ? T.captions : {} };
  },
  art({ ui, hidden, phase }) {
    const shown = !hidden && (ui.tried || phase !== 'test');
    const { status } = readBrakes(ui.values.braking);
    return {
      kind: 'braking',
      dip: shown ? 0.09 : 0,
      skid: shown && status === 'rear_locks' ? 'rear' : shown && status === 'front_locks' ? 'front' : null,
    };
  },
});
