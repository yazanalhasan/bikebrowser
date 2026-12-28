/**
 * LabRigBase — the reusable Lab Rig System.
 *
 * Foundation for any "rig-and-readout" lab scene: a rig anatomy on the
 * left, a sample selector + START button, a live readout panel, an
 * optional region-colored chart, and a per-tick animated test loop.
 *
 * First consumer: ThermalRigScene (heat_failure quest).
 * Phase 2: MaterialLabScene (UTM) will be migrated to extend this base.
 *
 * Design intent — every concrete lab scene is a *thin* subclass that:
 *   1. Declares its sample set (materials, rods, batteries, …).
 *   2. Provides a runSampleTest(id) → TestResult function.
 *   3. Draws its own apparatus + specimen + per-tick deformation.
 *
 * All lifecycle (selector, START, tween, chart, observation/quest hook,
 * exit zone, first-entry hint) is owned by the base.
 *
 * NOTE on HMR: the base does NOT call registerSceneHmr — it's an
 * abstract class with no scene key of its own. Each concrete subclass
 * must call registerSceneHmr at the bottom of its file.
 */

import LocalSceneBase from './LocalSceneBase.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { saveGame } from '../systems/saveSystem.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { addArt, addGround } from '../../../game/assets/act1Art.js';
import { preloadGameAssets } from '../../../game/assets/preloadGameAssets.js';
import {
  PANEL_BG_DEPTH, PANEL_TEXT_DEPTH,
} from '../systems/labelLayout.js';
import { LAB_CAPTION_INK } from '../systems/lab/captionStyle.js';
import {
  enforceReadableText, expandSmallTapTargets,
} from '../systems/phoneReadable.js';
import { HUD_TOP_LEFT_WIDTH } from '../ui/sceneTitle.js';
import { hudReservedRects } from '../ui/safeZones.js';
import { shownChoices } from '../systems/quiz/quizOrder.js';
import { layoutReadout } from '../utils/readoutLines.js';
import { localCameraFit } from '../utils/localCameraFit.js';
import { coverRect } from '../utils/coverRect.js';
import { smoothTextBelowOneX } from '../systems/lab/smallTextFilter.js';

// Defaults (subclasses can override via getWorldSize / hooks).
const DEFAULT_WORLD_W = 800;
const DEFAULT_WORLD_H = 600;
const DEFAULT_TEST_DURATION_MS = 3500;

// Visual palette shared across rigs.
const COL_BG = 0x2a2a32;
const PORTRAIT_WALL_SHADE = 0x808080;
const COL_FLOOR = 0x35353f;
const COL_GRID = 0x4a4a55;
const COL_PANEL = 0x1c1d22;
const COL_PANEL_EDGE = 0x4a4d55;
const COL_TEXT = '#e7e9ee';
const COL_TEXT_DIM = '#a4a8b3';
const COL_ELASTIC_DEFAULT = 0x22c55e;
const COL_PLASTIC_DEFAULT = 0xf59e0b;
const COL_FAILURE_DEFAULT = 0xef4444;

/**
 * Where everything sits, in the two shapes a screen can be.
 *
 * `landscape` is the layout that ships: 800x600, unchanged. `portrait`
 * is a column in a 400x860 space, because contain-fitting the 800-wide
 * desktop layout onto a 390px phone is a zoom of 0.4875 and turns every
 * label into 5 CSS pixels (plan 0.5). At 400 wide the fit is 0.975, so
 * the same font sizes come out legible.
 *
 * The column runs: title, readout, samples, start, chart, then the rig
 * itself with room under it for the instrument stations a subclass adds.
 */
const RIG_LAYOUTS = {
  landscape: {
    world: { w: 800, h: 600 },
    selector: { x: 60, y: 110, w: 160, h: 60, gap: 8 },
    chart: { x: 460, y: 110, w: 310, h: 280, pad: 28 },
    startBtn: { x: 140, y: 410, w: 160, h: 44 },
    readout: { x: 220, y: 70, w: 280, h: 36 },
    rigBaseY: 480,
    rig: { x: 220, y: 320 },
    bench: { y: 436 },
  },
  // A phone held sideways. 844x390 fitted the 800x600 bench at zoom
  // 0.65 and put every label at 6-9 CSS px (review MUST 5). This is
  // 800x380, which fits at 1.0: samples in a row across the top, the
  // chart beside the machine instead of under it.
  //
  // Rows, measured against each other: title 0-32, readout 36-70,
  // samples 76-130, chart 140-330 on the right, the machine on the
  // left with its feet at 330, the instrument bench 334-376.
  landscapeCompact: {
    world: { w: 800, h: 380 },
    // Rows measured against each other, like the portrait column:
    // the title bar owns 0-56 (its subtitle sits at 42, and the
    // readout used to land on it), samples 64-112, START 68-112 on
    // the right, readout and the slow toggle share the 119-149 band,
    // the chart is 176-336, and the density station runs down the
    // left from 168. The bottom-left corner — world x 0-159, y
    // 314-357 — belongs to the HUD's leave control, which is DOM and
    // sits on top of the canvas whatever depth anything here has.
    selector: { x: 12, y: 64, w: 150, h: 48, gap: 8, columns: 3 },
    chart: { x: 420, y: 176, w: 318, h: 160, pad: 24 },
    startBtn: { x: 620, y: 90, w: 150, h: 44 },
    // Wide enough that the live fields fit on two rows. At 240 they
    // fell back to one field per line, the panel grew to 78 and —
    // growing about its centre — reached up into the samples row and
    // covered the third card's "metal" by 29%. 190-526 is clear of
    // the cards above (they end at 112), the slow toggle at 545 and
    // the chart below at 176.
    readout: { x: 358, y: 136, w: 336, h: 34 },
    rigBaseY: 330,
    rig: { x: 280, y: 250 },
    bench: { y: 350 },
  },
  portrait: {
    world: { w: 400, h: 860 },
    // Three sample cards side by side instead of stacked: a column of
    // three 60px cards would push the chart off the bottom.
    selector: { x: 14, y: 104, w: 120, h: 56, gap: 6, columns: 3 },
    // The rows, measured rather than guessed: readout 56-90, samples
    // 104-160, START 184-228 with its "Run the test" line at 238, chart
    // 270-500, the rig under it, and the instrument bench below that.
    chart: { x: 14, y: 300, w: 372, h: 230, pad: 26 },
    startBtn: { x: 200, y: 188, w: 190, h: 46 },
    readout: { x: 200, y: 72, w: 372, h: 34 },
    rigBaseY: 660,
    // Where a subclass puts its own apparatus in this shape.
    rig: { x: 200, y: 600 },
    bench: { y: 700 },
  },
};

// Convert "#rrggbb" to int.
function hexToInt(hex) {
  if (hex == null) return 0xcccccc;
  if (typeof hex === 'number') return hex;
  const s = hex.startsWith('#') ? hex.slice(1) : hex;
  const v = parseInt(s, 16);
  return Number.isFinite(v) ? v : 0xcccccc;
}

export default class LabRigBase extends LocalSceneBase {
  // ─────────────────────────────────────────────────────────────────────
  // Override points — subclasses MUST or MAY implement these.
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Phaser scene key string. (Required.)
   * UTM phase-2 returns: 'MaterialLabScene'.
   */
  getSceneKey() { return super.getSceneKey(); }

  /** Title shown in the top header bar. (Required.)
   *  UTM: 'MATERIALS LAB — UNIVERSAL TESTING MACHINE'. */
  getRigTitle() { return 'LAB RIG'; }

  /** Optional one-line subtitle under the title. */
  getRigSubtitle() { return null; }

  /**
   * Sample set the player tests. (Required.)
   * Returns array of `{id, name, color, secondaryColor?, icon?, category?}`.
   * UTM: maps MATERIALS via MATERIAL_IDS.
   */
  getSampleSet() { return []; }

  /**
   * Run the test for the given sample id and return a TestResult.
   * (Required.)
   *
   * Shape:
   *   {
   *     sampleId,
   *     curve: [{x, y, region, ...subclass extras}, ...],
   *     summary: {...},
   *     scores: {...},
   *     unlockedKnowledge?: [],
   *     passed?: boolean,
   *   }
   *
   * UTM: returns runTensileTest(id) — already shaped this way (each
   * curve point has {strain, stress, region}; phase 2 will alias x=strain,
   * y=stress on the result so the base's chart drawing works unchanged).
   */
  runSampleTest(_sampleId) { return null; }

  /**
   * Draw the rig anatomy (frame, supports, columns, base). (Required.)
   * @param {{scene: Phaser.Scene, layer: Phaser.GameObjects.Container, world: {w:number,h:number}}} _ctx
   * UTM: draws the UTM base + columns + crossbeam + crosshead + grips.
   */
  drawApparatus(_ctx) { /* subclass implements */ }

  /**
   * Draw the specimen for the given sample id. Called on initial entry
   * AND on every selector swap. The base destroys the prior layer
   * before this fires. (Required.)
   * UTM: draws the wood/copper/steel rectangle between the grips +
   * optional grain striations.
   */
  drawSpecimenForSample(_sampleId, _ctx) { /* subclass implements */ }

  /**
   * Per-tick animation while the test runs.
   * @param {number} _progress01 - 0..1
   * @param {object} _sample - current curve sample {x, y, region, ...}
   * @param {object} _result - the full TestResult
   * @param {object} _ctx
   * UTM: deforms the specimen height/width, moves the crosshead.
   */
  animateProgress(_progress01, _sample, _result, _ctx) { /* subclass implements */ }

  /**
   * Final completion animation (failure splinter / neck snap / heat haze
   * fade). Fires once, after the tween completes.
   * UTM: fires _failSplinter / _failNecking / _failStretch.
   */
  animateCompletion(_result, _ctx) { /* subclass implements */ }

  /**
   * Returns array of `{label, value}` pairs to display in the live
   * readout panel during the test. (Required.)
   * UTM: [{label:'Force',value:'1234 N'}, ...].
   */
  getReadoutFields(_progress01, _sample, _summary) { return []; }

  /**
   * Return null to hide the chart, or a config:
   *   { xLabel, yLabel, xMax, yMax, xUnit, yUnit, title?,
   *     regionColors?: { elastic, plastic, failure } }
   * UTM: returns stress-vs-strain config.
   */
  getChartConfig(_result) { return null; }

  /** Optional chart annotations — overlay points/labels on top of the curve.
   *  Returns array of { xValue, yValue, label, color, dotRadius? } OR null.
   *  Called once when chart renders with a full curve.
   *  UTM: returns yield + ultimate markers.  Thermal: returns null. */
  getChartAnnotations(_result) { return null; }

  /**
   * Optional alternate chart mode (e.g. UTM's "Density" view).
   * If the subclass returns a non-null object, the base renders a
   * small toggle button at the top-right of the chart header. The
   * subclass is responsible for drawing the alt-mode contents via
   * `drawAlternateChart(g, geometry)` when `_chartMode === 'alt'`.
   *
   * Shape: { label: string, isAvailable: () => boolean }
   * Default: null — no toggle, only stress-strain.
   */
  getAlternateChartMode() { return null; }

  /**
   * Render the alt-chart content. Called by the base when the toggle
   * is in the alt position. Subclass owns the drawing on the supplied
   * graphics object; the base provides chart-panel geometry.
   *
   * @param {Phaser.GameObjects.Graphics} _g
   * @param {{x:number, y:number, w:number, h:number}} _geom
   */
  drawAlternateChart(_g, _geom) { /* subclass implements */ }

  /** gameState field that persists tested ids. UTM: 'materialTestsCompleted'. */
  getTestedStateKey() { return 'labRigSamplesTested'; }

  /** Observation string emitted when ALL samples tested.
   *  UTM: 'load_test_completed'. */
  getCompletionObservation() { return null; }

  /** Dialog shown when ALL samples tested.
   *  UTM: Mr. Chen's "all three tested" speech. */
  getCompletionDialog() {
    return { speaker: 'Lab', text: 'All samples tested!' };
  }

  /** Casual per-test dialog while progress is partial.
   *  Optional override; default is a generic "good — N more to go" line. */
  getProgressDialog(sampleId, _result, remaining) {
    return {
      speaker: 'Lab',
      text: `Good — ${sampleId} tested. ${remaining} more to go.`,
    };
  }

  /** Quest id this rig serves. UTM: 'bridge_collapse'. */
  getQuestId() { return null; }

  /** Optional first-entry hint dialog (shown once per save).
   *  UTM: Mr. Chen's welcome to the Materials Lab. */
  getFirstEntryHint() { return null; }

  /** Spawn name used for the back-to-garage exit. Override if needed. */
  getExitSpawnName() { return 'fromMaterialLab'; }

  /** Test tween duration in ms. */
  getTestDurationMs() { return DEFAULT_TEST_DURATION_MS; }

  /** Default world size — 800×600 unless overridden. */
  /**
   * Load the Act 1 art this rig draws with.
   *
   * The rigs only loaded their own layout JSON. That worked when the child
   * walked in from the garage, because Phaser's texture cache is global and
   * the garage had already loaded everything — but entering a rig directly
   * (a save that was made in one, or a scene jump) left
   * `materiallab_floor`, `materiallab_wall_backdrop` and `ui.badge_check`
   * missing, and the loader logged "texture ... is not loaded" for each.
   * Loading them here is idempotent: Phaser skips keys it already has.
   */
  preload() {
    super.preload?.();
    preloadGameAssets(this);
  }

  /**
   * The geometry for this screen shape. Set before createWorld runs.
   *
   * Portrait when the viewport is taller than it is wide — the same
   * test the overlay scenes use, so a rig and an explainer never
   * disagree about which way the phone is being held.
   */
  /**
   * The zoom the camera will fit this design space at.
   *
   * Contain, the same as the overlay scenes: the whole rig has to be
   * on screen, because a child cannot scroll a lab bench.
   */
  _portraitZoom() {
    const cam = this.cameras?.main;
    const g = this._g || RIG_LAYOUTS.landscape;
    if (!cam) return 1;
    // The camera's own fit function, not a copy of its arithmetic. A
    // copy drifted the first time the fit changed: at 412x915 this said
    // 1.03 while the camera snapped to a whole zoom of 1, so tap targets
    // sized for 44 px at 1.03 came out 42.7 px on screen.
    return localCameraFit({
      camWidth: cam.width,
      camHeight: cam.height,
      worldWidth: g.world.w,
      worldHeight: g.world.h,
      mode: 'contain',
    }).zoom;
  }

  /**
   * The world rectangle the HUD's leave control covers.
   *
   * It is DOM, pinned to the bottom-left corner of the viewport, so it
   * is on top of the canvas whatever depth a scene object has. A rig
   * has to keep that corner clear; nothing in the scene can win it.
   *
   * Measured from the control itself where that is possible, with the
   * drawn size as the fallback (left-3 bottom-6, ~44px tall, and the
   * label makes it about 170 wide).
   */
  hudLeaveReserve() {
    const cam = this.cameras?.main;
    const g = this._g;
    if (!cam || !g) return null;
    // From the DESIGN space and the fitted zoom, not from the live
    // camera. The station is laid out during createWorld, before
    // _fitLocalCamera runs, so the camera still reports zoom 1 and the
    // viewport's height as the world's: the first version of this read
    // a reserved strip 118px tall instead of 10 and heaved the whole
    // station up into the teaching callout.
    const zoom = this._portraitZoom() || 1;
    const el = typeof document !== 'undefined'
      ? document.querySelector('[data-testid="leave-scene"]') : null;
    let wCss = 180;
    let hCss = 76;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 2) {
        wCss = r.x + r.width + 8;
        hCss = (window.innerHeight - r.y) + 8;
      }
    }
    return {
      x: 0,
      y: g.world.h - hCss / zoom,
      w: wCss / zoom,
      h: hCss / zoom,
    };
  }

  rigGeometry() {
    const cam = this.cameras?.main;
    const portrait = cam ? cam.height > cam.width : false;
    // A short screen is its own shape, whichever way up it is. The
    // 800x600 bench on a 390px-tall phone is zoom 0.65 and 6px text.
    const shortLandscape = Boolean(cam) && !portrait && cam.height < 460;
    if (portrait) this._g = RIG_LAYOUTS.portrait;
    else if (shortLandscape) this._g = RIG_LAYOUTS.landscapeCompact;
    else this._g = RIG_LAYOUTS.landscape;
    this._compactRig = shortLandscape;
    // Both small shapes get the phone text floor and the finger-sized
    // hit areas, not just the portrait one.
    this._portraitRig = portrait || shortLandscape;
    return this._g;
  }

  getWorldSize() {
    const g = this._g || this.rigGeometry();
    return { width: g.world.w, height: g.world.h };
  }

  /**
   * A rig is a control panel, not a place to walk around in, so the whole
   * room has to be on screen at once.
   *
   * The cover fit that every other local scene uses fills the screen width
   * and follows Zuzu vertically. On a rig that crops the room: at 1280x720
   * the Materials Lab showed 800x450 of its 800x600, so the top of the
   * material list and the START TEST button were never visible together and
   * the child had to walk Zuzu up the room to reach a button.
   */
  getCameraFitMode() { return 'contain'; }

  // ─────────────────────────────────────────────────────────────────────
  // LocalSceneBase hook — base owns the entire build.
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Drop every cached handle whose object died with the last visit.
   *
   * Phaser reuses the scene object between visits, so a field like
   * `this._modeToggleBg` still points at the previous visit's destroyed
   * Rectangle. The rigs are full of `if (!this._x) { create it }` guards,
   * and a truthy dead object makes every one of them skip creation and then
   * use the corpse — `setInteractive()` of undefined, `drawImage` of null,
   * and a lab that only breaks on the *second* visit.
   *
   * I fixed this once with a hand-written list of ten handles and it was
   * wrong the next day: MaterialLabScene has its own
   * `_teachingCalloutBg` / `_teachingCalloutText`, ThermalRigScene has
   * `_dialText` and `_rodRect`. So this sweeps instead of listing — any
   * own `_`-prefixed field holding a destroyed Phaser object (one with a
   * `destroy` method whose `scene` back-reference is gone) is nulled, and
   * the guards rebuild it. Subclass fields are covered automatically.
   * @private
   */
  _clearDeadHandles() {
    for (const key of Object.keys(this)) {
      if (key.charCodeAt(0) !== 95) continue; // "_"
      const value = this[key];
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      if (typeof value.destroy !== 'function') continue;
      if (!('scene' in value)) continue;
      if (value.scene) continue; // still alive
      this[key] = null;
    }
  }

  create() {
    super.create();
    // The labs have no ambience of their own; a soft bubbling on the way
    // in says "this is the lab". Once per visit, a little after the fade.
    this.time.delayedCall(500, () => {
      this.registry.get('audioManager')?.playSfx?.('lab_bubbling');
    });
    // Every control is built by now, including the ones a subclass
    // mounts, so this is the point where a finger-sized hit area can be
    // given to the ones that need it (plan 0.5).
    if (this._portraitRig) {
      const grown = expandSmallTapTargets(this, this._portraitZoom());
      if (grown) console.info(`[${this.scene.key}] grew ${grown} tap targets for touch`);
    }
  }

  /**
   * A rig is an instrument, not a room: no player is drawn in it.
   *
   * See LocalSceneBase, where this is honoured. Every station answers
   * a tap, the d-pad is hidden (plan 0.5), and the way out is the
   * HUD's leave control.
   */
  hidesPlayer() { return true; }

  createWorld() {
    this._clearDeadHandles();
    // Which shape of screen this is, before a single thing is drawn.
    this.rigGeometry();
    // And on a phone, the floor every label and button has to clear.
    // Installed before the world is built so the stations a subclass
    // mounts are covered too (plan 0.5).
    if (this._portraitRig) {
      enforceReadableText(this, this._portraitZoom());
    }

    // A lab rig draws its own instrument panel across the whole screen, so
    // the React quest card has nowhere to sit: it landed across the
    // Force / Strain / Stress readout, which is the one thing the child is
    // meant to be watching. The rig owns the HUD while it is open.
    this.registry.set('sceneOwnsHud', true);
    this.events.once('shutdown', () => this.registry.set('sceneOwnsHud', false));

    const state = this.registry.get('gameState') || {};
    const world = this.getWorldSize();
    this._worldDim = { w: world.width, h: world.height };

    // Restore tested-set from save.
    const stateKey = this.getTestedStateKey();
    const prior = Array.isArray(state[stateKey]) ? state[stateKey] : [];
    this._testedIds = new Set(prior);

    // Determine initial active sample.
    const samples = this.getSampleSet() || [];
    this._samples = samples;
    this._activeSampleId = samples.length ? samples[0].id : null;
    this._testInProgress = false;
    this._chartPoints = [];

    // ── Subclass-facing ctx ───────────────────────────────────────────
    // We give the subclass a Container as its drawing layer so the base
    // can clean specimen swaps simply by clearing/destroying children.
    this._apparatusLayer = this.add.container(0, 0).setDepth(2);
    this._specimenLayer = this.add.container(0, 0).setDepth(3);
    this._effectsLayer = this.add.container(0, 0).setDepth(4);
    this._ctx = {
      scene: this,
      layer: this._apparatusLayer,
      specimenLayer: this._specimenLayer,
      effectsLayer: this._effectsLayer,
      world: this._worldDim,
    };

    this._smoothSmallText();

    // ── Background + title ────────────────────────────────────────────
    this._drawBackground();
    this._drawTitle();

    // ── Apparatus + specimen (subclass) ───────────────────────────────
    this.drawApparatus(this._ctx);
    if (this._activeSampleId) {
      this.drawSpecimenForSample(this._activeSampleId, this._ctx);
    }

    // ── UI: readout + selector + START + chart ────────────────────────
    this._buildReadout();
    this._buildSelector();
    this._buildStartButton();
    this._renderChart(null);

    // ── Exit back to garage ───────────────────────────────────────────
    // Named, so the HUD can offer the same way out without knowing
    // anything about this rig's layout (see leaveOwnedScene in
    // GameContainer). A rig hides the d-pad, so the walk-in zone below
    // is not by itself a way out for a child on a phone.
    const rawReturn = this.registry.get('labReturnTarget');
    const returnTarget = rawReturn?.forScene === this.getSceneKey?.() ? rawReturn : null;
    const returnScene = returnTarget?.scene || 'ZuzuGarageScene';
    const returnSpawn = returnTarget?.spawn || this.getExitSpawnName();
    const returnLabel = returnTarget?.label || 'Back to Garage';

    // The door the player came in through can name an exact spot to
    // come back out at (the Workshop Door's `returnPos`, (850, 275),
    // just outside the door). `transitionTo` always writes the
    // destination's named spawn into `state.player`, so writing the
    // return spot BEFORE it was wiped and the child landed at the
    // street default (400, 300). Apply it after the transition starts,
    // and only if it did start (a locked destination leaves us here).
    const applyReturnSpot = () => {
      if (!this._transitioning) return;
      this.registry.set('labReturnTarget', null);
      if (!returnTarget?.pos) return;
      const st = this.registry.get('gameState');
      if (!st) return;
      const updated = { ...st, player: { ...(st.player || {}), scene: returnScene, x: returnTarget.pos.x, y: returnTarget.pos.y } };
      this.registry.set('gameState', updated);
      saveGame(updated);
    };
    this.leaveScene = () => {
      if (this._transitioning) return false;
      transitionTo(this, returnScene, returnSpawn,
        { sfx: 'door_interact' });
      applyReturnSpot();
      return true;
    };
    this.leaveSceneLabel = 'Back to Garage';
    if (returnTarget?.label) this.leaveSceneLabel = returnTarget.label;

    this.addExit({
      x: world.width / 2, y: world.height - 18,
      width: 200, height: 28,
      targetScene: returnScene,
      targetSpawn: returnSpawn,
      // Walking into or tapping the bottom exit strip must land at the
      // same return spot as the HUD "Back to Street" button.
      onAfterTransition: returnTarget ? applyReturnSpot : undefined,
      // No world label. The way out of a rig is the HUD control above,
      // which is on the screen at every size and cannot be covered by a
      // chart or a takeaway card; a second "Back to Garage" painted into
      // the world sat under the takeaway at 375x667 (review MUST 3) and
      // read as a different exit. The zone stays: walking into it still
      // works where there is a keyboard.
    });

    // ── First-entry hint (once per save, per rig) ─────────────────────
    this._maybeShowFirstEntryHint(state);
  }

  // ─────────────────────────────────────────────────────────────────────
  // Background, title, readout, selector, start button — base owns these.
  // ─────────────────────────────────────────────────────────────────────

  _smoothSmallText() {
    const refit = smoothTextBelowOneX(this, () => localCameraFit({
      camWidth: this.cameras.main.width, camHeight: this.cameras.main.height,
      worldWidth: this._worldDim.w, worldHeight: this._worldDim.h, mode: 'contain',
    }).zoom);
    this.scale.on('resize', refit);
    this.events.once('shutdown', () => this.scale.off('resize', refit));
  }

  _drawBackground() {
    const w = this._worldDim.w, h = this._worldDim.h;
    // Painted lab wall and bench floor. The faint instrument grid stays on
    // top — it is rig chrome that helps read the apparatus, not scenery.
    this._drawWall();
    const grid = this.add.graphics();
    grid.lineStyle(1, COL_GRID, 0.25);
    for (let x = 0; x <= w; x += 40) grid.lineBetween(x, 60, x, h - 40);
    for (let y = 60; y <= h - 40; y += 40) grid.lineBetween(0, y, w, y);
    if (!this.addGroundTexture(ART.materiallab_floor, 0, h - 55, w, 55, { depth: 0 })) {
      this.add.rectangle(w / 2, h - 30, w, 50, COL_FLOOR).setDepth(0);
    }
  }

  /**
   * The wall is a painting, not a tile: fitted over the whole view, and
   * fitted again when the window changes shape.
   */
  _drawWall() {
    const key = ART.materiallab_wall_backdrop;
    const w = this._worldDim.w, h = this._worldDim.h;
    const wall = this.addBackdropTexture(key, 0, 0, w, h, { depth: -1, apron: false });
    if (!wall) {
      this.add.rectangle(w / 2, h / 2, w, h, COL_BG);
      return;
    }
    const fit = () => {
      const cam = this.cameras?.main;
      if (!cam) return;
      const view = localCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        worldWidth: w, worldHeight: h, mode: 'contain',
      });
      const r = coverRect({
        viewWidth: view.viewWidth, viewHeight: view.viewHeight,
        worldWidth: w, worldHeight: h,
        artWidth: wall.width, artHeight: wall.height,
      });
      wall.setPosition(r.x, r.y).setDisplaySize(r.w, r.h);
      // Upright, the headings sit straight on the blackboard: shade the
      // wall so its chalk does not read through them.
      if (view.viewHeight > view.viewWidth) wall.setTint(PORTRAIT_WALL_SHADE);
      else wall.clearTint();
    };
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));
  }

  _drawTitle() {
    const w = this._worldDim.w;
    // The bar is 8px taller than it was so the subtitle fits inside it.
    // At y=50 the subtitle hung below the bar and its ends ran under the
    // readout panel (y52-88): the Thermal Rig's "how much does each metal
    // stretch when heated?" was 11% covered (plan 0.12).
    this.add.rectangle(w / 2, 28, w, 56, 0x14151a).setDepth(2);
    const title = this.getRigTitle() || 'LAB RIG';
    // On a phone the HUD's Home and Back buttons sit on the left end of
    // this bar, so the heading moves right of them and loses the long
    // machine name it has no room for (plan 0.5).
    //
    // There used to be a picture in front of the title - a test tube,
    // a thermometer, a microscope - typed as a character, which is
    // whatever the device's font draws and not the game's art (review
    // of 51c6d36, item 4). The heading is the name.
    const narrow = this._portraitRig;
    const headX = narrow ? (HUD_TOP_LEFT_WIDTH + w) / 2 : w / 2;
    const headText = narrow ? title.split('—')[0].trim() : title;
    const heading = this.add.text(headX, 20, headText, {
      fontSize: '14px', fontFamily: 'sans-serif', color: COL_TEXT,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(3);
    // Upright, the HUD's zone pill already names the place in the middle
    // of this bar and the heading showed round its edges (card #203).
    // Same convention as ui/sceneTitle.js: kept, but not drawn.
    if (narrow && !this._compactRig) heading.setAlpha(0);

    const subtitle = this.getRigSubtitle();
    if (subtitle) {
      this.add.text(headX, 42, subtitle, {
        fontSize: '10px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
      }).setOrigin(0.5).setDepth(3);
    }
  }

  _buildReadout() {
    // The top edge is where the panel was authored to start. It grows
    // downward from here when the numbers need a second row: growing
    // about the centre pushed it up under the sample cards.
    this._readoutTop = this._g.readout.y - this._g.readout.h / 2;
    this._readoutPanel = this.add.rectangle(
      this._g.readout.x, this._g.readout.y, this._g.readout.w, this._g.readout.h, COL_PANEL,
    ).setStrokeStyle(2, COL_PANEL_EDGE).setDepth(PANEL_BG_DEPTH);
    this._readoutText = this.add.text(this._g.readout.x, this._g.readout.y, '', {
      fontSize: '11px', fontFamily: 'monospace', color: '#10b981',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(PANEL_TEXT_DEPTH);
    this._refreshReadout(0, null, null);
  }

  _refreshReadout(progress01, sample, summary) {
    if (!this._readoutText) return;
    const fields = this.getReadoutFields(progress01, sample, summary) || [];
    if (!fields.length) {
      this._readoutText.setText('— ready —');
      return;
    }

    // Fit the panel, don't run past it. These fields carry live numbers
    // that grow while the test runs — "Force: 28,328 N" is 7 characters
    // wider than "Force: 0 N" — so a line that fits at spawn runs 42px
    // off a 390px phone a second later (review MUST 2). The old code
    // joined them with four spaces and hoped.
    const parts = fields.map((f) => `${f.label}: ${f.value}`);
    const maxW = this._g.readout.w - 16;
    const widthOf = (txt) => {
      this._readoutText.setText(txt);
      return this._readoutText.width;
    };
    // One row, else two rows split where the wider row is narrowest,
    // else a field per line (utils/readoutLines.js says why the split
    // point matters: the font is not the same width on every machine).
    this._readoutText.setText(layoutReadout(parts, widthOf, maxW));
    // Every path, not only the two-row one: a panel that grew for a
    // long line has to come back when the next line is short.
    this._growReadoutPanel();
  }

  /**
   * Keep the readout's panel around whatever the text came to.
   *
   * Downward from the authored top, and back to the authored height
   * when the text gets shorter again — both of which the earlier
   * version got wrong: it only ever grew, and it grew about the
   * centre, so a 78px panel in a 34px band ate the row above.
   */
  _growReadoutPanel() {
    if (!this._readoutPanel || !this._readoutText) return;
    const top = this._readoutTop
      ?? (this._readoutPanel.y - this._readoutPanel.height / 2);
    const needed = Math.max(this._g.readout.h, this._readoutText.height + 10);
    this._readoutPanel.setSize(this._readoutPanel.width, needed);
    this._readoutPanel.setY(top + needed / 2);
    this._readoutText.setY(top + needed / 2);
  }

  _buildSelector() {
    if (!this._samples.length) return;
    // Over the first card, and left-aligned when the cards run across
    // the screen: centred over a 372px row it sat on the readout above.
    const headerRow = (this._g.selector.columns || 1) > 1;
    // Clear of the HUD's Home and Back buttons. They are DOM, pinned to
    // the top-left corner on top of the canvas, and on a sideways phone
    // the header sat under them (26% of "SAMPLES"). HUD_TOP_LEFT_WIDTH
    // is their width in CSS px; at this camera that is this many world
    // units.
    const hudCols = this._compactRig
      ? HUD_TOP_LEFT_WIDTH / Math.max(this._portraitZoom(), 0.01)
      : 0;
    const headerX = Math.max(
      this._g.selector.x + (headerRow ? 2 : this._g.selector.w / 2),
      hudCols + 6,
    );
    const header = this.add.text(
      headerX,
      this._g.selector.y - 14,
      'SAMPLES',
      {
        fontSize: '11px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
        fontStyle: 'bold',
      },
    ).setOrigin(headerRow ? 0 : 0.5, 0.5).setDepth(PANEL_TEXT_DEPTH);
    // Upright, the header sits on the painted wall rather than on a
    // panel, and dim grey alone does not read there.
    if (this._portraitRig && !this._compactRig) header.setStroke('#14151a', 4);

    this._slots = [];
    // Down the side on a desktop, across the top on a phone: three
    // 56px cards stacked in a 400px column would run through START
    // TEST and the chart below it (plan 0.5).
    const columns = this._g.selector.columns || 1;
    this._samples.forEach((s, idx) => {
      const col = columns > 1 ? idx % columns : 0;
      const row = columns > 1 ? Math.floor(idx / columns) : idx;
      const sx = this._g.selector.x + col * (this._g.selector.w + this._g.selector.gap);
      const sy = this._g.selector.y + row * (this._g.selector.h + this._g.selector.gap);

      const bg = this.add.rectangle(
        sx + this._g.selector.w / 2, sy + this._g.selector.h / 2,
        this._g.selector.w, this._g.selector.h, COL_PANEL,
      ).setStrokeStyle(2, COL_PANEL_EDGE).setDepth(2)
        .setInteractive({ useHandCursor: true });

      // A card in a row is 120 wide, not 160, and it has a colour chip
      // and a tick to leave room for. Text that starts at a fixed +38
      // and wraps at the card's full width spills into the next card:
      // "Structural Steel (A36-like)" pushed its own "metal" under the
      // neighbour's background (plan 0.5).
      const narrowCard = columns > 1;
      const chipW = narrowCard ? 10 : 22;
      const textX = sx + (narrowCard ? 8 : 38);
      const textW = this._g.selector.w - (narrowCard ? 18 : 50);

      const chip = this.add.rectangle(
        sx + (narrowCard ? 5 : 18), sy + this._g.selector.h / 2,
        chipW, narrowCard ? this._g.selector.h - 8 : 36, hexToInt(s.color),
      ).setStrokeStyle(1, 0x111114).setDepth(3);

      // On a narrow card the parenthetical goes. "Structural Steel
      // (A36-like)" at the 12px body floor wraps to three lines in a
      // 102px card, spills past the card's own edge and pushes
      // "metal" into the START button below it — the grade is detail
      // for the readout, not for a card a child is picking from.
      const fullName = s.name || s.id;
      const cardName = narrowCard
        ? (s.shortName || fullName.replace(/\s*\([^)]*\)\s*/g, '').trim())
        : fullName;

      const nameTxt = this.add.text(textX, sy + 6, cardName, {
        fontSize: '11px', fontFamily: 'sans-serif', color: COL_TEXT,
        fontStyle: 'bold', wordWrap: { width: textW },
      }).setDepth(3);

      // Under whatever the name actually took, not a fixed +28: a name
      // that wraps to two lines ("Structural Steel (A36-like)") ran
      // straight through the category word sitting below it.
      //
      // And only if the card has the room. On the landscape phone
      // layout the cards are short, so "metal" was drawn past the
      // card's own bottom edge and ended up 29% under the panel
      // below it (review item 6). The category is a nice-to-have —
      // the readout names it in full once a sample is picked — so a
      // card with no room goes without rather than spilling.
      const subLine = s.category || s.subtitle;
      const subTop = nameTxt.y + nameTxt.height + 1;
      const cardBottom = sy + this._g.selector.h - 2;
      if (subLine && subTop + 11 <= cardBottom) {
        this.add.text(textX, subTop, subLine, {
          fontSize: '9px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
          wordWrap: { width: textW },
        }).setDepth(3);
      }

      const check = addArt(
        this, ART.ui_check,
        sx + this._g.selector.w - (columns > 1 ? 12 : 18),
        sy + (columns > 1 ? 12 : this._g.selector.h / 2),
        { anchor: 'icon', maxPx: columns > 1 ? 16 : 22, depth: 4 },
      );
      check?.setVisible(this._testedIds.has(s.id));

      bg.on('pointerdown', () => this._selectSample(s.id));

      this._slots.push({ id: s.id, bg, chip, nameTxt, check });
    });

    this._refreshSlotHighlight();
  }

  /**
   * A screen rectangle `w`x`h` that covers nothing a child needs.
   *
   * Two reviews running, a control was given a spot by hand in the
   * layout file and the spot turned out to be occupied at some
   * viewport: the Takeaway button sat on the "SCALE" sign, then on
   * the chart title, then on "strain (mm/mm)" and "SAMPLES", and at
   * 667x375 it slid under the HUD's own Back button, where a tap
   * left the game entirely. The authored band is a guess about where
   * things will be, and the bench lays itself out differently at
   * every size, so the guess keeps being wrong.
   *
   * So this measures instead. Blocked = the HUD's reserved blocks
   * (DOM, always on top, no depth reaches them) plus the screen box
   * of every text and every control the rig has actually drawn.
   * Candidates are ordered by distance from `prefer` — the authored
   * position — so the control still lands where it was meant to go
   * whenever that spot is genuinely free, and moves only as far as
   * it has to.
   *
   * All in camera pixels, which on an unscaled canvas are CSS pixels.
   *
   * @param {number} w
   * @param {number} h
   * @param {{x:number,y:number}|null} prefer screen point, or null for centre
   * @param {object[]} [ignore] objects to leave out of the blocked set
   * @returns {{x:number,y:number}|null} the centre, or null if nothing fits
   */
  freeScreenSpot(w, h, prefer = null, ignore = []) {
    const cam = this.cameras.main;
    if (!cam) return null;
    const ox = cam.width / 2;
    const oy = cam.height / 2;
    const zoom = cam.zoom || 1;
    const skip = new Set(ignore);

    const blocked = hudReservedRects(cam.width, cam.height, this.game?.canvas)
      .map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h }));

    const project = (b, obj) => {
      const sfx = obj.scrollFactorX ?? 1;
      const sfy = obj.scrollFactorY ?? 1;
      const x = (b.x - cam.scrollX * sfx - ox) * zoom + ox;
      const y = (b.y - cam.scrollY * sfy - oy) * zoom + oy;
      return { x, y, w: b.width * zoom, h: b.height * zoom };
    };

    const walk = (list) => {
      for (const o of list) {
        if (!o || o.visible === false || skip.has(o)) continue;
        if (o.type === 'Container' && o.list) { walk(o.list); continue; }
        // Text a child reads and anything that answers a finger. Not
        // scenery: a button that slightly overlaps a painted beam is
        // fine, one that overlaps a word or another control is not.
        const matters = o.type === 'Text' || o.type === 'BitmapText'
          || Boolean(o.input && o.input.enabled);
        if (!matters) continue;
        const b = o.getBounds?.();
        if (!b || !b.width || !b.height) continue;
        blocked.push(project(b, o));
      }
    };
    walk(this.children.list);

    const PAD = 6;
    const GAP = 3;
    const clear = (cx, cy) => {
      const x = cx - w / 2;
      const y = cy - h / 2;
      if (x < PAD || y < PAD) return false;
      if (x + w > cam.width - PAD || y + h > cam.height - PAD) return false;
      return !blocked.some((b) => x < b.x + b.w + GAP && x + w > b.x - GAP
        && y < b.y + b.h + GAP && y + h > b.y - GAP);
    };

    const want = prefer || { x: ox, y: oy };
    const step = 6;
    let best = null;
    let bestD = Infinity;
    for (let cy = h / 2 + PAD; cy <= cam.height - h / 2 - PAD; cy += step) {
      for (let cx = w / 2 + PAD; cx <= cam.width - w / 2 - PAD; cx += step) {
        const d = ((cx - want.x) ** 2) + ((cy - want.y) ** 2);
        if (d >= bestD) continue;
        if (!clear(cx, cy)) continue;
        best = { x: cx, y: cy };
        bestD = d;
      }
    }
    return best;
  }

  /** Screen point -> world position for a scrollFactor-0 object. */
  screenToFixed(sx, sy) {
    const cam = this.cameras.main;
    const zoom = cam.zoom || 1;
    const ox = cam.width / 2;
    const oy = cam.height / 2;
    return { x: (sx - ox) / zoom + ox, y: (sy - oy) / zoom + oy };
  }

  _refreshSlotHighlight() {
    if (!this._slots) return;
    for (const slot of this._slots) {
      const isActive = slot.id === this._activeSampleId;
      slot.bg.setStrokeStyle(isActive ? 3 : 2, isActive ? 0xfbbf24 : COL_PANEL_EDGE);
      slot.check?.setVisible(this._testedIds.has(slot.id));
    }
  }

  _selectSample(id) {
    if (this._testInProgress) return;
    if (!this._samples.find(s => s.id === id)) return;
    this._activeSampleId = id;

    // Clear specimen layer for the new draw.
    this._specimenLayer.removeAll(true);
    this._effectsLayer.removeAll(true);

    this.drawSpecimenForSample(id, this._ctx);
    this._refreshReadout(0, null, null);
    this._chartPoints = [];
    this._renderChart(null);
    this._refreshSlotHighlight();
  }

  _buildStartButton() {
    this._startBtnBg = this.add.rectangle(
      this._g.startBtn.x, this._g.startBtn.y, this._g.startBtn.w, this._g.startBtn.h, 0x16a34a,
    ).setStrokeStyle(3, 0x065f46).setDepth(3)
      .setInteractive({ useHandCursor: true });
    this._startBtnLabel = this.add.text(
      this._g.startBtn.x, this._g.startBtn.y, 'START TEST', {
        fontSize: '14px', fontFamily: 'sans-serif', color: '#ffffff',
        fontStyle: 'bold',
      },
    ).setOrigin(0.5).setDepth(4);

    this._startBtnBg.on('pointerdown', () => this._runActiveTest());
    this._startBtnBg.on('pointerover', () => {
      if (!this._testInProgress) this._startBtnBg.setFillStyle(0x22c55e);
    });
    this._startBtnBg.on('pointerout', () => {
      if (!this._testInProgress) this._startBtnBg.setFillStyle(0x16a34a);
    });

    // Not on a phone: the button is full width and already says it, and
    // the line only had room to render as "Ru…" under it (plan 0.5).
    if (this._portraitRig) return;
    this.add.text(this._g.startBtn.x, this._g.startBtn.y + 32, 'Run the test', {
      fontSize: '10px', fontFamily: 'sans-serif', ...LAB_CAPTION_INK,
      align: 'center',
    }).setOrigin(0.5).setDepth(3);
  }

  _setStartButtonEnabled(enabled) {
    if (!this._startBtnBg) return;
    this._startBtnBg.setFillStyle(enabled ? 0x16a34a : 0x4b5563);
    this._startBtnLabel.setText(enabled ? 'START TEST' : 'Testing...');
    if (enabled) this._startBtnBg.setInteractive({ useHandCursor: true });
    else this._startBtnBg.disableInteractive();
  }

  // ─────────────────────────────────────────────────────────────────────
  // Test lifecycle — base drives the tween + dispatches subclass hooks.
  // ─────────────────────────────────────────────────────────────────────

  _runActiveTest() {
    if (this._testInProgress) return;
    if (!this._activeSampleId) return;

    const result = this.runSampleTest(this._activeSampleId);
    if (!result || !Array.isArray(result.curve) || result.curve.length === 0) return;

    this._testInProgress = true;
    this._setStartButtonEnabled(false);
    this._chartPoints = [];

    const audioMgr = this.registry.get('audioManager');
    // 'ui_click' was never a key; the button sound is 'ui_tap'.
    audioMgr?.playSfx?.('ui_tap');

    const curve = result.curve;
    const duration = this.getTestDurationMs();

    this.tweens.addCounter({
      from: 0,
      to: curve.length - 1,
      duration,
      ease: 'Quad.easeIn',
      onUpdate: (tween) => {
        const idx = Math.min(curve.length - 1, Math.max(0, Math.floor(tween.getValue())));
        const sample = curve[idx];
        const progress01 = idx / Math.max(1, curve.length - 1);

        this.animateProgress(progress01, sample, result, this._ctx);
        this._refreshReadout(progress01, sample, result.summary);

        this._chartPoints.push(sample);
        if (this._chartPoints.length % 3 === 0 || idx === curve.length - 1) {
          this._renderChart(this._chartPoints, result);
        }
      },
      onComplete: () => {
        this._renderChart(curve, result);
        this.animateCompletion(result, this._ctx);
        this.time.delayedCall(800, () => {
          this._markTestComplete(this._activeSampleId, result);
          this._setStartButtonEnabled(true);
          this._testInProgress = false;
        });
      },
    });
  }

  _markTestComplete(sampleId, result) {
    this._testedIds.add(sampleId);
    const stateKey = this.getTestedStateKey();
    const state = this.registry.get('gameState') || {};
    const updated = { ...state, [stateKey]: Array.from(this._testedIds) };
    this.registry.set('gameState', updated);
    saveGame(updated);
    this._refreshSlotHighlight();

    const total = this._samples.length;
    if (this._testedIds.size >= total) {
      this._emitCompletionDialog(result);
    } else {
      const remaining = total - this._testedIds.size;
      const dlg = this.getProgressDialog(sampleId, result, remaining);
      if (dlg) {
        this.registry.set('dialogEvent', {
          speaker: dlg.speaker,
          text: dlg.text,
          choices: null,
          step: null,
        });
      }
    }
  }

  /**
   * On all-samples-tested: emit observation + the subclass's completion
   * dialog. If the active quest's id matches getQuestId(), we tag the
   * dialog with `step: state.activeQuest` so LocalSceneBase.advanceFromDialog
   * advances the quest. Otherwise we emit a casual non-questy dialog.
   */
  _emitCompletionDialog(_result) {
    const state = this.registry.get('gameState') || {};
    const aq = state.activeQuest;
    const questId = this.getQuestId();
    const observation = this.getCompletionObservation();

    // Persist the observation regardless of quest state — it's a fact
    // the player has produced, and the questSystem.advanceQuest function
    // will require it on the matching observe step.
    if (observation) {
      const observations = Array.isArray(state.observations) ? state.observations : [];
      if (!observations.includes(observation)) {
        const updated = { ...state, observations: [...observations, observation] };
        this.registry.set('gameState', updated);
        saveGame(updated);
      }
    }

    const dlg = this.getCompletionDialog();
    if (!dlg) return;

    const matchesQuest = !!questId && aq?.id === questId;
    const liveState = this.registry.get('gameState') || {};
    this.registry.set('dialogEvent', {
      speaker: dlg.speaker,
      text: dlg.text,
      choices: dlg.choices ? shownChoices(dlg) : null,
      step: matchesQuest ? liveState.activeQuest : null,
    });
  }

  // ─────────────────────────────────────────────────────────────────────
  // Chart — base owns the rendering. Subclass declares config or null.
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Chart-mode toggle — when a subclass declares `getAlternateChartMode()`
   * non-null, we render a small button at the chart header that flips
   * between 'default' (stress-strain) and 'alt' (e.g. density).
   * Default mode preserved exactly when no alt mode is declared.
   */
  setChartMode(mode) {
    this._chartMode = mode === 'alt' ? 'alt' : 'default';
    this._renderChart(this._chartPoints?.length ? this._chartPoints : null, this._lastResult || null);
  }

  _renderChart(progressCurve, result) {
    // Cache the most-recent result so toggle re-renders don't lose it.
    if (result) this._lastResult = result;
    if (this._chartMode == null) this._chartMode = 'default';

    const altMode = this.getAlternateChartMode();
    const altActive = !!altMode && this._chartMode === 'alt';

    if (altActive) {
      this._renderAlternateChart(altMode);
      return;
    }

    const cfg = this.getChartConfig(result || null);
    if (!cfg) {
      // Hide a chart that may have been drawn previously.
      if (this._chartG) { this._chartG.destroy(); this._chartG = null; }
      if (this._chartTitle) { this._chartTitle.destroy(); this._chartTitle = null; }
      if (this._chartAxisLabels) {
        this._chartAxisLabels.forEach(t => t.destroy());
        this._chartAxisLabels = null;
      }
      if (this._chartAnnotations) {
        this._chartAnnotations.forEach(t => t.destroy());
        this._chartAnnotations = null;
      }
      return;
    }
    // Clear prior annotation text nodes — graphics dots live on _chartG.
    if (this._chartAnnotations) {
      this._chartAnnotations.forEach(t => t.destroy());
    }
    this._chartAnnotations = [];
    // Clear any leftover alt-chart text labels from a prior alt render.
    if (this._altChartTexts) {
      this._altChartTexts.forEach(t => t?.destroy?.());
      this._altChartTexts = [];
    }

    // The chart is a wall board: its bottom edge is at bench height,
    // so a child standing at the scale covered the x-axis label by
    // half. A panel belongs in the reserved UI band (plan 0.12).
    if (!this._chartG) this._chartG = this.add.graphics().setDepth(PANEL_BG_DEPTH);
    const g = this._chartG;
    g.clear();

    g.fillStyle(COL_PANEL, 1);
    g.fillRect(this._g.chart.x, this._g.chart.y, this._g.chart.w, this._g.chart.h);
    g.lineStyle(2, COL_PANEL_EDGE, 1);
    g.strokeRect(this._g.chart.x, this._g.chart.y, this._g.chart.w, this._g.chart.h);

    // Chart-mode toggle button (only renders when subclass exposes one).
    this._ensureModeToggle();

    if (!this._chartTitle) {
      this._chartTitle = this.add.text(
        this._g.chart.x + this._g.chart.w / 2, this._g.chart.y - 14,
        cfg.title || `${cfg.yLabel || 'Y'} vs ${cfg.xLabel || 'X'}`, {
          fontSize: '12px', fontFamily: 'sans-serif', color: COL_TEXT,
          fontStyle: 'bold',
        },
      ).setOrigin(0.5).setDepth(PANEL_TEXT_DEPTH);
    } else if (cfg.title) {
      this._chartTitle.setText(cfg.title);
    }

    const innerX = this._g.chart.x + this._g.chart.pad;
    const innerY = this._g.chart.y + this._g.chart.pad - 4;
    const innerW = this._g.chart.w - this._g.chart.pad - 12;
    const innerH = this._g.chart.h - this._g.chart.pad - 28;

    const xMax = Math.max(1e-6, cfg.xMax || 1);
    const yMax = Math.max(1e-6, cfg.yMax || 1);

    // Axes
    g.lineStyle(2, 0xa4a8b3, 1);
    g.lineBetween(innerX, innerY + innerH, innerX + innerW, innerY + innerH);
    g.lineBetween(innerX, innerY, innerX, innerY + innerH);

    // Grid ticks
    g.lineStyle(1, COL_GRID, 0.6);
    for (let i = 1; i <= 4; i++) {
      const tx = innerX + (i / 4) * innerW;
      g.lineBetween(tx, innerY, tx, innerY + innerH);
      const ty = innerY + (i / 4) * innerH;
      g.lineBetween(innerX, ty, innerX + innerW, ty);
    }

    if (this._chartAxisLabels) this._chartAxisLabels.forEach(t => t.destroy());
    this._chartAxisLabels = [];

    const xUnit = cfg.xUnit ? ` (${cfg.xUnit})` : '';
    const yUnit = cfg.yUnit ? ` (${cfg.yUnit})` : '';
    const xLabel = this.add.text(
      this._g.chart.x + this._g.chart.w / 2, this._g.chart.y + this._g.chart.h - 8,
      `${cfg.xLabel || 'X'}${xUnit}, max ${formatAxis(xMax)}`, {
        fontSize: '9px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
      },
    ).setOrigin(0.5).setDepth(PANEL_TEXT_DEPTH);
    this._chartAxisLabels.push(xLabel);
    const yLabel = this.add.text(
      this._g.chart.x + 6, this._g.chart.y + this._g.chart.h / 2,
      `${cfg.yLabel || 'Y'}${yUnit}\nmax ${formatAxis(yMax)}`, {
        fontSize: '9px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
        align: 'center',
      },
    ).setOrigin(0.5).setDepth(PANEL_TEXT_DEPTH).setRotation(-Math.PI / 2);
    this._chartAxisLabels.push(yLabel);

    const toScreen = (p) => {
      // Each curve sample uses {x, y}. Subclasses with named fields
      // (strain/stress, tempC/lengthMm) should also set x and y on the
      // sample; we treat the canonical (x,y) as authoritative.
      const px = (p.x != null) ? p.x : 0;
      const py = (p.y != null) ? p.y : 0;
      return {
        sx: innerX + (px / xMax) * innerW,
        sy: innerY + innerH - (py / yMax) * innerH,
      };
    };

    const comparisonCurves = Array.isArray(cfg.comparisonCurves)
      ? cfg.comparisonCurves.filter(series => Array.isArray(series.curve) && series.curve.length > 1)
      : [];

    for (const series of comparisonCurves) {
      g.lineStyle(series.lineWidth || 2, series.color ?? 0xa4a8b3, series.alpha ?? 0.55);
      for (let i = 1; i < series.curve.length; i++) {
        const pa = toScreen(series.curve[i - 1]);
        const pb = toScreen(series.curve[i]);
        g.lineBetween(pa.sx, pa.sy, pb.sx, pb.sy);
      }
    }

    if (comparisonCurves.length > 1) {
      comparisonCurves.slice(0, 4).forEach((series, idx) => {
        const lx = innerX + 8 + idx * 70;
        const ly = innerY + 10;
        g.fillStyle(series.color ?? 0xa4a8b3, 1);
        g.fillRect(lx, ly - 4, 12, 4);
        const legend = this.add.text(lx + 16, ly, series.label || series.id || 'sample', {
          fontSize: '8px', fontFamily: 'sans-serif', color: COL_TEXT,
        }).setOrigin(0, 0.5).setDepth(3);
        this._chartAxisLabels.push(legend);
      });
    }

    if ((!progressCurve || progressCurve.length < 2) && comparisonCurves.length === 0) {
      const hint = this.add.text(this._g.chart.x + this._g.chart.w / 2, this._g.chart.y + this._g.chart.h / 2,
        'Press START TEST to begin', {
          fontSize: '11px', fontFamily: 'sans-serif', color: COL_TEXT_DIM,
        }).setOrigin(0.5).setDepth(3);
      this._chartAxisLabels.push(hint);
      return;
    }
    if (!progressCurve || progressCurve.length < 2) return;

    const colors = {
      elastic: cfg.regionColors?.elastic ?? COL_ELASTIC_DEFAULT,
      plastic: cfg.regionColors?.plastic ?? COL_PLASTIC_DEFAULT,
      failure: cfg.regionColors?.failure ?? COL_FAILURE_DEFAULT,
    };

    let prevColor = null;
    for (let i = 1; i < progressCurve.length; i++) {
      const a = progressCurve[i - 1];
      const b = progressCurve[i];
      const region = b.region || 'elastic';
      const color = colors[region] != null ? colors[region] : colors.elastic;
      if (color !== prevColor) {
        g.lineStyle(2.5, color, 1);
        prevColor = color;
      }
      const pa = toScreen(a);
      const pb = toScreen(b);
      g.lineBetween(pa.sx, pa.sy, pb.sx, pb.sy);
    }

    // Moving cursor: ties the specimen deformation to the current point on
    // the curve. Full completed curves leave the cursor at the final sample.
    const cursorPoint = progressCurve[progressCurve.length - 1];
    if (cursorPoint) {
      const c = toScreen(cursorPoint);
      g.lineStyle(1, 0xffffff, 0.55);
      g.lineBetween(c.sx, innerY, c.sx, innerY + innerH);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(c.sx, c.sy, 5);
      g.fillStyle(0x111827, 1);
      g.fillCircle(c.sx, c.sy, 2);
    }

    // Optional annotations (e.g. yield/ultimate markers).
    const annotations = this.getChartAnnotations(result || null);
    if (Array.isArray(annotations)) {
      for (const a of annotations) {
        if (a == null || a.xValue == null || a.yValue == null) continue;
        const sp = toScreen({ x: a.xValue, y: a.yValue });
        const r = a.dotRadius != null ? a.dotRadius : 4;
        g.fillStyle(a.color != null ? a.color : 0xfbbf24, 1);
        g.fillCircle(sp.sx, sp.sy, r);
        if (a.label) {
          const txt = this.add.text(sp.sx + 4, sp.sy - 14, a.label, {
            fontSize: '9px', fontFamily: 'sans-serif',
            color: typeof a.color === 'number'
              ? `#${a.color.toString(16).padStart(6, '0')}`
              : '#fbbf24',
            fontStyle: 'bold',
          }).setDepth(4);
          // Keep it inside the chart. The marker sits wherever the
          // material failed, and a late failure puts it against the
          // right edge: "Ult 237 MPa" ran 18px off a 390px phone
          // (review MUST 2's neighbour). Flip the label to the left of
          // its dot rather than let it leave the panel.
          const pad = 4;
          const right = this._g.chart.x + this._g.chart.w - pad;
          if (txt.x + txt.width > right) txt.setX(Math.max(this._g.chart.x + pad, sp.sx - 4 - txt.width));
          const top = this._g.chart.y + pad;
          if (txt.y < top) txt.setY(sp.sy + 8);
          this._chartAnnotations.push(txt);
        }
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // Chart-mode toggle helpers (additive — disabled unless the subclass
  // declares getAlternateChartMode()).
  // ─────────────────────────────────────────────────────────────────────

  _ensureModeToggle() {
    const altMode = this.getAlternateChartMode();
    if (!altMode) {
      // Subclass does not declare an alt mode — clean up any prior button.
      if (this._modeToggleBg) { this._modeToggleBg.destroy(); this._modeToggleBg = null; }
      if (this._modeToggleLbl) { this._modeToggleLbl.destroy(); this._modeToggleLbl = null; }
      return;
    }
    const tx = this._g.chart.x + this._g.chart.w - 50;
    const ty = this._g.chart.y - 14;
    if (!this._modeToggleBg) {
      this._modeToggleBg = this.add.rectangle(tx, ty, 92, 18, 0x2c2e34)
        .setStrokeStyle(1, 0x4a4d55).setDepth(4)
        .setInteractive({ useHandCursor: true });
      this._modeToggleLbl = this.add.text(tx, ty, '', {
        fontSize: '9px', fontFamily: 'sans-serif', color: '#e7e9ee',
        fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(5);
      this._modeToggleBg.on('pointerdown', () => {
        if (!this._modeToggleAvailable) return;
        const next = this._chartMode === 'alt' ? 'default' : 'alt';
        this.setChartMode(next);
      });
    }
    const isAvailable = typeof altMode.isAvailable === 'function'
      ? !!altMode.isAvailable() : true;
    this._modeToggleAvailable = isAvailable;
    const labelText = this._chartMode === 'alt'
      ? 'Stress / Strain'
      : `${altMode.label || 'Alt'}`;
    this._modeToggleLbl.setText(labelText);
    this._modeToggleBg.setAlpha(isAvailable ? 1 : 0.5);
    this._modeToggleBg.setInteractive({ useHandCursor: isAvailable });
  }

  _renderAlternateChart(altMode) {
    // Clear prior chart drawings.
    if (this._chartAnnotations) {
      this._chartAnnotations.forEach(t => t.destroy());
      this._chartAnnotations = [];
    }
    if (this._chartAxisLabels) {
      this._chartAxisLabels.forEach(t => t.destroy());
      this._chartAxisLabels = [];
    }
    // Also clear any alt-mode texts from a prior render.
    if (this._altChartTexts) {
      this._altChartTexts.forEach(t => t?.destroy?.());
      this._altChartTexts = [];
    }
    if (!this._chartG) this._chartG = this.add.graphics().setDepth(2);
    const g = this._chartG;
    g.clear();

    // Title for alt mode (use altMode.label or default).
    if (!this._chartTitle) {
      this._chartTitle = this.add.text(
        this._g.chart.x + this._g.chart.w / 2, this._g.chart.y - 14,
        altMode.label || 'Alt Chart', {
          fontSize: '12px', fontFamily: 'sans-serif', color: COL_TEXT,
          fontStyle: 'bold',
        },
      ).setOrigin(0.5).setDepth(3);
    } else {
      this._chartTitle.setText(altMode.label || 'Alt Chart');
    }

    // Subclass paints the actual content. May return { texts: [...] }
    // which we track for cleanup on next render.
    const drawResult = this.drawAlternateChart(g, {
      x: this._g.chart.x, y: this._g.chart.y, w: this._g.chart.w, h: this._g.chart.h,
    });
    if (drawResult && Array.isArray(drawResult.texts)) {
      this._altChartTexts = drawResult.texts;
    }

    // Toggle button stays visible in alt mode.
    this._ensureModeToggle();
  }

  // ─────────────────────────────────────────────────────────────────────
  // First-entry hint — once-per-rig-per-save, tracked under
  // state.labRigHints[sceneKey] so each rig fires its own hint.
  // ─────────────────────────────────────────────────────────────────────

  _maybeShowFirstEntryHint(state) {
    const hint = this.getFirstEntryHint();
    if (!hint) return;
    const sceneKey = this.getSceneKey();
    const seen = state.labRigHints && state.labRigHints[sceneKey];
    if (seen) return;

    this.time.delayedCall(600, () => {
      this.registry.set('dialogEvent', {
        speaker: hint.speaker,
        text: hint.text,
        choices: null,
        step: null,
      });
      const live = this.registry.get('gameState') || {};
      const labRigHints = { ...(live.labRigHints || {}), [sceneKey]: true };
      const updated = { ...live, labRigHints };
      this.registry.set('gameState', updated);
      saveGame(updated);
    });
  }
}

// Format an axis label number with up to 2 decimals, dropping trailing zeros.
function formatAxis(v) {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) >= 100) return Math.round(v).toString();
  if (Math.abs(v) >= 10) return v.toFixed(1).replace(/\.0$/, '');
  return v.toFixed(2).replace(/\.?0+$/, '');
}
