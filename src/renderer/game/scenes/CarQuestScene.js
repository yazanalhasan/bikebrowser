/**
 * CarQuestScene — one scene of the car build (board #474).
 *
 * It only draws. What is on screen and what a press does come from
 * systems/carQuests/flow.js, words from data/carText.js, positions from
 * public/layouts/car-quest.layout.json. Art is drawn placeholders.
 *
 * Preview only: not in SCENE_LIST and not reachable from the game yet (see
 * pages/CarPreviewPage.jsx). It never touches the save itself: whoever runs
 * it provides `gameState`, `persistCar` and `closeCar` in the registry. No speech.
 *
 * Input: mouse / touch (tap or drag), keyboard (up/down move the focus ring,
 * left/right move a slider, Enter or Space presses, Escape closes). Each slider also has a
 * "-" and a "+" button that move it one step.
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { createSession, view, act } from '../systems/carQuests/flow.js';
import { CAR_SCENES } from '../systems/carQuests/index.js';
import { CAR_UI, CAMEL_TEXT } from '../data/carText.js';
import { drawArt, drawCamel } from './carArt.js';
import { sliderPress, sliderTrack } from '../systems/carQuests/sliderParts.js';

export const carSceneKey = (id) => `CarQuest-${id}`;
const LAYOUT_KEY = 'carQuestLayout';
const LAYOUT_PATH = 'layouts/car-quest.layout.json';
const KEY_STEP = 4;

const C = Object.freeze({
  back: 0x120c08, panel: 0x2b1d14, edge: 0x5b3a22, inset: 0x38261a, chip: 0x4a3322, chipEdge: 0x7a5636,
  amber: 0xf2a93b, focus: 0xfff1b8, track: 0x241811, rail: 0xb08d62, hot: 0xe0624a, cold: 0x5aa6e0, good: 0x7bbf5a,
  cream: '#f1e3c4', dim: '#c4ad86', warn: '#f7c561', gold: '#ffd27a',
});
const TONE = Object.freeze({ good: C.good, bad: C.hot, cold: C.cold, warn: C.amber, plain: C.amber });
const SLIDER_SLOTS = Object.freeze(['slider', 'slider2']);
const CHOICE_SLOTS = Object.freeze(['choiceA', 'choiceB', 'choiceC']);
/** Small names under parts of a picture; a quest's view says which show. */
const CAPTION_SLOTS = Object.freeze(['frameDrawName', 'frameSteelName', 'chargerName', 'wireName', 'packName', 'hitName', 'cabinName', 'weightName']);

export default class CarQuestScene extends Phaser.Scene {
  constructor(questId) {
    super({ key: carSceneKey(questId) });
    this._def = CAR_SCENES.find((d) => d.id === questId);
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

    // a rotation restarts the scene; the visit carries on where it was
    this._session = this._session || createSession(this._def, this.registry.get('gameState') || {});
    this._drag = null;
    this._focus = 0;
    this._signature = '';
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
    // each shape of screen has its own block in the layout file
    const now = loadResponsiveLayout(this, LAYOUT_KEY);
    if (now.portrait !== this._design.portrait || Boolean(now.compact) !== Boolean(this._design.compact)) this.scene.restart();
    else applyOverlayCameraFit(this, this._design);
  }

  _nextId() {
    return CAR_SCENES[CAR_SCENES.indexOf(this._def) + 1]?.id || null;
  }

  _send(action) {
    const before = this._session.state;
    act(this._session, action);
    if (this._session.state !== before) {
      this.registry.set('gameState', this._session.state);
      this.registry.get('persistCar')?.(this._session.state);
    }
    this._refresh();
  }

  // ── building (once; _refresh only changes what is shown) ───────────────────

  _label(name, style = {}) {
    const r = this.layout[name];
    const t = this.add.text(r.x, r.y, '', {
      fontFamily: 'sans-serif', fontSize: '14px', color: C.cream, wordWrap: { width: r.w }, ...style,
    }).setDepth(2);
    t.setData('box', r);
    t.setData('name', name);
    this._labels.push(t);
    t.setData('size', parseInt(t.style.fontSize, 10));
    return t;
  }

  /** Set a label, shrinking a long line until it stays inside its box. */
  _say(label, text) {
    const box = label.getData('box');
    let size = label.getData('size');
    label.setVisible(Boolean(text)).setFontSize(size).setText(text);
    while (label.height > box.h && size > 11) { size -= 1; label.setFontSize(size); }
  }

  _rect(r, fill, edge) {
    return this.add.rectangle(r.x, r.y, r.w, r.h, fill).setOrigin(0).setStrokeStyle(2, edge);
  }

  _button(name) {
    const r = this.layout[name];
    const bg = this._rect(r, C.chip, C.chipEdge).setInteractive({ useHandCursor: true });
    const text = this.add.text(r.x + r.w / 2, r.y + r.h / 2, '', {
      fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: C.cream,
      align: 'center', wordWrap: { width: r.w - 12 },
    }).setOrigin(0.5).setDepth(2);
    const button = { name, r, bg, text, onClick: null };
    bg.on('pointerdown', () => { if (bg.visible) button.onClick?.(); });
    return button;
  }

  _show(button, label, onClick) {
    const visible = Boolean(label);
    button.bg.setVisible(visible);
    button.text.setVisible(visible);
    button.onClick = visible ? onClick : null;
    if (!visible) return;
    let size = 15;
    button.text.setFontSize(size).setText(label);
    while (button.text.height > button.r.h - 4 && size > 11) { size -= 1; button.text.setFontSize(size); }
  }

  _slider(name, titleName = `${name}Title`) {
    const r = this.layout[name];
    const g = this.add.graphics().setDepth(1);
    const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
    const slider = {
      name, r, g, zone, key: null,
      title: this.layout[titleName] ? this._label(titleName, { fontSize: '13px', fontStyle: 'bold' }) : null,
      low: this._label(`${name}Low`, { fontSize: '13px', color: C.dim }),
      high: this._label(`${name}High`, { fontSize: '13px', color: C.dim, align: 'right', fixedWidth: this.layout[`${name}High`].w }),
    };
    zone.on('pointerdown', (p) => {
      if (!slider.key) return;
      const press = sliderPress(slider.r, p.worldX);
      if (press.step) {
        this._nudge(slider.key, press.step);
        return;
      }
      this._drag = slider;
      this._slideTo(slider, p);
    });
    return slider;
  }

  _build() {
    const L = this.layout;
    this._labels = [];
    this._rect(L.panel, C.panel, C.edge);
    this._readBox = this._rect(L.readBox, C.inset, C.edge);
    this._speech = this._rect(L.speech, C.inset, C.edge);
    this._camelBox = this._rect(L.camelPanel, C.inset, C.edge);

    this._title = this._label('title', { fontSize: '22px', fontStyle: 'bold', color: C.gold });
    this._note = this._label('note', { fontSize: '12px', color: C.dim });
    this._say(this._note, CAR_UI.note);
    this._readTitle = this._label('readTitle', { fontSize: '13px', color: C.dim });
    this._value = this._label('readValue', { fontSize: '34px', fontStyle: 'bold' });
    this._status = this._label('readStatus', { fontSize: '14px', fontStyle: 'bold' });
    this._speaker = this._label('speaker', { fontSize: '12px', fontStyle: 'bold', color: C.warn });
    this._line = this._label('line', { fontSize: '16px' });
    this._explain = this._label('explain', { fontSize: '13px', color: C.dim });
    this._camelTexts = ['camelLine', 'camelTitle', 'camelStatus', 'camelFact', 'camelExplain']
      .map((name) => this._label(name, { fontSize: name === 'camelFact' ? '12px' : '13px', color: name === 'camelStatus' ? C.cream : C.dim }));
    this._tools = [0, 1, 2, 3, 4].map((i) => ({
      bg: this._rect(L[`tool${i}`], C.chip, C.chipEdge),
      text: this._label(`tool${i}`, { fontSize: '14px', fontStyle: 'bold', align: 'center', fixedWidth: L[`tool${i}`].w }),
    }));

    this._captions = CAPTION_SLOTS.map((name) => this._label(name, { fontSize: '13px', align: 'center', fixedWidth: L[name].w }));
    this._art = this.add.graphics().setDepth(1);
    this._bars = this.add.graphics().setDepth(1);
    this._ring = this.add.graphics().setDepth(3);
    this._choices = CHOICE_SLOTS.map((name) => this._button(name));
    this._next = this._button('next');
    this._close = this._button('close');
    this._show(this._close, CAR_UI.close, () => this.registry.get('closeCar')?.());
    this._test = this._button('testButton');
    this._sliders = [...SLIDER_SLOTS.map((name) => this._slider(name)), this._slider('camelSlider')];
  }

  // ── input ──────────────────────────────────────────────────────────────────

  _slideTo(slider, pointer) {
    if (!slider.key) return;
    const { from, length } = sliderTrack(slider.r);
    this._send({ type: 'slide', key: slider.key, value: Phaser.Math.Clamp((pointer.worldX - from) / length, 0, 1) * 100 });
  }

  _nudge(key, direction) {
    this._send({ type: 'slide', key, value: this._session.ui.values[key] + direction * KEY_STEP });
  }

  _onKey(event) {
    // Phaser re-delivers the keys queued in one frame each time another arrives
    if (this._seenKeys.has(event)) return;
    this._seenKeys.add(event);
    if (!this._keys) { this._keys = true; this._drawFocus(); }
    if (event.key === 'Escape') { this._close.onClick?.(); return; }
    const items = this._focusables();
    if (!items.length) return;
    const item = items[this._focus % items.length];
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this._focus = (this._focus + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      this._drawFocus();
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && item.key) {
      this._nudge(item.key, event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      item.onClick?.();
    }
  }

  _focusables() {
    const [first, second, camel] = this._sliders;
    return [this._next, ...this._choices, first, second, this._test, camel, this._close]
      .filter((i) => (i.bg ? i.bg.visible : Boolean(i.key)));
  }

  // ── drawing ────────────────────────────────────────────────────────────────

  _refresh() {
    const v = view(this._session);
    this._say(this._title, v.title);

    this._readBox.setVisible(Boolean(v.readout));
    this._say(this._readTitle, v.readout?.title || '');
    this._say(this._value, v.readout?.value || '');
    this._say(this._status, v.readout?.status || '');

    this._say(this._speaker, v.speaker);
    this._say(this._line, v.text);
    this._say(this._explain, v.explain);

    const nextId = this._nextId();
    if (v.next) this._show(this._next, CAR_UI.next, () => this._send({ type: 'next' }));
    else if (v.done && nextId) this._show(this._next, CAR_UI.nextQuest, () => this.scene.start(carSceneKey(nextId)));
    else this._show(this._next, null);
    this._choices.forEach((button, i) => {
      const choice = v.choices[i];
      this._show(button, choice?.label, () => this._send({ type: 'choose', id: choice.id }));
    });
    this._show(this._test, v.test, () => this._send({ type: 'test' }));

    const main = v.sliders.filter((s) => s.key !== 'camel');
    const data = [main[0], main[1], v.sliders.find((s) => s.key === 'camel')];
    this._sliders.forEach((slider, i) => this._drawSlider(slider, data[i]));

    this._camelBox.setVisible(Boolean(v.camel));
    const camelText = v.camel ? [CAMEL_TEXT.line, CAMEL_TEXT.reserveTitle, v.camel.status, CAMEL_TEXT.fact, CAMEL_TEXT.explain] : [];
    this._camelTexts.forEach((label, i) => this._say(label, camelText[i] || ''));

    this._tools.forEach((tool, i) => {
      const item = v.checklist?.[i];
      tool.bg.setVisible(Boolean(item)).setStrokeStyle(2, item?.on ? C.good : C.chipEdge).setFillStyle(item?.on ? C.chip : C.track);
      this._say(tool.text, item ? `${item.label}\n${item.on ? item.yes : item.no}` : '');
      // in the middle of its box, not against the top edge
      const box = tool.text.getData('box');
      tool.text.setY(box.y + (box.h - tool.text.height) / 2);
    });

    this._drawBars(v);
    this._captions.forEach((label) => this._say(label, v.captions[label.getData('name')] || ''));
    this._art.clear();
    drawArt(this._art, this.layout, v.art);
    if (v.camel) drawCamel(this._art, this.layout.camel);

    const signature = this._focusables().map((i) => i.name).join();
    if (signature !== this._signature) { this._signature = signature; this._focus = 0; }
    this._drawFocus();
  }

  _drawBars(v) {
    const g = this._bars.clear();
    const bar = (r, fraction, color) => {
      g.fillStyle(C.track, 1).fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle(color, 1).fillRect(r.x, r.y, r.w * Phaser.Math.Clamp(fraction, 0, 1), r.h);
    };
    if (v.readout?.meter !== undefined) bar(this.layout.meter, v.readout.meter, TONE[v.readout.tone]);
    if (v.camel) bar(this.layout.camelBar, v.camel.reserve, TONE[v.camel.tone]);
  }

  _drawSlider(slider, data) {
    const { r, g } = slider;
    slider.key = data?.key || null;
    // an idle slider must not catch taps meant for the choices drawn there
    slider.zone.input.enabled = Boolean(data);
    if (slider.title) this._say(slider.title, data?.title || '');
    this._say(slider.low, data?.low || '');
    this._say(slider.high, data?.high || '');
    g.clear();
    if (!data) return;
    const { from, length } = sliderTrack(r);
    const y = r.y + r.h / 2;
    const half = r.h * 0.36;
    g.fillStyle(C.rail, 1).fillRect(from - half, y - 5, length + 2 * half, 10);
    g.fillStyle(C.amber, 1).fillCircle(from + length * (data.value / 100), y, half);
    [r.x, r.x + r.w - r.h].forEach((x, side) => {
      g.fillStyle(C.chip, 1).fillRect(x, r.y, r.h, r.h);
      g.lineStyle(2, C.rail, 1).strokeRect(x, r.y, r.h, r.h);
      const cx = x + r.h / 2;
      g.fillStyle(Phaser.Display.Color.HexStringToColor(C.cream).color, 1).fillRect(cx - r.h * 0.22, y - 2, r.h * 0.44, 4);
      if (side) g.fillRect(cx - 2, y - r.h * 0.22, 4, r.h * 0.44);
    });
  }

  _drawFocus() {
    const items = this._focusables();
    const r = items[this._focus % Math.max(1, items.length)]?.r;
    this._ring.clear();
    if (r && this._keys) this._ring.lineStyle(2, C.focus, 1).strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }

  // ── read-only views for tests ──────────────────────────────────────────────

  /** Where each live control is, in screen pixels. */
  debugControls() {
    // from scroll and zoom, which are set at once; worldView waits for a frame
    const cam = this.cameras.main;
    const sx = (x) => (x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
    const sy = (y) => (y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
    return Object.fromEntries(this._focusables().map((i) => [i.name, {
      x: sx(i.r.x), y: sy(i.r.y), w: i.r.w * cam.zoom, h: i.r.h * cam.zoom,
    }]));
  }

  debugView() {
    return view(this._session);
  }

  /** The gap above and below each tool's words, inside its box. */
  debugToolPadding() {
    return this._tools.filter((t) => t.bg.visible).map((t) => ({
      above: t.text.y - t.bg.y, below: t.bg.y + t.bg.height - t.text.y - t.text.height,
    }));
  }

  /** Names of words that do not fit their box, even at the smallest size. */
  debugOverflow() {
    const long = this._labels.filter((t) => t.visible && t.height > t.getData('box').h + 1).map((t) => t.getData('name'));
    const buttons = [this._next, this._test, this._close, ...this._choices].filter((b) => b.bg.visible && b.text.height > b.r.h).map((b) => b.name);
    return [...long, ...buttons];
  }
}
