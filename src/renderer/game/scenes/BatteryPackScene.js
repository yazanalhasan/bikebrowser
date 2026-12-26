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
import { provingRunShortfall } from '../systems/ebikeBench.js';
import {
  STAGES, ISSUE_COPY, STATUS_COPY, SAFETY_NOTE, LAMP_LEVEL_COPY, UNIT_WORDS, COMPARE_COPY,
} from '../data/batteryPackStages.js';
import {
  analyzePack, loadTest, isHealthy, noteIssue, meetsTarget, makeCell, stageUnits,
  getBatteryState, lockPrediction, completeStage, unlockedStageCount,
  termPos, termNeg, LEAD_POS, LEAD_NEG, CELL_TYPES, isFighting, explainParts, comparePacks, COMPARE_LAMP,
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
  minus: 0x4e5a72,
  plusHi: 0xf48068,
  minusHi: 0x7a88a0,
  plusLo: 0x922a26,
  minusLo: 0x343a4e,
  amberRing: 0xffc94d,
  lcd: 0x16261a,
  lcdText: '#8df07a',
  lcdOff: '#4b6a48',
});

function fmt(n, digits = 1) {
  return Number(n).toFixed(digits).replace(/\.0$/, '');
}

/** What to do with the finished bike pack, without promising a ride it cannot make. */
function bikePackNote(gameState) {
  const short = provingRunShortfall({ pack: 'built', built: gameState.batteryPack.bike });
  return short || 'Open the e-bike bench and choose "My pack".';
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
    this._view = 'stage';   // 'stage' | 'compare'
    this._cmp = 'series';   // which completed pack the compare lamp is showing
    this._hover = null;     // terminal name under the pointer
    this._anim = null;      // { key, t } while a lead is being clipped on
    this._fxG = null;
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
    this._compact = Boolean(this._design.compact);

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
    this._drawFx();
  }

  // ── plumbing ───────────────────────────────────────────────────────────────

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const now = loadResponsiveLayout(this, BATTERY_PACK_LAYOUT_KEY);
    if (Boolean(now.portrait) !== Boolean(this._design.portrait)
      || Boolean(now.compact) !== Boolean(this._design.compact)) {
      this.scene.restart({ returnSceneKey: this._returnSceneKey, stage: this._stageIdx });
      return;
    }
    const fit = applyOverlayCameraFit(this, this._design);
    stretchOverlayDim(this._dimRect, fit);
  }

  _gs() { return this.registry.get('gameState') || {}; }

  /** Portrait and short landscape both need the larger type and shorter labels. */
  _narrowUi() { return Boolean(this._portrait || this._compact); }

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
    if (i < 0 || i >= STAGES.length) return;
    if (i >= unlockedStageCount(this._gs())) {
      this._say(`Next lesson: log the ${STAGES[i - 1].tab} stage first and this one opens.`, 'warn');
      return;
    }
    if (i === this._stageIdx && this._view === 'stage') return;
    this._view = 'stage';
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

  /** Design-pixel floor that lands at 12 CSS px after the phone camera zoom. */
  _phoneTextFloor() {
    if (!this._smallScreen) return 0;
    const zoom = this.cameras.main.zoom || 1;
    return Math.ceil(12 / zoom);
  }

  _text(x, y, str, style = {}) {
    const t = this.add.text(x, y, str, { fontFamily: FONT, fontSize: '13px', color: C.cream, ...style });
    const floor = this._phoneTextFloor();
    if (floor) {
      const cur = parseFloat(t.style.fontSize);
      if (Number.isFinite(cur) && cur < floor) t.setFontSize(floor);
    }
    // Below 1x zoom (phones) nearest sampling drops whole pixel rows: a 7 lost its top bar.
    if (this.cameras.main.zoom < 1) t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return this._add(t);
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
    const { selected = false, disabled = false, locked = false, sub = '', fontSize = 13, subSize = 11, primary = false } = opts;
    // a locked tab stays pressable (it explains itself) and readable: dim fill, but cream text
    const fill = disabled ? 0x2e2218 : locked ? 0x33261a : selected || primary ? C.amber : C.chip;
    const edge = disabled ? 0x44301f : locked ? 0x6b4a30 : selected || primary ? 0xffd27a : C.chipEdge;
    this._box(x, y, w, h, fill, edge, { bevel: !disabled && !locked });
    const dark = (selected || primary) && !disabled && !locked;
    const color = disabled ? '#7d6a52' : locked ? '#d8c39c' : dark ? C.darkText : C.cream;
    const B = this.layout.button;
    if (sub) {
      this._text(x + w / 2, y + h / 2 + B.labelDy, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - B.textPad }, align: 'center' }).setOrigin(0.5);
      this._text(x + w / 2, y + h / 2 + B.subDy, sub, { fontSize: `${subSize}px`, color: dark ? '#4a2e0e' : locked ? '#e8b66a' : C.dimText, wordWrap: { width: w - B.textPad }, align: 'center' }).setOrigin(0.5);
    } else {
      this._text(x + w / 2, y + h / 2, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - B.textPad }, align: 'center' }).setOrigin(0.5);
    }
    const ctl = this._hit(id, x, y, w, h, label, onClick, disabled);
    ctl.locked = locked;
    return ctl;
  }

  _panelBox(r, title = null) {
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge, { bevel: false });
    const I = this.layout.inset;
    if (title) this._text(r.x + I.x, r.y + I.titleY, title, { fontSize: '12px', fontStyle: 'bold', color: C.dimText });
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
    this._phaseNow = this._view === 'compare' ? 'compare' : this._phase();

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, 'Battery workshop', { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    if (L.subtitle?.show !== false) {
      this._text(L.subtitle.x, L.subtitle.y, 'Join cells in series and in parallel, then see what the meters say.', { fontSize: '12px', color: C.dimText });
    }
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, 'X', () => this._close(), { fontSize: 15 });

    this._drawTabs(bs);
    this._drawGoal(st);

    if (this._phaseNow === 'compare') {
      this._analysis = null;
      this._drawCompare(bs);
    } else if (this._phaseNow === 'predict') {
      this._analysis = null;
      this._drawBoard(st, this._board(), false);
      this._drawIntro(st);
      this._drawPredict(st);
    } else {
      const board = this._board();
      this._analysis = analyzePack({ units: stageUnits(st), links: board.links });
      this._drawBoard(st, board, true);
      this._drawWhy(st, bs);
      this._drawMeters(this._analysis, st);
      this._drawLamp(this._analysis, st);
    }
    this._drawFooter(st, bs);

    const ix = prevFocusId ? this._controls.findIndex((c) => c.id === prevFocusId) : -1;
    if (ix >= 0) this._focusIndex = ix;
    else {
      const first = this._controls.findIndex((c) => /^(pred_|term_|cmp_)/.test(c.id));
      this._focusIndex = first >= 0 ? first : 0;
    }
    this._drawFocus();
  }

  _drawFocus() {
    const c = this._controls[this._focusIndex];
    if (!c || c.disabled) return;
    const g = this.add.graphics();
    g.lineStyle(3, C.focus, 1);
    if (c.circle) g.strokeCircle(c.circle.x, c.circle.y, c.circle.r);
    else g.strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this._add(g);
  }

  /** Shrink text until it fits a box, never below the phone readable floor. */
  _fit(x, y, w, h, str, style = {}) {
    const t = this._text(x, y, str, { ...style, wordWrap: { width: w } });
    const floor = this._phoneTextFloor() || 10;
    let size = parseInt(t.style.fontSize || style.fontSize || '13', 10);
    while (t.height > h && size > floor) { size -= 1; t.setFontSize(size); }
    return t;
  }

  _drawTabs(bs) {
    const t = this.layout.tabs;
    const count = STAGES.length + 1;
    const w = t.w / count;
    const open = unlockedStageCount(this._gs());
    STAGES.forEach((s, i) => {
      const done = bs.done.includes(s.id);
      const locked = i >= open;
      this._button(`tab_${s.id}`, t.x + i * w + t.gap, t.y, w - 2 * t.gap, t.h, `${i + 1}  ${this._narrowUi() ? (s.tabShort || s.tab) : s.tab}`, () => this._setStage(i), {
        selected: this._view === 'stage' && this._stageIdx === i, locked, fontSize: this._narrowUi() ? 13 : 14,
        sub: locked ? 'next lesson' : done ? 'done' : '', subSize: this._narrowUi() ? 12 : 10,
      });
    });
    const cmpOpen = this._compareOpen(bs);
    this._button('tab_compare', t.x + STAGES.length * w + t.gap, t.y, w - 2 * t.gap, t.h, this._narrowUi() ? 'Compare' : `${count}  Compare`, () => this._openCompare(), {
      selected: this._view === 'compare', locked: !cmpOpen, fontSize: this._narrowUi() ? 13 : 14, sub: cmpOpen ? '' : 'next lesson', subSize: this._narrowUi() ? 12 : 10,
    });
  }

  _compareOpen(bs) { return bs.done.includes('series') && bs.done.includes('parallel'); }

  _openCompare() {
    if (!this._compareOpen(getBatteryState(this._gs()))) {
      this._say(COMPARE_COPY.locked, 'warn');
      return;
    }
    this._view = 'compare';
    this._sel = null;
    this._message = '';
    this._focusIndex = 0;
    this._dirty = true;
  }

  _drawGoal(st) {
    const g = this.layout.goal;
    this._box(g.x, g.y, g.w, g.h, C.inset, C.insetEdge, { bevel: false });
    const text = this._view === 'compare' ? `Compare  ·  ${COMPARE_COPY.title}` : `${st.title}  ·  Goal: ${st.target.label}`;
    this._fit(g.x + g.textX, g.y + g.textY, g.w - g.padW, g.h - g.padH, text, { fontSize: this._narrowUi() ? '13px' : '15px', fontStyle: 'bold', color: '#ffd27a' });
  }

  // ── intro + prediction (the board stays visible and in place) ──────────────

  _drawIntro(st) {
    const r = { ...this.layout.note, w: this.layout.note.introW };
    this._panelBox(r);
    let y = r.y + r.padY;
    if (this._message) {
      const t = this._fit(r.x + r.padX, y, r.w - 2 * r.padX, r.messageMaxH, this._message, { fontSize: '12px', fontStyle: 'bold', color: C.warnText });
      y += t.height + r.gap;
    }
    const intro = this._fit(r.x + r.padX, y, r.w - 2 * r.padX, r.introMaxH, st.intro, { fontSize: this._narrowUi() ? '12px' : '13px' });
    y += intro.height + r.gap;
    this._fit(r.x + r.padX, y, r.w - 2 * r.padX, r.promptH, `Predict first, ${this._portrait ? 'below' : 'on the right'}. A wrong guess costs nothing.`, { fontSize: '12px', fontStyle: 'bold', color: C.warnText });
    y += r.promptStep;
    if (this._portrait && this._message) return;
    this._fit(r.x + r.padX, y, r.w - 2 * r.padX, r.y + r.h - y - r.bottom, UNIT_WORDS.define, { fontSize: '11px', color: C.dimText });
  }

  _drawPredict(st) {
    const r = this.layout.predict;
    this._panelBox(r);
    let y = r.y + r.padY;
    if (r.headingH) {
      this._text(r.x + r.padX, y, 'YOUR PREDICTION', { fontSize: '11px', fontStyle: 'bold', color: C.warnText });
      y += r.headingH;
    }
    const qSize = this._narrowUi() ? '12px' : '13px';
    st.questions.forEach((q) => {
      const qt = this._fit(r.x + r.padX, y, r.w - 2 * r.padX, r.questionMaxH, q.text, { fontSize: qSize, fontStyle: 'bold' });
      y += qt.height + r.questionGap;
      const n = q.options.length;
      const cols = Math.min(n, r.cols || n);
      const cw = (r.w - 2 * r.padX - r.optionGap * (cols - 1)) / cols;
      q.options.forEach((opt, i) => {
        const x = r.x + r.padX + (i % cols) * (cw + r.optionGap);
        const yy = y + Math.floor(i / cols) * (r.optionH + r.optionGap);
        this._button(`pred_${q.id}_${String(opt).replace('.', '_')}`, x, yy, cw, r.optionH, `${fmt(opt)} ${q.unit}`, () => {
          this._pred = { ...this._pred, [q.metric]: opt };
          this._dirty = true;
        }, { selected: this._pred[q.metric] === opt, fontSize: this._narrowUi() ? 13 : 15 });
      });
      y += Math.ceil(n / cols) * (r.optionH + r.optionGap) + r.groupGap;
    });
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

  /** Clamps shrink on a dense board (four columns) so cells and leads both stay legible. */
  _clampScale(grid) {
    return (this.layout.wire.clampScale || 1) * (grid.cols >= 4 ? 0.8 : 1);
  }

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
      const nat0 = u.kind === 'module' ? 64 : 49; // source width of the art, px
      const clampLen = b.clampLen * this._clampScale(grid);
      // leave room for a clamp at each end and a visible stretch of lead between neighbours
      const fit = ((innerW / grid.cols) - 2 * clampLen - b.unitGap) / nat0;
      const scale = Math.max(b.minScale, Math.min(u.kind === 'module' ? b.moduleScale : b.cellScale, fit));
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
    // Pack leads: minus on the left, plus on the right, mid-height of the board. The sprites point right
    // (jaws at the right edge), so the plus lead is mirrored to bite inward from the right.
    const ly = b.y + b.h / 2;
    const leadTex = (k) => batteryArtKey(k, this);
    const lw = (k) => (leadTex(k) ? this.textures.get(leadTex(k)).getSourceImage().width : 40) * b.leadScale;
    const negW = lw('bat_lead_neg');
    const posW = lw('bat_lead_pos');
    const negX = b.x + b.leadEdge + negW / 2;
    const posX = b.x + b.w - b.leadEdge - posW / 2;
    const leads = {
      neg: { name: LEAD_NEG, x: negX + negW / 2, y: ly, dir: 1, sign: '-', cx: negX, cy: ly, w: negW, tex: leadTex('bat_lead_neg'), pack: true },
      pos: { name: LEAD_POS, x: posX - posW / 2, y: ly, dir: -1, sign: '+', cx: posX, cy: ly, w: posW, tex: leadTex('bat_lead_pos'), pack: true },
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
    const vm = Math.abs(A.y - B.y) > 1 ? (A.y + B.y) / 2 + step : Math.max(b.y + b.routeTop, A.y - T.hit * T.routeClear - Math.abs(step));
    return [A, a1, { x: a1.x, y: vm }, { x: b1.x, y: vm }, b1, B];
  }

  /** Cut a polyline to the first `t` (0..1) of its length. */
  _clipPath(pts, t) {
    if (t >= 1) return pts;
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i += 1) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segs.push(d);
      total += d;
    }
    let want = total * Math.max(0, t);
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i += 1) {
      if (want >= segs[i - 1]) { out.push(pts[i]); want -= segs[i - 1]; continue; }
      const f = segs[i - 1] ? want / segs[i - 1] : 0;
      out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f });
      break;
    }
    return out;
  }

  /** Split a path into straight runs and give each the colour of the nearer end (plus red, minus blue). */
  _runs(pts, signA, signB) {
    const lens = [];
    let total = 0;
    for (let i = 1; i < pts.length; i += 1) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      lens.push(d);
      total += d;
    }
    const runs = [];
    let run = 0;
    const colorAt = (d) => (signA === signB || d < total / 2 ? signA : signB);
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      const d = lens[i - 1];
      const mid = total / 2;
      if (signA !== signB && run < mid && run + d > mid) {
        const f = (mid - run) / d;
        const m = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        runs.push({ a, b: m, sign: signA }, { a: m, b, sign: signB });
      } else {
        runs.push({ a, b, sign: colorAt(run + d / 2) });
      }
      run += d;
    }
    return runs;
  }

  /** One insulated lead: dark outline, coloured core, a light highlight edge, rounded bends. */
  _drawLead(g, pts, signA, signB) {
    const W = this.layout.wire;
    const runs = this._runs(pts, signA, signB);
    const col = (sg) => (sg === '+' ? [C.plus, C.plusHi, C.plusLo] : [C.minus, C.minusHi, C.minusLo]);
    runs.forEach((r) => {
      g.lineStyle(W.edge, C.outline, 1);
      g.lineBetween(r.a.x, r.a.y, r.b.x, r.b.y);
      g.fillStyle(C.outline, 1);
      g.fillCircle(r.a.x, r.a.y, W.edge / 2);
      g.fillCircle(r.b.x, r.b.y, W.edge / 2);
    });
    runs.forEach((r) => {
      const [base, hi, lo] = col(r.sign);
      g.lineStyle(W.core, base, 1);
      g.lineBetween(r.a.x, r.a.y, r.b.x, r.b.y);
      g.fillStyle(base, 1);
      g.fillCircle(r.a.x, r.a.y, W.core / 2);
      g.fillCircle(r.b.x, r.b.y, W.core / 2);
      const horiz = Math.abs(r.b.y - r.a.y) < Math.abs(r.b.x - r.a.x);
      const o = Math.max(1, Math.floor(W.core / 4));
      g.lineStyle(1, hi, 1);
      if (horiz) g.lineBetween(r.a.x, r.a.y - o, r.b.x, r.b.y - o); else g.lineBetween(r.a.x - o, r.a.y, r.b.x - o, r.b.y);
      g.lineStyle(1, lo, 1);
      if (horiz) g.lineBetween(r.a.x, r.a.y + o, r.b.x, r.b.y + o); else g.lineBetween(r.a.x + o, r.a.y, r.b.x + o, r.b.y);
    });
  }

  _drawBoard(st, board, live) {
    const b = this.layout.board;
    const T = this.layout.terminal;
    // the board is a wooden panel: planks and four screws, so the leads read as laid on a real bench
    const bg = this.add.graphics();
    bg.fillStyle(C.insetEdge, 1);
    bg.fillRect(b.x, b.y, b.w, b.h);
    bg.fillStyle(0x3a2a1d, 1);
    bg.fillRect(b.x + b.frame, b.y + b.frame, b.w - 2 * b.frame, b.h - 2 * b.frame);
    bg.fillStyle(0x31231a, 1);
    const plankH = 2;
    for (let y = b.y + b.plankY; y < b.y + b.h - b.frame - 1; y += b.plankPitch) bg.fillRect(b.x + b.frame, y, b.w - 2 * b.frame, plankH);
    bg.fillStyle(0x24180f, 1);
    const [sl, sr, st0, sb] = [b.x + b.screwInset, b.x + b.w - b.screwInset, b.y + b.screwInset, b.y + b.h - b.screwInset];
    [[sl, st0], [sr, st0], [sl, sb], [sr, sb]].forEach(([sx, sy]) => {
      bg.fillCircle(sx, sy, 3);
    });
    this._add(bg);
    const lay = this._layout(st, board);
    this._lay = lay;
    const sel = live ? this._sel : null;

    // pack leads (clip leads, jaws pointing in)
    [lay.leads.neg, lay.leads.pos].forEach((ld, i) => {
      if (ld.tex) {
        const img = this.add.image(ld.cx, ld.cy, ld.tex).setScale(b.leadScale);
        if (i === 1) img.setFlipX(true); // the sprite's jaws point right; the plus lead bites in from the right
        this._add(img);
      }
    });

    // cells / modules (a unit the tag points at loses its caption: the tag carries the voltage)
    const flagged = new Set(live ? this._flagList().filter((f) => f.kind === 'mismatch').map((f) => f.id) : []);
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
      // a stack too tight for a caption under every unit labels only the units that differ from the first
      const crowded = (innerH / grid.rows) < b.crowdedBelow;
      const first = st.units[0];
      const differs = it.u.type !== first.type || it.u.kind !== first.kind;
      if (flagged.has(it.u.id)) return;
      if (!st.units.slice(1).some((x) => x.type !== st.units[0].type || x.kind !== st.units[0].kind) && st.units.length >= 6) return; // a dense board of identical cells: the why card carries the numbers
      if (crowded && !differs) return;
      const spec = it.u.kind === 'module' ? `${it.u.label} · ${it.u.v} V · ${it.u.ah} Ah` : (CELL_TYPES[it.u.type]?.short || '');
      this._text(it.cx, it.cy + it.h / 2 + b.captionGap, spec, { fontSize: this._portrait ? '11px' : '10px', color: C.dimText }).setOrigin(0.5, 0);
    });

    // leads: every made connection stays drawn, plus red / minus blue, clamped on at both ends
    const g = this.add.graphics();
    const clampScale = this._clampScale(lay.grid);
    const clamps = [];
    let leadsDrawn = 0;
    board.links.forEach(([a, c], k) => {
      const A = lay.terms.get(a);
      const B = lay.terms.get(c);
      if (!A || !B) return;
      const full = this._route(A, B, k);
      const growing = this._anim && this._anim.key === k;
      const t = growing ? this._anim.t : 1;
      const pts = this._clipPath(full, t);
      this._drawLead(g, pts, A.sign, B.sign);
      leadsDrawn += 1;
      const clampAt = (T_, from, p) => {
        if (T_.pack) return;
        clamps.push({ x: p.x, y: p.y, ang: Math.atan2(p.y - from.y, p.x - from.x), sign: T_.sign });
      };
      clampAt(A, full[1], full[0]);
      if (t >= 1) clampAt(B, full[full.length - 2], full[full.length - 1]);
    });
    this._add(g);
    this._drawn = { leads: leadsDrawn, clamps: clamps.length, open: 0 };

    // terminals: open sockets (ring + coloured dot), wired ones wear a clamp instead
    const wired = new Set(board.links.flat());
    lay.terms.forEach((term) => {
      if (term.pack || wired.has(term.name)) return;
      this._drawn.open += 1;
      this._drawSocket(term);
    });
    clamps.forEach((c) => {
      const tex = batteryArtKey(c.sign === '+' ? 'bat_clamp_pos' : 'bat_clamp_neg', this);
      if (tex) {
        this._add(this.add.image(c.x, c.y, tex).setOrigin(1, 0.5).setRotation(c.ang).setScale(clampScale));
      } else {
        const gg = this.add.graphics();
        gg.fillStyle(C.outline, 1);
        gg.fillCircle(c.x, c.y, T.r);
        gg.fillStyle(c.sign === '+' ? C.plus : C.minus, 1);
        gg.fillCircle(c.x, c.y, T.r - 2);
        this._add(gg);
      }
    });

    if (!live) {
      this._text(b.x + b.hintX, b.y + b.hintY, 'Your cells, ready to wire. Predict first, then clip them together.', { fontSize: '11px', color: C.dimText, wordWrap: { width: b.w - 2 * b.hintX } });
      return;
    }

    this._drawFlags(lay);

    // controls: cell bodies first so the terminal zones sit on top of them
    const gap = (term) => {
      // keep neighbouring hit boxes from overlapping: never wider than the room outside this end
      const others = [...lay.terms.values()].filter((o) => o !== term && Math.abs(o.y - term.y) < T.hit);
      let room = T.hit;
      others.forEach((o) => { const d = Math.abs(o.x - term.x); if (d > 0) room = Math.min(room, d - 2); });
      return Math.max(20, room);
    };
    lay.items.forEach((it) => {
      const w = Math.max(T.flipMinW, it.w - T.hit * T.flipInset);
      this._hit(`flip_${it.u.id}`, it.cx - w / 2, it.cy - it.h / 2, w, it.h, `turn ${it.u.id} round`, () => this._flip(it.u.id));
    });
    lay.terms.forEach((term) => {
      const w = gap(term);
      const label = `${term.unit ? `${term.unit} ` : 'pack '}${term.sign === '+' ? 'plus' : 'minus'}`;
      const c = this._hit(`term_${term.name.replace(':', '_').replace('+', 'p').replace('-', 'm')}`, term.x - w / 2, term.y - T.hit / 2, w, T.hit, label, () => this._tapTerminal(term.name));
      c.circle = { x: term.x, y: term.y, r: T.r + 8 };
      c.zone.on('pointerover', () => { this._hover = term.name; });
      c.zone.on('pointerout', () => { if (this._hover === term.name) this._hover = null; });
    });

    if (sel) {
      const t = lay.terms.get(sel);
      const nm = t ? `${t.unit ? `cell ${t.unit}` : 'the pack'} ${t.sign === '+' ? '+' : '-'}` : '';
      this._chip(b.x + this.layout.chip.x, b.y + this.layout.chip.y, `Lead started at ${nm}. Tap where it should clip on. (Esc cancels)`);
    } else if (!board.links.length) {
      this._chip(b.x + this.layout.chip.x, b.y + this.layout.chip.y, 'Tap a terminal (+ or -), then another, to clip a lead between them.');
    }
  }

  /** An open terminal: ring, coloured dot and its + or - mark. */
  _drawSocket(term) {
    const T = this.layout.terminal;
    const g2 = this.add.graphics();
    const col = term.sign === '+' ? C.plus : C.minus;
    g2.fillStyle(C.outline, 1);
    g2.fillCircle(term.x, term.y, T.r + 2);
    g2.lineStyle(2, 0xf1e3c4, 0.9);
    g2.strokeCircle(term.x, term.y, T.r + 1);
    g2.fillStyle(0x1c120b, 1);
    g2.fillCircle(term.x, term.y, T.r - 1);
    g2.fillStyle(col, 1);
    g2.fillCircle(term.x, term.y, T.r - 4);
    g2.lineStyle(2, 0xf6eede, 1);
    g2.lineBetween(term.x - 3, term.y, term.x + 3, term.y);
    if (term.sign === '+') g2.lineBetween(term.x, term.y - 3, term.x, term.y + 3);
    this._add(g2);
  }

  /** A curved arrow over a cell, pointing round to the other side. */
  _drawTurnArrow(g, cx, y0) {
    g.lineStyle(3, C.amberRing, 1);
    g.beginPath();
    const N = 12;
    for (let k = 0; k <= N; k += 1) {
      const u = k / N;
      const x = cx - 22 + 44 * u;
      const y = y0 - Math.sin(Math.PI * u) * 11;
      if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
    g.fillStyle(C.amberRing, 1);
    g.fillTriangle(cx + 24, y0 + 1, cx + 15, y0 - 5, cx + 17, y0 + 5);
  }

  /** The point on top of the mismatch tag, aimed up at the cell. */
  _drawTagPointer(g, cx, y0) {
    g.fillStyle(C.amberRing, 1);
    g.fillTriangle(cx - 5, y0 + 5, cx + 5, y0 + 5, cx, y0 - 1);
  }

  _chip(x, y, str) {
    const ch = this.layout.chip;
    const t = this._text(x + ch.textX, y + ch.textY, str, { fontSize: '11px', color: C.dimText, wordWrap: { width: this.layout.board.w - ch.wrapPad } });
    const g = this.add.graphics();
    g.fillStyle(0x1c120b, 0.85);
    g.fillRoundedRect(x, y, t.width + 2 * ch.textX, t.height + 2 * ch.textY, 4);
    this._layer.add(g);
    this._layer.bringToTop(t);
  }

  /** Which units the analysis blames: [{ id, kind: 'turn' | 'mismatch' }]. */
  _flagList() {
    const a = this._analysis;
    if (!a || !a.issues) return [];
    const st = this._stage;
    const full = stageUnits(st);
    const flags = [];
    a.issues.forEach((i) => {
      if (i.code === 'reversed' || i.code === 'parallel_reversed') {
        const ids = i.code === 'reversed' ? i.ids : i.ids.filter((id) => this._board().flipped[id] !== Boolean(st.units.find((u) => u.id === id)?.flipped));
        (ids.length ? ids : i.ids).forEach((id) => flags.push({ id, kind: 'turn' }));
      } else if (i.code === 'parallel_mismatch') {
        const units = i.ids.map((id) => full.find((u) => u.id === id)).filter(Boolean);
        const count = {};
        units.forEach((u) => { count[u.v] = (count[u.v] || 0) + 1; });
        const common = Object.keys(count).sort((p, q) => count[q] - count[p])[0];
        units.filter((u) => String(u.v) !== common).forEach((u) => flags.push({ id: u.id, kind: 'mismatch', v: u.v }));
      }
    });
    const seen = new Set();
    return flags.filter((f) => (seen.has(f.id) ? false : seen.add(f.id)));
  }

  /** Point at the exact connection that is wrong: a turn-me-around arrow, or a calm voltage-mismatch tag. */
  _drawFlags(lay) {
    const F = this.layout.flag;
    this._flagList().forEach((f) => {
      const it = lay.items.get(f.id);
      if (!it) return;
      const g = this.add.graphics();
      const top = it.cy - it.h / 2;
      if (f.kind === 'turn') {
        const y0 = top - F.turnLift;
        this._drawTurnArrow(g, it.cx, y0);
        this._add(g);
        this._text(it.cx + F.turnTextX, y0 + F.turnTextY, 'turn me around', { fontSize: '10px', fontStyle: 'bold', color: '#ffd27a' });
      } else {
        // a tag under the cell, in the place of its caption, pointing up at it
        const y0 = it.cy + it.h / 2 + F.tagLift;
        g.fillStyle(0x1c120b, 0.92);
        g.fillRoundedRect(it.cx - F.tagW / 2, y0 + F.tagDrop, F.tagW, F.tagH, 4);
        g.lineStyle(2, C.amberRing, 1);
        g.strokeRoundedRect(it.cx - F.tagW / 2, y0 + F.tagDrop, F.tagW, F.tagH, 4);
        this._drawTagPointer(g, it.cx, y0);
        this._add(g);
        this._text(it.cx, y0 + F.tagTextY, `different voltage: ${fmt(f.v)} V`, { fontSize: '10px', fontStyle: 'bold', color: '#ffd27a' }).setOrigin(0.5);
      }
    });
  }

  _tapTerminal(name) {
    const board = this._board();
    if (this._sel == null) { this._sel = name; this._dirty = true; return; }
    if (this._sel === name) { this._sel = null; this._dirty = true; return; }
    const a = this._sel;
    this._sel = null;
    const i = board.links.findIndex(([x, y]) => (x === a && y === name) || (x === name && y === a));
    if (i >= 0) board.links.splice(i, 1);
    else {
      board.links.push([a, name]);
      this._startConnectAnim(board.links.length - 1);
    }
    this._justDone = null;
    this._message = '';
    this._dirty = true;
  }

  /** The new lead runs out from the first terminal and clamps on (skipped under reduced motion). */
  _startConnectAnim(key) {
    const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (calm || !this.tweens) return;
    this._anim = { key, t: 0 };
    this.tweens.addCounter({
      from: 0, to: 1, duration: 220, ease: 'Sine.easeOut',
      onUpdate: (tw) => { if (this._anim) { this._anim.t = tw.getValue(); this._dirty = true; } },
      onComplete: () => { this._anim = null; this._dirty = true; },
    });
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

  // ── why card, meters, lamp ─────────────────────────────────────────────────

  _noteLines(st, bs) {
    const a = this._analysis;
    if (this._justDone && this._justDone.stageId === st.id) {
      return { tone: 'good', text: [this._justDone.feedback, st.learn, this._justDone.extra].filter(Boolean).join('\n'), why: false };
    }
    if (this._message) return { tone: this._tone, text: this._message, why: true };
    const bad = noteIssue(a);
    if (bad && ISSUE_COPY[bad.code]) return { tone: 'warn', text: ISSUE_COPY[bad.code](bad), why: false };
    if (a.status !== 'ok') return { tone: 'info', text: STATUS_COPY[a.status] || '', why: false };
    if (meetsTarget(a, st.target)) return { tone: 'good', text: `That is the goal: ${a.voltage} V, ${a.ah} Ah. Press Log it.`, why: true };
    const loose = a.issues.find((i) => i.code === 'loose');
    return { tone: 'info', text: `${loose ? `${ISSUE_COPY.loose(loose)} ` : ''}${bs.done.includes(st.id) ? '' : st.hint}`, why: true };
  }

  _drawWhy(st, bs) {
    const r = this.layout.note;
    this._panelBox(r);
    const { tone, text, why } = this._noteLines(st, bs);
    const color = { info: C.cream, good: C.goodText, warn: C.warnText, bad: C.badText }[tone] || C.cream;
    const parts = explainParts(this._analysis, stageUnits(st));
    const lines = parts && why ? parts.lines : [];
    const boxH = r.h - 2 * r.padY;
    const msgH = lines.length ? Math.round(boxH * r.messageShare) : boxH;
    const t = this._fit(r.x + r.padX, r.y + r.padY, r.w - 2 * r.padX, msgH, text, { fontSize: this._portrait ? '13px' : '13px', color });
    if (lines.length) {
      const y = r.y + r.padY + Math.min(t.height, msgH) + r.whyGap;
      this._text(r.x + r.padX, y, 'WHY THE METERS READ THIS', { fontSize: '10px', fontStyle: 'bold', color: C.dimText });
      this._fit(r.x + r.padX, y + r.whyHeadH, r.w - 2 * r.padX, r.y + r.h - y - r.whyBottom, lines.join('\n'), { fontSize: this._portrait ? '12px' : '12px', color: '#d9e8c0' });
    }
  }

  _lcd(x, y, w, h, label, value, tone = 'ok', sub = '', valueSize = null) {
    this._box(x, y, w, h, C.inset, C.insetEdge, { bevel: false });
    const L = this.layout.lcd;
    const g = this.add.graphics();
    g.fillStyle(C.lcd, 1);
    g.fillRect(x + L.frame, y + L.frame, w - 2 * L.frame, h - 2 * L.frame);
    this._add(g);
    const head = this._text(x + L.labelX, y + L.labelY, label, { fontSize: this._narrowUi() ? '12px' : '10px', color: C.dimText });
    const color = { ok: C.lcdText, off: C.lcdOff, bad: C.badText, warn: C.warnText }[tone];
    const size = valueSize || (this._narrowUi() ? 19 : 17);
    const vy = y + h - (sub ? L.valueBottomWithSub : L.valueBottom);
    const shown = this._text(x + w - L.valueRight, vy, value, { fontSize: `${size}px`, fontStyle: 'bold', color, fontFamily: 'monospace', wordWrap: { width: w - L.valuePad }, align: 'right' }).setOrigin(1, 1);
    // Fonts differ by device, and the value is anchored at the bottom: shrink it so it never climbs into the heading.
    const room = shown.getBounds().bottom - (y + L.labelY + head.height);
    const minPx = this._phoneTextFloor() || 8;
    for (let px = size - 1; shown.height > room && px >= minPx; px -= 1) shown.setFontSize(px);
    if (sub) this._fit(x + L.subX, y + h - L.subBottom, w - L.subPad, L.subH, sub, { fontSize: this._narrowUi() ? '12px' : '10px', color: tone === 'off' ? C.lcdOff : '#a9c993' });
  }

  _drawMeters(a, st) {
    const m = this.layout.meters;
    const live = Boolean(a);
    this._panelBox({ x: m.x, y: m.y, w: m.w, h: m.h });
    const fight = isFighting(a);
    const parts = live && !fight ? explainParts(a, stageUnits(st)) : null;
    const ok = live && a.status === 'ok';
    const healthy = ok && isHealthy(a);
    const dash = '--';
    const tone = (bad) => (!live ? 'off' : fight || bad ? 'bad' : healthy ? 'ok' : 'warn');
    const { big, small } = m.rows;
    const { pad, gapY } = m;
    const cols = m.cols;
    let y = m.y + pad;
    const inner = m.w - pad * 2;
    // VOLTAGE and CAPACITY: the number, and underneath the sum that makes it
    const vSub = parts ? (this._narrowUi() ? parts.vShort : parts.vLine) : (this._narrowUi() ? UNIT_WORDS.vShort : UNIT_WORDS.v);
    const aSub = parts ? (this._narrowUi() ? parts.ahShort : parts.ahLine) : (this._narrowUi() ? UNIT_WORDS.ahShort : UNIT_WORDS.ah);
    const bigW = cols === 2 ? (inner - pad) / 2 : inner;
    this._lcd(m.x + pad, y, bigW, big, 'VOLTAGE', fight ? dash : ok ? `${fmt(a.voltage)} V` : live ? '0 V' : '?', tone(ok && a.voltage <= 0), fight ? 'no output: fault' : vSub);
    if (cols === 2) {
      this._lcd(m.x + pad + bigW + pad, y, bigW, big, 'CAPACITY', fight ? dash : live ? `${fmt(a.ah, 2)} Ah` : '?', tone(false), fight ? 'no output: fault' : aSub);
      y += big + gapY;
    } else {
      y += big + gapY;
      this._lcd(m.x + pad, y, bigW, big, 'CAPACITY', fight ? dash : live ? `${fmt(a.ah, 2)} Ah` : '?', tone(false), fight ? 'no output: fault' : aSub);
      y += big + gapY;
    }
    const half = (inner - pad) / 2;
    this._lcd(m.x + pad, y, half, small, 'ENERGY Wh', fight ? dash : live ? `${a.wh}` : '?', tone(false), '', this._narrowUi() ? 17 : 15);
    this._lcd(m.x + pad + half + pad, y, half, small, 'MAX AMPS', fight ? dash : live ? `${fmt(a.maxA)}` : '?', tone(false), '', this._narrowUi() ? 17 : 15);
    y += small + gapY;
    const words = parts ? parts.shapeWords : fight ? 'check the wiring' : ok ? 'check the wiring' : live ? '-' : '?';
    const abbr = parts && a.config ? a.config : '';
    this._lcd(m.x + pad, y, inner, m.y + m.h - y - pad, 'PACK', words, tone(false), abbr, this._narrowUi() ? 13 : 11);
    if (!live) {
      this._text(m.x + m.w / 2, m.y + m.h - m.footnoteBottom, 'Meters wake up after you predict', { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 1);
    }
  }

  _gauge(x, y, w, level) {
    const order = ['off', 'dim', 'half', 'bright', 'glare'];
    const n = order.indexOf(level);
    const g = this.add.graphics();
    const pw = (w - 4 * 3) / 5;
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle(C.outline, 1);
      g.fillRect(x + i * (pw + 3) - 1, y - 1, pw + 2, 10);
      g.fillStyle(i <= n && n > 0 ? [0x8a6a3a, 0xc9a455, 0xe8b64a, 0xffd23a, 0xffffff][i] : 0x3a2a1d, 1);
      g.fillRect(x + i * (pw + 3), y, pw, 8);
    }
    this._add(g);
  }

  _drawLamp(a, st) {
    const r = this.layout.lamp;
    this._panelBox(r);
    const lampSpec = st.lamp;
    if (!lampSpec) {
      this._text(r.x + r.emptyX, r.y + r.emptyY, this._narrowUi() ? 'The e-bike is the load.' : 'No lamp this time: the e-bike will be the load.', { fontSize: this._narrowUi() ? '12px' : '12px', color: C.dimText, wordWrap: { width: r.w - 2 * r.emptyX } });
      if (a && a.status === 'ok' && a.voltage > 0) {
        this._text(r.x + r.emptyX, r.y + r.packY, `Pack\n${fmt(a.voltage)} V\n${fmt(a.ah, 1)} Ah\n${a.wh} Wh`, { fontSize: '13px', fontStyle: 'bold', color: C.goodText });
      }
      return;
    }
    const test = loadTest(a, lampSpec);
    const level = a ? test.level : 'off';
    const blocked = Boolean(test.blocked);
    this._lampLevel = level;
    const key = batteryArtKey(lampSlotFor(level), this);
    const lampX = r.x + r.imageX;
    const lampY = r.y + r.imageY;
    if (key) {
      this._add(this.add.image(lampX, lampY, key).setScale(r.imageScale));
    } else {
      const g = this.add.graphics();
      g.fillStyle(test.lit ? 0xffe27a : 0x9aa7b4, 1);
      g.fillCircle(lampX, lampY, 22);
      this._add(g);
    }
    const lines = [];
    const one = loadTest(analyzePack({ units: [makeCell('x', 'nmc')], links: [[LEAD_POS, termPos('x')], [LEAD_NEG, termNeg('x')]] }), lampSpec);
    const levelName = (L) => LAMP_LEVEL_COPY[L].replace('Lamp: ', '');
    lines.push(blocked ? (this._narrowUi() ? 'OFF: switched off' : LAMP_LEVEL_COPY.blocked) : a ? (this._narrowUi() ? levelName(test.level) : LAMP_LEVEL_COPY[test.level]) : 'Lamp: waiting');
    if (blocked) lines.push(this._narrowUi() ? 'Fix the wiring' : 'Switched off:\ncells must match.');
    // compare against one cell alone on the same lamp, so the lesson is felt in numbers
    if (!blocked && (test.lit || (a && a.status === 'ok'))) {
      lines.push(`Runs ~${fmt(test.runtimeH)} h`);
      lines.push(this._narrowUi() ? `1 cell: ${fmt(one.runtimeH)} h` : `(one cell: ${fmt(one.runtimeH)} h, ${levelName(one.level)})`);
    }
    if (test.overload && !this._narrowUi()) lines.push('More push than this lamp was made for.');
    const body = lines.join('\n');
    const style = { fontSize: this._narrowUi() ? '12px' : '12px', color: blocked ? C.badText : test.overload ? C.warnText : C.cream };
    if (this._portrait) {
      this._text(r.x + r.textX, r.y + r.textY, body, { ...style, wordWrap: { width: r.textW }, align: 'center' }).setOrigin(0.5, 0);
    } else {
      this._text(r.x + r.textX, r.y + r.textY, body, { ...style, wordWrap: { width: r.textW } });
      this._text(r.x + r.gaugeX, r.y + r.gaugeLabelY, 'BRIGHTNESS', { fontSize: '9px', color: C.dimText });
      this._gauge(r.x + r.gaugeX, r.y + r.gaugeY, r.gaugeW, level);
    }
    this._text(r.x + r.labelX, r.y + r.labelY, st.lamp.label, { fontSize: '10px', color: C.dimText });
  }

  // ── the series-vs-parallel comparison ──────────────────────────────────────

  _cellImg(cx, cy, scale, flip = false, type = 'nmc') {
    const tex = batteryArtKey(type === 'lfp' ? 'bat_cell_lfp' : 'bat_cell_nmc', this);
    if (!tex) {
      const g = this.add.graphics();
      g.fillStyle(0x346cb6, 1);
      g.fillRect(cx - 12, cy - 5, 24, 10);
      this._add(g);
      return { w: 24, h: 10 };
    }
    const img = this.add.image(cx, cy, tex).setScale(scale);
    if (flip) img.setFlipX(true);
    this._add(img);
    return { w: img.displayWidth, h: img.displayHeight };
  }

  _miniSeries(x, y, w, h) {
    const D = this.layout.diagram;
    const g = this.add.graphics();
    const cy = y + h / 2;
    const n = 4;
    const pitch = (w - 2 * D.seriesPad) / n;
    const sc = Math.min(D.seriesScale, (pitch - D.seriesCellGap) / D.cellW);
    const cw = D.cellW * sc;
    const xs = Array.from({ length: n }, (_, i) => x + D.seriesPad + pitch * (i + 0.5));
    const W = D.wire;
    const lead = (pts, sa, sb) => { const save = this.layout.wire; this.layout.wire = W; this._drawLead(g, pts, sa, sb); this.layout.wire = save; };
    lead([{ x: x + D.leadEnd, y: cy }, { x: xs[0] - cw / 2 - D.jointGap, y: cy }], '-', '-');
    for (let i = 0; i < n - 1; i += 1) lead([{ x: xs[i] + cw / 2 + D.jointGap, y: cy }, { x: xs[i + 1] - cw / 2 - D.jointGap, y: cy }], '+', '-');
    lead([{ x: xs[n - 1] + cw / 2 + D.jointGap, y: cy }, { x: x + w - D.leadEnd, y: cy }], '+', '+');
    this._add(g);
    xs.forEach((cx) => this._cellImg(cx, cy, sc));
  }

  _miniParallel(x, y, w, h) {
    const g = this.add.graphics();
    const n = 4;
    const D = this.layout.diagram;
    const sc = D.parallelScale;
    const cw = D.cellW * sc;
    const pitch = (h - 2 * D.parallelPadY) / n;
    const cx = x + w / 2;
    const ys = Array.from({ length: n }, (_, i) => y + D.parallelPadY + pitch * (i + 0.5));
    const left = cx - cw / 2 - D.parallelBus;
    const right = cx + cw / 2 + D.parallelBus;
    const W = D.wire;
    const lead = (pts, sa, sb) => { const save = this.layout.wire; this.layout.wire = W; this._drawLead(g, pts, sa, sb); this.layout.wire = save; };
    ys.forEach((cy) => {
      lead([{ x: left, y: cy }, { x: cx - cw / 2 - D.jointGap, y: cy }], '-', '-');
      lead([{ x: cx + cw / 2 + D.jointGap, y: cy }, { x: right, y: cy }], '+', '+');
    });
    lead([{ x: left, y: ys[0] }, { x: left, y: ys[n - 1] }], '-', '-');
    lead([{ x: right, y: ys[0] }, { x: right, y: ys[n - 1] }], '+', '+');
    lead([{ x: left, y: ys[n - 1] }, { x: x + D.leadEnd, y: ys[n - 1] }], '-', '-');
    lead([{ x: right, y: ys[0] }, { x: x + w - D.leadEnd, y: ys[0] }], '+', '+');
    this._add(g);
    ys.forEach((cy) => this._cellImg(cx, cy, sc));
  }

  _bar(x, y, w, h, frac, color, label) {
    const g = this.add.graphics();
    g.fillStyle(C.outline, 1);
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0x1c120b, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(color, 1);
    g.fillRect(x, y, Math.max(2, Math.round(w * Math.min(1, frac))), h);
    this._add(g);
    if (label) this._text(x + w + this.layout.compareLamp.barLabelGap, y + h / 2, label, { fontSize: '11px', color: C.cream }).setOrigin(0, 0.5);
  }

  _drawCompare(bs) {
    const r = this.layout.compare;
    const lr = this.layout.compareLamp;
    this._panelBox(r);
    this._panelBox(lr);
    if (!this._compareOpen(bs)) {
      this._fit(r.x + r.lockedX, r.y + r.lockedY, r.w - r.lockedPadW, r.lockedH, COMPARE_COPY.locked, { fontSize: '14px', color: C.warnText });
      return;
    }
    const cmp = comparePacks('nmc', 4);
    this._cmpData = cmp;
    const rowH = (r.h - 2 * r.padY) / 2;
    const dW = r.diagramW;
    const dH = r.diagramH;
    const rows = [
      { key: 'series', data: cmp.series, copy: COMPARE_COPY.series, sum: '3.7 + 3.7 + 3.7 + 3.7 = 14.8 V', sum2: 'Amp-hours stay 2.5 Ah', draw: (x, y) => this._miniSeries(x, y, dW, dH) },
      { key: 'parallel', data: cmp.parallel, copy: COMPARE_COPY.parallel, sum: '2.5 + 2.5 + 2.5 + 2.5 = 10 Ah', sum2: 'Volts stay 3.7 V', draw: (x, y) => this._miniParallel(x, y, dW, dH) },
    ];
    rows.forEach((row, i) => {
      const y = r.y + r.padY + i * rowH;
      const sel = this._cmp === row.key;
      this._box(r.x + r.rowX, y, r.w - 2 * r.rowX, rowH - r.rowGap, sel ? 0x4a3322 : C.inset, sel ? C.amber : C.insetEdge, { bevel: false });
      row.draw(r.x + r.drawX, y + (rowH - r.rowGap - dH) / 2);
      const tx = r.x + r.drawX + dW + r.textGap;
      const tw = r.w - r.drawX - dW - r.textGap - r.textRight;
      this._text(tx, y + r.nameY, `${row.copy.name} (${row.copy.short})`, { fontSize: '13px', fontStyle: 'bold', color: '#ffd27a' });
      this._text(tx, y + r.valueY, `${fmt(row.data.analysis.voltage)} V  ·  ${fmt(row.data.analysis.ah, 1)} Ah`, { fontSize: this._portrait ? '15px' : '18px', fontStyle: 'bold', color: C.lcdText, fontFamily: 'monospace' });
      this._fit(tx, y + r.sumY, tw, r.sumH, `${this._portrait ? row.sum.replace(/ \+ /g, '+') : row.sum}\n${row.sum2}`, { fontSize: this._portrait ? '10px' : '11px', color: C.cream });
      this._fit(tx, y + rowH - r.effectBottom, tw, r.effectH, `-> ${row.copy.effect}`, { fontSize: '14px', fontStyle: 'bold', color: C.goodText });
    });

    // the lamp test: the two completed packs on ONE lamp, ONE brightness scale, ONE time scale
    const tabW = (lr.w - 2 * lr.tabX - lr.tabGap) / 2;
    ['series', 'parallel'].forEach((k, i) => {
      this._button(`cmp_${k}`, lr.x + lr.tabX + i * (tabW + lr.tabGap), lr.y + lr.tabY, tabW, lr.tabH, k === 'series' ? 'Series pack' : 'Parallel pack', () => { this._cmp = k; this._dirty = true; }, { selected: this._cmp === k, fontSize: 13 });
    });
    const pick = cmp[this._cmp];
    const key = batteryArtKey(lampSlotFor(pick.lamp.level), this);
    if (key) this._add(this.add.image(lr.x + lr.lampX, lr.y + lr.lampY, key).setScale(lr.lampScale));
    const bx = lr.x + lr.barsX;
    const by = lr.y + lr.barsY;
    const bw = lr.barW;
    const maxB = Math.max(cmp.series.lamp.brightness, cmp.parallel.lamp.brightness, 0.001);
    const maxT = Math.max(cmp.series.lamp.runtimeH, cmp.parallel.lamp.runtimeH, 0.001);
    this._text(bx, by, 'BRIGHTNESS', { fontSize: '10px', color: C.dimText });
    const word = { off: 'dark', dim: 'dim', half: 'half', bright: 'bright', glare: 'glaring' };
    this._bar(bx, by + lr.brightSeriesY, bw, lr.barH, cmp.series.lamp.brightness / maxB, this._cmp === 'series' ? C.amber : 0x8a6a3a, `Series ${word[cmp.series.lamp.level]}`);
    this._bar(bx, by + lr.brightParallelY, bw, lr.barH, cmp.parallel.lamp.brightness / maxB, this._cmp === 'parallel' ? C.amber : 0x8a6a3a, `Parallel ${word[cmp.parallel.lamp.level]}`);
    this._text(bx, by + lr.lastsLabelY, 'LASTS', { fontSize: '10px', color: C.dimText });
    this._bar(bx, by + lr.lastsSeriesY, bw, lr.barH, cmp.series.lamp.runtimeH / maxT, this._cmp === 'series' ? C.good : 0x4f7a3c, `Series ${fmt(cmp.series.lamp.runtimeH)} h`);
    this._bar(bx, by + lr.lastsParallelY, bw, lr.barH, cmp.parallel.lamp.runtimeH / maxT, this._cmp === 'parallel' ? C.good : 0x4f7a3c, `Parallel ${fmt(cmp.parallel.lamp.runtimeH)} h`);
    const note = `${COMPARE_COPY.lampNote} ${COMPARE_LAMP.label}. Series pushes it harder: ${cmp.series.effect}. Parallel pushes gently and ${cmp.parallel.effect}.`;
    this._fit(lr.x + lr.noteX, lr.y + lr.h - lr.noteBottom, lr.w - 2 * lr.noteX, lr.noteH, this._message ? this._message : note, { fontSize: this._portrait ? '11px' : '12px', color: C.cream });
  }

  // ── footer ─────────────────────────────────────────────────────────────────

  _drawFooter(st, bs) {
    const f = this.layout.footer;
    const y = f.y + (f.h - f.buttonH) / 2;
    const right = f.x + f.w;
    const done = bs.done.includes(st.id);
    if (this._phaseNow === 'compare') {
      this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, 'Back to the workshop  ▸', () => { this._view = 'stage'; this._dirty = true; }, { primary: true, fontSize: 14 });
      return;
    }
    if (this._phaseNow === 'predict') {
      this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, 'Lock in prediction  ▸', () => this._lockPrediction(), {
        primary: true, disabled: !this._predictionComplete(), fontSize: 14,
      });
      return;
    }
    const board = this._board();
    const small = this._narrowUi() ? 12 : 13;
    this._button('undo', f.x, y, f.undoW, f.buttonH, 'Remove last lead', () => this._undo(), { disabled: !board.links.length, fontSize: small });
    this._button('clear', f.x + f.undoW + f.gap, y, f.clearW, f.buttonH, 'Clear all leads', () => this._clear(), { disabled: !board.links.length, fontSize: small });
    const justDone = this._justDone && this._justDone.stageId === st.id;
    const last = this._stageIdx === STAGES.length - 1;
    if (justDone || done) {
      const label = last ? (this._compareOpen(bs) ? 'Compare the packs  ▸' : 'Done') : 'Next stage  ▸';
      const act = last ? () => (this._compareOpen(bs) ? this._openCompare() : this._close()) : () => this._setStage(this._stageIdx + 1);
      this._button('primary', right - f.primaryW, y, f.primaryW, f.buttonH, label, act, { primary: true, fontSize: 14 });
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
    const extra = st.id === 'bike' ? `${bikePackNote(r.state)} ${SAFETY_NOTE}` : (st.id === 'parallel' ? 'Now try the Compare tab: the same cells, wired both ways.' : '');
    this._justDone = { stageId: st.id, feedback: `${r.feedback}${milestone}`, extra };
    this._message = '';
    this._commit(r.state);
  }

  // ── pulses: the selected terminal and the one under the pointer ────────────

  _drawFx() {
    if (!this._fxG) this._fxG = this.add.graphics().setDepth(120);
    const g = this._fxG;
    g.clear();
    const lay = this._lay;
    if (!lay || this._phaseNow !== 'play') return;
    const T = this.layout.terminal;
    const ring = (name, boost) => {
      const t = lay.terms.get(name);
      if (!t) return;
      g.lineStyle(3, C.amberRing, 1);
      g.strokeCircle(t.x, t.y, T.r + 4 + boost);
      g.lineStyle(1, 0xfff1b8, 0.6);
      g.strokeCircle(t.x, t.y, T.r + 7 + boost);
    };
    if (this._hover && this._hover !== this._sel) ring(this._hover, 0);
    if (this._sel) ring(this._sel, 1 + Math.round(Math.sin(this.time.now / 150) * 1.5));
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  _onKey(ev) {
    const k = ev.key;
    if (k === 'Escape') {
      if (this._sel) { this._sel = null; this._dirty = true; return; }
      if (this._view === 'compare') { this._view = 'stage'; this._dirty = true; return; }
      this._close();
      return;
    }
    if (k >= '1' && k <= '4') { this._setStage(Number(k) - 1); return; }
    if (k === '5') { this._openCompare(); return; }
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
        id: c.id, label: c.label, disabled: c.disabled, locked: Boolean(c.locked),
        x: Math.round((wx - cam.worldView.x) * cam.zoom * sx + box.left),
        y: Math.round((wy - cam.worldView.y) * cam.zoom * sy + box.top),
        w: Math.round(c.w * cam.zoom * sx), h: Math.round(c.h * cam.zoom * sy),
        focused: this._controls[this._focusIndex] === c,
      };
    });
  }

  /** Every visible text on the panel with its bounds, for overlap and clipping checks. */
  debugTextRects() {
    return this._layer.list.filter((o) => o.type === 'Text' && o.visible && String(o.text).trim()).map((o) => {
      const b = o.getBounds();
      return { text: String(o.text).slice(0, 40), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), size: parseInt(o.style.fontSize, 10) };
    });
  }

  debugPanel() { const p = this.layout.panel; return { x: p.x, y: p.y, w: p.w, h: p.h }; }

  debugState() {
    const a = this._analysis;
    const bs = getBatteryState(this._gs());
    return {
      stage: this._stage.id, stageIdx: this._stageIdx, phase: this._phaseNow, view: this._view,
      compare: this._cmp, drawn: this._drawn ? { ...this._drawn } : null,
      flags: (this._analysis?.issues || []).map((i) => i.code),
      message: this._message, selected: this._sel,
      links: this._board().links.length,
      flipped: { ...this._board().flipped },
      analysis: a ? {
        fighting: isFighting(a), output: a.output, lamp: this._lampLevel || null,
        status: a.status, voltage: a.voltage, ah: a.ah, wh: a.wh, config: a.config,
        issues: a.issues.map((i) => i.code),
      } : null,
      done: bs.done, pending: bs.pending, ledger: bs.ledger.length, bike: bs.bike,
      justDone: this._justDone,
    };
  }
}
