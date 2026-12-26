/**
 * PlaneQuestScene — the shared screen for airplane quests 2-6: intro (one
 * line per box), predict, test, name. It follows PlaneRunwayScene.
 *
 * A quest scene passes its rules (systems/planeQuest.js) and words
 * (data/planeText.js) and draws its own picture in drawPicture(). Every
 * position comes from public/layouts/plane-quest.layout.json. The art is
 * drawn placeholders.
 *
 * Input: mouse / touch, keyboard (arrows or Tab move the focus ring, Enter
 * or Space presses, Esc leaves, like the X button). No speech.
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { planeStore, PLANE_EXIT_KEY } from '../systems/planeStore.js';
import { PLANE_SCENE_KEYS, completesPlane } from '../systems/planeQuest.js';
import { PLANE_COMMON_TEXT as COMMON } from '../data/planeText.js';

export const PLANE_QUEST_LAYOUT_KEY = 'planeQuestLayout';
export const PLANE_QUEST_LAYOUT_PATH = 'layouts/plane-quest.layout.json';

const ANIM_MS = 1400;
const FONT = 'sans-serif';
export const C = Object.freeze({
  dim: 0x120c08, panel: 0x2b1d14, panelEdge: 0x5b3a22, inset: 0x38261a, insetEdge: 0x6b4a30,
  chip: 0x4a3322, chipEdge: 0x7a5636, amber: 0xf2a93b, amberEdge: 0xffd27a,
  cream: '#f1e3c4', dimText: '#c4ad86', darkText: '#2b1a0a', title: '#ffd27a',
  goodText: '#9be07a', badText: '#ff9a84', warnText: '#f7c561', focus: 0xfff1b8,
});

/** Open a quest over a running scene. Returns true if it was launched. */
export function startPlaneQuest(scene, questId) {
  const key = PLANE_SCENE_KEYS[questId];
  if (!scene?.scene || !key) return false;
  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(key, { returnSceneKey });
  return true;
}

export default class PlaneQuestScene extends Phaser.Scene {
  constructor(key, quest, text) {
    super({ key });
    this.quest = quest;
    this.words = text;
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || null;
    this._controls = [];
    this._focusIndex = 0;
    this._ringOn = false;    // the focus ring waits for a key press
    this._answers = null;    // which set of answers is on screen
    this._ring = null;       // the control the ring is drawn on
    this._dirty = true;
    this._anim = null;       // { t, result, next } while a test is playing
    this._result = null;     // last finished test
    this._lines = null;      // what the last test or slider move said
    this._moveSaid = false;  // that line came from a slider move: keep it
    this._page = 0;          // line shown in the intro or name box
    this._naming = null;     // the name step's lines, while it is open
    this._planning = false;  // the plan step is open
  }

  preload() {
    if (!this.cache.json.exists(PLANE_QUEST_LAYOUT_KEY)) {
      this.load.json(PLANE_QUEST_LAYOUT_KEY, PLANE_QUEST_LAYOUT_PATH);
    }
  }

  create() {
    // Always from the store: another quest may have written since.
    this.registry.set('gameState', planeStore(this.registry).load());
    this._returning = this.quest.get(this._gs()).introSeen;
    const cam = this.cameras.main;
    this._design = loadResponsiveLayout(this, PLANE_QUEST_LAYOUT_KEY);
    this.layout = this._design.objects;

    if (Math.min(cam.width, cam.height) < 500) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }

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
    if (this._anim) {
      this._anim.t = Math.min(1, this._anim.t + delta / ANIM_MS);
      this._drawMoving();
      if (this._anim.t >= 1) this._land();
    }
    if (this._dirty) this._render();
  }

  // ── plumbing ───────────────────────────────────────────────────────────────

  _refit() {
    if (!this.cameras?.main || !this._design) return;
    const next = loadResponsiveLayout(this, PLANE_QUEST_LAYOUT_KEY);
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
    if (!this._returnSceneKey) { this.registry.get(PLANE_EXIT_KEY)?.(); return; }
    this.scene.stop();
    this.scene.resume(this._returnSceneKey);
  }

  // ── actions ────────────────────────────────────────────────────────────────

  _predict(choice) { this._commit(this.quest.predict(this._gs(), choice)); }

  _set(name, value) {
    const { state, line } = this.quest.set(this._gs(), name, value);
    this._result = null;
    // What a slider move said stays up until the next test.
    if (line) this._lines = this.words.lines[line];
    else if (!this._moveSaid) this._lines = null;
    this._moveSaid = this._moveSaid || Boolean(line);
    this._commit(state);
  }

  _runTest() {
    const { state, result } = this.quest.test(this._gs());
    if (!result) return;
    // Recorded now, shown when the picture finishes moving.
    this._anim = { t: 0, result, next: state };
    this._result = null;
    this._lines = null;
    this._moveSaid = false;
    this._dirty = true;
  }

  _land() {
    const { result, next } = this._anim;
    this._anim = null;
    this._result = result;
    this._lines = this.words.lines[result.line];
    this._commit(next);
  }

  _choosePlan(choice) {
    const { state, right } = this.quest.choosePlan(this._gs(), choice);
    this._lines = this.words.lines[`plan_${choice}`];
    if (!right) { this._dirty = true; return; }
    // Fly it: the plan's own test run, with its lines.
    this._planning = false;
    this.registry.set('gameState', state);
    const run = this.quest.test(state);
    this._anim = { t: 0, result: run.result, next: run.state };
    this._result = null;
    this._lines = null;
    planeStore(this.registry).save(state);
    this._dirty = true;
  }

  _openName() {
    const q = this.quest.get(this._gs());
    const W = this.words;
    this._naming = [
      ...W.name,
      W.feedback[q.prediction],
      [COMMON.notebook, W.notebook],
      ...(W.jamilla ? [['Jamilla', W.jamilla]] : []),
      ...(completesPlane(this._gs(), this.quest.id) ? COMMON.complete : []),
    ];
    this._page = 0;
    this._focusIndex = 0;
    this._dirty = true;
  }

  _finish() {
    this._naming = null;
    const next = this.quest.finish(this._gs());
    // Leave the picture on the success, not on the last thing tried.
    this._result = this.quest.run(this.quest.get(next));
    this._lines = this.words.lines[this._result.line];
    this._moveSaid = false;
    this._commit(next);
  }

  _turnPage(lines, onLast) {
    if (this._page < lines.length - 1) {
      this._page += 1;
      this._dirty = true;
      return;
    }
    this._page = 0;
    onLast();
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

  /** The placeholder plane, nose to the right, turned by `angle` radians. */
  drawPlane(g, x, y, angle = 0, scale = 1) {
    g.save();
    g.translateCanvas(x, y);
    g.rotateCanvas(angle);
    g.scaleCanvas(scale, scale);
    g.fillStyle(0xd84a38, 1).fillRoundedRect(-22, -8, 40, 13, 6);
    g.fillTriangle(-22, -8, -22, -20, -10, -8);
    g.fillStyle(0xf1e3c4, 1).fillRect(-10, -4, 22, 5);
    g.fillStyle(0x2a1a14, 1).fillRect(18, -9, 3, 15);
    g.fillCircle(-8, 8, 4);
    g.fillCircle(10, 8, 4);
    g.restore();
  }

  /** A quest scene draws its picture inside the field rect. */
  drawPicture() {}

  /** Words that sit on the picture. */
  drawLabels() {}

  _view() {
    const q = this.quest.get(this._gs());
    return { q, result: this._anim?.result || this._result, t: this._anim ? this._anim.t : 1 };
  }

  _drawMoving() {
    if (!this._pictureG) return;
    this._pictureG.clear();
    this.drawPicture(this._pictureG, this.layout.field, this._view());
  }

  // ── render ─────────────────────────────────────────────────────────────────

  _render() {
    this._dirty = false;
    const prevId = this._controls[this._focusIndex]?.id || null;
    this._layer.removeAll(true);
    this._controls = [];

    const L = this.layout;
    const W = this.words;
    const phase = this.quest.phase(this._gs());

    this._box(L.panel, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, W.title, { fontSize: '22px', fontStyle: 'bold', color: C.title });
    if (this._returnSceneKey || this.registry.get(PLANE_EXIT_KEY)) {
      this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, COMMON.close, () => this._close());
    }
    let story = '';
    // "You did it" never sits over a stall or a miss tried afterwards.
    const shown = this._view().result;
    if (phase === 'done') story = shown && this.quest.failed(shown) ? W.story.test : W.story.done;
    else if (phase === 'test') story = this._returning ? `${W.again[0]}: ${W.again[1]}` : W.story.test;
    this._text(L.story.x, L.story.y, story, { wordWrap: { width: L.story.w } });

    this._pictureG = this._add(this.add.graphics());
    this._drawMoving();
    this.drawLabels(L.field, this._view());

    // New answers start with no ring, so none of them looks chosen.
    const answers = phase === 'predict' ? 'predict' : this._planning ? 'plan' : null;
    if (answers && answers !== this._answers) this._ringOn = false;
    this._answers = answers;

    if (phase === 'intro') this._drawBox(W.intro, COMMON.next, () => this._commit(this.quest.seeIntro(this._gs())));
    else if (phase === 'predict') this._drawPredict();
    else if (this._naming) this._drawBox(this._naming, COMMON.gotIt, () => this._finish());
    else if (this._planning) this._drawPlan();
    else this._drawTest(phase);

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

  /** One speaker and one line in a box; the footer button turns the page. */
  _drawBox(lines, lastLabel, onLast) {
    const card = this.layout.nameCard;
    this._box(card, C.inset, C.insetEdge);
    const [speaker, line] = lines[this._page];
    this._text(card.x + 12, card.y + 10, speaker, { fontSize: '16px', fontStyle: 'bold', color: C.title });
    this._text(card.x + 12, card.y + 42, line, { fontSize: '18px', wordWrap: { width: card.w - 24 } });
    const f = this.layout.footer;
    const last = this._page === lines.length - 1;
    this._button(last ? 'last' : 'next', f.x, f.y, f.w, f.h, last ? lastLabel : COMMON.next,
      () => this._turnPage(lines, onLast), { selected: true, fontSize: 18 });
  }

  _drawPredict() {
    const { question, choices } = this.layout;
    this._text(question.x, question.y, `${COMMON.thinking}: ${this.words.question}`, {
      fontSize: '17px', wordWrap: { width: question.w },
    });
    const { x, y, w, h, gap, stacked } = choices;
    const list = this.quest.choices;
    const cw = stacked ? w : (w - gap * (list.length - 1)) / list.length;
    list.forEach((choice, i) => {
      this._button(`predict_${choice}`, stacked ? x : x + i * (cw + gap), stacked ? y + i * (h + gap) : y, cw, h,
        this.words.choices[choice], () => this._predict(choice), { fontSize: 16 });
    });
  }

  /** The question and its answers share the box under the picture. */
  _drawPlan() {
    const card = this.layout.nameCard;
    const P = this.words.plan;
    this._box(card, C.inset, C.insetEdge);
    const said = (this._lines || [['Narrator', P.question]]);
    let y = card.y + 8;
    for (const [speaker, line] of said) {
      const t = this._text(card.x + 12, y, `${speaker}: ${line}`, { fontSize: '15px', wordWrap: { width: card.w - 24 } });
      y += t.height + 4;
    }
    const gap = 6;
    const h = 36;
    const list = this.quest.plan.choices;
    list.forEach((choice, i) => {
      this._button(`plan_${choice}`, card.x + 12, card.y + card.h - (list.length - i) * (h + gap), card.w - 24, h,
        P.choices[choice], () => this._choosePlan(choice), { fontSize: 14 });
    });
  }

  _drawToggle(name, q, busy) {
    const r = this.layout.places;
    const values = this.quest.controls[name].values;
    const w = (r.w - 8 * (values.length - 1)) / values.length;
    values.forEach((value, i) => {
      this._button(`${name}_${value}`, r.x + i * (w + 8), r.y, w, r.h, this.words.toggle[value],
        () => this._set(name, value), { selected: q[name] === value, disabled: busy, fontSize: 14 });
    });
  }

  _drawSlider(name, q, busy) {
    const s = this.layout.slider;
    const { min, max } = this.quest.controls[name];
    const steps = max - min + 1;
    const value = q[name];
    this._button('less', s.x, s.y, s.buttonW, s.h, '-', () => this._set(name, value - 1),
      { disabled: busy || value <= min, fontSize: 24 });
    this._button('more', s.x + s.w - s.buttonW, s.y, s.buttonW, s.h, '+', () => this._set(name, value + 1),
      { disabled: busy || value >= max, fontSize: 24 });
    const trackX = s.x + s.buttonW + 8;
    const seg = (s.w - 2 * s.buttonW - 16) / steps;
    const g = this.add.graphics();
    for (let i = 0; i < steps; i += 1) {
      g.fillStyle(i <= value - min ? C.amber : C.chip, 1).fillRect(trackX + i * seg + 1, s.y + 26, seg - 2, s.h - 30);
    }
    this._add(g);
    this._text(s.x + s.w / 2, s.y + 11, `${this.words.slider.label}: ${this.words.slider.marks[value - min]}`, {
      fontSize: '13px', color: C.cream,
    }).setOrigin(0.5);
    for (let i = 0; i < steps && !busy; i += 1) {
      const zone = this._add(this.add.zone(trackX + i * seg + seg / 2, s.y + s.h / 2, seg, s.h).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => this._set(name, min + i));
    }
  }

  _drawTest(phase) {
    const L = this.layout;
    const q = this.quest.get(this._gs());
    const busy = Boolean(this._anim);
    for (const [name, c] of Object.entries(this.quest.controls)) {
      if (c.values) this._drawToggle(name, q, busy);
      else this._drawSlider(name, q, busy);
    }

    const k = L.checklist;
    this._box(k, C.inset, C.insetEdge);
    this._text(k.x + 8, k.y + 5, COMMON.findOut, { fontSize: '13px', fontStyle: 'bold', color: C.dimText });
    const rowH = (k.h - 26) / this.quest.evidence.length;
    this.quest.evidence.forEach((id, i) => {
      this._text(k.x + 8, k.y + 24 + i * rowH, `${q.seen[id] ? '[x]' : '[  ]'} ${this.words.checklist[id]}`, {
        fontSize: '13px', color: q.seen[id] ? C.goodText : C.cream,
      });
    });

    this._drawResult();

    const f = L.footer;
    const next = PLANE_SCENE_KEYS[Object.keys(PLANE_SCENE_KEYS)[Object.keys(PLANE_SCENE_KEYS).indexOf(this.quest.id) + 1]];
    const label = busy ? this.words.busy : this.words.action;
    const offerName = phase !== 'done' && this.quest.canName(this._gs());
    const offerPlan = phase !== 'done' && Boolean(this.quest.plan?.ready(q));
    const offerNext = phase === 'done' && !this._returnSceneKey && Boolean(next && this.scene.manager.keys[next]);
    const half = (f.w - 10) / 2;
    this._button('action', f.x, f.y, offerName || offerNext || offerPlan ? half : f.w, f.h, label, () => this._runTest(),
      { selected: !offerName && !offerPlan, disabled: busy, fontSize: 18 });
    if (offerPlan) {
      this._button('plan', f.x + half + 10, f.y, half, f.h, COMMON.planButton,
        () => { this._planning = true; this._lines = null; this._focusIndex = 0; this._dirty = true; },
        { selected: true, disabled: busy, fontSize: 16 });
    } else if (offerName) {
      this._button('name', f.x + half + 10, f.y, half, f.h, COMMON.nameButton, () => this._openName(),
        { selected: true, disabled: busy, fontSize: 14 });
    } else if (offerNext) {
      this._button('lesson', f.x + half + 10, f.y, half, f.h, COMMON.nextLesson, () => this.scene.start(next),
        { disabled: busy, fontSize: 16 });
    }
  }

  _drawResult() {
    const r = this.layout.result;
    this._box(r, C.inset, C.insetEdge);
    let y = r.y + 6;
    const lines = this._lines || [[null, this.words.idle]];
    for (const [speaker, line] of lines) {
      const t = this._text(r.x + 8, y, speaker ? `${speaker}: ${line}` : line, {
        fontSize: '14px', wordWrap: { width: r.w - 16 }, color: speaker ? C.cream : C.dimText,
      });
      y += t.height + 4;
    }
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
