/**
 * BatteryPackScene — the battery workshop (Act 2 Build 2, series vs parallel).
 *
 * An overlay launched from the garage's battery station (or from the e-bike
 * bench's "My pack" choice) over the paused scene underneath. Four stages,
 * one panel, one idea each (data/batteryPackStages.js):
 *   1 Series    cells end to end    -> volts add
 *   2 Parallel  cells side by side  -> amp-hours add
 *   3 Both      4S x 2P             -> push and stamina
 *   4 Bike pack three modules in series -> a pack for the e-bike bench
 *
 * Every stage opens with a PREDICTION (the meters show "?" until it is
 * locked in). Then the child wires terminals: tap one terminal, tap another
 * and a wire joins them (tap the same pair again to take it off). Tap a cell
 * to turn it round. The meters and the lamp are computed live by
 * systems/batteryPack.js from the wiring, never faked.
 *
 * All rules live in systems/batteryPack.js; this file only draws and routes
 * input. Every position comes from public/layouts/battery-pack.layout.json.
 * Art comes through data/batteryArt.js and falls back to drawn stand-ins.
 *
 * Input: mouse / touch (tap any control), keyboard (arrow keys move the
 * focus ring, Enter or Space presses, 1-4 switch stage, Esc leaves).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { expandSmallTapTargets } from '../systems/phoneReadable.js';
import { saveGame } from '../systems/saveSystem.js';
import { batteryArtKey, lampSlotFor } from '../data/batteryArt.js';
import { ebikeArtKey } from '../data/ebikeArt.js';
import {
  STAGES, ISSUE_COPY, STATUS_COPY, SAFETY_NOTE, LAMP_LEVEL_COPY,
} from '../data/batteryPackStages.js';
import {
  analyzePack, loadTest, isHealthy, meetsTarget, makeCell, stageUnits,
  getBatteryState, lockPrediction, completeStage, unlockedStageCount,
  termPos, termNeg, LEAD_POS, LEAD_NEG, CELL_TYPES,
} from '../systems/batteryPack.js';

export const BATTERY_PACK_SCENE_KEY = 'BatteryPackScene';
export const BATTERY_PACK_LAYOUT_KEY = 'batteryPackLayout';
export const BATTERY_PACK_LAYOUT_PATH = 'layouts/battery-pack.layout.json';

const FONT = 'sans-serif';
// The e-bike bench's warm workshop palette, so the two panels read as one place.
const C = Object.freeze({
  dim: 0x120c08,
  panel: 0x2b1d14,
  panelEdge: 0x5b3a22,
  inset: 0x38261a,
  insetEdge: 0x6b4a30,
  board: 0x241811,
  chip: 0x4a3322,
  chipEdge: 0x7a5636,
  amber: 0xf2a93b,
  cream: '#f1e3c4',
  dimText: '#c4ad86',
  darkText: '#2b1a0a',
  good: 0x7bbf5a,
  goodText: '#9be07a',
  bad: 0xe0624a,
  badText: '#ff9a84',
  warnText: '#f7c561',
  focus: 0xfff1b8,
  outline: 0x2a1a14,
  copper: 0xd9893c,
  copperHi: 0xf2b66b,
  plus: 0xd84a38,
  minus: 0x3c3a48,
  lcd: 0x16261a,
  lcdText: '#8df07a',
  lcdOff: '#4b6a48',
});

function fmt(n, digits = 1) {
  return Number(n).toFixed(digits).replace(/\.0$/, '');
}

/** Open the workshop over a running scene. Returns true if it was launched. */
export function startBatteryWorkshop(scene, { stage } = {}) {
  if (!scene?.scene) return false;
  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(BATTERY_PACK_SCENE_KEY, { returnSceneKey, stage });
  return true;
}

export default class BatteryPackScene extends Phaser.Scene {
  constructor() {
    super({ key: BATTERY_PACK_SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || 'ZuzuGarageScene';
    this._controls = [];
    this._focusIndex = 0;
    this._dirty = true;
    this._boards = {};      // stageId -> { links, flipped }
    this._sel = null;       // selected terminal name
    this._pred = {};        // metric -> chosen option (before it is locked)
    this._message = '';
    this._tone = 'info';
    this._justDone = null;  // { stageId, feedback } after a stage is logged
    const saved = getBatteryState(this.registry?.get('gameState'));
    const want = Number.isInteger(data?.stage) ? data.stage : saved.stage;
    this._stageIdx = 0;
    this._wantStage = want;
  }

  preload() {
    if (!this.cache.json.exists(BATTERY_PACK_LAYOUT_KEY)) {
      this.load.json(BATTERY_PACK_LAYOUT_KEY, BATTERY_PACK_LAYOUT_PATH);
    }
  }

  create() {
    const cam = this.cameras.main;
    this._smallScreen = Math.min(cam.width, cam.height) < 500;
    this._design = loadResponsiveLayout(this, BATTERY_PACK_LAYOUT_KEY);
    this.layout = this._design.objects;
    this._portrait = Boolean(this._design.portrait);

    if (this._smallScreen) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }

    const prevOverlay = this.registry.get('overlayOpen');
    this.registry.set('overlayOpen', true);
    this.events.once('shutdown', () => this.registry.set('overlayOpen', Boolean(prevOverlay)));
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this._refit, this));

    this._stageIdx = Math.max(0, Math.min(this._wantStage, unlockedStageCount(this.registry.get('gameState')) - 1));

    const fit = applyOverlayCameraFit(this, this._design);
    const b = fit.cover;
    this._dimRect = this.add.rectangle(b.x + b.width / 2, b.y + b.height / 2, b.width, b.height, C.dim, 0.78).setDepth(100);
    this._dimRect.setInteractive(); // a tap outside the panel does nothing

    this._layer = this.add.container(0, 0).setDepth(110);
    this.input.keyboard?.on('keydown', this._onKey, this);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', this._onKey, this));

    this._render();
    if (this._smallScreen) {
      this.events.once('postupdate', () => { expandSmallTapTargets(this, this.cameras.main.zoom || 1); });
    }
  }

  update() {
    if (this._dirty) this._render();
  }

  // ── plumbing ───────────────────────────────────────────────────────────────

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    if ((cam.height > cam.width) !== Boolean(this._design.portrait)) {
      this.scene.restart({ returnSceneKey: this._returnSceneKey, stage: this._stageIdx });
      return;
    }
    const fit = applyOverlayCameraFit(this, this._design);
    stretchOverlayDim(this._dimRect, fit);
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _commit(next) {
    this.registry.set('gameState', next);
    saveGame(next);
    this._dirty = true;
  }

  _say(text, tone = 'info') { this._message = text; this._tone = tone; this._dirty = true; }

  _close() {
    this.scene.stop(BATTERY_PACK_SCENE_KEY);
    if (this._returnSceneKey) this.scene.resume(this._returnSceneKey);
  }

  get _stage() { return STAGES[this._stageIdx]; }

  _board() {
    const st = this._stage;
    if (!this._boards[st.id]) {
      this._boards[st.id] = {
        links: [],
        flipped: Object.fromEntries(st.units.map((u) => [u.id, Boolean(u.flipped)])),
      };
    }
    return this._boards[st.id];
  }

  _setStage(i) {
    if (i === this._stageIdx || i < 0 || i >= STAGES.length) return;
    if (i >= unlockedStageCount(this._gs())) {
      this._say('Finish the stage before this one to open it.', 'warn');
      return;
    }
    this._stageIdx = i;
    this._sel = null;
    this._pred = {};
    this._message = '';
    this._justDone = null;
    this._focusIndex = 0;
    this._dirty = true;
  }

  // phase: 'predict' (meters hidden) | 'play'
  _phase() {
    const bs = getBatteryState(this._gs());
    const id = this._stage.id;
    if (bs.pending?.stage === id || bs.done.includes(id)) return 'play';
    return 'predict';
  }

  // ── drawing helpers (same look as the e-bike bench) ────────────────────────

  _add(obj) { this._layer.add(obj); return obj; }

  _text(x, y, str, style = {}) {
    return this._add(this.add.text(x, y, str, { fontFamily: FONT, fontSize: '13px', color: C.cream, ...style }));
  }

  _box(x, y, w, h, fill, edge, { alpha = 1, bevel = true } = {}) {
    const g = this.add.graphics();
    g.fillStyle(edge, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(fill, alpha);
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (bevel) {
      g.fillStyle(0xffffff, 0.1);
      g.fillRect(x + 2, y + 2, w - 4, 2);
      g.fillRect(x + 2, y + 2, 2, h - 4);
      g.fillStyle(0x000000, 0.22);
      g.fillRect(x + 2, y + h - 4, w - 4, 2);
      g.fillRect(x + w - 4, y + 2, 2, h - 4);
    }
    return this._add(g);
  }

  /** Register a control (mouse / touch zone + keyboard focus entry). */
  _hit(id, x, y, w, h, label, onClick, disabled = false) {
    const zone = this._add(this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: !disabled }));
    const control = { id, x, y, w, h, label, disabled, onClick, zone };
    zone.on('pointerdown', () => {
      if (disabled) return;
      this._focusIndex = this._controls.indexOf(control);
      onClick();
    });
    this._controls.push(control);
    return control;
  }

  _button(id, x, y, w, h, label, onClick, opts = {}) {
    const { selected = false, disabled = false, sub = '', fontSize = 13, subSize = 11, primary = false } = opts;
    const fill = disabled ? 0x2e2218 : selected || primary ? C.amber : C.chip;
    const edge = disabled ? 0x44301f : selected || primary ? 0xffd27a : C.chipEdge;
    this._box(x, y, w, h, fill, edge, { bevel: !disabled });
    const dark = (selected || primary) && !disabled;
    const color = disabled ? '#7d6a52' : dark ? C.darkText : C.cream;
    if (sub) {
      this._text(x + w / 2, y + h / 2 - 8, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - 8 }, align: 'center' }).setOrigin(0.5);
      this._text(x + w / 2, y + h / 2 + 9, sub, { fontSize: `${subSize}px`, color: dark ? '#4a2e0e' : C.dimText, wordWrap: { width: w - 8 }, align: 'center' }).setOrigin(0.5);
    } else {
      this._text(x + w / 2, y + h / 2, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - 8 }, align: 'center' }).setOrigin(0.5);
    }
    return this._hit(id, x, y, w, h, label, onClick, disabled);
  }

  _panelBox(r, title = null) {
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge, { bevel: false });
    if (title) this._text(r.x + 8, r.y + 6, title, { fontSize: '12px', fontStyle: 'bold', color: C.dimText });
  }

  // ── render ─────────────────────────────────────────────────────────────────

  _render() {
    this._dirty = false;
    this._layer.removeAll(true);
    const prevFocusId = this._controls[this._focusIndex]?.id || null;
    this._controls = [];

    const L = this.layout;
    const st = this._stage;
    const bs = getBatteryState(this._gs());
    this._bs = bs;
    this._phaseNow = this._phase();

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, 'Battery workshop', { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    if (L.subtitle?.show !== false) {
      this._text(L.subtitle.x, L.subtitle.y, 'Join cells in series and in parallel, then see what the meters say.', { fontSize: '12px', color: C.dimText });
    }
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, 'X', () => this._close(), { fontSize: 15 });

    this._drawTabs(bs);
    this._drawGoal(st);

    if (this._phaseNow === 'predict') {
      this._drawPredict(st);
      this._drawMeters(null, false);
      this._drawLamp(null, st);
    } else {
      const board = this._board();
      this._analysis = analyzePack({ units: stageUnits(st), links: board.links });
      this._drawBoard(st, board);
      this._drawNote(st, bs);
      this._drawMeters(this._analysis, true);
      this._drawLamp(this._analysis, st);
    }
    this._drawFooter(st, bs);

    const ix = prevFocusId ? this._controls.findIndex((c) => c.id === prevFocusId) : -1;
    if (ix >= 0) this._focusIndex = ix;
    else {
      const first = this._controls.findIndex((c) => /^(pred_|term_)/.test(c.id));
      this._focusIndex = first >= 0 ? first : 0;
    }
    this._drawFocus();
  }

  _drawFocus() {
    const c = this._controls[this._focusIndex];
    if (!c || c.disabled) return;
    const g = this.add.graphics();
    g.lineStyle(3, C.focus, 1);
    g.strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this._add(g);
  }

  _drawTabs(bs) {
    const t = this.layout.tabs;
    const w = t.w / STAGES.length;
    const open = unlockedStageCount(this._gs());
    STAGES.forEach((s, i) => {
      const done = bs.done.includes(s.id);
      this._button(`tab_${s.id}`, t.x + i * w + 2, t.y, w - 4, t.h, `${i + 1}  ${s.tab}`, () => this._setStage(i), {
        selected: this._stageIdx === i, disabled: i >= open, fontSize: this._portrait ? 12 : 14, sub: done ? 'done' : '', subSize: 10,
      });
    });
  }

  _drawGoal(st) {
    const g = this.layout.goal;
    this._box(g.x, g.y, g.w, g.h, C.inset, C.insetEdge, { bevel: false });
    this._text(g.x + 10, g.y + g.h / 2, `${st.title}  ·  Goal: ${st.target.label}`, {
      fontSize: this._portrait ? '13px' : '15px', fontStyle: 'bold', color: '#ffd27a', wordWrap: { width: g.w - 20 },
    }).setOrigin(0, 0.5);
  }

  // ── prediction card ────────────────────────────────────────────────────────

  _drawPredict(st) {
    const r = this.layout.predict;
    this._panelBox(r);
    let y = r.y + 10;
    const t = this._text(r.x + 12, y, st.intro, { fontSize: this._portrait ? '13px' : '14px', wordWrap: { width: r.w - 24 } });
    y += t.height + 12;
    this._text(r.x + 12, y, 'Predict first. A wrong guess costs nothing.', { fontSize: '12px', fontStyle: 'bold', color: C.warnText });
    y += 22;
    st.questions.forEach((q) => {
      const qt = this._text(r.x + 12, y, q.text, { fontSize: this._portrait ? '13px' : '14px', fontStyle: 'bold', wordWrap: { width: r.w - 24 } });
      y += qt.height + 8;
      const n = q.options.length;
      const cw = (r.w - 24 - r.optionGap * (n - 1)) / n;
      q.options.forEach((opt, i) => {
        const x = r.x + 12 + i * (cw + r.optionGap);
        this._button(`pred_${q.id}_${String(opt).replace('.', '_')}`, x, y, cw, r.optionH, `${fmt(opt)} ${q.unit}`, () => {
          this._pred = { ...this._pred, [q.metric]: opt };
          this._dirty = true;
        }, { selected: this._pred[q.metric] === opt, fontSize: 15 });
      });
      y += r.optionH + 14;
    });
    if (st.id === 'series') {
      this._text(r.x + 12, r.y + r.h - 34, SAFETY_NOTE, { fontSize: '11px', color: C.dimText, wordWrap: { width: r.w - 24 } });
    }
  }

  _predictionComplete() {
    return this._stage.questions.every((q) => q.options.includes(this._pred[q.metric]));
  }

  _lockPrediction() {
    if (!this._predictionComplete()) { this._say('Pick an answer for each question first.', 'warn'); return; }
    const r = lockPrediction(this._gs(), this._stage.id, this._pred);
    if (!r.ok) { this._say('That stage is not open yet.', 'warn'); return; }
    this._pred = {};
    this._message = '';
    this._commit(r.state);
    this._focusIndex = 0;
  }

  // ── board ──────────────────────────────────────────────────────────────────

  /** Lay the units out over the board and work out every terminal's point. */
  _layout(st, board) {
    const b = this.layout.board;
    const grid = (this._portrait ? st.gridPortrait : st.grid) || st.grid;
    const innerX = b.x + b.leadInset;
    const innerW = b.w - 2 * b.leadInset;
    const innerY = b.y + b.edge;
    const innerH = b.h - 2 * b.edge;
    const items = new Map();
    const terms = new Map();
    st.units.forEach((u, i) => {
      const col = i % grid.cols;
      const row = Math.floor(i / grid.cols);
      const cx = innerX + (col + 0.5) * (innerW / grid.cols);
      const cy = innerY + (row + 0.5) * (innerH / grid.rows);
      const tex = u.kind === 'module' ? ebikeArtKey('ebike_battery_pack', this) : batteryArtKey(u.type === 'lfp' ? 'bat_cell_lfp' : 'bat_cell_nmc', this);
      const scale = u.kind === 'module' ? b.moduleScale : b.cellScale;
      const nat = tex ? this.textures.get(tex).getSourceImage() : { width: u.kind === 'module' ? 64 : 46, height: u.kind === 'module' ? 40 : 22 };
      const w = nat.width * scale;
      const h = nat.height * scale;
      const flipped = Boolean(board.flipped[u.id]);
      const negDir = flipped ? 1 : -1;
      items.set(u.id, { u, cx, cy, w, h, tex, scale, flipped });
      // the terminal marker sits on the very tip of each end, half outside, so it hides little of the cell
      const reach = w / 2 + this.layout.terminal.r * 0.5;
      terms.set(termNeg(u.id), { name: termNeg(u.id), x: cx + negDir * reach, y: cy, dir: negDir, unit: u.id, sign: '-' });
      terms.set(termPos(u.id), { name: termPos(u.id), x: cx - negDir * reach, y: cy, dir: -negDir, unit: u.id, sign: '+' });
    });
    // Pack leads: minus on the left, plus on the right, mid-height of the board.
    const ly = b.y + b.h / 2;
    const leadTex = (k) => batteryArtKey(k, this);
    const lw = (k) => (leadTex(k) ? this.textures.get(leadTex(k)).getSourceImage().width : 31) * b.leadScale;
    const negW = lw('bat_lead_neg');
    const posW = lw('bat_lead_pos');
    const negX = b.x + b.leadInset / 2 - 2;
    const posX = b.x + b.w - b.leadInset / 2 + 2;
    const leads = {
      neg: { name: LEAD_NEG, x: negX + negW / 2, y: ly, dir: 1, sign: '-', cx: negX, cy: ly, w: negW, tex: leadTex('bat_lead_neg') },
      pos: { name: LEAD_POS, x: posX - posW / 2, y: ly, dir: -1, sign: '+', cx: posX, cy: ly, w: posW, tex: leadTex('bat_lead_pos') },
    };
    terms.set(LEAD_NEG, leads.neg);
    terms.set(LEAD_POS, leads.pos);
    return { items, terms, leads, grid };
  }

  _route(A, B, k) {
    const T = this.layout.terminal;
    const step = (k % 3 - 1) * T.laneStep;
    const facing = A.dir * (B.x - A.x) > 0 && B.dir * (A.x - B.x) > 0;
    if (facing) {
      if (Math.abs(A.y - B.y) < 1) return [A, B];
      const mx = (A.x + B.x) / 2 + step;
      return [A, { x: mx, y: A.y }, { x: mx, y: B.y }, B];
    }
    const a1 = { x: A.x + A.dir * T.lane, y: A.y };
    const b1 = { x: B.x + B.dir * T.lane, y: B.y };
    if (A.dir === B.dir) {
      const lx = (A.dir > 0 ? Math.max(a1.x, b1.x) : Math.min(a1.x, b1.x)) + A.dir * (Math.abs(step) + (k % 2) * T.laneStep);
      return [A, { x: lx, y: A.y }, { x: lx, y: B.y }, B];
    }
    const b = this.layout.board;
    const vm = Math.abs(A.y - B.y) > 1 ? (A.y + B.y) / 2 + step : Math.max(b.y + 10, A.y - this.layout.terminal.hit * 0.8 - Math.abs(step));
    return [A, a1, { x: a1.x, y: vm }, { x: b1.x, y: vm }, b1, B];
  }

  _drawBoard(st, board) {
    const b = this.layout.board;
    const wireStyle = this.layout.wire;
    const T = this.layout.terminal;
    this._box(b.x, b.y, b.w, b.h, C.board, C.insetEdge, { bevel: false });
    const lay = this._layout(st, board);
    this._lay = lay;
    const sel = this._sel;

    // Leads
    [lay.leads.neg, lay.leads.pos].forEach((ld, i) => {
      if (ld.tex) {
        const img = this.add.image(ld.cx, ld.cy, ld.tex).setScale(b.leadScale);
        if (i === 0) img.setFlipX(true); // jaws point in towards the cells
        this._add(img);
      }
    });

    // Cells / modules
    const innerH = b.h - 2 * b.edge;
    const grid = lay.grid;
    lay.items.forEach((it) => {
      if (it.tex) {
        const img = this.add.image(it.cx, it.cy, it.tex).setScale(it.scale);
        if (it.flipped) img.setFlipX(true);
        this._add(img);
      } else {
        const g = this.add.graphics();
        g.fillStyle(it.u.type === 'lfp' ? 0x469a52 : 0x346cb6, 1);
        g.fillRect(it.cx - it.w / 2, it.cy - it.h / 2, it.w, it.h);
        g.lineStyle(2, C.outline, 1);
        g.strokeRect(it.cx - it.w / 2, it.cy - it.h / 2, it.w, it.h);
        this._add(g);
      }
      // label under each unit: name + spec
      // a stack too tight for a caption under every unit labels only the units that differ from the first
      const crowded = (innerH / grid.rows) < 46;
      const first = st.units[0];
      const differs = it.u.type !== first.type || it.u.kind !== first.kind;
      if (crowded && !differs) return;
      const spec = it.u.kind === 'module' ? `${it.u.label} · ${it.u.v} V · ${it.u.ah} Ah` : (CELL_TYPES[it.u.type]?.short || '');
      const lbl = this._text(it.cx, it.cy + it.h / 2 + 6, spec, { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 0);
      void lbl;
    });

    // Wires
    const g = this.add.graphics();
    const paths = board.links.map(([a, c], k) => {
      const A = lay.terms.get(a);
      const B = lay.terms.get(c);
      return A && B ? this._route(A, B, k) : null;
    }).filter(Boolean);
    const stroke = (pts, width, color) => {
      g.lineStyle(width, color, 1);
      g.beginPath();
      pts.forEach((p, i) => { if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); });
      g.strokePath();
    };
    paths.forEach((pts) => {
      stroke(pts, wireStyle.edge, C.outline);
      pts.forEach((p) => { g.fillStyle(C.outline, 1); g.fillCircle(p.x, p.y, wireStyle.edge / 2); });
    });
    paths.forEach((pts) => {
      stroke(pts, wireStyle.core, C.copper);
      pts.forEach((p) => { g.fillStyle(C.copper, 1); g.fillCircle(p.x, p.y, wireStyle.core / 2); });
      stroke(pts.map((p) => ({ x: p.x, y: p.y - 1 })), 1, C.copperHi);
    });
    this._add(g);

    // Terminals (markers + controls) drawn over the wires
    const wired = new Set(board.links.flat());
    const gap = (term) => {
      // keep neighbouring hit boxes from overlapping: never wider than the room outside this end
      const others = [...lay.terms.values()].filter((o) => o !== term && Math.abs(o.y - term.y) < T.hit);
      let room = T.hit;
      others.forEach((o) => { const d = Math.abs(o.x - term.x); if (d > 0) room = Math.min(room, d - 2); });
      return Math.max(20, room);
    };
    // (cell-body zones are registered first so the terminal zones sit on top of them)
    // Cell bodies: tap to turn round (between the two terminal boxes)
    lay.items.forEach((it) => {
      const w = Math.max(12, it.w - T.hit * 0.6);
      this._hit(`flip_${it.u.id}`, it.cx - w / 2, it.cy - it.h / 2, w, it.h, `turn ${it.u.id} round`, () => this._flip(it.u.id));
    });

    lay.terms.forEach((term) => {
      const isSel = sel === term.name;
      const g2 = this.add.graphics();
      const col = term.sign === '+' ? C.plus : C.minus;
      if (isSel) { g2.lineStyle(3, C.focus, 1); g2.strokeCircle(term.x, term.y, T.r + 5); }
      g2.fillStyle(C.outline, 1);
      g2.fillCircle(term.x, term.y, T.r + 1);
      g2.fillStyle(col, 1);
      g2.fillCircle(term.x, term.y, T.r - 1);
      g2.fillStyle(0xffffff, 0.22);
      g2.fillCircle(term.x - 2, term.y - 2, T.r / 3);
      g2.lineStyle(2, 0xf6eede, 1);
      g2.lineBetween(term.x - 4, term.y, term.x + 4, term.y);
      if (term.sign === '+') g2.lineBetween(term.x, term.y - 4, term.x, term.y + 4);
      if (wired.has(term.name)) { g2.lineStyle(2, C.copperHi, 1); g2.strokeCircle(term.x, term.y, T.r + 2); }
      this._add(g2);
      const w = gap(term);
      const label = `${term.unit ? `${term.unit} ` : 'pack '}${term.sign === '+' ? 'plus' : 'minus'}`;
      this._hit(`term_${term.name.replace(':', '_').replace('+', 'p').replace('-', 'm')}`, term.x - w / 2, term.y - T.hit / 2, w, T.hit, label, () => this._tapTerminal(term.name));
    });

    if (sel) {
      const t = lay.terms.get(sel);
      if (t) this._text(b.x + 8, b.y + 6, 'Tap another terminal to join it with a wire.', { fontSize: '11px', color: C.warnText });
    } else if (!board.links.length) {
      this._text(b.x + 8, b.y + 6, 'Tap a terminal (+ or -), then another to join them.', { fontSize: '11px', color: C.dimText });
    }
  }

  _tapTerminal(name) {
    const board = this._board();
    if (this._sel == null) { this._sel = name; this._dirty = true; return; }
    if (this._sel === name) { this._sel = null; this._dirty = true; return; }
    const a = this._sel;
    this._sel = null;
    const i = board.links.findIndex(([x, y]) => (x === a && y === name) || (x === name && y === a));
    if (i >= 0) board.links.splice(i, 1); else board.links.push([a, name]);
    this._justDone = null;
    this._message = '';
    this._dirty = true;
  }

  _flip(unitId) {
    const board = this._board();
    board.flipped[unitId] = !board.flipped[unitId];
    this._sel = null;
    this._justDone = null;
    this._dirty = true;
  }

  _undo() {
    const board = this._board();
    if (board.links.length) board.links.pop();
    this._sel = null;
    this._justDone = null;
    this._dirty = true;
  }

  _clear() {
    const board = this._board();
    board.links = [];
    this._sel = null;
    this._justDone = null;
    this._dirty = true;
  }

  // ── note, meters, lamp ─────────────────────────────────────────────────────

  _noteLines(st, bs) {
    const a = this._analysis;
    if (this._justDone && this._justDone.stageId === st.id) {
      return { tone: 'good', text: [this._justDone.feedback, st.learn, this._justDone.extra].filter(Boolean).join('\n') };
    }
    if (this._message) return { tone: this._tone, text: this._message };
    if (a.status !== 'ok') return { tone: 'info', text: STATUS_COPY[a.status] || '' };
    const bad = a.issues.find((i) => i.code !== 'loose' && ISSUE_COPY[i.code]);
    if (bad) return { tone: 'warn', text: ISSUE_COPY[bad.code](bad) };
    if (meetsTarget(a, st.target)) return { tone: 'good', text: `That is the goal: ${a.voltage} V, ${a.ah} Ah. Press Log it.` };
    const loose = a.issues.find((i) => i.code === 'loose');
    return { tone: 'info', text: `${loose ? `${ISSUE_COPY.loose(loose)} ` : ''}${bs.done.includes(st.id) ? '' : st.hint}` };
  }

  _drawNote(st, bs) {
    const r = this.layout.note;
    this._panelBox(r);
    const { tone, text } = this._noteLines(st, bs);
    const color = { info: C.cream, good: C.goodText, warn: C.warnText, bad: C.badText }[tone] || C.cream;
    this._text(r.x + 10, r.y + 8, text, { fontSize: this._portrait ? '12px' : '13px', color, wordWrap: { width: r.w - 20 } });
  }

  _lcd(x, y, w, h, label, value, tone = 'ok') {
    this._box(x, y, w, h, C.inset, C.insetEdge, { bevel: false });
    const g = this.add.graphics();
    g.fillStyle(C.lcd, 1);
    g.fillRect(x + 3, y + 3, w - 6, h - 6);
    this._add(g);
    this._text(x + 8, y + 5, label, { fontSize: '10px', color: C.dimText });
    const color = { ok: C.lcdText, off: C.lcdOff, bad: C.badText, warn: C.warnText }[tone];
    this._text(x + w - 9, y + h - 6, value, { fontSize: this._portrait ? '15px' : '17px', fontStyle: 'bold', color, fontFamily: 'monospace' }).setOrigin(1, 1);
  }

  _drawMeters(a, live) {
    const m = this.layout.meters;
    const st = this._stage;
    this._panelBox({ x: m.x, y: m.y, w: m.w, h: m.h });
    const rows = [
      { id: 'v', label: 'VOLTAGE', val: a && a.status === 'ok' ? `${fmt(a.voltage)} V` : a ? '0 V' : '?', bad: a && a.status === 'ok' && a.voltage <= 0 },
      { id: 'ah', label: 'CAPACITY', val: a ? `${fmt(a.ah, 2)} Ah` : '?' },
      { id: 'wh', label: 'ENERGY', val: a ? `${a.wh} Wh` : '?' },
      { id: 'a', label: 'MAX CURRENT', val: a ? `${fmt(a.maxA)} A` : '?' },
      { id: 'cfg', label: 'PACK', val: a ? (a.config || (a.status === 'ok' ? 'check wiring' : '—')) : '?' },
    ];
    const pad = 6;
    const cols = m.cols || 1;
    const cw = (m.w - pad * (cols + 1)) / cols;
    rows.forEach((r, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = m.x + pad + col * (cw + pad);
      const y = m.y + pad + row * (m.rowH + 2);
      const tone = !live ? 'off' : r.bad ? 'bad' : a && a.status === 'ok' && isHealthy(a) ? 'ok' : 'warn';
      this._lcd(x, y, cw, m.rowH, r.label, r.val, tone);
    });
    if (!live) {
      this._text(m.x + m.w / 2, m.y + m.h - 14, 'Meters wake up after you predict', { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 1);
    }
  }

  _drawLamp(a, st) {
    const r = this.layout.lamp;
    this._panelBox(r);
    const lampSpec = st.lamp;
    if (!lampSpec) {
      this._text(r.x + 10, r.y + 8, this._portrait ? 'The e-bike is the load.' : 'No lamp this time: the e-bike will be the load.', { fontSize: this._portrait ? '11px' : '12px', color: C.dimText, wordWrap: { width: r.w - 20 } });
      if (a && a.status === 'ok' && a.voltage > 0) {
        this._text(r.x + 10, r.y + (this._portrait ? 56 : 48), `Pack\n${fmt(a.voltage)} V\n${fmt(a.ah, 1)} Ah\n${a.wh} Wh`, { fontSize: '13px', fontStyle: 'bold', color: C.goodText });
      }
      return;
    }
    const test = loadTest(a, lampSpec);
    const key = batteryArtKey(lampSlotFor(a ? test.level : 'off'), this);
    const lampX = r.x + (this._portrait ? r.w / 2 : 52);
    const lampY = r.y + (this._portrait ? 40 : r.h / 2 - 4);
    if (key) {
      const img = this.add.image(lampX, lampY, key);
      img.setScale(this._portrait ? 0.8 : 1.2);
      this._add(img);
    } else {
      const g = this.add.graphics();
      g.fillStyle(test.lit ? 0xffe27a : 0x9aa7b4, 1);
      g.fillCircle(lampX, lampY, 22);
      this._add(g);
    }
    const lines = [];
    const one = loadTest(analyzePack({ units: [makeCell('x', 'nmc')], links: [[LEAD_POS, termPos('x')], [LEAD_NEG, termNeg('x')]] }), lampSpec);
    const levelName = (L) => LAMP_LEVEL_COPY[L].replace('Lamp: ', '');
    lines.push(a ? (this._portrait ? levelName(test.level) : LAMP_LEVEL_COPY[test.level]) : 'Lamp: waiting');
    // compare against one cell alone on the same lamp, so the lesson is felt in numbers
    if (test.lit || (a && a.status === 'ok')) {
      lines.push(`Runs ~${fmt(test.runtimeH)} h`);
      lines.push(this._portrait ? `1 cell: ${fmt(one.runtimeH)} h` : `(one cell: ${fmt(one.runtimeH)} h, ${levelName(one.level)})`);
    }
    if (test.overload && !this._portrait) lines.push('More push than this lamp was made for.');
    const body = lines.join('\n');
    const style = { fontSize: this._portrait ? '10px' : '12px', color: test.overload ? C.warnText : C.cream };
    if (this._portrait) {
      this._text(r.x + r.w / 2, r.y + 76, body, { ...style, wordWrap: { width: r.w - 12 }, align: 'center' }).setOrigin(0.5, 0);
    } else {
      this._text(r.x + 108, r.y + 20, body, { ...style, wordWrap: { width: r.w - 116 } });
    }
    this._text(r.x + 8, r.y + 4, st.lamp.label, { fontSize: '10px', color: C.dimText });
  }

  // ── footer ─────────────────────────────────────────────────────────────────

  _drawFooter(st, bs) {
    const f = this.layout.footer;
    const y = f.y + (f.h - f.buttonH) / 2;
    const right = f.x + f.w;
    const done = bs.done.includes(st.id);
    if (this._phaseNow === 'predict') {
      this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, 'Lock in prediction  ▸', () => this._lockPrediction(), {
        primary: true, disabled: !this._predictionComplete(), fontSize: 14,
      });
      return;
    }
    const board = this._board();
    this._button('undo', f.x, y, f.undoW, f.buttonH, 'Undo wire', () => this._undo(), { disabled: !board.links.length, fontSize: 13 });
    this._button('clear', f.x + f.undoW + f.gap, y, f.clearW, f.buttonH, 'Clear wires', () => this._clear(), { disabled: !board.links.length, fontSize: 13 });
    const justDone = this._justDone && this._justDone.stageId === st.id;
    const last = this._stageIdx === STAGES.length - 1;
    if (justDone || done) {
      const label = last ? 'Done' : 'Next stage  ▸';
      this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, label, () => (last ? this._close() : this._setStage(this._stageIdx + 1)), { primary: true, fontSize: 14 });
      return;
    }
    const ready = this._wiredToTarget(st);
    this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, ready ? 'Log it  ▸' : 'Log it', () => this._log(), {
      primary: true, disabled: !ready, fontSize: 14,
    });
  }

  _wiredToTarget(st) {
    return Boolean(this._analysis) && meetsTarget(this._analysis, st.target);
  }

  _log() {
    const st = this._stage;
    const board = this._board();
    const r = completeStage(this._gs(), st.id, board.links);
    if (!r.ok) {
      const why = r.reason === 'predict_first' ? 'Make a prediction first.' : 'That is not the goal yet. Check the meters.';
      this._say(why, 'warn');
      return;
    }
    const milestone = r.newlyCompleted?.length ? ' Milestone: Pack Builder.' : '';
    const extra = st.id === 'bike' ? `Open the e-bike bench and choose "My pack". ${SAFETY_NOTE}` : '';
    this._justDone = { stageId: st.id, feedback: `${r.feedback}${milestone}`, extra };
    this._message = '';
    this._commit(r.state);
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  _onKey(ev) {
    const k = ev.key;
    if (k === 'Escape') {
      if (this._sel) { this._sel = null; this._dirty = true; return; }
      this._close();
      return;
    }
    if (k >= '1' && k <= '4') { this._setStage(Number(k) - 1); return; }
    if (k === 'Enter' || k === ' ') {
      const c = this._controls[this._focusIndex];
      if (c && !c.disabled) c.onClick();
      ev.preventDefault?.();
      return;
    }
    if (k === 'f' || k === 'F') {
      const c = this._controls[this._focusIndex];
      const m = c && /^(term|flip)_/.test(c.id) ? this._unitUnderFocus(c) : null;
      if (m && m in this._board().flipped) { this._flip(m); ev.preventDefault?.(); }
      return;
    }
    if (k === 'u' || k === 'U') { this._undo(); return; }
    if (k === 'Tab') { this._moveFocusLinear(ev.shiftKey ? -1 : 1); ev.preventDefault?.(); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k];
    if (dir) { this._moveFocus(dir[0], dir[1]); ev.preventDefault?.(); }
  }

  _unitUnderFocus(c) {
    const m = /^(?:term|flip)_([a-z0-9]+)_(?:p|m)$/.exec(c.id) || /^flip_(.+)$/.exec(c.id);
    return m ? m[1] : null;
  }

  _moveFocusLinear(step) {
    const n = this._controls.length;
    if (!n) return;
    this._focusIndex = (this._focusIndex + step + n) % n;
    this._dirty = true;
  }

  _moveFocus(dx, dy) {
    const cur = this._controls[this._focusIndex];
    if (!cur) return;
    const cx = cur.x + cur.w / 2;
    const cy = cur.y + cur.h / 2;
    let best = -1;
    let bestScore = Infinity;
    this._controls.forEach((c, i) => {
      if (i === this._focusIndex || c.disabled) return;
      const vx = c.x + c.w / 2 - cx;
      const vy = c.y + c.h / 2 - cy;
      const along = vx * dx + vy * dy;
      if (along <= 1) return;
      const across = Math.abs(dx ? vy : vx);
      if (dx && across > (cur.h + c.h) * 0.45) return;
      const score = dx ? along + across * 2 : along * 4 + across;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) { this._focusIndex = best; this._dirty = true; }
  }

  // ── test / debug support ───────────────────────────────────────────────────

  /** Every live control with its centre in CSS pixels on the page. Read-only. */
  debugControls() {
    const cam = this.cameras.main;
    const canvas = this.game.canvas;
    const box = canvas.getBoundingClientRect();
    const sx = box.width / canvas.width;
    const sy = box.height / canvas.height;
    return this._controls.map((c) => {
      const wx = c.x + c.w / 2;
      const wy = c.y + c.h / 2;
      return {
        id: c.id, label: c.label, disabled: c.disabled,
        x: Math.round((wx - cam.worldView.x) * cam.zoom * sx + box.left),
        y: Math.round((wy - cam.worldView.y) * cam.zoom * sy + box.top),
        w: Math.round(c.w * cam.zoom * sx), h: Math.round(c.h * cam.zoom * sy),
        focused: this._controls[this._focusIndex] === c,
      };
    });
  }

  debugState() {
    const a = this._analysis;
    const bs = getBatteryState(this._gs());
    return {
      stage: this._stage.id, stageIdx: this._stageIdx, phase: this._phaseNow,
      message: this._message, selected: this._sel,
      links: this._board().links.length,
      flipped: { ...this._board().flipped },
      analysis: a ? {
        status: a.status, voltage: a.voltage, ah: a.ah, wh: a.wh, config: a.config,
        issues: a.issues.map((i) => i.code),
      } : null,
      done: bs.done, pending: bs.pending, ledger: bs.ledger.length, bike: bs.bike,
      justDone: this._justDone,
    };
  }
}
