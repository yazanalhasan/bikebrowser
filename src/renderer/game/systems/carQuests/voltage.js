/**
 * Quest 5, electric heart. Try both packs at the same charging power (one
 * number: wire heat), see what the bigger one costs, then pick a pack for the
 * trip on the card. Both packs can be right.
 */
import { questDef } from './flow.js';
import { VOLTAGE_PACKS, readVoltage, testCar, getQuestRecord } from '../carModel.js';
import { CAR_QUEST_TEXT, VOLTAGE_TEXT as T, CAR_UI } from '../../data/carText.js';

/** Wire heat as a game number: 100 for the 400 pack. */
const heat = (volts) => readVoltage(volts).heatKw * 25;

const packs = () => VOLTAGE_PACKS.map((v) => ({ id: String(v), label: T.pack[v] }));
const step = (ui) => ui.step || 'packs';

export default questDef({
  id: 'voltage',
  text: CAR_QUEST_TEXT.voltage,
  sliders: {},
  testView({ ui }) {
    if (step(ui) === 'goal') {
      return { speaker: CAR_UI.thinking, text: T.goalHint, choices: Object.entries(T.goals).map(([id, label]) => ({ id, label })) };
    }
    if (step(ui) === 'pick') return { speaker: CAR_UI.thinking, text: T.choose, choices: packs() };
    return { text: T.packHint, choices: packs() };
  },
  choose({ state, ui, id }) {
    if (step(ui) === 'goal') {
      ui.goal = id;
      ui.step = 'pick';
      return { lines: [T.goalLine[id]] };
    }
    const volts = Number(id);
    ui.volts = volts;
    if (step(ui) === 'pick') return { state: testCar(state, 'voltage', volts), lines: [T.fit[ui.goal][volts]] };

    ui.tried = new Set(ui.tried).add(volts);
    const lines = [T.tried[volts]];
    if (ui.tried.size === VOLTAGE_PACKS.length) {
      ui.step = 'goal';
      lines.push({ ...T.cost, price: true }, { ...T.cells, cells: true }, T.sameFlow);
    }
    return { lines };
  },
  readout({ state, ui, line, hidden }) {
    const volts = ui.volts || getQuestRecord(state, 'voltage').setting;
    if (line?.price) {
      return { title: T.priceTitle, value: String(readVoltage(800).price), status: '', tone: 'plain' };
    }
    return {
      title: T.heatTitle,
      value: !hidden && volts ? String(heat(volts)) : CAR_UI.unknown,
      status: !hidden && volts ? T.pack[volts] : '',
      tone: volts === 800 ? 'good' : 'bad',
      meter: !hidden && volts ? heat(volts) / 100 : 0,
    };
  },
  art({ state, ui, line, hidden }) {
    const volts = line?.cells ? 800 : ui.volts || getQuestRecord(state, 'voltage').setting;
    return { kind: 'battery', cells: (volts || 400) / 100, heat: !hidden && volts ? heat(volts) / 100 : null };
  },
  extra: () => ({ captions: T.captions }),
});
