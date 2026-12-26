/**
 * ShipPropellantScene — spaceship quest 1, thrust against weight (SHIP-3).
 *
 * One control (how much fuel), two readings (start push and top speed), and
 * the predict, test, name loop. An overlay in the same shape as the other
 * benches.
 *
 * PREVIEW ONLY: not in SCENE_LIST and not reachable from the game. It runs
 * from ship-preview.html on the dev server (dev/shipPreview.js) and keeps
 * progress in the registry without saving, so trying it cannot touch a
 * child's save. Wiring it into progression must add saveGame in _commit.
 *
 * Rules: systems/shipModel.js and systems/shipProgress.js. Words:
 * data/shipText.js. Positions: public/layouts/ship-propellant.layout.json.
 * The rocket is a drawn placeholder.
 *
 * Input: mouse / touch (tap or drag the slider), keyboard (left and right
 * move the fuel, up / down / Tab move the focus ring, Enter or Space presses,
 * Esc leaves).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { expandSmallTapTargets } from '../systems/phoneReadable.js';
import { PROPELLANT, SETTING_RANGE, readPropellant } from '../systems/shipModel.js';
import {
  QUEST_RULES, questProgress, recordName, recordPrediction, recordTest, shipInputs,
} from '../systems/shipProgress.js';
import { placeBench } from '../systems/shipBenchLayout.js';
import { SHIP_PROPELLANT_TEXT as T } from '../data/shipText.js';
import { persistPlayState } from '../systems/playPersist.js';

export const SHIP_PROPELLANT_SCENE_KEY = 'ShipPropellantScene';
export const SHIP_PROPELLANT_LAYOUT_KEY = 'shipPropellantLayout';
export const SHIP_PROPELLANT_LAYOUT_PATH = 'layouts/ship-propellant.layout.json';

const QUEST = 'propellant';
const { min: SETTING_MIN, max: SETTING_MAX } = SETTING_RANGE[QUEST];
/** The full length of both meter bars, in the model's units. */
const METER_FULL = 100;
const FONT = 'sans-serif';
// Same warm workshop palette as the other benches.
const C = Object.freeze({
  dim: 0x120c08,
  panel: 0x2b1d14,
  panelEdge: 0x5b3a22,
  inset: 0x38261a,
  insetEdge: 0x6b4a30,
  chip: 0x4a3322,
  chipEdge: 0x7a5636,
  amber: 0xf2a93b,
  cream: '#f1e3c4',
  dimText: '#e2d0aa',
  darkText: '#2b1a0a',
  good: 0x7bbf5a,
  goodText: '#9be07a',
  warnText: '#f7c561',
  focus: 0xfff1b8,
});

export default class ShipPropellantScene extends Phaser.Scene {
  constructor() {
    super({ key: SHIP_PROPELLANT_SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || null;
    this._setting = data?.setting ?? SETTING_MIN;
    this._launched = data?.launched ?? null;
    this._message = data?.message ?? null;
    this._messageColor = data?.messageColor ?? C.cream;
    if (this._message === null) {
      // The welcome plays once; coming back gets the short line.
      this._message = this.registry.get('shipWelcomed_propellant') ? T.repeat : `${T.open} ${T.task}`;
      this.registry.set('shipWelcomed_propellant', true);
    }
    this._focusId = null;
    // The focus ring is for the keyboard. Until a key is pressed nothing is
    // ringed, so no answer looks already chosen.
    this._keyNav = data?.keyNav ?? false;
    this._controls = [];
    this._dragging = false;
    this._dirty = true;
  }

  preload() {
    if (!this.cache.json.exists(SHIP_PROPELLANT_LAYOUT_KEY)) {
      this.load.json(SHIP_PROPELLANT_LAYOUT_KEY, SHIP_PROPELLANT_LAYOUT_PATH);
    }
  }

  create() {
    const cam = this.cameras.main;
    this._smallScreen = Math.min(cam.width, cam.height) < 500;
    this._design = loadResponsiveLayout(this, SHIP_PROPELLANT_LAYOUT_KEY);
    this.layout = this._design.objects;
    this._storyBox = null;

    if (this._smallScreen) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }

    this.registry.set('overlayOpen', true);
    this.events.once('shutdown', () => this.registry.set('overlayOpen', false));
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this._refit, this));

    const b = applyOverlayCameraFit(this, this._design).cover;
    this._dimRect = this.add.rectangle(
      b.x + b.width / 2, b.y + b.height / 2, b.width, b.height, C.dim, 0.78,
    ).setDepth(100);
    this._dimRect.setInteractive();
    this._layer = this.add.container(0, 0).setDepth(110);

    const byPointer = () => { if (this._keyNav) { this._keyNav = false; this._dirty = true; } };
    this.input.on('pointerdown', byPointer);
    this.events.once('shutdown', () => this.input.off('pointerdown', byPointer));
    this.input.keyboard?.on('keydown', this._onKey, this);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', this._onKey, this));
    const drag = (pointer) => { if (this._dragging && pointer.isDown) this._slideTo(pointer.worldX); };
    const drop = () => { this._dragging = false; };
    this.input.on('pointermove', drag);
    this.input.on('pointerup', drop);
    this.events.once('shutdown', () => {
      this.input.off('pointermove', drag);
      this.input.off('pointerup', drop);
    });

    this._render();
    if (this._smallScreen) {
      this.events.once('postupdate', () => { expandSmallTapTargets(this, this.cameras.main.zoom || 1); });
    }
  }

  update() {
    if (!this._dirty) return;
    this._render();
    if (this._smallScreen) expandSmallTapTargets(this, this.cameras.main.zoom || 1);
  }

  // ── plumbing ───────────────────────────────────────────────────────────────

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const portrait = cam.height > cam.width;
    const compact = !portrait && cam.height < 460;
    if (portrait !== Boolean(this._design.portrait) || compact !== Boolean(this._design.compact)) {
      this.scene.restart({
        returnSceneKey: this._returnSceneKey, setting: this._setting, launched: this._launched,
        message: this._message, messageColor: this._messageColor, keyNav: this._keyNav,
      });
      return;
    }
    stretchOverlayDim(this._dimRect, applyOverlayCameraFit(this, this._design));
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _commit(next) {
    persistPlayState(this, next);
    this._dirty = true;
  }

  _say(text, color = C.cream) {
    this._message = text;
    this._messageColor = color;
    this._dirty = true;
  }

  _close() {
    this.scene.stop(SHIP_PROPELLANT_SCENE_KEY);
    if (this._returnSceneKey) this.scene.resume(this._returnSceneKey);
  }

  // ── actions ────────────────────────────────────────────────────────────────

  _setSetting(value) {
    const next = Math.min(SETTING_MAX, Math.max(SETTING_MIN, Math.round(value)));
    if (next === this._setting) return;
    this._setting = next;
    this._dirty = true;
  }

  _slideTo(worldX) {
    const { x, w } = this._track();
    this._setSetting(SETTING_MIN + ((worldX - x) / w) * (SETTING_MAX - SETTING_MIN));
  }

  _guess(id) {
    const r = recordPrediction(this._gs(), QUEST, id);
    if (!r.ok) return;
    this._say('');
    this._commit(r.state);
  }

  _launch() {
    const r = recordTest(this._gs(), QUEST, this._setting);
    if (!r.ok) { this._say(T.guessFirst, C.warnText); return; }
    const last = this._launched === null || this._launched === this._setting
      ? null : readPropellant(this._launched, shipInputs(this._gs()));
    this._launched = this._setting;
    const words = [T.outcome[r.result.status]];
    if (last) words.push(T.lastLaunch(last.startPush, last.finalSpeed));
    // The last launch gets its own line, so it is not read as this one.
    this._say(words.join('\n'), r.result.ok ? C.goodText : C.cream);
    this._commit(r.state);
  }

  _name(id) {
    const r = recordName(this._gs(), QUEST, id);
    if (!r.ok) { this._say(T.wrongName, C.warnText); return; }
    const guess = questProgress(r.state, QUEST).predictedRight ? T.guessRight : T.guessOther;
    this._say(`${guess} ${T.done}`, C.goodText);
    this._commit(r.state);
  }

  // ── drawing ────────────────────────────────────────────────────────────────

  _add(obj) { this._layer.add(obj); return obj; }

  _text(x, y, str, style = {}) {
    return this._add(this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: '13px', color: C.cream, ...style,
    }));
  }

  _box(x, y, w, h, fill, edge) {
    const g = this.add.graphics();
    g.fillStyle(edge, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(fill, 1);
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    return this._add(g);
  }

  /** Every pressable thing goes through here: mouse, touch and keyboard share the list. */
  _button(id, x, y, w, h, label, onClick, { selected = false, disabled = false, fontSize = 15 } = {}) {
    const fill = disabled ? 0x2e2218 : selected ? C.amber : C.chip;
    const edge = disabled ? 0x44301f : selected ? 0xffd27a : C.chipEdge;
    this._box(x, y, w, h, fill, edge);
    const color = selected ? C.darkText : disabled ? '#7d6a52' : C.cream;
    this._text(x + w / 2, y + h / 2, label, {
      fontSize: `${fontSize}px`, fontStyle: 'bold', color, align: 'center', wordWrap: { width: w - 10 },
    }).setOrigin(0.5);
    const zone = this._add(this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: !disabled }));
    const control = { id, x, y, w, h, label, disabled, onClick };
    zone.on('pointerdown', () => {
      if (disabled) return;
      this._focusId = id;
      onClick();
    });
    this._controls.push(control);
  }

  _render() {
    this._dirty = false;
    this._layer.removeAll(true);
    this._controls = [];
    const progress = questProgress(this._gs(), QUEST);
    this.layout = placeBench(this._design.objects, progress.step);
    const L = this.layout;

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, T.title, { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    this._text(L.status.x, L.status.y, T.fuel(this._setting), { fontSize: '13px', color: C.dimText });
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, T.close, () => this._close());

    const step = { predict: T.question, test: T.testStep, name: T.nameStep, done: T.doneStep }[progress.step];
    this._text(L.step.x, L.step.y, step, { fontSize: '15px', fontStyle: 'bold', wordWrap: { width: L.step.w } });

    this._drawRocket();
    this._drawMeters(progress);
    this._drawSlider();
    this._button('test', L.test.x, L.test.y, L.test.w, L.test.h, T.launchButton, () => this._launch(), {
      selected: progress.step === 'test', disabled: progress.step === 'predict',
    });
    this._drawChoices(progress);
    // Before the guess the message is the story, and it reads first.
    const at = progress.step === 'predict' ? L.story : L.message;
    const said = this._text(at.x, at.y, this._message, {
      fontSize: '14px', color: this._messageColor, wordWrap: { width: at.w },
    });
    this._storyBox = at === L.story ? { top: said.y, bottom: said.y + said.height } : null;
    this._drawFocus();
  }

  _drawChoices(progress) {
    const c = this.layout.choices;
    const rules = QUEST_RULES[QUEST];
    let entries = [];
    let heading = '';
    if (progress.step === 'predict') {
      heading = T.guessHeading;
      entries = rules.predictions.map((id) => ({ id: `guess_${id}`, label: T.predictions[id], press: () => this._guess(id) }));
    } else if (progress.step === 'name') {
      heading = T.nameHeading;
      entries = rules.names.map((id) => ({ id: `name_${id}`, label: T.names[id], press: () => this._name(id) }));
    } else if (progress.step === 'done') {
      this._box(c.x, c.y + c.headH, c.w, c.btnH, C.inset, C.good);
      this._text(c.x + c.w / 2, c.y + c.headH + c.btnH / 2, T.names[rules.name], {
        fontSize: '18px', fontStyle: 'bold', color: C.goodText, align: 'center', wordWrap: { width: c.w - 16 },
      }).setOrigin(0.5);
      return;
    }
    if (!entries.length) return;
    this._text(c.x, c.y, heading, { fontSize: '13px', color: C.dimText });
    const n = entries.length;
    const bw = c.stacked ? c.w : (c.w - c.gap * (n - 1)) / n;
    entries.forEach((e, i) => {
      const x = c.stacked ? c.x : c.x + i * (bw + c.gap);
      const y = c.y + c.headH + (c.stacked ? i * (c.btnH + c.gap) : 0);
      this._button(e.id, x, y, bw, c.btnH, e.label, e.press, { fontSize: 14 });
    });
  }

  /** What the last launch did. Both numbers, always together. */
  _lastReading() {
    return this._launched === null ? null : readPropellant(this._launched, shipInputs(this._gs()));
  }

  _drawMeters(progress) {
    const L = this.layout;
    this._box(L.meters.x, L.meters.y, L.meters.w, L.meters.h, C.inset, C.insetEdge);
    const shown = this._lastReading();
    [
      ['meter_start', T.startPush, 'startPush', PROPELLANT.startNeeded, C.amber],
      ['meter_speed', T.topSpeed, 'finalSpeed', PROPELLANT.speedNeeded, C.good],
    ].forEach(([key, label, field, needed, color]) => {
      const m = L[key];
      this._text(m.x, m.y, label, { fontSize: '14px', fontStyle: 'bold' });
      this._text(m.x + m.w, m.y, shown ? String(shown[field]) : T.notLaunched, {
        fontSize: shown ? '14px' : '13px', color: shown ? C.cream : C.dimText,
      }).setOrigin(1, 0);
      const barY = m.y + m.h - m.barH;
      this._box(m.x, barY, m.w, m.barH, C.panel, C.insetEdge);
      const g = this.add.graphics();
      if (shown) {
        g.fillStyle(color, 1);
        g.fillRect(m.x + 2, barY + 2, (m.w - 4) * Math.min(1, shown[field] / METER_FULL), m.barH - 4);
      }
      g.fillStyle(0xffffff, 1);
      g.fillRect(m.x + 2 + (m.w - 4) * (needed / METER_FULL), barY - 2, 2, m.barH + 4);
      this._add(g);
    });
    this._text(L.line_hint.x, L.line_hint.y, T.lineHint, { fontSize: '13px', color: C.dimText });
    const lines = QUEST_RULES[QUEST].mustSee.map(
      (status) => `${T.checklist[status]}: ${progress.seen.includes(status) ? T.tried : T.notTried}`,
    );
    this._text(L.tried.x, L.tried.y, lines.join('\n'), { fontSize: '13px', color: C.dimText });
  }

  _track() {
    const s = this.layout.slider;
    const x = s.x + s.buttonW + s.trackPad;
    return { x, w: s.w - 2 * (s.buttonW + s.trackPad), y: s.y + s.buttonH / 2 };
  }

  _drawSlider() {
    const s = this.layout.slider;
    this._button('less', s.x, s.y, s.buttonW, s.buttonH, T.less, () => this._setSetting(this._setting - 1), { fontSize: 22 });
    this._button('more', s.x + s.w - s.buttonW, s.y, s.buttonW, s.buttonH, T.more, () => this._setSetting(this._setting + 1), { fontSize: 22 });
    const t = this._track();
    const share = (this._setting - SETTING_MIN) / (SETTING_MAX - SETTING_MIN);
    const g = this.add.graphics();
    g.fillStyle(C.insetEdge, 1);
    g.fillRect(t.x, t.y - 4, t.w, 8);
    g.fillStyle(C.amber, 1);
    g.fillCircle(t.x + t.w * share, t.y, s.knobR);
    this._add(g);
    const zone = this._add(this.add.zone(t.x + t.w / 2, t.y, t.w + s.knobR * 2, s.buttonH).setInteractive({ useHandCursor: true }));
    zone.on('pointerdown', (pointer) => { this._dragging = true; this._slideTo(pointer.worldX); });
    this._text(t.x, s.y + s.h - 16, T.little, { fontSize: '13px', color: C.dimText });
    this._text(t.x + t.w, s.y + s.h - 16, T.lot, { fontSize: '13px', color: C.dimText }).setOrigin(1, 0);
  }

  /**
   * Placeholder rocket. The tank fill follows the slider. It sits higher after
   * a launch that left the pad.
   */
  _drawRocket() {
    const r = this.layout.ship;
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge);
    const ground = r.y + r.h - r.h * 0.1;
    const height = r.h * 0.58;
    const width = height * 0.32;
    const cx = r.x + r.w / 2;
    const flew = this._launched === this._setting && this._lastReading()?.liftsOff;
    const base = ground - (flew ? r.h * 0.22 : r.h * 0.07);
    const top = base - height;

    const g = this.add.graphics();
    g.fillStyle(C.insetEdge, 1);
    g.fillRect(r.x + 8, ground, r.w - 16, 3);
    g.fillRect(cx + width * 1.3, ground - height, 6, height);
    g.fillStyle(0xd9dee4, 1);
    g.fillRect(cx - width / 2, top + width, width, height - width);
    g.fillTriangle(cx - width / 2, top + width, cx + width / 2, top + width, cx, top);
    g.fillStyle(0x8f949b, 1);
    g.fillTriangle(cx - width / 2, base, cx - width, base, cx - width / 2, base - width);
    g.fillTriangle(cx + width / 2, base, cx + width, base, cx + width / 2, base - width);
    const tankTop = top + width + 6;
    const tankH = base - 6 - tankTop;
    const fill = tankH * (this._setting / SETTING_MAX);
    g.fillStyle(C.panel, 1);
    g.fillRect(cx - width * 0.32, tankTop, width * 0.64, tankH);
    g.fillStyle(C.amber, 1);
    g.fillRect(cx - width * 0.32, tankTop + tankH - fill, width * 0.64, fill);
    if (flew) g.fillTriangle(cx - width * 0.35, base, cx + width * 0.35, base, cx, base + r.h * 0.13);
    this._add(g);
  }

  _drawFocus() {
    const live = this._controls.filter((c) => !c.disabled && c.id !== 'close');
    let c = this._controls.find((k) => k.id === this._focusId && !k.disabled);
    if (!c) {
      c = live.find((k) => /^(guess_|name_)/.test(k.id)) || live.find((k) => k.id === 'test') || live[0];
      this._focusId = c?.id || null;
    }
    if (!c || !this._keyNav) return;
    const g = this.add.graphics();
    g.lineStyle(3, C.focus, 1);
    g.strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this._add(g);
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  _onKey(ev) {
    const k = ev.key;
    if (k === 'Escape') { this._close(); return; }
    const moves = k === 'ArrowUp' || k === 'ArrowDown' || k === 'Tab';
    const presses = k === 'Enter' || k === ' ';
    if (!this._keyNav && (moves || presses || k === 'ArrowLeft' || k === 'ArrowRight')) {
      this._keyNav = true;
      this._dirty = true;
      // The first key only shows the ring: nothing is pressed unseen.
      if (moves || presses) { ev.preventDefault?.(); return; }
    }
    if (k === 'ArrowLeft') this._setSetting(this._setting - 1);
    else if (k === 'ArrowRight') this._setSetting(this._setting + 1);
    else if (k === 'ArrowUp' || (k === 'Tab' && ev.shiftKey)) this._moveFocus(-1);
    else if (k === 'ArrowDown' || k === 'Tab') this._moveFocus(1);
    else if (k === 'Enter' || k === ' ') {
      const c = this._controls.find((x) => x.id === this._focusId);
      if (c && !c.disabled) c.onClick();
    } else return;
    ev.preventDefault?.();
  }

  _moveFocus(step) {
    const live = this._controls.filter((c) => !c.disabled);
    if (!live.length) return;
    const at = live.findIndex((c) => c.id === this._focusId);
    this._focusId = live[(at + step + live.length) % live.length].id;
    this._dirty = true;
  }

  // ── test / debug support ───────────────────────────────────────────────────

  /** Controls with centres in CSS pixels, so a browser test can click for real. Read-only. */
  debugControls() {
    const cam = this.cameras.main;
    const box = this.game.canvas.getBoundingClientRect();
    const sx = box.width / this.game.canvas.width;
    const sy = box.height / this.game.canvas.height;
    const at = (c) => ({
      id: c.id,
      disabled: Boolean(c.disabled),
      x: (c.x + c.w / 2 - cam.worldView.x) * cam.zoom * sx + box.left,
      y: (c.y + c.h / 2 - cam.worldView.y) * cam.zoom * sy + box.top,
    });
    const t = this._track();
    return [
      ...this._controls.map(at),
      at({ id: 'track_start', x: t.x, y: t.y, w: 0, h: 0 }),
      at({ id: 'track_end', x: t.x + t.w, y: t.y, w: 0, h: 0 }),
    ];
  }

  debugState() {
    const p = questProgress(this._gs(), QUEST);
    const last = this._lastReading();
    return {
      ring: this._keyNav ? this._focusId : null, story: this._storyBox,
      questionY: this.layout.step.y, choicesY: this.layout.choices.y, step: p.step, seen: p.seen, setting: this._setting, launched: this._launched,
      startPush: last?.startPush ?? null, finalSpeed: last?.finalSpeed ?? null, message: this._message,
    };
  }
}
