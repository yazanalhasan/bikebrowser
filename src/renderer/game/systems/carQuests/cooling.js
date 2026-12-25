/** Quest 1, too hot or too cold. Jamilla's camel slider follows in the same scene. */
import { questDef } from './flow.js';
import { readCooling, readCamel } from '../carModel.js';
import { CAR_QUEST_TEXT, COOLING_TEXT as T, CAMEL_TEXT, CAR_UI } from '../../data/carText.js';

const TONE = { too_hot: 'bad', too_cold: 'cold', just_right: 'good', too_many_stops: 'warn', too_thirsty: 'bad' };

export default questDef({
  id: 'cooling',
  text: CAR_QUEST_TEXT.cooling,
  sliders: {
    cooling: { title: T.sliderTitle, low: T.sliderLow, high: T.sliderHigh, start: 10 }, // too hot
    camel: { title: '', low: CAMEL_TEXT.sliderLow, high: CAMEL_TEXT.sliderHigh, start: 85 },
  },
  savedValue: (state, key) => {
    const saved = state?.carBuild?.quests?.cooling?.setting;
    return key === 'cooling' && typeof saved === 'number' ? saved : null;
  },
  testView: () => ({ text: CAR_UI.testHint, sliders: ['cooling'], test: CAR_UI.testButton }),
  test({ ui }) {
    const { status } = readCooling(ui.values.cooling);
    if (status === 'too_hot') return { lines: [T.low] };
    if (status === 'too_cold') return { lines: [T.high] };
    return { lines: [T.good, T.real], pass: ui.values.cooling };
  },
  readout({ ui, hidden }) {
    const { tempC, status } = readCooling(ui.values.cooling);
    return {
      title: T.gaugeTitle,
      value: hidden ? CAR_UI.unknown : `${tempC} ${T.degrees}`,
      status: hidden ? '' : T.status[status],
      tone: hidden ? 'plain' : TONE[status],
      // the bar spans the whole range the slider can reach, 58 to 128
      meter: hidden ? 0 : (tempC - 50) / 80,
    };
  },
  art: ({ ui, hidden }) => ({ kind: 'cooling', steam: !hidden && readCooling(ui.values.cooling).status === 'too_hot' }),
  extra({ ui, phase }) {
    // one task at a time: the camel comes when the engine is finished
    if (phase !== 'done') return {};
    const { reserve, status } = readCamel(ui.values.camel);
    return {
      camel: { reserve: reserve / 100, status: CAMEL_TEXT.status[status], tone: TONE[status] },
      sliders: ['camel'],
    };
  },
});
