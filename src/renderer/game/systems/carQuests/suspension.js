/**
 * Quest 3, the bumpy road. No numbers: a cup that shakes on the rippled road,
 * then tires that must stay down in the bend. One picture at a time.
 */
import { questDef } from './flow.js';
import { readSuspension } from '../carModel.js';
import { CAR_QUEST_TEXT, SUSPENSION_TEXT as T, CAR_UI } from '../../data/carText.js';

const road = (ui) => ui.road || 'bumps';
/** While Zuzu talks about a drive, keep showing that drive, not the next one. */
const shown = (ui, line, phase) => {
  if (line && ui.drove) return ui.drove;
  return phase === 'test' ? road(ui) : 'both';
};

export default questDef({
  id: 'suspension',
  text: CAR_QUEST_TEXT.suspension,
  sliders: { suspension: { title: T.sliderTitle, low: T.sliderLow, high: T.sliderHigh, start: 5 } },
  testView: ({ ui }) => ({ text: T[road(ui)].hint, sliders: ['suspension'], test: CAR_UI.testButton }),
  test({ ui }) {
    const value = ui.values.suspension;
    const { status } = readSuspension(value);
    // too stiff shows on the bumps, and sends the car back there from the bend
    if (status === 'shaky') {
      ui.road = 'bumps';
      ui.drove = 'both'; // the shaking cup and the hopping tire
      return { lines: [T.stiff] };
    }
    ui.drove = road(ui);
    if (road(ui) === 'bumps') {
      ui.road = 'bend';
      return { lines: [status === 'slides' ? T.soft : T.good] };
    }
    if (status === 'slides') return { lines: [T.softTurn] };
    return { lines: [T.good], pass: value };
  },
  readout({ ui, hidden, line, phase }) {
    const where = shown(ui, line, phase) === 'bumps' ? 'bumps' : 'bend';
    return { title: hidden ? '' : T[where].title, value: hidden ? CAR_UI.unknown : '', status: '', tone: 'plain' };
  },
  art({ ui, hidden, line, phase }) {
    const { comfort, grip } = readSuspension(ui.values.suspension);
    const where = shown(ui, line, phase);
    return {
      kind: 'suspension',
      shake: hidden || where === 'bend' ? 0 : 1 - comfort / 100,
      cup: hidden || where === 'bend' ? null : 1 - comfort / 100,
      tire: hidden || where === 'bumps' ? null : 1 - grip / 100,
    };
  },
});
