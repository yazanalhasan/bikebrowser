/**
 * MotoSteeringScene — the steering-geometry bench (MOTO-3).
 *
 * One control (the fork angle), two indicators (stays straight / turns
 * quickly), and the predict, test, name loop. An overlay in the same shape as
 * the e-bike bench.
 *
 * PREVIEW ONLY: not in SCENE_LIST and not reachable from the game. It runs
 * from moto-preview.html on the dev server (dev/motoSteeringPreview.js) and
 * keeps progress in the registry without saving, so trying it cannot touch a
 * child's save. Wiring it into progression must add saveGame in _commit.
 *
 * Rules: systems/motorcycleBench.js. Words: data/motorcycleText.js.
 * Positions: public/layouts/moto-steering.layout.json. The bike is a drawn
 * placeholder.
 *
 * Input: mouse / touch (tap or drag the slider), keyboard (left and right
 * move the fork, up / down / Tab move the focus ring, Enter or Space presses,
 * Esc leaves).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { expandSmallTapTargets } from '../systems/phoneReadable.js';
import { METER_TONES } from '../systems/motoMeterTones.js';
import {
  MOTORCYCLE_SYSTEMS, SETTING_MIN, SETTING_MAX, steeringResult, systemProgress,
  completedSystems, getMotorcycleSystem, recordPrediction, recordTest, recordName,
} from '../systems/motorcycleBench.js';
import { MOTORCYCLE_SYSTEM_TEXT, MOTO_STEERING_TEXT as T } from '../data/motorcycleText.js';
import { persistPlayState } from '../systems/playPersist.js';

export const MOTO_STEERING_SCENE_KEY = 'MotoSteeringScene';
export const MOTO_STEERING_LAYOUT_KEY = 'motoSteeringLayout';
export const MOTO_STEERING_LAYOUT_PATH = 'layouts/moto-steering.layout.json';

const SYSTEM = 'steering';
const FONT = 'sans-serif';
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Enter', ' '];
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
  dimText: '#c4ad86',
  darkText: '#2b1a0a',
  good: 0x7bbf5a,
  goodText: '#9be07a',
  warnText: '#f7c561',
  focus: 0xfff1b8,
  bad: 0xc8553d,
});
const TONE = Object.freeze({ good: C.good, mid: C.amber, bad: C.bad });

export default class MotoSteeringScene extends Phaser.Scene {
  constructor() {
    super({ key: MOTO_STEERING_SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || null;
    this._setting = data?.setting ?? Math.round((SETTING_MIN + SETTING_MAX) / 2);
    this._ridden = data?.ridden ?? null;
    this._message = data?.message ?? T.intro.join('\n');
    this._messageColor = data?.messageColor ?? C.cream;
    this._at = data?.at ?? 0;
    // Choices are shown in a shuffled order (DIALOGUE.md section 10).
    const system = getMotorcycleSystem(SYSTEM);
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
    if (!this.cache.json.exists(MOTO_STEERING_LAYOUT_KEY)) {
      this.load.json(MOTO_STEERING_LAYOUT_KEY, MOTO_STEERING_LAYOUT_PATH);
    }
  }

  create() {
    const cam = this.cameras.main;
    this._smallScreen = Math.min(cam.width, cam.height) < 500;
    this._design = loadResponsiveLayout(this, MOTO_STEERING_LAYOUT_KEY);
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

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const portrait = cam.height > cam.width;
    const compact = !portrait && cam.height < 460;
    if (portrait !== Boolean(this._design.portrait) || compact !== Boolean(this._design.compact)) {
      this.scene.restart({
        returnSceneKey: this._returnSceneKey, setting: this._setting, ridden: this._ridden,
        message: this._message, messageColor: this._messageColor, keys: this._keys, at: this._at, order: this._order,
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
    this.scene.stop(MOTO_STEERING_SCENE_KEY);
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
    const r = recordPrediction(this._gs(), SYSTEM, id);
    if (!r.ok) return;
    this._say('');
    this._commit(r.state);
  }

  _testRide() {
    const r = recordTest(this._gs(), SYSTEM, this._setting);
    if (!r.ok) { this._say(T.guessFirst, C.warnText); return; }
    this._ridden = this._setting;
    const progress = systemProgress(r.state, SYSTEM);
    let text = T.outcome[r.result.outcome];
    if (progress.step === 'test' && progress.seen.length === 1) text = `${text} ${T.rideBoth}`;
    this._say(text);
    this._commit(r.state);
  }

  _name(id) {
    const r = recordName(this._gs(), SYSTEM, id);
    if (!r.ok) { this._say(T.wrongName, C.warnText); return; }
    const { prediction } = systemProgress(r.state, SYSTEM);
    const guess = prediction === 'turns_slower' ? T.guessRight : T.guessOther;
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
      this._pointing();
      this._focusId = id;
      onClick();
    });
    this._controls.push(control);
  }

  _render() {
    this._dirty = false;
    this._layer.removeAll(true);
    this._controls = [];
    const L = this.layout;
    const progress = systemProgress(this._gs(), SYSTEM);

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, T.title, { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    this._text(L.status.x, L.status.y, T.partsDone(completedSystems(this._gs()).length, MOTORCYCLE_SYSTEMS.length), {
      fontSize: '13px', color: C.dimText,
    });
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, T.close, () => this._close());

    // Story first, then the question, then the choices.
    this._text(L.message.x, L.message.y, this._lines()[this._at] ?? '', {
      fontSize: '14px', color: this._messageColor, wordWrap: { width: L.message.w },
    });
    if (this._unread()) {
      this._button('next', L.next.x, L.next.y, L.next.w, L.next.h, T.next, () => this._next(), { selected: true });
    }
    const words = MOTORCYCLE_SYSTEM_TEXT[SYSTEM];
    const step = { predict: words.question, test: T.testStep, name: T.nameStep, done: T.doneStep }[progress.step];
    this._text(L.step.x, L.step.y, step, { fontSize: '15px', fontStyle: 'bold', wordWrap: { width: L.step.w } });

    this._drawBike();
    this._drawMeters(progress);
    this._drawSlider();
    this._button('test', L.test.x, L.test.y, L.test.w, L.test.h, T.testButton, () => this._testRide(), {
      selected: progress.step === 'test', disabled: progress.step === 'predict',
    });
    this._drawChoices(progress, words);
    this._drawFocus();
  }

  _drawChoices(progress, words) {
    const c = this.layout.choices;
    let entries = [];
    let heading = '';
    if (progress.step === 'predict') {
      heading = T.guessHeading;
      entries = this._order.predictions.map((id) => ({ id: `guess_${id}`, label: words.predictions[id], press: () => this._guess(id) }));
    } else if (progress.step === 'name') {
      heading = T.nameHeading;
      entries = this._order.names.map((id) => ({ id: `name_${id}`, label: words.names[id], press: () => this._name(id) }));
    } else if (progress.step === 'done') {
      this._box(c.x, c.y + c.headH, c.w, c.btnH, C.inset, C.good);
      this._text(c.x + c.w / 2, c.y + c.headH + c.btnH / 2, words.names[progress.named], {
        fontSize: '18px', fontStyle: 'bold', color: C.goodText, align: 'center', wordWrap: { width: c.w - 16 },
      }).setOrigin(0.5);
      return;
    }
    if (!entries.length || this._unread()) return;
    this._text(c.x, c.y, heading, { fontSize: '12px', color: C.dimText });
    const n = entries.length;
    const bw = c.stacked ? c.w : (c.w - c.gap * (n - 1)) / n;
    entries.forEach((e, i) => {
      const x = c.stacked ? c.x : c.x + i * (bw + c.gap);
      const y = c.y + c.headH + (c.stacked ? i * (c.btnH + c.gap) : 0);
      this._button(e.id, x, y, bw, c.btnH, e.label, e.press, { fontSize: 14 });
    });
  }

  _drawMeters(progress) {
    const L = this.layout;
    this._box(L.meters.x, L.meters.y, L.meters.w, L.meters.h, C.inset, C.insetEdge);
    // Readings belong to the setting that was ridden; a moved fork has not been.
    const shown = this._ridden === this._setting ? steeringResult(this._ridden) : null;
    const tones = shown ? METER_TONES[SYSTEM][shown.outcome] : [];
    [['meter_stability', 'stability'], ['meter_agility', 'agility']].forEach(([key, field], i) => {
      const m = L[key];
      this._text(m.x, m.y, T[field], { fontSize: '14px', fontStyle: 'bold' });
      const barY = m.y + m.h - m.barH;
      this._box(m.x, barY, m.w, m.barH, C.panel, C.insetEdge);
      if (shown) {
        const g = this.add.graphics();
        g.fillStyle(TONE[tones[i]], 1);
        g.fillRect(m.x + 2, barY + 2, (m.w - 4) * (shown[field] / 100), m.barH - 4);
        this._add(g);
      } else {
        this._text(m.x + m.w, m.y, T.notRidden, { fontSize: '12px', color: C.dimText }).setOrigin(1, 0);
      }
    });
    const tried = (outcome) => (progress.seen.includes(outcome) ? T.tried : T.notTried);
    this._text(L.tried.x, L.tried.y, `${T.steep}: ${tried('quick')}\n${T.laidBack}: ${tried('steady')}`, {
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
    zone.on('pointerdown', (pointer) => { this._pointing(); this._dragging = true; this._slideTo(pointer.worldX); });
    this._text(t.x, s.y + s.h - 16, T.steep, { fontSize: '12px', color: C.dimText });
    this._text(t.x + t.w, s.y + s.h - 16, T.laidBack, { fontSize: '12px', color: C.dimText }).setOrigin(1, 0);
  }

  /**
   * Placeholder bike. The wheels stay put and only the fork angle moves. The
   * lean is exaggerated so a child can see it; it is not a real angle.
   */
  _drawBike() {
    const r = this.layout.bike;
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge);
    const wheelR = Math.min(r.h * 0.24, r.w * 0.13);
    const ground = r.y + r.h - r.h * 0.1;
    const wy = ground - wheelR;
    // Spaced by wheel size, so a wide box does not stretch the bike.
    const rear = r.x + r.w / 2 - wheelR * 2.4;
    const front = r.x + r.w / 2 + wheelR * 2.4;
    const rise = wheelR * 2.1;
    const lean = Phaser.Math.DegToRad(12 + (this._setting / SETTING_MAX) * 30);
    const head = { x: front - Math.tan(lean) * rise, y: wy - rise };
    const seat = { x: rear + wheelR * 0.6, y: wy - wheelR * 1.4 };
    const engine = { x: r.x + r.w / 2 - wheelR * 0.3, y: wy };

    const g = this.add.graphics();
    g.lineStyle(2, C.insetEdge, 1);
    g.lineBetween(r.x + 8, ground, r.x + r.w - 8, ground);
    [rear, front].forEach((x) => {
      g.lineStyle(6, 0x14100c, 1);
      g.strokeCircle(x, wy, wheelR);
      g.fillStyle(0x8f949b, 1);
      g.fillCircle(x, wy, 4);
    });
    g.lineStyle(4, 0xc9a368, 1);
    g.lineBetween(rear, wy, seat.x, seat.y);
    g.lineBetween(seat.x, seat.y, head.x, head.y);
    g.lineBetween(seat.x, seat.y, engine.x, engine.y);
    g.lineBetween(engine.x, engine.y, head.x, head.y);
    g.lineBetween(rear, wy, engine.x, engine.y);
    g.fillStyle(0x6e7681, 1);
    g.fillRect(engine.x - wheelR * 0.5, engine.y - wheelR * 0.8, wheelR, wheelR * 0.8);
    // The fork and handlebar.
    g.lineStyle(6, C.amber, 1);
    g.lineBetween(front, wy, head.x, head.y);
    g.lineStyle(4, 0xf1e3c4, 1);
    g.lineBetween(head.x, head.y, head.x - wheelR * 0.5, head.y - wheelR * 0.35);
    this._add(g);
  }

  _drawFocus() {
    const live = this._controls.filter((c) => !c.disabled && c.id !== 'close');
    let c = this._controls.find((k) => k.id === this._focusId && !k.disabled);
    if (!c) {
      c = live.find((k) => k.id === 'next') || live.find((k) => /^(guess_|name_)/.test(k.id)) || live.find((k) => k.id === 'test') || live[0];
      this._focusId = c?.id || null;
    }
    if (!c || !this._keys) return;
    const g = this.add.graphics();
    g.lineStyle(3, C.focus, 1);
    g.strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this._add(g);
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
    if (k === 'ArrowLeft') this._setSetting(this._setting - 1);
    else if (k === 'ArrowRight') this._setSetting(this._setting + 1);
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
    const p = systemProgress(this._gs(), SYSTEM);
    return { step: p.step, seen: p.seen, setting: this._setting, ridden: this._ridden, message: this._message,
      line: this._lines()[this._at] ?? '', unread: this._unread(),
      ring: this._keys ? this._focusId : null };
  }
}
