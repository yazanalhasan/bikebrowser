/**
 * CarCoolingScene — car Quest 1, the overheating engine (board #474).
 *
 * Predict, test with a slider and a temperature gauge, then name the idea.
 * Jamilla's camel slider sits in the same scene. Rules live in
 * systems/carModel.js, words in data/carText.js, positions in
 * public/layouts/car-cooling.layout.json. Art is drawn placeholders.
 *
 * Preview only: not in SCENE_LIST and not reachable from the game yet (see
 * pages/CarCoolingPreviewPage.jsx). No speech.
 *
 * Input: mouse / touch (tap or drag), keyboard (up/down move the focus ring,
 * left/right move a slider, Enter or Space presses).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { saveGame } from '../systems/saveSystem.js';
import {
  PREDICTION_ANSWERS, getQuestRecord, readCooling, readCamel, predictCar, testCar, nameCar,
} from '../systems/carModel.js';
import { CAR_QUEST_TEXT, COOLING_SCENE_TEXT as T, CAMEL_TEXT } from '../data/carText.js';

export const CAR_COOLING_SCENE_KEY = 'CarCoolingScene';
const LAYOUT_KEY = 'carCoolingLayout';
const LAYOUT_PATH = 'layouts/car-cooling.layout.json';
const QUEST = CAR_QUEST_TEXT.cooling;
const START_COOLING = 10; // the engine starts out too hot
const START_CAMEL = 85;
const KEY_STEP = 4;

const C = Object.freeze({
  back: 0x120c08, panel: 0x2b1d14, edge: 0x5b3a22, inset: 0x38261a, chip: 0x4a3322, chipEdge: 0x7a5636,
  amber: 0xf2a93b, focus: 0xfff1b8, track: 0x241811, hot: 0xe0624a, cold: 0x5aa6e0, good: 0x7bbf5a,
  sand: 0xc9a46a, car: 0xb5523b, glass: 0x9ec7d8, tyre: 0x1c1712,
  cream: '#f1e3c4', dim: '#c4ad86', dark: '#2b1a0a', warn: '#f7c561', gold: '#ffd27a',
});
const STATUS_COLOR = Object.freeze({
  too_hot: C.hot, too_cold: C.cold, too_many_stops: C.amber, too_thirsty: C.hot, just_right: C.good,
});

export default class CarCoolingScene extends Phaser.Scene {
  constructor() {
    super({ key: CAR_COOLING_SCENE_KEY });
  }

  preload() {
    this.load.json(LAYOUT_KEY, LAYOUT_PATH);
  }

  create() {
    const cam = this.cameras.main;
    this._design = loadResponsiveLayout(this, LAYOUT_KEY);
    this.layout = this._design.objects;
    if (Math.min(cam.width, cam.height) < 500) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom);
    }
    cam.setBackgroundColor(C.back);
    applyOverlayCameraFit(this, this._design);

    const record = getQuestRecord(this._gs(), 'cooling');
    this._cooling = this._cooling ?? record.setting ?? START_COOLING;
    this._camel = this._camel ?? START_CAMEL;
    this._message = '';
    this._drag = null;
    this._focus = 0;
    this._keys = false; // the focus ring is for keyboard players only
    this._seenKeys = new WeakSet();
    this._build();
    this._refresh();

    this.input.on('pointermove', (p) => { if (this._drag && p.isDown) this._slideTo(this._drag, p); });
    this.input.on('pointerup', () => { this._drag = null; });
    this.input.keyboard?.on('keydown', this._onKey, this);
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => {
      this.input.keyboard?.off('keydown', this._onKey, this);
      this.input.off('pointermove');
      this.input.off('pointerup');
      this.scale.off('resize', this._refit, this);
    });
  }

  _refit() {
    const cam = this.cameras.main;
    if ((cam.height > cam.width) !== Boolean(this._design.portrait)) this.scene.restart();
    else applyOverlayCameraFit(this, this._design);
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _commit(next) {
    if (next === this._gs()) return;
    this.registry.set('gameState', next);
    saveGame(next);
  }

  _phase() {
    const r = getQuestRecord(this._gs(), 'cooling');
    if (!r.prediction) return 'predict';
    if (r.setting === null) return 'test';
    return r.named ? 'done' : 'name';
  }

  // ── building (once; _refresh only changes what is shown) ───────────────────

  _label(name, text, style = {}) {
    const r = this.layout[name];
    const t = this.add.text(r.x, r.y, text, {
      fontFamily: 'sans-serif', fontSize: '14px', color: C.cream, wordWrap: { width: r.w }, ...style,
    }).setDepth(2);
    t.setData('box', r);
    t.setData('size', parseInt(t.style.fontSize, 10));
    return t;
  }

  /** Set a label, shrinking a long line until it stays inside its box. */
  _say(label, text) {
    const box = label.getData('box');
    let size = label.getData('size');
    label.setFontSize(size).setText(text);
    while (label.height > box.h && size > 11) { size -= 1; label.setFontSize(size); }
  }

  _rect(r, fill, edge) {
    return this.add.rectangle(r.x, r.y, r.w, r.h, fill).setOrigin(0).setStrokeStyle(2, edge);
  }

  _button(name, onClick) {
    const r = this.layout[name];
    const bg = this._rect(r, C.chip, C.chipEdge).setInteractive({ useHandCursor: true });
    const text = this.add.text(r.x + r.w / 2, r.y + r.h / 2, '', {
      fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: C.cream,
      align: 'center', wordWrap: { width: r.w - 12 },
    }).setOrigin(0.5).setDepth(2);
    const button = { name, r, bg, text, onClick };
    bg.on('pointerdown', () => { if (bg.visible) button.onClick(); });
    return button;
  }

  _show(button, visible, label, onClick) {
    button.bg.setVisible(visible);
    button.text.setVisible(visible);
    if (!visible) return;
    button.text.setText(label);
    button.onClick = onClick;
  }

  _slider(name, id) {
    const r = this.layout[name];
    const g = this.add.graphics().setDepth(1);
    const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
    const slider = { id, name, r, g, zone };
    zone.on('pointerdown', (p) => {
      if (!this._sliderOpen(id)) return;
      this._drag = slider;
      this._slideTo(slider, p);
    });
    return slider;
  }

  _build() {
    const L = this.layout;
    this._rect(L.panel, C.panel, C.edge);
    this._rect(L.gauge, C.inset, C.edge);
    this._rect(L.camelPanel, C.inset, C.edge);
    this._label('title', QUEST.title, { fontSize: '22px', fontStyle: 'bold', color: C.gold });
    this._label('note', T.note, { fontSize: '12px', color: C.dim });
    this._say(this._label('problem', ''), QUEST.problem);
    this._label('gaugeTitle', T.gaugeTitle, { fontSize: '13px', color: C.dim });
    this._value = this._label('gaugeValue', '', { fontSize: '34px', fontStyle: 'bold' });
    this._status = this._label('gaugeStatus', '', { fontSize: '14px', fontStyle: 'bold' });
    this._prompt = this._label('prompt', '', { fontSize: '15px', fontStyle: 'bold', color: C.warn });
    this._label('sliderTitle', T.sliderTitle, { fontSize: '13px', fontStyle: 'bold' });
    this._label('sliderLow', T.sliderLow, { fontSize: '13px', color: C.dim });
    this._label('sliderHigh', T.sliderHigh, { fontSize: '13px', color: C.dim, align: 'right', fixedWidth: L.sliderHigh.w });
    this._say(this._label('camelLine', ''), CAMEL_TEXT.line);
    this._label('camelTitle', CAMEL_TEXT.reserveTitle, { fontSize: '13px', color: C.dim });
    this._label('camelLow', CAMEL_TEXT.sliderLow, { fontSize: '13px', color: C.dim });
    this._label('camelHigh', CAMEL_TEXT.sliderHigh, { fontSize: '13px', color: C.dim, align: 'right', fixedWidth: L.camelHigh.w });
    this._camelStatus = this._label('camelStatus', '', { fontStyle: 'bold' });
    this._say(this._label('camelFact', '', { fontSize: '12px', color: C.dim }), CAMEL_TEXT.fact);

    this._art = this.add.graphics().setDepth(1);
    this._bars = this.add.graphics().setDepth(1);
    this._ring = this.add.graphics().setDepth(3);
    this._choiceA = this._button('choiceA', () => {});
    this._choiceB = this._button('choiceB', () => {});
    this._test = this._button('testButton', () => {});
    this._sliders = { cooling: this._slider('slider', 'cooling'), camel: this._slider('camelSlider', 'camel') };
  }

  // ── actions ────────────────────────────────────────────────────────────────

  _sliderOpen(id) { return id === 'camel' || this._phase() !== 'predict'; }

  _slideTo(slider, pointer) {
    const { r } = slider;
    const inset = r.h / 2;
    this._setSlider(slider.id, Math.round(Phaser.Math.Clamp((pointer.worldX - r.x - inset) / (r.w - 2 * inset), 0, 1) * 100));
  }

  _setSlider(id, value) {
    const v = Phaser.Math.Clamp(value, 0, 100);
    if (id === 'camel') this._camel = v;
    else { this._cooling = v; this._message = ''; }
    this._refresh();
  }

  _predict(choice) {
    this._commit(predictCar(this._gs(), 'cooling', choice));
    this._message = '';
    this._refresh();
  }

  _runTest() {
    const reading = readCooling(this._cooling);
    this._commit(testCar(this._gs(), 'cooling', this._cooling));
    this._message = reading.ok ? T.testPass : T.testFail[reading.status];
    this._refresh();
  }

  _name(choice) {
    this._commit(nameCar(this._gs(), 'cooling', choice));
    this._message = choice === 'right' ? '' : T.wrongName;
    this._refresh();
  }

  _onKey(event) {
    // Phaser re-delivers the keys queued in one frame each time another arrives
    if (this._seenKeys.has(event)) return;
    this._seenKeys.add(event);
    if (!this._keys) { this._keys = true; this._drawFocus(); }
    const items = this._focusables();
    const item = items[this._focus % items.length];
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this._focus = (this._focus + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      this._refresh();
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && item.id) {
      this._setSlider(item.id, (item.id === 'camel' ? this._camel : this._cooling) + (event.key === 'ArrowLeft' ? -KEY_STEP : KEY_STEP));
    } else if ((event.key === 'Enter' || event.key === ' ') && item.onClick) {
      item.onClick();
    }
  }

  _focusables() {
    return [this._choiceA, this._choiceB, this._sliders.cooling, this._test, this._sliders.camel]
      .filter((i) => (i.bg ? i.bg.visible : this._sliderOpen(i.id)));
  }

  // ── drawing ────────────────────────────────────────────────────────────────

  _refresh() {
    const phase = this._phase();
    const record = getQuestRecord(this._gs(), 'cooling');
    const hidden = phase === 'predict';
    const cooling = readCooling(this._cooling);
    const camel = readCamel(this._camel);

    this._value.setText(hidden ? T.gaugeUnknown : `${cooling.tempC} ${T.degrees}`);
    this._say(this._status, hidden ? '' : T.status[cooling.status]);
    this._say(this._camelStatus, CAMEL_TEXT.status[camel.status]);

    const options = hidden ? QUEST.predict.options : phase === 'name' ? QUEST.name.options : null;
    [this._choiceA, this._choiceB].forEach((button, i) => {
      const opt = options?.[i];
      this._show(button, Boolean(opt), opt?.label, () => (hidden ? this._predict(opt.id) : this._name(opt.id)));
    });
    this._show(this._test, phase === 'test', T.testButton, () => this._runTest());

    let prompt = `${QUEST.predict.question}\n${T.predictFirst}`;
    if (phase === 'test') prompt = this._message || T.testHint;
    if (phase === 'name') prompt = `${this._message || T.testPass} ${QUEST.name.question}`;
    if (phase === 'done') {
      const guessed = record.prediction === PREDICTION_ANSWERS.cooling ? T.guessRight : T.guessWrong;
      prompt = `${T.done} ${guessed}\n${QUEST.name.options.find((o) => o.id === 'right').label}`;
    }
    this._say(this._prompt, prompt);

    this._drawBars(hidden, cooling, camel);
    this._drawArt(hidden, cooling);
    this._drawSlider(this._sliders.cooling, this._cooling);
    this._drawSlider(this._sliders.camel, this._camel);
    this._drawFocus();
  }

  _drawBars(hidden, cooling, camel) {
    const g = this._bars.clear();
    const bar = (r, fraction, color) => {
      g.fillStyle(C.track, 1).fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle(color, 1).fillRect(r.x, r.y, r.w * Phaser.Math.Clamp(fraction, 0, 1), r.h);
    };
    // the engine bar spans the whole range the slider can reach, 58 to 128
    bar(this.layout.gaugeBar, hidden ? 0 : (cooling.tempC - 50) / 80, STATUS_COLOR[cooling.status]);
    bar(this.layout.camelBar, camel.reserve / 100, STATUS_COLOR[camel.status]);
  }

  /** Placeholder car and camel, drawn inside their layout boxes. */
  _drawArt(hidden, cooling) {
    const g = this._art.clear();
    const car = this.layout.car;
    const px = (fx) => car.x + car.w * fx;
    const py = (fy) => car.y + car.h * fy;
    g.fillStyle(C.sand, 1).fillRect(car.x, py(0.86), car.w, car.h * 0.1);
    g.fillStyle(C.car, 1).fillRect(px(0.08), py(0.5), car.w * 0.84, car.h * 0.25);
    g.fillRect(px(0.26), py(0.28), car.w * 0.4, car.h * 0.24);
    g.fillStyle(C.glass, 1).fillRect(px(0.3), py(0.33), car.w * 0.14, car.h * 0.16);
    g.fillRect(px(0.48), py(0.33), car.w * 0.14, car.h * 0.16);
    g.fillStyle(C.tyre, 1).fillCircle(px(0.26), py(0.75), car.h * 0.12);
    g.fillCircle(px(0.74), py(0.75), car.h * 0.12);
    if (!hidden && cooling.status === 'too_hot') {
      g.fillStyle(0xffffff, 0.6);
      [[0.82, 0.38, 0.07], [0.87, 0.24, 0.09], [0.92, 0.1, 0.07]].forEach(([fx, fy, fr]) => g.fillCircle(px(fx), py(fy), car.h * fr));
    }

    const c = this.layout.camel;
    const cx = (fx) => c.x + c.w * fx;
    const cy = (fy) => c.y + c.h * fy;
    g.fillStyle(C.sand, 1);
    g.fillEllipse(cx(0.45), cy(0.5), c.w * 0.6, c.h * 0.36);
    g.fillEllipse(cx(0.42), cy(0.32), c.w * 0.26, c.h * 0.34);
    g.fillRect(cx(0.68), cy(0.2), c.w * 0.08, c.h * 0.34);
    g.fillEllipse(cx(0.79), cy(0.2), c.w * 0.22, c.h * 0.16);
    [0.22, 0.34, 0.56, 0.66].forEach((fx) => g.fillRect(cx(fx), cy(0.6), c.w * 0.05, c.h * 0.36));
  }

  _drawSlider(slider, value) {
    const { r, g, id } = slider;
    const open = this._sliderOpen(id);
    const inset = r.h / 2;
    const y = r.y + r.h / 2;
    g.clear();
    g.fillStyle(C.track, 1).fillRect(r.x, y - 5, r.w, 10);
    g.fillStyle(open ? C.amber : C.chipEdge, 1).fillCircle(r.x + inset + (r.w - 2 * inset) * (value / 100), y, r.h * 0.36);
  }

  _drawFocus() {
    const items = this._focusables();
    const r = items[this._focus % items.length]?.r;
    this._ring.clear();
    if (r && this._keys) this._ring.lineStyle(2, C.focus, 1).strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }

  /** Read-only view for tests: where each live control is, in screen pixels. */
  debugControls() {
    // from scroll and zoom, which are set at once; worldView waits for a frame
    const cam = this.cameras.main;
    const sx = (x) => (x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
    const sy = (y) => (y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
    return Object.fromEntries(this._focusables().map((i) => [i.name, {
      x: sx(i.r.x), y: sy(i.r.y), w: i.r.w * cam.zoom, h: i.r.h * cam.zoom,
    }]));
  }
}
