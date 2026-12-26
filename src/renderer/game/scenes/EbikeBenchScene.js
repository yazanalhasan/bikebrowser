/**
 * EbikeBenchScene — the e-bike assembly bench (Act 2 Build 2).
 *
 * An overlay launched from Zuzu's garage over the paused garage. Three
 * stages, one panel:
 *   1 Assemble     choose motor, pack voltage, cell chemistry, capacity,
 *                  controller and wiring gauge. The labels are ratings,
 *                  not results.
 *   2 Bench test   put the bike on the stand and read the meters.
 *   3 Proving run  plan assist for each segment, ride the route, read the
 *                  telemetry, then log the segment where the controller
 *                  ran closest to its limit.
 *
 * All rules live in systems/ebikeBench.js; this file only draws and routes
 * input. Every position comes from public/layouts/ebike-bench.layout.json.
 * Art comes through the art registry (data/ebikeArt.js) and falls back to
 * drawn stand-ins when a picture is not registered.
 *
 * Input: mouse / touch (tap any control), keyboard (arrow keys move the
 * focus ring, Enter or Space presses, 1 / 2 / 3 switch stage, Esc leaves).
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, stretchOverlayDim, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText } from '../systems/readableText.js';
import { expandSmallTapTargets } from '../systems/phoneReadable.js';
import { startBatteryWorkshop } from './BatteryPackScene.js';
import { saveGame } from '../systems/saveSystem.js';
import { ebikeArtKey, EBIKE_ART_BY_KEY } from '../data/ebikeArt.js';
import {
  DESIGN_SLOTS, ASSIST_LEVELS, ROUTE, LIMITS,
  specSheet, runBenchTest, simulateTrial, designKey,
  getEbikeState, setDesignChoice, setAssistChoice, recordBench, recordTrial,
  completeProvingRun, savedTrialMatches, capacityLabel, provingRunShortfall, showsProvenBuild,
} from '../systems/ebikeBench.js';
import { getBatteryState, unlockedStageCount } from '../systems/batteryPack.js';
import { installUpgrade, installedUpgrades, upgradeLock } from '../systems/vehicleSystem.js';
import { getRegion } from '../data/regions.js';
import { VEHICLE_UPGRADES } from '../data/andes.js';

export const EBIKE_BENCH_SCENE_KEY = 'EbikeBenchScene';
export const EBIKE_BENCH_LAYOUT_KEY = 'ebikeBenchLayout';
export const EBIKE_BENCH_LAYOUT_PATH = 'layouts/ebike-bench.layout.json';

const FONT = 'sans-serif';
// A warm workshop palette that sits beside the garage's stucco and wood.
const C = Object.freeze({
  dim: 0x120c08,
  panel: 0x2b1d14,
  panelEdge: 0x5b3a22,
  inset: 0x38261a,
  insetEdge: 0x6b4a30,
  chip: 0x4a3322,
  chipEdge: 0x7a5636,
  amber: 0xf2a93b,
  amberDark: 0x3a2308,
  cream: '#f1e3c4',
  dimText: '#c4ad86',
  darkText: '#2b1a0a',
  good: 0x7bbf5a,
  goodText: '#9be07a',
  bad: 0xe0624a,
  badText: '#ff9a84',
  warnText: '#f7c561',
  focus: 0xfff1b8,
  purple: 0x8b5cf6,
});

const STAGES = Object.freeze([
  { id: 'assemble', label: 'Assemble', key: '1' },
  { id: 'bench', label: 'Bench test', key: '2' },
  { id: 'ride', label: 'Proving run', key: '3' },
  { id: 'upgrades', label: 'Upgrades', key: '4' },
]);

// The controller-temperature axis of the telemetry chart, °C.
const TEMP_AXIS = Object.freeze({ lo: 20, hi: 100 });

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** Open the bench over a running scene. Returns true if it was launched. */
export function startEbikeBench(scene) {
  if (!scene?.scene) return false;
  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(EBIKE_BENCH_SCENE_KEY, { returnSceneKey });
  return true;
}

export default class EbikeBenchScene extends Phaser.Scene {
  constructor() {
    super({ key: EBIKE_BENCH_SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || 'ZuzuGarageScene';
    this._stage = data?.stage || 'assemble';
    this._message = '';
    this._messageTone = 'info';
    this._focusIndex = 0;
    this._controls = [];
    this._dirty = true;
    this._bench = null;
    this._trial = null;
  }

  preload() {
    if (!this.cache.json.exists(EBIKE_BENCH_LAYOUT_KEY)) {
      this.load.json(EBIKE_BENCH_LAYOUT_KEY, EBIKE_BENCH_LAYOUT_PATH);
    }
  }

  create() {
    const cam = this.cameras.main;
    this._smallScreen = Math.min(cam.width, cam.height) < 500;
    this._design = loadResponsiveLayout(this, EBIKE_BENCH_LAYOUT_KEY);
    this.layout = this._design.objects;

    if (this._smallScreen) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }

    this.events.on('resume', () => { this._dirty = true; }); // back from the battery workshop
    this.registry.set('overlayOpen', true);
    this.events.once('shutdown', () => this.registry.set('overlayOpen', false));
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this._refit, this));

    // Restore what the saved bench / ride would show, so reopening the bench
    // does not make the child redo a passed test to read it again.
    const eb = getEbikeState(this.registry.get('gameState'));
    const key = designKey(eb.design);
    if (eb.bench && eb.bench.designKey === key) this._bench = runBenchTest(eb.design);
    // Only a ride that matches the current design AND plan is shown (and loggable).
    if (savedTrialMatches(eb)) this._trial = simulateTrial(eb.design, eb.plan);

    const fit = applyOverlayCameraFit(this, this._design);
    const b = fit.cover;
    this._dimRect = this.add.rectangle(
      b.x + b.width / 2, b.y + b.height / 2, b.width, b.height, C.dim, 0.78,
    ).setDepth(100);
    // A tap outside the panel does nothing (a miss must not throw the work away).
    this._dimRect.setInteractive();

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
      this.scene.restart({ returnSceneKey: this._returnSceneKey, stage: this._stage });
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

  _say(text, tone = 'info') {
    this._message = text;
    this._messageTone = tone;
    this._dirty = true;
  }

  _close() {
    this.scene.stop(EBIKE_BENCH_SCENE_KEY);
    if (this._returnSceneKey) this.scene.resume(this._returnSceneKey);
  }

  _setStage(id) {
    if (this._stage === id) return;
    this._stage = id;
    this._focusIndex = 0;
    this._message = '';
    this._dirty = true;
  }

  // ── drawing helpers ────────────────────────────────────────────────────────

  _add(obj) { this._layer.add(obj); return obj; }

  _text(x, y, str, style = {}) {
    const t = this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: '13px', color: C.cream, ...style,
    });
    // Below 1x zoom (phones) nearest sampling drops whole pixel rows: a 7 lost its top bar.
    if (this.cameras.main.zoom < 1) t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return this._add(t);
  }

  /** A chunky pixel-style box: dark edge, light top-left bevel. */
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

  /**
   * A pressable control. Everything that can be clicked goes through here,
   * so mouse, touch and the keyboard focus ring share one list.
   */
  _button(id, x, y, w, h, label, onClick, opts = {}) {
    const {
      selected = false, disabled = false, sub = '', fontSize = 13, subSize = 11, primary = false,
      align = 'center',
    } = opts;
    const fill = disabled ? 0x2e2218 : selected || primary ? C.amber : C.chip;
    const edge = disabled ? 0x44301f : selected || primary ? 0xffd27a : C.chipEdge;
    this._box(x, y, w, h, fill, edge, { bevel: !disabled });
    const dark = (selected || primary) && !disabled;
    const color = disabled ? '#7d6a52' : dark ? C.darkText : C.cream;
    const B = this.layout.button;
    const tx = align === 'left' ? x + B.textX : x + w / 2;
    const ox = align === 'left' ? 0 : 0.5;
    if (sub) {
      const name = this._text(tx, y + h / 2 - B.subDy, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - B.textPad } }).setOrigin(ox, 0.5);
      const under = this._text(tx, y + h / 2 + B.subDy, sub, { fontSize: `${subSize}px`, color: dark ? '#4a2e0e' : disabled ? '#7d6a52' : C.dimText, align: align === 'left' ? 'left' : 'center', wordWrap: { width: w - B.textPad } }).setOrigin(ox, 0.5);
      // A sub-label that wraps (narrow phone buttons) would climb over the name: stack the two instead.
      if (name.y + name.height / 2 > under.y - under.height / 2 + B.stackGap) {
        const top = y + Math.round((h - name.height - under.height) / 2);
        name.setY(top + name.height / 2);
        under.setY(top + name.height + under.height / 2);
      }
    } else {
      this._text(tx, y + h / 2, label, { fontSize: `${fontSize}px`, fontStyle: 'bold', color, wordWrap: { width: w - B.textPad }, align: align === 'left' ? 'left' : 'center' }).setOrigin(ox, 0.5);
    }
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: !disabled });
    this._add(zone);
    const control = { id, x, y, w, h, label, disabled, onClick, zone };
    zone.on('pointerdown', () => {
      if (disabled) return;
      this._focusIndex = this._controls.indexOf(control);
      onClick();
    });
    this._controls.push(control);
    return control;
  }

  _panelBox(r, title = null) {
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge, { bevel: false });
    const I = this.layout.inset;
    if (title) this._text(r.x + I.x, r.y + I.titleY, title, { fontSize: '12px', fontStyle: 'bold', color: C.dimText });
  }

  // ── render ─────────────────────────────────────────────────────────────────

  _render() {
    this._dirty = false;
    // Drop the old frame (and its input zones) before drawing the next.
    this._layer.removeAll(true);
    const prevFocusId = this._controls[this._focusIndex]?.id || null;
    this._controls = [];

    const L = this.layout;
    const eb = getEbikeState(this._gs());
    this._eb = eb;
    this._spec = specSheet(eb.design);

    this._box(L.panel.x, L.panel.y, L.panel.w, L.panel.h, C.panel, C.panelEdge);
    this._text(L.title.x, L.title.y, "E-bike bench", { fontSize: '22px', fontStyle: 'bold', color: '#ffd27a' });
    if (L.subtitle?.show !== false) this._text(L.subtitle.x, L.subtitle.y, showsProvenBuild(this._gs())
      ? 'Proving run logged — your e-bike is complete.'
      : eb.proven ? 'Your proven e-bike is logged. This design has not been proven.'
        : 'Assemble, test on the stand, then prove it on the road.', {
      fontSize: '12px', color: showsProvenBuild(this._gs()) ? C.goodText : C.dimText,
    });
    this._button('close', L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2, 'X', () => this._close(), { fontSize: 15 });

    this._drawHud();
    this._drawTabs();
    if (this._stage === 'assemble') this._drawAssemble();
    else if (this._stage === 'bench') this._drawBench();
    else if (this._stage === 'upgrades') this._drawUpgrades();
    else this._drawRide();
    this._drawFooter();

    const ix = prevFocusId ? this._controls.findIndex((c) => c.id === prevFocusId) : -1;
    if (ix >= 0) {
      this._focusIndex = ix;
    } else {
      // First time on a stage: start on the first choice, or the main button.
      const first = this._controls.findIndex((c) => /^(opt_|assist_)/.test(c.id));
      const main = this._controls.findIndex((c) => c.id === 'primary');
      this._focusIndex = first >= 0 ? first : Math.max(0, main);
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

  // ── HUD ────────────────────────────────────────────────────────────────────

  _hudIcon(kind, cx, cy, size) {
    const textureKey = ebikeArtKey({
      battery: this._batteryIconKey(), charge: 'icon_charge', range: 'icon_range', temp: 'icon_motor_temp',
    }[kind], this);
    if (textureKey) {
      const img = this.add.image(cx, cy, textureKey);
      const s = Math.max(1, Math.round(size / Math.max(img.width, img.height)));
      img.setScale(s);
      this._add(img);
      return;
    }
    // Drawn stand-ins until the painted icons are registered.
    const g = this.add.graphics();
    const r = size / 2;
    g.lineStyle(2, 0xf1e3c4, 1);
    if (kind === 'battery') {
      const level = this._trial ? this._trial.reserve : 1;
      g.strokeRect(cx - r, cy - r * 0.55, size - 4, r * 1.1);
      g.fillStyle(0xf1e3c4, 1);
      g.fillRect(cx + r - 4, cy - 3, 3, 6);
      const col = level > 0.5 ? C.good : level > 0.25 ? C.amber : C.bad;
      g.fillStyle(col, 1);
      const segs = 4;
      const lit = Math.max(1, Math.round(level * segs));
      for (let i = 0; i < lit; i += 1) g.fillRect(cx - r + 3 + i * ((size - 10) / segs), cy - r * 0.55 + 3, (size - 10) / segs - 2, r * 1.1 - 6);
    } else if (kind === 'charge') {
      g.fillStyle(C.amber, 1);
      g.fillPoints([
        { x: cx + 3, y: cy - r }, { x: cx - r * 0.6, y: cy + 2 },
        { x: cx, y: cy + 2 }, { x: cx - 3, y: cy + r },
        { x: cx + r * 0.6, y: cy - 2 }, { x: cx, y: cy - 2 },
      ], true);
    } else if (kind === 'range') {
      g.lineBetween(cx - r, cy + r * 0.6, cx, cy - r * 0.6);
      g.lineBetween(cx + r, cy + r * 0.6, cx, cy - r * 0.6);
      g.fillStyle(C.amber, 1);
      g.fillTriangle(cx, cy - r, cx - 5, cy - r + 9, cx + 5, cy - r + 9);
    } else {
      g.strokeRect(cx - 4, cy - r, 8, size - 8);
      g.fillStyle(C.bad, 1);
      g.fillCircle(cx, cy + r - 6, 7);
      g.fillRect(cx - 2, cy - r + 6, 4, size - 18);
    }
    this._add(g);
  }

  _batteryIconKey() {
    const level = this._trial ? this._trial.reserve : 1;
    return level > 0.5 ? 'icon_battery_full' : level > 0.25 ? 'icon_battery_mid' : 'icon_battery_low';
  }

  _drawHud() {
    const h = this.layout.hud;
    const spec = this._spec;
    const t = this._trial;
    const cells = [
      { kind: 'battery', head: 'Pack', big: `${spec.wh} Wh`, small: `${spec.nominalV} V · ${spec.ah} Ah` },
      { kind: 'charge', head: 'Charge', big: `${spec.chargeHours} h`, small: t ? `left after ride: ${Math.round(t.reserve * 100)}%` : 'bench charger, 4 A' },
      { kind: 'range', head: 'Range', big: `${spec.ratedRangeKm} km quoted`, small: t ? `ride used ${t.totalWh} Wh / ${ROUTE.reduce((a, s) => a + s.km, 0)} km` : 'not yet ridden' },
      { kind: 'temp', head: 'Controller', big: t ? `${t.peaks.controllerC} °C peak` : this._bench ? `${this._benchReading('ctrl_c')} °C bench` : '— °C', small: `limit ${LIMITS.controllerC} °C` },
    ];
    const cw = h.w / h.cols;
    cells.forEach((cell, i) => {
      const x = h.x + i * cw;
      this._box(x + h.gap, h.y, cw - 2 * h.gap, h.h, C.inset, C.insetEdge, { bevel: false });
      if (h.stacked) {
        this._hudIcon(cell.kind, x + cw / 2, h.y + h.iconY, h.iconSize);
        this._text(x + cw / 2, h.y + h.bigY, cell.big.replace(' quoted', '').replace(' peak', '').replace(' bench', ''), { fontSize: '12px', fontStyle: 'bold' }).setOrigin(0.5, 0);
        this._text(x + cw / 2, h.y + h.headY, cell.head, { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 0);
      } else {
        this._hudIcon(cell.kind, x + h.iconX, h.y + h.iconY, h.iconSize);
        this._text(x + h.bigX, h.y + h.bigY, cell.big, { fontSize: '14px', fontStyle: 'bold' });
        this._text(x + h.headX, h.y + h.headY, cell.head, { fontSize: '10px', color: C.dimText });
        this._text(x + h.smallX, h.y + h.smallY, cell.small, { fontSize: '10px', color: C.dimText, wordWrap: { width: cw - h.smallPad } });
      }
    });
  }

  _benchReading(id) {
    return this._bench?.readings.find((r) => r.id === id)?.value ?? '—';
  }

  // ── tabs & footer ──────────────────────────────────────────────────────────

  _drawTabs() {
    const t = this.layout.tabs;
    const w = t.w / STAGES.length;
    STAGES.forEach((s, i) => {
      this._button(`tab_${s.id}`, t.x + i * w + t.gap, t.y, w - 2 * t.gap, t.h, `${s.key}  ${s.label}`, () => this._setStage(s.id), {
        selected: this._stage === s.id, fontSize: 14,
      });
    });
  }

  _drawFooter() {
    const f = this.layout.footer;
    const shortfall = provingRunShortfall(this._eb.design);
    const tone = !this._message && shortfall ? 'warn' : this._messageTone;
    const toneColor = { info: C.cream, good: C.goodText, bad: C.badText, warn: C.warnText }[tone] || C.cream;
    const msgW = f.stacked ? f.w : f.w - f.buttonW - f.gap;
    this._text(f.x, f.y, this._message || shortfall || this._defaultHint(), {
      fontSize: '12px', color: this._message || shortfall ? toneColor : C.dimText, wordWrap: { width: msgW },
    });
    const by = f.stacked ? f.y + f.h - f.buttonH : f.y + (f.h - f.buttonH) / 2;
    const bx = f.stacked ? f.x : f.x + f.w - f.buttonW;
    if (this._stage === 'assemble') {
      this._button('primary', bx, by, f.buttonW, f.buttonH, 'Bench test  ▸', () => this._setStage('bench'), { primary: true, fontSize: 14 });
    } else if (this._stage === 'upgrades') {
      this._button('primary', bx, by, f.buttonW, f.buttonH, 'Done', () => this._close(), { primary: true, fontSize: 14 });
    } else if (this._stage === 'bench') {
      this._button('primary', bx, by, f.buttonW, f.buttonH, this._bench ? 'Test again' : 'Run bench test', () => this._runBench(), { primary: true, fontSize: 14 });
    } else {
      this._button('primary', bx, by, f.buttonW, f.buttonH, this._trial ? 'Ride again' : 'Ride the route', () => this._runRide(), { primary: true, fontSize: 14 });
    }
  }

  _defaultHint() {
    if (this._stage === 'assemble') return 'Labels are ratings, not results. Test the build to find out how it behaves.';
    if (this._stage === 'upgrades') return 'Parts for the mountain road. Each one is fitted once and stays on your bike.';
    if (this._stage === 'bench') return 'The stand cannot load the wheel or heat the garage to a summer morning.';
    return 'Pick an assist level for each segment, ride, then read the traces.';
  }

  // ── stage 4: mountain upgrades ───────────────────────────────────────

  _drawUpgrades() {
    const u = this.layout.d_upgrades;
    const state = this._gs();
    const locked = upgradeLock(state);
    const fitted = installedUpgrades(state);
    this._panelBox(u, locked ? `Mountain upgrades (locked). ${locked}` : `Mountain upgrades: ${fitted.length} of ${getRegion('andes').vehicle.upgrades.length} fitted`);
    getRegion('andes').vehicle.upgrades.forEach((id, i) => {
      const part = VEHICLE_UPGRADES[id];
      const have = fitted.includes(id);
      const x = u.x + u.pad + (i % u.cols) * ((u.w - u.pad) / u.cols);
      const y = u.y + u.headerH + Math.floor(i / u.cols) * u.rowH;
      this._button(`up_${id}`, x, y, (u.w - u.pad) / u.cols - u.btnInset, u.rowH - u.btnTrim, `${part.label}${have ? ' (fitted)' : ''}`, () => this._fit(id), {
        selected: have, disabled: Boolean(locked), sub: part.effect, fontSize: 14, subSize: 11,
      });
    });
  }

  _fit(id) {
    const next = installUpgrade(this._gs(), id);
    if (next === this._gs()) {
      this._say(`${VEHICLE_UPGRADES[id].label} is already on your bike.`, 'info');
      return;
    }
    this._commit(next);
    this.registry.get('audioManager')?.playSfx?.('andes_install_click');
    this._say(`Fitted: ${VEHICLE_UPGRADES[id].label}. ${VEHICLE_UPGRADES[id].effect}.`, 'good');
  }

  // ── stage 1: assemble ──────────────────────────────────────────────────────

  _drawAssemble() {
    const L = this.layout;
    const a = L.a_choices;
    const eb = this._eb;
    const design = eb.design;
    DESIGN_SLOTS.forEach((slot, row) => {
      const y = a.y + row * a.rowH;
      this._text(a.x + a.labelX, y + a.rowH / 2 + a.labelY, slot.label, { fontSize: '13px', fontStyle: 'bold', color: '#ffd27a', wordWrap: { width: a.labelW - a.labelPad } });
      const n = slot.options.length;
      const gap = a.chipGap;
      const cw = (a.w - a.labelW - gap * (n - 1)) / n;
      slot.options.forEach((opt, i) => {
        const x = a.x + a.labelW + i * (cw + gap);
        this._button(`opt_${slot.id}_${opt.id}`, x, y + a.chipY, cw, a.rowH - a.chipPadY, slot.id === 'capacity' ? capacityLabel(opt.id, design.chemistry) : opt.label, () => this._choose(slot.id, opt.id), {
          // a built pack sets its own capacity
          selected: design[slot.id] === opt.id && !(design.pack === 'built' && slot.id === 'capacity'),
          sub: opt.short || '', fontSize: n >= 4 ? 12 : 13, subSize: 10,
        });
      });
    });

    this._panelBox(L.a_preview);
    this._drawPreview(L.a_preview);
    this._panelBox(L.a_sheet, 'Spec labels');
    this._drawSheet(L.a_sheet);
  }

  _choose(slotId, optionId) {
    if (slotId === 'pack' && optionId === 'built') {
      const hasPack = Boolean(getBatteryState(this._gs()).bike);
      if (!hasPack) {
        // Nothing built yet: the "My pack" choice opens the battery workshop (at the bike-pack stage when it is open).
        startBatteryWorkshop(this, { stage: Math.max(0, unlockedStageCount(this._gs()) - 1) });
        return;
      }
    }
    const next = setDesignChoice(this._gs(), slotId, optionId);
    if (designKey(getEbikeState(next).design) !== designKey(this._eb.design)) {
      this._bench = null;
      this._trial = null;
      this._message = '';
    }
    this._commit(next);
  }

  _drawSheet(r) {
    const s = this._spec;
    const lines = [
      `Pack  ${s.series}S${s.parallel}P · ${s.nominalV} V (${s.fullV} V full)`,
      `Energy  ${s.wh} Wh · ${s.ah} Ah · ${s.packKg} kg`,
      `Parts on frame  ${s.addedKg} / ${LIMITS.addedMassKg} kg`,
      `Amp limits  controller ${s.controllerLimitA} A · pack ${s.packMaxA} A · wiring ${s.wireAmpacityA} A`,
      `Quoted range  ${s.ratedRangeKm} km (level, 20 km/h, motor only)`,
    ];
    const S = this.layout.a_sheet;
    const I = this.layout.inset;
    let y = r.y + S.linesY;
    const compact = r.h < S.compactBelow;
    const size = compact ? 11 : 12;
    lines.forEach((ln) => {
      const t = this._text(r.x + I.x, y, ln, { fontSize: `${size}px`, wordWrap: { width: r.w - 2 * I.x } });
      y += t.height + (compact ? S.compactLineGap : S.lineGap);
    });
    const notes = [...s.errors.map((e) => ({ ...e, tone: 'bad' })), ...s.warnings.map((w) => ({ ...w, tone: 'warn' }))];
    notes.forEach((n) => {
      if (y > r.y + r.h - S.noteBottom) return;
      const t = this._text(r.x + I.x, y, `! ${n.text}`, { fontSize: `${size}px`, color: n.tone === 'bad' ? C.badText : C.warnText, wordWrap: { width: r.w - 2 * I.x } });
      y += t.height + S.noteGap;
    });
  }

  /** Hero picture: the registered art when there is some, a drawn bike otherwise. */
  _drawPreview(r) {
    const proven = showsProvenBuild(this._gs());
    const heroKey = ebikeArtKey(proven ? 'ebike_complete_side' : 'ebike_frame', this);
    if (heroKey) {
      const P = this.layout.preview;
      const img = this.add.image(r.x + r.w / 2, r.y + r.h - P.bottom, heroKey).setOrigin(0.5, 1);
      const scale = Math.min((r.w - P.pad) / img.width, (r.h - P.pad) / img.height);
      img.setScale(Math.max(1, Math.floor(scale)) === 1 ? scale : Math.floor(scale));
      this._add(img);
      // Chosen parts shown as chips along the bottom when only the bare frame is registered.
      if (!proven) this._drawPartChips(r);
      return;
    }
    this._drawFallbackBike(r);
    this._text(r.x + r.w / 2, r.y + r.h - this.layout.preview.captionBottom, proven ? 'Proving run logged' : 'Your build', { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 0.5);
  }

  /** Vector stand-in: every measure here is the shape of the drawing, scaled to the rect given. */
  _drawFallbackBike(r) {
    const s = this._spec;
    const g = this.add.graphics();
    const cx = r.x + r.w / 2;
    const base = r.y + r.h - 22;
    const wheelR = Math.min(r.h * 0.3, r.w * 0.17);
    const rx = cx - r.w * 0.22;
    const fx = cx + r.w * 0.22;
    const wy = base - wheelR;
    // floor shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(cx, base + 3, r.w * 0.7, 8);
    // wheels with purple spokes
    [rx, fx].forEach((x) => {
      g.lineStyle(3, 0x1a110b, 1);
      g.strokeCircle(x, wy, wheelR);
      g.lineStyle(1, C.purple, 1);
      for (let k = 0; k < 8; k += 1) {
        const a = (Math.PI * k) / 4;
        g.lineBetween(x, wy, x + Math.cos(a) * (wheelR - 2), wy + Math.sin(a) * (wheelR - 2));
      }
    });
    // frame
    g.lineStyle(3, 0xc9a368, 1);
    const seat = { x: rx + 10, y: wy - wheelR * 1.05 };
    const head = { x: fx - 8, y: wy - wheelR * 1.1 };
    const crank = { x: cx - 4, y: wy };
    g.lineBetween(rx, wy, seat.x, seat.y);
    g.lineBetween(rx, wy, crank.x, crank.y);
    g.lineBetween(seat.x, seat.y, head.x, head.y);
    g.lineBetween(seat.x, seat.y, crank.x, crank.y);
    g.lineBetween(crank.x, crank.y, head.x, head.y);
    g.lineBetween(head.x, head.y, fx, wy);
    g.lineBetween(head.x, head.y - 2, head.x + 6, head.y - 10);
    // motor hub: bigger for a bigger motor
    const motorR = 6 + (s.motorPowerW / 750) * 6;
    g.fillStyle(0x6e7681, 1);
    g.fillCircle(rx, wy, motorR);
    g.lineStyle(2, 0xd19a52, 1);
    g.strokeCircle(rx, wy, motorR);
    // battery on the down tube: length follows the cell count
    const packLen = 14 + Math.min(34, s.cells * 0.45);
    const px = (seat.x + head.x) / 2;
    g.fillStyle(this._eb.design.chemistry === 'lfp' ? 0x4d8a63 : 0x3b5f9e, 1);
    g.fillRect(px - packLen / 2, seat.y + 4, packLen, 9);
    g.lineStyle(1, 0xf1e3c4, 1);
    g.strokeRect(px - packLen / 2, seat.y + 4, packLen, 9);
    // controller box
    g.fillStyle(0x8f949b, 1);
    g.fillRect(rx + 12, wy - 9, 12, 8);
    // wiring: line weight follows the gauge
    const gaugeW = { awg16: 1, awg14: 2, awg12: 3, awg10: 4 }[this._eb.design.wiring] || 2;
    g.lineStyle(gaugeW, 0xd8523a, 1);
    g.lineBetween(px - packLen / 2, seat.y + 11, rx + 18, wy - 8);
    g.lineStyle(gaugeW, 0x14100c, 1);
    g.lineBetween(px - packLen / 2 + 3, seat.y + 12, rx + 21, wy - 6);
    this._add(g);
  }

  _drawPartChips(r) {
    const keys = ['ebike_motor_hub', 'ebike_battery_pack', 'ebike_controller', 'ebike_wiring_loom'];
    const P = this.layout.part_chips;
    keys.forEach((k, i) => {
      const tex = ebikeArtKey(k, this);
      if (!tex) return;
      const img = this.add.image(r.x + P.x + i * P.pitch, r.y + P.y, tex);
      img.setScale(Math.min(P.size / img.width, P.size / img.height));
      this._add(img);
    });
  }

  // ── stage 2: bench test ────────────────────────────────────────────────────

  _runBench() {
    const r = recordBench(this._gs());
    this._bench = r.bench;
    this._commit(r.state);
    // A pack that is too small must not be sent out on the road as if it could pass.
    const shortfall = provingRunShortfall(getEbikeState(r.state).design);
    if (r.bench.passed && shortfall) this._say(shortfall, 'warn');
    else if (r.bench.passed) this._say('Bench test passed on this build. Ride it on the road: stage 3.', 'good');
    else this._say('The bench test stopped the build. Read the faults, change a part, test again.', 'bad');
  }

  _drawBench() {
    const L = this.layout;
    const info = L.b_info;
    this._panelBox(info, 'On the stand');
    const body = [
      'The bike is clamped on the stand with the rear wheel free.',
      'The test spins the wheel, then bursts the motor against the brake for 30 seconds, never above the controller\'s or the pack\'s current limit. The garage is 22 °C.',
      'It reports meters, not verdicts. It cannot load the wheel on a hill, and it cannot heat the bench to a summer morning.',
    ];
    const I = L.inset;
    let y = info.y + info.bodyY;
    body.forEach((p) => {
      const t = this._text(info.x + I.x, y, p, { fontSize: '12px', wordWrap: { width: info.w - 2 * I.x } });
      y += t.height + info.paragraphGap;
    });

    if (info.h > info.previewMinPanelH) {
      const pv = { x: info.x + I.x, y: y + info.previewGap, w: info.w - 2 * I.x, h: info.y + info.h - y - info.previewBottom };
      if (pv.h > info.previewMinH) this._drawPreview(pv);
    }

    const rd = L.b_readings;
    this._panelBox(rd, this._bench ? 'Meter readings' : 'Meter readings (none yet)');
    if (!this._bench) {
      this._text(rd.x + I.x, rd.y + rd.hintY, 'Press "Run bench test" to read the meters.', { fontSize: '12px', color: C.dimText, wordWrap: { width: rd.w - 2 * I.x } });
      return;
    }
    let yy = rd.y + rd.rowsY;
    const rowH = Math.min(rd.rowMaxH, (rd.h - rd.rowsReserve) / this._bench.readings.length);
    this._bench.readings.forEach((r) => {
      this._text(rd.x + I.x, yy, r.label, { fontSize: '12px', color: C.dimText });
      this._text(rd.x + rd.w - I.x, yy, `${r.value} ${r.unit}`, { fontSize: '13px', fontStyle: 'bold' }).setOrigin(1, 0);
      yy += rowH;
    });
    yy += rd.notesGap;
    this._bench.faults.forEach((f) => {
      const t = this._text(rd.x + I.x, yy, `! ${f.text}`, { fontSize: '12px', color: C.badText, wordWrap: { width: rd.w - 2 * I.x } });
      yy += t.height + rd.noteGap;
    });
    this._bench.warnings.forEach((f) => {
      const t = this._text(rd.x + I.x, yy, `! ${f.text}`, { fontSize: '12px', color: C.warnText, wordWrap: { width: rd.w - 2 * I.x } });
      yy += t.height + rd.noteGap;
    });
    if (this._bench.passed) {
      this._text(rd.x + I.x, yy + rd.passY, 'No faults on the stand.', { fontSize: '12px', fontStyle: 'bold', color: C.goodText });
    }
  }

  // ── stage 3: proving run ───────────────────────────────────────────────────

  _runRide() {
    const r = recordTrial(this._gs());
    if (!r.ok) {
      this._say('Run a passing bench test on this exact build first (stage 2).', 'warn');
      return;
    }
    this._trial = r.trial;
    this._commit(r.state);
    const shortfall = provingRunShortfall(getEbikeState(r.state).design);
    if (shortfall) this._say(shortfall, 'bad');
    else if (r.trial.passed) this._say('The ride passed. Log the segment where the controller ran closest to its limit.', 'good');
    else this._say(`Did not pass: ${r.trial.faults.map((f) => f.text).join(' ')}`, 'bad');
  }

  _setAssist(i, id) {
    const next = setAssistChoice(this._gs(), i, id);
    this._trial = null;
    this._message = '';
    this._commit(next);
  }

  _log(i) {
    const r = completeProvingRun(this._gs(), i);
    if (r.ok) {
      this._commit(r.state);
      if (r.newlyCompleted.length) {
        this.registry.set('mcpAlert', {
          id: `milestone_${Date.now()}`,
          message: `Milestone complete: ${r.newlyCompleted.map((m) => m.name).join(', ')}`,
          severity: 'success',
        });
      }
      this._say('Logged. The e-bike is proven: charge in reserve, controller inside its limit.', 'good');
      return;
    }
    if (r.reason === 'wrong_segment') {
      const seg = this._trial?.segments[i];
      this._say(`Not that one: segment ${i + 1} peaked at ${seg ? seg.peakControllerC : '—'} °C. Another segment ran the controller closer to ${LIMITS.controllerC} °C. Compare the controller column.`, 'warn');
    } else if (r.reason === 'ride_first') {
      this._say('Ride the route with this exact plan first, then log it.', 'warn');
    } else if (r.reason === 'pack_not_built') {
      this._say('The battery workshop has no pack of yours. Build one there, or pick another pack.', 'warn');
    } else if (r.reason === 'bench_first') {
      this._say('Pass the bench test on this exact build first.', 'warn');
    } else {
      this._say('That ride did not pass, so there is nothing to log yet.', 'bad');
    }
  }

  _drawRide() {
    const L = this.layout;
    const p = L.c_plan;
    const eb = this._eb;
    const t = this._trial;
    this._panelBox(p);
    ROUTE.forEach((seg, i) => {
      const y = p.y + p.rowsY + i * p.rowH;
      const info = `${i + 1}  ${seg.name}`;
      const sub = `${seg.km} km · ${Math.round(seg.grade * 100)}% · ${seg.ambientC} °C`;
      const chipH = p.chipH;
      const chipY = y + p.chipY;
      const nx = p.x + p.nameX;
      if (p.stacked) {
        this._text(nx, y + p.nameY, `${info}  (${sub})`, { fontSize: '12px', fontStyle: 'bold', wordWrap: { width: p.w - p.namePad } });
      } else {
        this._text(nx, y + p.nameY, info, { fontSize: '12px', fontStyle: 'bold', wordWrap: { width: p.nameW - p.namePad } });
        this._text(p.x + p.subX, y + p.subY, sub, { fontSize: '10px', color: C.dimText });
      }
      const cx0 = p.x + p.chipX;
      ASSIST_LEVELS.forEach((a, k) => {
        this._button(`assist_${i}_${a.id}`, cx0 + k * (p.chipW + p.chipGap), chipY, p.chipW, chipH, a.label, () => this._setAssist(i, a.id), {
          selected: eb.plan[i] === a.id, fontSize: 13,
        });
      });
      const rightX = cx0 + ASSIST_LEVELS.length * (p.chipW + p.chipGap) + p.teleGap;
      const seg2 = t?.segments[i];
      if (seg2) {
        const tele = `${seg2.avgKmh} km/h · ${seg2.energyWh} Wh\n${Math.round(seg2.socEnd * 100)}% · ctrl ${seg2.peakControllerC}°C${seg2.events ? ' · cut' : ''}`;
        this._text(rightX + p.teleX, y + p.teleY, tele, { fontSize: p.stacked ? '10px' : '11px', color: seg2.events ? C.badText : C.cream, wordWrap: { width: p.x + p.w - p.teleReserve - rightX } });
        // Stacked (phone) layout puts its Log buttons in the result panel instead.
        if (!p.stacked && t.passed && !eb.proven) {
          this._button(`log_${i}`, p.x + p.w - p.logW - p.logRight, chipY, p.logW, chipH, 'Log', () => this._log(i), { fontSize: 13, primary: true });
        }
      }
    });
    const ch = L.c_chart;
    this._panelBox(ch, t ? 'Charge (green) · controller °C (amber)' : 'Telemetry');
    if (t) this._drawChart(ch, t); else this._text(ch.x + L.inset.x, ch.y + ch.hintY, 'Ride the route to record the traces.', { fontSize: '12px', color: C.dimText });

    const rs = L.c_results;
    this._panelBox(rs, 'Result');
    this._drawResults(rs, t);
  }

  _drawResults(r, t) {
    const eb = this._eb;
    this._resultTexts = [];
    const R = this.layout.c_results;
    const I = this.layout.inset;
    if (!t) {
      this._text(r.x + I.x, r.y + R.emptyY, this._bench?.passed ? 'Plan assist, then ride.' : 'Pass the bench test first.', { fontSize: '12px', color: C.dimText, wordWrap: { width: r.w - 2 * I.x } });
      return;
    }
    const lines = [
      [t.passed ? 'Ride passed' : t.finished ? 'Finished, but did not pass' : `Stopped at ${t.ended?.km ?? '—'} km`, t.passed ? C.goodText : C.badText],
      [`Charge left  ${Math.round(t.reserve * 100)}%  (need ${Math.round(LIMITS.reserve * 100)}%)`, t.reserve >= LIMITS.reserve ? C.cream : C.badText],
      [`Controller peak  ${t.peaks.controllerC} °C  (limit ${LIMITS.controllerC})`, t.peaks.controllerC <= LIMITS.controllerC ? C.cream : C.badText],
      [`Motor ${t.peaks.motorC} · pack ${t.peaks.packC} · wiring ${t.peaks.wireC} °C`, C.dimText],
      [`Time  ${fmtTime(t.totalTimeS)}  (limit ${fmtTime(LIMITS.timeS)})`, t.totalTimeS <= LIMITS.timeS ? C.cream : C.badText],
    ];
    let y = r.y + R.linesY;
    lines.forEach(([ln, col]) => {
      const tx = this._text(r.x + I.x, y, ln, { fontSize: '12px', color: col, wordWrap: { width: r.w - 2 * I.x } });
      this._resultTexts.push(tx);
      y += tx.height + R.lineGap;
    });
    const stackedMode = this.layout.c_plan.stacked;
    t.events.slice(0, stackedMode ? 0 : 2).forEach((ev) => {
      if (y > r.y + r.h - R.eventBottom) return;
      const tx = this._text(r.x + I.x, y, `${fmtTime(ev.t)}  ${ev.text}`, { fontSize: '11px', color: C.badText, wordWrap: { width: r.w - 2 * I.x } });
      this._resultTexts.push(tx);
      y += tx.height + R.eventGap;
    });
    if (this.layout.c_plan.stacked && t.passed && !eb.proven) {
      const bw = (r.w - 2 * I.x - (ROUTE.length - 1) * R.logGap) / ROUTE.length;
      ROUTE.forEach((_, i) => {
        this._button(`log_${i}`, r.x + I.x + i * (bw + R.logGap), r.y + r.h - R.logBottom, bw, R.logH, `Log ${i + 1}`, () => this._log(i), { fontSize: 13, primary: true });
      });
    } else if (t.passed && !eb.proven) {
      this._text(r.x + I.x, r.y + r.h - R.hintBottom, 'Log the segment that ran the controller hottest.', { fontSize: '11px', color: C.warnText, wordWrap: { width: r.w - 2 * I.x } });
    }
  }

  _drawChart(r, t) {
    const g = this.add.graphics();
    const L = this.layout.c_chart;
    const px = r.x + L.plotX;
    const py = r.y + L.plotY;
    const pw = r.w - L.plotPadW;
    const ph = r.h - L.plotPadH;
    g.fillStyle(0x1b120b, 1);
    g.fillRect(px, py, pw, ph);
    g.lineStyle(1, 0x6b4a30, 1);
    g.strokeRect(px, py, pw, ph);
    const total = Math.max(1, t.totalTimeS);
    const xOf = (sec) => px + (sec / total) * pw;
    // segment boundaries
    let acc = 0;
    t.segments.forEach((s, i) => {
      const x0 = xOf(acc);
      acc += s.timeS;
      const x1 = xOf(acc);
      if (i % 2 === 1) { g.fillStyle(0xffffff, 0.04); g.fillRect(x0, py, x1 - x0, ph); }
      this._text((x0 + x1) / 2, py + ph + L.segLabelY, `${i + 1}`, { fontSize: '10px', color: C.dimText }).setOrigin(0.5, 0);
    });
    // limit and reserve lines
    const tempY = (c) => py + ph - ((Math.min(Math.max(c, TEMP_AXIS.lo), TEMP_AXIS.hi) - TEMP_AXIS.lo) / (TEMP_AXIS.hi - TEMP_AXIS.lo)) * ph;
    g.lineStyle(1, C.bad, 1);
    g.lineBetween(px, tempY(LIMITS.controllerC), px + pw, tempY(LIMITS.controllerC));
    this._text(px + pw + L.limitLabelX, tempY(LIMITS.controllerC) + L.limitLabelY, `${LIMITS.controllerC} °C limit`, { fontSize: '10px', color: C.badText }).setOrigin(1, 0);
    const socY = (s) => py + ph - s * ph;
    g.lineStyle(1, C.good, 1);
    g.lineBetween(px, socY(LIMITS.reserve), px + pw, socY(LIMITS.reserve));
    // traces
    const pts = t.trace;
    g.lineStyle(2, C.good, 1);
    g.beginPath();
    pts.forEach((p, i) => { const x = xOf(p.t); const y = socY(p.soc); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
    g.strokePath();
    g.lineStyle(2, C.amber, 1);
    g.beginPath();
    pts.forEach((p, i) => { const x = xOf(p.t); const y = tempY(p.tc); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
    g.strokePath();
    // axis ticks
    this._text(px + L.axisX, py + L.axisTopY, '100%', { fontSize: '10px', color: C.goodText }).setOrigin(1, 0);
    this._text(px + L.axisX, py + ph + L.axisBottomY, '0%', { fontSize: '10px', color: C.goodText }).setOrigin(1, 0);
    this._add(g);
  }

  // ── keyboard ───────────────────────────────────────────────────────────────

  _onKey(ev) {
    const k = ev.key;
    if (k === 'Escape') { this._close(); return; }
    if (STAGES.some((s) => s.key === k)) { this._setStage(STAGES[Number(k) - 1].id); return; }
    if (k === 'Enter' || k === ' ') {
      const c = this._controls[this._focusIndex];
      if (c && !c.disabled) c.onClick();
      ev.preventDefault?.();
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k];
    if (k === 'Tab') {
      this._moveFocusLinear(ev.shiftKey ? -1 : 1);
      ev.preventDefault?.();
      return;
    }
    if (dir) {
      this._moveFocus(dir[0], dir[1]);
      ev.preventDefault?.();
    }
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
      // Left/right stay on the same row; up/down take the nearest row, then the nearest column.
      if (dx && across > (cur.h + c.h) * 0.3) return;
      const score = dx ? along : along * 4 + across;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) { this._focusIndex = best; this._dirty = true; }
  }

  // ── test / debug support ───────────────────────────────────────────────────

  /**
   * Every live control with its centre in CSS pixels on the page, so a
   * browser test can click it with a real mouse. Read-only.
   */
  debugControls() {
    const cam = this.cameras.main;
    const canvas = this.game.canvas;
    const box = canvas.getBoundingClientRect();
    const sx = box.width / canvas.width;
    const sy = box.height / canvas.height;
    return this._controls.map((c) => {
      const wx = c.x + c.w / 2;
      const wy = c.y + c.h / 2;
      const px = (wx - cam.worldView.x) * cam.zoom * sx + box.left;
      const py = (wy - cam.worldView.y) * cam.zoom * sy + box.top;
      return {
        id: c.id, label: c.label, disabled: c.disabled,
        x: Math.round(px), y: Math.round(py),
        w: Math.round(c.w * cam.zoom * sx), h: Math.round(c.h * cam.zoom * sy),
        focused: this._controls[this._focusIndex] === c,
      };
    });
  }

  /** Result lines as CSS-pixel rects, for the 'nothing sits under a button' check. */
  debugResultRects() {
    const cam = this.cameras.main;
    const box = this.game.canvas.getBoundingClientRect();
    const sx = box.width / this.game.canvas.width;
    const sy = box.height / this.game.canvas.height;
    return (this._resultTexts || []).filter((t) => t.active).map((t) => ({
      text: t.text,
      x: (t.x - cam.worldView.x) * cam.zoom * sx + box.left,
      y: (t.y - cam.worldView.y) * cam.zoom * sy + box.top,
      w: t.width * cam.zoom * sx, h: t.height * cam.zoom * sy,
    }));
  }

  debugState() {
    return {
      stage: this._stage, message: this._message, tone: this._messageTone,
      bench: this._bench ? { passed: this._bench.passed, faults: this._bench.faults.map((f) => f.code) } : null,
      trial: this._trial ? { passed: this._trial.passed, reserve: this._trial.reserve, limitingSegment: this._trial.limitingSegment, faults: this._trial.faults.map((f) => f.code) } : null,
      artSlots: Object.keys(EBIKE_ART_BY_KEY).filter((k) => ebikeArtKey(k, this)),
    };
  }
}
