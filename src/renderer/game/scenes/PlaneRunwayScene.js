/**
 * PlaneRunwayScene — airplane quest 1, the runway problem (PLANE-4).
 *
 * Predict (longer or shorter up high), test (runway slider, two airfields),
 * name. All rules live in systems/planeRunwayQuest.js and planeFlight.js;
 * all words in data/planeText.js; every position comes from
 * public/layouts/plane-runway.layout.json. The art is drawn placeholders.
 *
 * Not part of the main game yet: it is reached from the preview route
 * (pages/PlanePreviewPage.jsx). It can also be launched over a paused scene
 * like the other benches, with startPlaneRunway().
 *
 * Input: mouse / touch, keyboard (arrows or Tab move the focus ring, Enter
 * or Space presses, Esc leaves when launched over a scene). No speech.
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { planeStore } from '../systems/planeStore.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_COMMON_TEXT as COMMON } from '../data/planeText.js';
import { RUNWAY, takeoff } from '../systems/planeFlight.js';
import {
  EVIDENCE_IDS, getRunwayQuest, runwayPhase, predictRunway, setRunwayPlace,
  setRunwayLength, testRunway, canName, finishRunway, RUNWAY_SOLVED,
} from '../systems/planeRunwayQuest.js';
import { PLANE_RUNWAY_TEXT as TEXT } from '../data/planeText.js';

export const PLANE_RUNWAY_SCENE_KEY = 'PlaneRunwayScene';
export const PLANE_RUNWAY_LAYOUT_KEY = 'planeRunwayLayout';
export const PLANE_RUNWAY_LAYOUT_PATH = 'layouts/plane-runway.layout.json';

const ROLL_MS = 1800;
const FONT = 'sans-serif';
// The benches' warm workshop palette.
const C = Object.freeze({
  dim: 0x120c08, panel: 0x2b1d14, panelEdge: 0x5b3a22, inset: 0x38261a, insetEdge: 0x6b4a30,
  chip: 0x4a3322, chipEdge: 0x7a5636, amber: 0xf2a93b, amberEdge: 0xffd27a,
  cream: '#f1e3c4', dimText: '#c4ad86', darkText: '#2b1a0a', title: '#ffd27a',
  goodText: '#9be07a', badText: '#ff9a84', warnText: '#f7c561', focus: 0xfff1b8,
});

/** Open the quest over a running scene. Returns true if it was launched. */
export function startPlaneRunway(scene) {
  if (!scene?.scene) return false;
  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(PLANE_RUNWAY_SCENE_KEY, { returnSceneKey });
  return true;
}

export default class PlaneRunwayScene extends Phaser.Scene {
  constructor() {
    super({ key: PLANE_RUNWAY_SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || null;
    this._controls = [];
    this._focusIndex = 0;
    this._ringOn = false;    // the focus ring waits for a key press
    this._answers = null;    // which set of answers is on screen
    this._ring = null;       // the control the ring is drawn on
    this._dirty = true;
    this._roll = null;       // { t, result, next } while the plane is rolling
    this._result = null;     // last finished run
    this._naming = false;
  }

  preload() {
    if (!this.cache.json.exists(PLANE_RUNWAY_LAYOUT_KEY)) {
      this.load.json(PLANE_RUNWAY_LAYOUT_KEY, PLANE_RUNWAY_LAYOUT_PATH);
    }
  }

  create() {
    // Always from the store: another quest may have written since.
    this.registry.set('gameState', planeStore(this.registry).load());
    const cam = this.cameras.main;
    this._design = loadResponsiveLayout(this, PLANE_RUNWAY_LAYOUT_KEY);
    this.layout = this._design.objects;

    if (Math.min(cam.width, cam.height) < 500) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }

    // Phaser's cached canvas position can be stale on the first frames, which
    // sends an early tap to the wrong place.
    this.scale.updateBounds();
    this.registry.set('overlayOpen', true);
    this.events.once('shutdown', () => this.registry.set('overlayOpen', false));
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this._refit, this));
    this.input.keyboard?.on('keydown', this._onKey, this);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', this._onKey, this));

    const fit = applyOverlayCameraFit(this, this._design);
    const b = fit.cover;
    this._dimRect = this.add.rectangle(b.x + b.width / 2, b.y + b.height / 2, b.width, b.height, C.dim, 1).setDepth(100);
    this._dimRect.setInteractive();
    this._layer = this.add.container(0, 0).setDepth(110);
    this._render();
  }

  update(_time, delta) {
    if (this._roll) {
      this._roll.t = Math.min(1, this._roll.t + delta / ROLL_MS);
      this._drawPlane();
      if (this._roll.t >= 1) this._land();
    }
    if (this._dirty) this._render();
  }

  // ── plumbing ───────────────────────────────────────────────────────────────

  _refit() {
    if (!this.cameras?.main || !this._design) return;
    // A new screen shape may want a different layout block: start over (the
    // quest's progress is in the save). Otherwise only refit the camera, so
    // a roll in progress is not thrown away.
    const next = loadResponsiveLayout(this, PLANE_RUNWAY_LAYOUT_KEY);
    if (next.designWidth !== this._design.designWidth || next.designHeight !== this._design.designHeight) {
      this.scene.restart({ returnSceneKey: this._returnSceneKey });
      return;
    }
    stretchOverlayDim(this._dimRect, applyOverlayCameraFit(this, this._design));
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _commit(next) {
    this.registry.set('gameState', next);
    planeStore(this.registry).save(next);
    this._dirty = true;
  }

  _close() {
    if (!this._returnSceneKey) return; // the preview has nothing to go back to
    this.scene.stop(PLANE_RUNWAY_SCENE_KEY);
    this.scene.resume(this._returnSceneKey);
  }

  // ── actions ────────────────────────────────────────────────────────────────

  _predict(choice) { this._commit(predictRunway(this._gs(), choice)); }

  _setPlace(place) {
    this._result = null;
    this._commit(setRunwayPlace(this._gs(), place));
  }

  _setLength(length) {
    this._result = null;
    this._commit(setRunwayLength(this._gs(), length));
  }

  _takeOff() {
    const { state, result } = testRunway(this._gs());
    if (!result) return;
    // Recorded now, shown when the plane reaches the end of the run.
    this._roll = { t: 0, result, next: state };
    this._result = null;
    this._dirty = true;
  }

  _land() {
    const { result, next } = this._roll;
    this._roll = null;
    this._result = result;
    this._commit(next);
  }

  _openName() { this._naming = true; this._focusIndex = 0; this._dirty = true; }

  _finish() {
    this._naming = false;
    // Leave the picture on the success, not on the last thing tried.
    this._result = takeoff(RUNWAY_SOLVED);
    this._commit(finishRunway(this._gs()));
  }

  // ── drawing helpers ────────────────────────────────────────────────────────

  _add(obj) { this._layer.add(obj); return obj; }

  _text(x, y, str, style = {}) {
    return this._add(this.add.text(x, y, str, { fontFamily: FONT, fontSize: '15px', color: C.cream, ...style }));
  }

  _box(r, fill, edge) {
    const g = this.add.graphics();
    g.fillStyle(edge, 1).fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle(fill, 1).fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    return this._add(g);
  }

  /** Every pressable thing: mouse, touch and keyboard share this list. */
  _button(id, x, y, w, h, label, onClick, { selected = false, disabled = false, fontSize = 16 } = {}) {
    const fill = disabled ? 0x2e2218 : selected ? C.amber : C.chip;
    const edge = disabled ? 0x44301f : selected ? C.amberEdge : C.chipEdge;
    this._box({ x, y, w, h }, fill, edge);
    const color = disabled ? '#7d6a52' : selected ? C.darkText : C.cream;
    this._text(x + w / 2, y + h / 2, label, {
      fontSize: `${fontSize}px`, fontStyle: 'bold', color, align: 'center', wordWrap: { width: w - 10 },
    }).setOrigin(0.5);
    const zone = this._add(this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: !disabled }));
    const control = { id, x, y, w, h, label, disabled, onClick };
    zone.on('pointerdown', () => {
      if (disabled) return;
      this._focusIndex = this._controls.indexOf(control);
      this._ringOn = false;
      this._dirty = true;
      onClick();
    });
    this._controls.push(control);
    return control;
  }

  // ── render ─────────────────────────────────────────────────────────────────

  _render() {
    this._dirty = false;
    const prevId = this._controls[this._focusIndex]?.id || null;
    this._layer.removeAll(true);
    this._controls = [];
    this._planeG = null;

    const L = this.layout;
    const q = getRunwayQuest(this._gs());
    const phase = runwayPhase(this._gs());
    this._q = q;

    this._box(L.panel, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, TEXT.title, { fontSize: '22px', fontStyle: 'bold', color: C.title });
    if (this._returnSceneKey) {
      this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, TEXT.close, () => this._close());
    }
    // "You solved it" never sits over a miss tried afterwards.
    const shown = this._roll?.result || this._result;
    const story = phase === 'done' && shown && shown.outcome !== 'good' ? TEXT.story.test : TEXT.story[phase];
    this._text(L.story.x, L.story.y, story, { wordWrap: { width: L.story.w } });
    this._drawField();

    // New answers start with no ring, so none of them looks chosen.
    const answers = phase === 'predict' ? 'predict' : null;
    if (answers && answers !== this._answers) this._ringOn = false;
    this._answers = answers;

    if (phase === 'predict') this._drawPredict();
    else if (this._naming) this._drawName();
    else this._drawTest(phase);

    // Keep the ring on the same control even while it is disabled (the plane
    // is rolling), so a keyboard player can press "Take off!" again after.
    const keep = prevId ? this._controls.findIndex((c) => c.id === prevId) : -1;
    this._focusIndex = keep >= 0 ? keep : Math.max(0, this._controls.findIndex((c) => !c.disabled && c.id !== 'close'));
    this._drawFocus();
  }

  _drawFocus() {
    const c = this._controls[this._focusIndex];
    this._ring = null;
    if (!this._ringOn || !c || c.disabled) return;
    this._ring = c.id;
    const g = this.add.graphics();
    g.lineStyle(3, C.focus, 1).strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this._add(g);
  }

  /** Placeholder landscape: sky, peaks, terraced fields, dirt runway. */
  _drawField() {
    const f = this.layout.field;
    const { place, length } = this._q;
    const high = place === 'high';
    const ground = f.y + Math.round(f.h * 0.6);
    const g = this.add.graphics();
    g.fillStyle(high ? 0x9cc4e4 : 0xbfe3d0, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(high ? 0x7d8fa6 : 0x5f9a6a, 1);
    const peak = high ? f.h * 0.52 : f.h * 0.24;
    for (let i = 0; i < 4; i += 1) {
      const x = f.x + (i * f.w) / 4;
      g.fillTriangle(x, ground, x + f.w / 8, ground - peak, x + f.w / 4, ground);
    }
    g.fillStyle(high ? 0x8f9a5a : 0x4f8f3f, 1).fillRect(f.x, ground, f.w, f.y + f.h - ground);

    // The runway grows to the right; each step takes one terrace beside it.
    const { start, step } = this._track();
    g.fillStyle(0xb98d5c, 1).fillRect(start, ground + 8, step * length, 20);
    for (let i = 0; i < RUNWAY.max; i += 1) {
      const x = start + i * step + 2;
      const taken = i < length;
      const over = taken && i >= RUNWAY.terraceBudget;
      g.fillStyle(over ? 0xc0553f : taken ? 0x9c7a50 : 0x6fae45, 1);
      g.fillRect(x, ground + 36, step - 4, 14);
      g.fillRect(x, ground + 54, step - 4, 14);
      if (!taken) {
        g.fillStyle(0xd9e89a, 1).fillRect(x, ground + 39, step - 4, 3);
        g.fillRect(x, ground + 57, step - 4, 3);
      }
    }
    this._add(g);
    this._text(f.x + 8, f.y + 6, TEXT.field[place], { fontStyle: 'bold', color: C.darkText });

    this._planeG = this._add(this.add.graphics());
    this._drawPlane();
  }

  /** Where the runway starts and how wide one step is, inside the field. */
  _track() {
    const f = this.layout.field;
    const start = f.x + Math.round(f.w * 0.08);
    return { start, step: Math.floor((f.w * 0.78) / RUNWAY.max), ground: f.y + Math.round(f.h * 0.6) };
  }

  _drawPlane() {
    const g = this._planeG;
    if (!g) return;
    const { start, step, ground } = this._track();
    const length = this._q.length;
    const end = start + step * length;
    let x = start + 16;
    let y = ground + 4;
    const result = this._roll?.result || this._result;
    if (result) {
      const t = this._roll ? this._roll.t : 1;
      const run = Math.min(1, t / 0.75);
      const after = Math.max(0, (t - 0.75) / 0.25);
      x = start + 16 + (end - start - 16) * run * run;   // speeding up
      if (result.liftsOff) {
        x += after * 40;
        y -= after * 60;
      } else {
        x += after * 26;
        y += after * 22;                                   // off the end
      }
    }
    const f = this.layout.field;
    x = Math.min(x, f.x + f.w - 24);                       // stay in the picture
    g.clear();
    g.fillStyle(0xd84a38, 1).fillRoundedRect(x - 22, y - 8, 40, 13, 6);
    g.fillTriangle(x - 22, y - 8, x - 22, y - 20, x - 10, y - 8);
    g.fillStyle(0xf1e3c4, 1).fillRect(x - 10, y - 4, 22, 5);
    g.fillStyle(0x2a1a14, 1).fillRect(x + 18, y - 9, 3, 15);
    g.fillCircle(x - 8, y + 8, 4);
    g.fillCircle(x + 10, y + 8, 4);
  }

  _drawPredict() {
    const { question, choices } = this.layout;
    this._text(question.x, question.y, TEXT.predict.question, { fontSize: '18px', wordWrap: { width: question.w } });
    const { x, y, w, h, gap, stacked } = choices;
    const cw = stacked ? w : (w - gap) / 2;
    this._button('predict_longer', x, y, cw, h, TEXT.predict.longer, () => this._predict('longer'), { fontSize: 20 });
    this._button('predict_shorter', stacked ? x : x + cw + gap, stacked ? y + h + gap : y, cw, h,
      TEXT.predict.shorter, () => this._predict('shorter'), { fontSize: 20 });
  }

  _drawTest(phase) {
    const L = this.layout;
    const q = this._q;
    const rolling = Boolean(this._roll);

    const half = (L.places.w - 8) / 2;
    ['low', 'high'].forEach((place, i) => {
      this._button(`place_${place}`, L.places.x + i * (half + 8), L.places.y, half, L.places.h,
        TEXT.places[place], () => this._setPlace(place), { selected: q.place === place, disabled: rolling, fontSize: 14 });
    });

    const s = L.slider;
    this._button('shorter', s.x, s.y, s.buttonW, s.h, TEXT.runway.shorter, () => this._setLength(q.length - 1),
      { disabled: rolling || q.length <= RUNWAY.min, fontSize: 24 });
    this._button('longer', s.x + s.w - s.buttonW, s.y, s.buttonW, s.h, TEXT.runway.longer, () => this._setLength(q.length + 1),
      { disabled: rolling || q.length >= RUNWAY.max, fontSize: 24 });
    const trackX = s.x + s.buttonW + 8;
    const seg = (s.w - 2 * s.buttonW - 16) / RUNWAY.max;
    const g = this.add.graphics();
    for (let i = 0; i < RUNWAY.max; i += 1) {
      g.fillStyle(i < q.length ? C.amber : C.chip, 1).fillRect(trackX + i * seg + 1, s.y + 22, seg - 2, s.h - 26);
    }
    this._add(g);
    this._text(s.x + s.w / 2, s.y + 10, TEXT.runway.label, { fontSize: '13px', color: C.dimText }).setOrigin(0.5);
    for (let i = 0; i < RUNWAY.max && !rolling; i += 1) {
      const zone = this._add(this.add.zone(trackX + i * seg + seg / 2, s.y + s.h / 2, seg, s.h).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => this._setLength(i + 1));
    }

    this._text(L.cost.x, L.cost.y, TEXT.cost(q.length, q.length * RUNWAY.workDaysPerStep, RUNWAY.terraceBudget), {
      fontSize: '13px', color: q.length > RUNWAY.terraceBudget ? C.badText : C.warnText, wordWrap: { width: L.cost.w },
    });

    const k = L.checklist;
    this._box(k, C.inset, C.insetEdge);
    this._text(k.x + 8, k.y + 5, TEXT.checklist.title, { fontSize: '13px', fontStyle: 'bold', color: C.dimText });
    const rowH = (k.h - 26) / EVIDENCE_IDS.length;
    EVIDENCE_IDS.forEach((id, i) => {
      this._text(k.x + 8, k.y + 24 + i * rowH, `${q.seen[id] ? '[x]' : '[  ]'} ${TEXT.checklist[id]}`, {
        fontSize: '13px', color: q.seen[id] ? C.goodText : C.cream,
      });
    });

    const r = L.result;
    const outcome = this._result?.outcome;
    this._text(r.x + 4, r.y + 4, TEXT.result[outcome || 'idle'], {
      fontStyle: 'bold', wordWrap: { width: r.w - 8 },
      color: outcome === 'good' ? C.goodText : outcome === 'ran_off' ? C.badText : outcome ? C.warnText : C.dimText,
    });

    const f = L.footer;
    if (phase !== 'done' && canName(this._gs())) {
      const half2 = (f.w - 10) / 2;
      this._button('takeoff', f.x, f.y, half2, f.h, rolling ? TEXT.rolling : TEXT.takeOff, () => this._takeOff(), { disabled: rolling });
      this._button('name', f.x + half2 + 10, f.y, half2, f.h, TEXT.nameButton, () => this._openName(),
        { selected: true, disabled: rolling, fontSize: 14 });
    } else if (phase === 'done' && !this._returnSceneKey && this.scene.manager.keys[PLANE_SCENE_KEYS.stall]) {
      // On the preview, the way on to the next quest.
      const half2 = (f.w - 10) / 2;
      this._button('takeoff', f.x, f.y, half2, f.h, rolling ? TEXT.rolling : TEXT.takeOff, () => this._takeOff(), { disabled: rolling });
      this._button('lesson', f.x + half2 + 10, f.y, half2, f.h, COMMON.nextLesson,
        () => this.scene.start(PLANE_SCENE_KEYS.stall), { selected: true, disabled: rolling });
    } else {
      this._button('takeoff', f.x, f.y, f.w, f.h, rolling ? TEXT.rolling : TEXT.takeOff, () => this._takeOff(),
        { selected: true, disabled: rolling, fontSize: 18 });
    }
  }

  _drawName() {
    const card = this.layout.nameCard;
    this._box(card, C.inset, C.insetEdge);
    const wrap = { width: card.w - 24 };
    let y = card.y + 10;
    const line = (str, style) => {
      const t = this._text(card.x + 12, y, str, { wordWrap: wrap, ...style });
      y += t.height + 8;
    };
    line(TEXT.name.title, { fontSize: '18px', fontStyle: 'bold', color: C.title });
    line(TEXT.name.body, {});
    line(TEXT.name.trade, { color: C.warnText });
    line(this._q.prediction === 'longer' ? TEXT.name.predictedRight : TEXT.name.predictedWrong, { color: C.goodText });
    const f = this.layout.footer;
    this._button('gotit', f.x, f.y, f.w, f.h, TEXT.name.gotIt, () => this._finish(), { selected: true, fontSize: 18 });
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  _onKey(ev) {
    if (ev.key === 'Escape') { this._close(); return; }
    const used = ['Enter', ' ', 'Tab', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
    if (!used.includes(ev.key)) return;
    // The first key only shows the ring: nobody presses what they cannot see.
    if (!this._ringOn) {
      this._ringOn = true;
      this._dirty = true;
      ev.preventDefault?.();
      return;
    }
    if (ev.key === 'Enter' || ev.key === ' ') {
      const c = this._controls[this._focusIndex];
      if (c && !c.disabled) c.onClick();
      ev.preventDefault?.();
      return;
    }
    let step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Tab: 1 }[ev.key];
    if (!step) return;
    if (ev.key === 'Tab' && ev.shiftKey) step = -1;
    ev.preventDefault?.();
    const n = this._controls.length;
    for (let i = 1; i <= n; i += 1) {
      const next = (this._focusIndex + step * i + n * i) % n;
      if (!this._controls[next].disabled) { this._focusIndex = next; break; }
    }
    this._dirty = true;
  }
}
