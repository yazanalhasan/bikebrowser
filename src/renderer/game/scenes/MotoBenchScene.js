/**
 * MotoBenchScene — the shared shell of the motorcycle benches after steering:
 * one control, two indicators, and the predict, test, name loop.
 *
 * A quest scene passes its ids and words to the constructor and supplies
 * `meterValues(result)` and `drawPicture(rect, setting, result)`.
 *
 * PREVIEW ONLY, like MotoSteeringScene: not in SCENE_LIST, run from
 * moto-preview.html, progress kept in the registry and never saved.
 *
 * Rules: systems/motorcycleBench.js. Words: data/motorcycleText.js.
 * Positions: public/layouts/. The pictures are drawn placeholders.
 *
 * Input: mouse / touch, keyboard (left and right move the control, up / down /
 * Tab move the focus ring, Enter or Space presses, Esc leaves).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { expandSmallTapTargets } from '../systems/phoneReadable.js';
import { METER_TONES } from '../systems/motoMeterTones.js';
import {
  MOTORCYCLE_SYSTEMS, SETTING_MIN, SETTING_MAX, getMotorcycleSystem, systemProgress,
  completedSystems, recordPrediction, recordTest, recordName,
} from '../systems/motorcycleBench.js';
import { MOTORCYCLE_SYSTEM_TEXT, MOTO_BENCH_TEXT as B } from '../data/motorcycleText.js';
import { persistPlayState } from '../systems/playPersist.js';

const FONT = 'sans-serif';
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Enter', ' '];
// Same warm workshop palette as the other benches.
export const C = Object.freeze({
  dim: 0x120c08,
  panel: 0x2b1d14,
  panelEdge: 0x5b3a22,
  inset: 0x38261a,
  insetEdge: 0x6b4a30,
  chip: 0x4a3322,
  chipEdge: 0x7a5636,
  amber: 0xf2a93b,
  cream: '#f1e3c4',
  dimText: '#c4ad86',
  darkText: '#2b1a0a',
  good: 0x7bbf5a,
  goodText: '#9be07a',
  warnText: '#f7c561',
  focus: 0xfff1b8,
  metal: 0x8f949b,
  darkMetal: 0x6e7681,
  rubber: 0x14100c,
  frame: 0xc9a368,
  light: 0xf1e3c4,
  bad: 0xc8553d,
  trousers: 0x5f7fa8,
});

const TONE = Object.freeze({ good: C.good, mid: C.amber, bad: C.bad });

export default class MotoBenchScene extends Phaser.Scene {
  constructor({ key, systemId, text, layoutKey, layoutPath, success = null }) {
    super({ key });
    this._key = key;
    this._systemId = systemId;
    this._t = text;
    this._layoutKey = layoutKey;
    this._layoutPath = layoutPath;
    this._success = success;
  }

  init(data) {
    const system = getMotorcycleSystem(this._systemId);
    this._returnSceneKey = data?.returnSceneKey || null;
    this._setting = data?.setting ?? Math.round((SETTING_MIN + SETTING_MAX) / 2);
    this._ridden = data?.ridden ?? null;
    this._message = data?.message ?? this._t.intro.join('\n');
    this._messageColor = data?.messageColor ?? C.cream;
    this._at = data?.at ?? 0;
    // Choices are shown in a shuffled order (DIALOGUE.md section 10).
    this._order = data?.order ?? {
      predictions: Phaser.Utils.Array.Shuffle([...system.predictions]),
      names: Phaser.Utils.Array.Shuffle([...system.names]),
    };
    this._focusId = null;
    // The focus ring is for a keyboard; on touch it would look like a picked answer.
    this._keys = data?.keys ?? false;
    this._controls = [];
    this._dragging = false;
    this._dirty = true;
  }

  preload() {
    if (!this.cache.json.exists(this._layoutKey)) {
      this.load.json(this._layoutKey, this._layoutPath);
    }
  }

  create() {
    const cam = this.cameras.main;
    this._smallScreen = Math.min(cam.width, cam.height) < 500;
    this._design = loadResponsiveLayout(this, this._layoutKey);
    this.layout = this._design.objects;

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

  /** What a restart for a new screen shape has to carry over. */
  _keep() {
    return {
      returnSceneKey: this._returnSceneKey, setting: this._setting, ridden: this._ridden,
      message: this._message, messageColor: this._messageColor, order: this._order, keys: this._keys, at: this._at,
    };
  }

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const portrait = cam.height > cam.width;
    const compact = !portrait && cam.height < 460;
    if (portrait !== Boolean(this._design.portrait) || compact !== Boolean(this._design.compact)) {
      this.scene.restart(this._keep());
      return;
    }
    stretchOverlayDim(this._dimRect, applyOverlayCameraFit(this, this._design));
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _progress() { return systemProgress(this._gs(), this._systemId); }

  _commit(next) {
    persistPlayState(this, next);
    this._dirty = true;
  }

  _say(lines, color = C.cream) {
    this._message = [].concat(lines).join('\n');
    this._messageColor = color;
    this._at = 0;
    this._dirty = true;
  }

  // The story is read one line at a time, and the choices wait for the last.

  _lines() { return this._message.split('\n').filter(Boolean); }

  _unread() { return this._at < this._lines().length - 1; }

  _next() {
    if (!this._unread()) return;
    this._at += 1;
    // A keyboard reader pressing Next again and again must not land on an answer.
    if (!this._unread()) this._keys = false;
    this._dirty = true;
  }

  _close() {
    this.scene.stop(this._key);
    if (this._returnSceneKey) this.scene.resume(this._returnSceneKey);
  }

  // ── actions ────────────────────────────────────────────────────────────────

  _setSetting(value) {
    const next = Math.min(SETTING_MAX, Math.max(SETTING_MIN, Math.round(value)));
    if (next === this._setting) return;
    this._setting = next;
    this._dirty = true;
  }

  _nudge(step) { this._setSetting(this._setting + step); }

  _slideTo(worldX) {
    const { x, w } = this._track();
    this._setSetting(SETTING_MIN + ((worldX - x) / w) * (SETTING_MAX - SETTING_MIN));
  }

  _guess(id) {
    const r = recordPrediction(this._gs(), this._systemId, id);
    if (!r.ok) return;
    this._say([this._t.replies[id], this._t.hint]);
    this._commit(r.state);
  }

  _test() {
    const wasDone = this._progress().done;
    const r = recordTest(this._gs(), this._systemId, this._setting);
    if (!r.ok) { this._say(B.guessFirst, C.warnText); return; }
    this._ridden = this._setting;
    const line = this._t.outcome[r.result.outcome];
    this._say(wasDone ? [line, this._t.again] : line);
    this._commit(r.state);
  }

  _name(id) {
    const r = recordName(this._gs(), this._systemId, id);
    if (!r.ok) { this._say(B.wrongName, C.warnText); return; }
    this._say(this._t.done, C.goodText);
    this._commit(r.state);
    this._showSuccess();
  }

  /** A finished bench rests on a setting that worked, one the child tried. */
  _showSuccess() {
    if (!this._success) return;
    const { run } = getMotorcycleSystem(this._systemId);
    const worked = this._progress().runs.find((s) => run(s).outcome === this._success);
    if (worked === undefined) return;
    this._setting = worked;
    this._ridden = worked;
  }

  // ── drawing ────────────────────────────────────────────────────────────────

  _add(obj) { this._layer.add(obj); return obj; }

  _graphics() { return this._add(this.add.graphics()); }

  _text(x, y, str, style = {}) {
    return this._add(this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: '13px', color: C.cream, ...style,
    }));
  }

  _box(x, y, w, h, fill, edge) {
    const g = this._graphics();
    g.fillStyle(edge, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(fill, 1);
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    return g;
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
      this._pointing();
      this._focusId = id;
      onClick();
    });
    this._controls.push(control);
  }

  /** The step the screen shows. A challenge may hold naming back. */
  _step(progress) { return progress.step; }

  _render() {
    this._dirty = false;
    this._layer.removeAll(true);
    this._controls = [];
    const L = this.layout;
    const progress = this._progress();
    const step = this._step(progress);

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, this._t.title, { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    this._text(L.status.x, L.status.y, B.partsDone(completedSystems(this._gs()).length, MOTORCYCLE_SYSTEMS.length), {
      fontSize: '13px', color: C.dimText,
    });
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, B.close, () => this._close());
    // Story first, then the question, then the choices.
    this._text(L.message.x, L.message.y, this._lines()[this._at] ?? '', {
      fontSize: '14px', color: this._messageColor, wordWrap: { width: L.message.w },
    });
    if (this._unread()) {
      this._button('next', L.next.x, L.next.y, L.next.w, L.next.h, B.next, () => this._next(), { selected: true });
    }
    this._text(L.step.x, L.step.y, this._stepLine(step), { fontSize: '15px', fontStyle: 'bold', wordWrap: { width: L.step.w } });

    this._drawBody(progress, step);
    this._drawFocus();
  }

  _stepLine(step) {
    const question = MOTORCYCLE_SYSTEM_TEXT[this._systemId].question;
    return { predict: question, test: this._t.testStep, name: this._t.nameStep, done: this._t.doneStep }[step];
  }

  _drawBody(progress, step) {
    const L = this.layout;
    // Readings belong to the setting that was tested; a moved control has not been.
    const result = this._ridden === this._setting
      ? getMotorcycleSystem(this._systemId).run(this._ridden) : null;
    this._box(L.picture.x, L.picture.y, L.picture.w, L.picture.h, C.inset, C.insetEdge);
    this.drawPicture(L.picture, this._setting, result);
    this._drawMeters(progress, result);
    this._drawSlider();
    this._button('test', L.test.x, L.test.y, L.test.w, L.test.h, this._t.testButton, () => this._test(), {
      selected: step === 'test', disabled: step === 'predict',
    });
    this._drawChoices(progress, step);
  }

  _drawChoices(progress, step) {
    const c = this.layout.choices;
    const words = MOTORCYCLE_SYSTEM_TEXT[this._systemId];
    if (step === 'done') {
      this._box(c.x, c.y + c.headH, c.w, c.btnH, C.inset, C.good);
      this._text(c.x + c.w / 2, c.y + c.headH + c.btnH / 2, words.names[progress.named], {
        fontSize: '17px', fontStyle: 'bold', color: C.goodText, align: 'center', wordWrap: { width: c.w - 16 },
      }).setOrigin(0.5);
      return;
    }
    let entries = [];
    if (step === 'predict') {
      entries = this._order.predictions.map((id) => ({ id: `guess_${id}`, label: words.predictions[id], press: () => this._guess(id) }));
    } else if (step === 'name') {
      entries = this._order.names.map((id) => ({ id: `name_${id}`, label: words.names[id], press: () => this._name(id) }));
    }
    if (!entries.length || this._unread()) return;
    this._text(c.x, c.y, step === 'predict' ? B.guessHeading : B.nameHeading, { fontSize: '12px', color: C.dimText });
    this._row(entries);
  }

  /** The choice buttons: side by side, or stacked on a tall screen. */
  _row(entries) {
    const c = this.layout.choices;
    const n = entries.length;
    const bw = c.stacked ? c.w : (c.w - c.gap * (n - 1)) / n;
    entries.forEach((e, i) => {
      const x = c.stacked ? c.x : c.x + i * (bw + c.gap);
      const y = c.y + c.headH + (c.stacked ? i * (c.btnH + c.gap) : 0);
      this._button(e.id, x, y, bw, c.btnH, e.label, e.press, { fontSize: 14, disabled: e.disabled });
    });
  }

  _drawMeters(progress, result) {
    const L = this.layout;
    this._box(L.meters.x, L.meters.y, L.meters.w, L.meters.h, C.inset, C.insetEdge);
    const values = result ? this.meterValues(result) : null;
    const tones = result ? METER_TONES[this._systemId][result.outcome] : [];
    [L.meter_a, L.meter_b].forEach((m, i) => {
      this._text(m.x, m.y, this._t.meters[i], { fontSize: '14px', fontStyle: 'bold' });
      const barY = m.y + m.h - m.barH;
      this._box(m.x, barY, m.w, m.barH, C.panel, C.insetEdge);
      if (values) {
        const g = this._graphics();
        g.fillStyle(TONE[tones[i]], 1);
        g.fillRect(m.x + 2, barY + 2, (m.w - 4) * (values[i] / 100), m.barH - 4);
      } else {
        this._text(m.x + m.w, m.y, B.notTested, { fontSize: '12px', color: C.dimText }).setOrigin(1, 0);
      }
    });
    const tried = Object.entries(this._t.tried)
      .map(([outcome, label]) => `${label}: ${progress.seen.includes(outcome) ? B.tried : B.notTried}`);
    this._text(L.tried.x, L.tried.y, tried.join('\n'), {
      fontSize: '13px', color: C.dimText, wordWrap: { width: L.tried.w },
    });
  }

  _track() {
    const s = this.layout.slider;
    const x = s.x + s.buttonW + s.trackPad;
    return { x, w: s.w - 2 * (s.buttonW + s.trackPad), y: s.y + s.buttonH / 2 };
  }

  _drawSlider() {
    const s = this.layout.slider;
    this._button('less', s.x, s.y, s.buttonW, s.buttonH, B.less, () => this._nudge(-1), { fontSize: 22 });
    this._button('more', s.x + s.w - s.buttonW, s.y, s.buttonW, s.buttonH, B.more, () => this._nudge(1), { fontSize: 22 });
    const t = this._track();
    const share = (this._setting - SETTING_MIN) / (SETTING_MAX - SETTING_MIN);
    const g = this._graphics();
    g.fillStyle(C.insetEdge, 1);
    g.fillRect(t.x, t.y - 4, t.w, 8);
    g.fillStyle(C.amber, 1);
    g.fillCircle(t.x + t.w * share, t.y, s.knobR);
    const zone = this._add(this.add.zone(t.x + t.w / 2, t.y, t.w + s.knobR * 2, s.buttonH).setInteractive({ useHandCursor: true }));
    zone.on('pointerdown', (pointer) => { this._pointing(); this._dragging = true; this._slideTo(pointer.worldX); });
    this._text(t.x, s.y + s.h - 16, this._t.sliderLow, { fontSize: '12px', color: C.dimText });
    this._text(t.x + t.w, s.y + s.h - 16, this._t.sliderHigh, { fontSize: '12px', color: C.dimText }).setOrigin(1, 0);
  }

  _drawFocus() {
    const live = this._controls.filter((c) => !c.disabled && c.id !== 'close');
    let c = this._controls.find((k) => k.id === this._focusId && !k.disabled);
    if (!c) {
      c = live.find((k) => k.id === 'next') || live.find((k) => /^(guess_|name_)/.test(k.id)) || live.find((k) => k.id === 'test') || live[0];
      this._focusId = c?.id || null;
    }
    if (!c || !this._keys) return;
    const g = this._graphics();
    g.lineStyle(3, C.focus, 1);
    g.strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  /** A mouse or finger needs no ring. */
  _pointing() {
    if (!this._keys) return;
    this._keys = false;
    this._dirty = true;
  }

  _onKey(ev) {
    const k = ev.key;
    if (k === 'Escape') { this._close(); return; }
    if (!KEYS.includes(k)) return;
    ev.preventDefault?.();
    // The first key shows the ring and presses nothing.
    if (!this._keys) {
      this._keys = true;
      this._dirty = true;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight') return;
    }
    if (k === 'ArrowLeft') this._nudge(-1);
    else if (k === 'ArrowRight') this._nudge(1);
    else if (k === 'ArrowUp' || (k === 'Tab' && ev.shiftKey)) this._moveFocus(-1);
    else if (k === 'ArrowDown' || k === 'Tab') this._moveFocus(1);
    else {
      const c = this._controls.find((x) => x.id === this._focusId);
      if (c && !c.disabled) c.onClick();
    }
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
    if (!this.layout) return [];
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
    const points = this._controls.map(at);
    if (this.layout.slider) {
      const t = this._track();
      points.push(
        at({ id: 'track_start', x: t.x, y: t.y, w: 0, h: 0 }),
        at({ id: 'track_mid', x: t.x + t.w / 2, y: t.y, w: 0, h: 0 }),
        at({ id: 'track_end', x: t.x + t.w, y: t.y, w: 0, h: 0 }),
      );
    }
    return points;
  }

  /** Every piece of writing on the screen. */
  debugWords() {
    return this._layer.list.filter((o) => o.type === 'Text' && o.text).map((o) => o.text);
  }

  /** Sentences that collide with each other or leave the panel. */
  debugTextProblems() {
    const p = this.layout.panel;
    const texts = this._layer.list
      .filter((o) => o.type === 'Text' && o.text)
      .map((o) => ({ text: o.text.slice(0, 40), b: o.getBounds() }));
    const problems = texts
      .filter(({ b }) => b.x < p.x || b.y < p.y || b.right > p.x + p.w || b.bottom > p.y + p.h)
      .map(({ text }) => `outside the panel: ${text}`);
    texts.forEach((a, i) => texts.slice(i + 1).forEach((c) => {
      const w = Math.min(a.b.right, c.b.right) - Math.max(a.b.x, c.b.x);
      const h = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.y, c.b.y);
      if (w > 1 && h > 1) problems.push(`overlap: ${a.text} / ${c.text}`);
    }));
    return problems;
  }

  /** Where the story line starts, in CSS pixels. */
  debugStoryTop() {
    const cam = this.cameras.main;
    const box = this.game.canvas.getBoundingClientRect();
    return (this.layout.message.y - cam.worldView.y) * cam.zoom * (box.height / this.game.canvas.height) + box.top;
  }

  debugState() {
    const p = this._progress();
    const shown = this._ridden === this._setting
      ? getMotorcycleSystem(this._systemId).run(this._ridden) : null;
    return { tones: METER_TONES[this._systemId]?.[shown?.outcome] ?? null, step: this._step(p), seen: p.seen, setting: this._setting, ridden: this._ridden, message: this._message,
      line: this._lines()[this._at] ?? '', unread: this._unread(),
      ring: this._keys ? this._focusId : null };
  }
}
