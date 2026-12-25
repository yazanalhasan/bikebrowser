/**
 * MaterialLabScene — Mr. Chen's Universal Testing Machine (UTM) lab.
 *
 * Phase-2 of the Lab Rig System: thin subclass of LabRigBase. The base
 * owns selector / START / tween / readout / chart / quest hook / exit /
 * first-entry hint. This file contributes ONLY UTM-specific anatomy,
 * per-tick deformation, per-material failure animations, and copy.
 *
 * Closes bridge_collapse step `test_material` via the
 * `load_test_completed` observation when all three samples are tested.
 */

import Phaser from 'phaser';
import LabRigBase from './LabRigBase.js';
import { MATERIALS, MATERIAL_IDS, getMaterial } from '../systems/materials/materialDatabase.js';
import {
  computeSharedStressStrainAxes,
  runTensileTest,
  detectFailurePoint,
} from '../systems/materials/materialTestingEngine.js';
import { saveGame } from '../systems/saveSystem.js';
import { loadLayout, loadResponsiveLayout } from '../utils/loadLayout.js';
import { createScaleStation } from '../systems/lab/scaleStation.js';
import { createCalipers } from '../systems/lab/calipers.js';
import { createDensitySlate } from '../systems/lab/densitySlate.js';
import { MIN_TAP_PX } from '../systems/phoneReadable.js';
import { showLabModal } from '../systems/lab/labModal.js';
import { renderDensityChart } from '../systems/lab/densityChart.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { addArt, hasArt } from '../../../game/assets/act1Art.js';
import {
  CALLOUT_BG_DEPTH, CALLOUT_TEXT_DEPTH, PANEL_BG_DEPTH, PANEL_TEXT_DEPTH,
  STATION_BUTTON_DEPTH,
} from '../systems/labelLayout.js';

// Sample-id → inventory item mapping. The scale enables a button only
// when the player owns the corresponding sample item.
// Canonical IDs (granted by quests/scenes that hand out the item):
//   mesquite_wood     → 'mesquite_wood_sample' (granted by bridge_collapse)
//   structural_steel  → 'steel_sample' (granted by ZuzuGarageScene workbench)
//   copper            → 'copper_ore_sample' (granted by ZuzuGarageScene)
// Aliases preserved so older saves and alternate grant paths still
// recognize the same conceptual material:
//   mesquite_sample / mesquite_branch — pre-canonicalization save state
//   steel_bracket — alternate workbench grant id
//   surface_copper / deep_copper — CopperMineScene-granted variants
const SAMPLE_ITEM_IDS = {
  mesquite_wood: ['mesquite_wood_sample', 'mesquite_sample', 'mesquite_branch'],
  structural_steel: ['steel_sample', 'steel_bracket'],
  copper: ['copper_ore_sample', 'surface_copper', 'deep_copper'],
};

const SCENE_KEY = 'MaterialLabScene';
const LAYOUT_KEY = 'materialLabLayout';

// Rig geometry. RIG_BASE_Y is the landscape default; the live value
// comes from the rig geometry so the portrait column can sit the
// machine lower down its own world (plan 0.5).
const RIG_BASE_Y = 480;
const RIG_BASE_W = 180;
const RIG_BASE_H = 30;
const COLUMN_W = 10;
const COLUMN_H = 230;
// How far the crosshead pulls up, at most. Scaled down with the
// machine when the screen has no room for the full stroke.
const CROSSHEAD_TRAVEL = 30;
const COLUMN_DX = 70;
const CROSSBEAM_Y = RIG_BASE_Y - COLUMN_H - 10;
const CROSSBEAM_W = 180;
const CROSSBEAM_H = 14;
const CROSSHEAD_HOME_Y = RIG_BASE_Y - 200;
const CROSSHEAD_W = 140;
const CROSSHEAD_H = 14;
const GRIP_W = 28;
const GRIP_H = 18;
const SPECIMEN_HOME_W = 18;

const COL_BASE = 0x3b3b40;
const COL_COLUMN = 0x6b6e74;
const COL_BEAM = 0x55585f;
const COL_GRIP = 0x2c2c30;

function hexToInt(hex) {
  if (hex == null) return 0xcccccc;
  if (typeof hex === 'number') return hex;
  const s = hex.startsWith('#') ? hex.slice(1) : hex;
  const v = parseInt(s, 16);
  return Number.isFinite(v) ? v : 0xcccccc;
}

export default class MaterialLabScene extends LabRigBase {
  constructor() { super(SCENE_KEY); }

  preload() {
    super.preload();
    this.load.json(LAYOUT_KEY, 'layouts/material-lab.layout.json');
  }

  // ── Identity ────────────────────────────────────────────────────────
  getSceneKey() { return SCENE_KEY; }
  getRigTitle() { return 'MATERIALS LAB — UNIVERSAL TESTING MACHINE'; }
  getRigSubtitle() { return null; }
  getQuestId() { return 'bridge_collapse'; }
  getTestedStateKey() { return 'materialTestsCompleted'; }
  getCompletionObservation() { return 'load_test_completed'; }
  getExitSpawnName() { return 'fromMaterialLab'; }

  // ── Sample set ──────────────────────────────────────────────────────
  getSampleSet() {
    return MATERIAL_IDS.map((id) => {
      const m = MATERIALS[id];
      return {
        id, name: m.name,
        color: m.visual.color,
        secondaryColor: m.visual.grainColor,
        category: m.category,
      };
    });
  }

  runSampleTest(materialId) {
    return runTensileTest(materialId, { gaugeLengthMm: 50, crossSectionAreaMm2: 100 });
  }

  // ── Density instrument layout ───────────────────────────────────────
  // Keep the weighing/caliper/slate controls grouped below the chart so
  // they read as a separate density station and do not cover the UTM.
  _instrumentLayout() {
    const scale = this.layout.density_scale;
    const calipers = this.layout.density_calipers;
    const slate = this.layout.density_slate;
    const slatePanel = this.layout.density_slate_panel;
    // Out of the HUD's corner, as one piece so the station keeps its
    // own spacing. The scale's buttons reach 40 below its platform and
    // its coupon caption another 20 under that, which is what kept
    // landing under the leave control.
    const shift = this._stationShift({
      left: Math.min(scale.x, calipers.x) - 60,
      top: scale.displayY - 24,
      right: Math.max(scale.x, calipers.x, scale.artX ?? 0) + 60,
      // +48 under the calipers, not +24: the coupons station prints
      // its caption at y+34 and the text is ~14 tall, so a box that
      // stopped at +24 left the caption outside it — and the caption
      // is exactly what ended up 95% under the HUD's Leave control at
      // 844x390 (review item 3).
      bottom: Math.max(scale.platformY + 62, calipers.y + 48),
    });
    return {
      scaleDisplayY: scale.displayY + shift.dy,
      scalePlatformY: scale.platformY + shift.dy,
      scaleX: scale.x + shift.dx,
      // The sprite is placed apart from the readout it belongs to.
      scaleArtX: scale.artX + shift.dx,
      scaleArtY: scale.artY + shift.dy,
      calipersX: calipers.x + shift.dx,
      calipersY: calipers.y + shift.dy,
      slateX: slate.x + shift.dx,
      slateY: slate.y + shift.dy,
      slatePanel,
    };
  }

  /**
   * How far the instrument station has to move to clear the HUD.
   *
   * Up first — the bench has headroom and the rig does not reach this
   * far left — then right if lifting it is not enough. Returns {0,0}
   * when the station is already clear, which is every desktop size.
   *
   * @param {{left:number,top:number,right:number,bottom:number}} box
   */
  _stationShift(box) {
    const reserve = this.hudLeaveReserve?.();
    if (!reserve) return { dx: 0, dy: 0 };
    const hits = (b) => b.left < reserve.x + reserve.w && b.right > reserve.x
      && b.top < reserve.y + reserve.h && b.bottom > reserve.y;
    if (!hits(box)) return { dx: 0, dy: 0 };

    // Lift it to sit just above the reserved corner, but not so far
    // that it climbs into the chart.
    const lift = box.bottom - reserve.y + 6;
    // What is over the STATION's own column — not the chart, which on
    // the landscape bench sits beside it. Measuring against the chart
    // gave a negative headroom, clamped the lift to zero, and left the
    // coupons caption 95% under the Leave control (review item 3).
    const centreX = (box.left + box.right) / 2;
    const headroom = Math.max(0, box.top - this._ceilingOver(
      centreX, (box.right - box.left) / 2,
    ));
    const dy = -Math.min(lift, headroom);
    if (hits({ ...box, top: box.top + dy, bottom: box.bottom + dy })) {
      // Lifting is the only move available: a phone's bench is 400
      // wide and sliding the station sideways runs it off the screen,
      // which is what the first version of this did. Say so rather
      // than make it worse.
      console.warn(`[${this.scene.key}] instrument station cannot clear the HUD `
        + `corner by lifting (${-dy}px of ${lift}px needed) — its layout `
        + `coordinates need to move`);
    } else {
      console.info(`[${this.scene.key}] instrument station lifted ${-dy}px clear of the HUD`);
    }
    return { dx: 0, dy };
  }

  // ── createWorld: extend base to mount left-bay instruments after the
  //   selector / START / chart are built. ────────────────────────────────
  /** The rig's feet, in whichever shape this screen is. */
  _rigBaseY() { return (this._g || {}).rigBaseY ?? RIG_BASE_Y; }

  /** How far the crosshead travels during a pull, in world units. */
  _crossheadTravel() {
    return Math.max(10, Math.min(CROSSHEAD_TRAVEL, this._rigHeadroom() * 0.3));
  }

  /**
   * The lowest edge of anything hanging over the machine's own column.
   *
   * Only things actually ABOVE it count. On the 800x600 bench the
   * chart sits beside the machine, not over it, so treating it as a
   * ceiling everywhere squashed a layout that was already right; in
   * the phone column the chart and the callout really are overhead,
   * and the crosshead rested behind them (review MUST 9).
   */
  /**
   * The lowest edge of anything hanging over a given column.
   *
   * Only things actually ABOVE it count. The chart sits BESIDE the
   * machine on the 800x600 bench and beside the instrument station on
   * the landscape phone, so measuring either against the chart
   * invents a ceiling that is not there.
   *
   * @param {number} centreX the column's centre
   * @param {number} halfW   how far it reaches either side
   */
  _ceilingOver(centreX, halfW) {
    const g = this._g || {};
    const left = centreX - halfW;
    const right = centreX + halfW;

    const over = (x, w, bottom) => {
      if (x - w / 2 >= right || x + w / 2 <= left) return 0;   // beside it
      return bottom;
    };

    const bottoms = [0];
    if (g.selector) {
      const cols = g.selector.columns || 1;
      const rows = Math.ceil((this._samples?.length || 3) / cols);
      const w = cols * (g.selector.w + g.selector.gap);
      bottoms.push(over(g.selector.x + w / 2, w,
        g.selector.y + rows * (g.selector.h + g.selector.gap)));
    }
    if (g.readout) {
      bottoms.push(over(g.readout.x, g.readout.w, g.readout.y + g.readout.h / 2));
    }
    if (g.chart) {
      bottoms.push(over(g.chart.x + g.chart.w / 2, g.chart.w, g.chart.y + g.chart.h));
    }
    const callout = this.layout?.teaching_callout;
    const card = this.layout?.comparison_panel;
    if (callout) {
      bottoms.push(over(callout.x, callout.w ?? 250,
        callout.y + ((card?.h ?? 58) / 2)));
    }
    return Math.max(...bottoms) + 8;
  }

  /** The ceiling over the machine's own column. */
  _rigCeiling() {
    const g = this._g || {};
    const rigX = this.layout?.utm?.x ?? (g.rig?.x ?? 0);
    return this._ceilingOver(rigX, COLUMN_DX + COLUMN_W);
  }

  /** The room the machine has: feet to ceiling. */
  _rigHeadroom() {
    return Math.max(76, this._rigBaseY() - this._rigCeiling());
  }

  _columnH() { return Math.min(COLUMN_H, this._rigHeadroom()); }

  _crossbeamY() { return this._rigBaseY() - this._columnH() - 10; }

  /**
   * Where the crosshead rests before a pull.
   *
   * Low enough that its whole stroke stays under the ceiling, and
   * never so low that it sits on the machine's own feet.
   */
  _crossheadHomeY() {
    const ceiling = this._rigCeiling();
    // 14px of daylight, not 4: at 4 the crosshead's top grazed the
    // callout at the end of its stroke — 10-11% at 360x740 and
    // 375x667, where the fitted zoom is smallest.
    const needed = ceiling + this._crossheadTravel() + CROSSHEAD_H / 2 + 14;
    const lowest = this._rigBaseY() - 30;
    const highest = this._rigBaseY() - 200;
    return Math.max(highest, Math.min(lowest, needed));
  }

  createWorld() {
    // Responsive: the phone gets the column block (plan 0.5). The rest
    // of this scene reads `this.layout` as a flat map of objects, which
    // is what the merged result is.
    const design = loadResponsiveLayout(this, LAYOUT_KEY);
    this.layout = design.objects;
    this._design = design;
    super.createWorld();
    this._mountLeftBayInstruments();
    this._buildSlowToggle();
  }

  /** On an upright phone the lab's own rows come from its layout file. */
  rigGeometry() {
    const g = super.rigGeometry();
    const rows = this.layout;
    if (!this._portraitRig || this._compactRig || !rows?.rig_selector) return g;
    this._g = {
      ...g,
      selector: { ...g.selector, ...rows.rig_selector },
      startBtn: { ...g.startBtn, ...rows.rig_start },
      chart: { ...g.chart, ...rows.rig_chart },
    };
    return this._g;
  }

  /**
   * How much the painted machine has to shrink to stand under whatever
   * hangs over it. The sprite is 280 tall; on an upright phone the room
   * between the status banner and the machine's feet is less than that,
   * and at full size its top ran under the banner and the chart.
   */
  _fitRigScale(frame) {
    if (!this._portraitRig || this._compactRig) return 1;
    const room = this._rigBaseY() + RIG_BASE_H - this._rigCeiling();
    return Math.min(1, room / frame.displayHeight);
  }

  _lowerGripTop() {
    return this._rigBaseY() + RIG_BASE_H - (RIG_BASE_H + GRIP_H) * (this._rigScale ?? 1);
  }

  // ── Apparatus ───────────────────────────────────────────────────────
  drawApparatus(ctx) {
    const L = ctx.layer;
    const rigX = this.layout.utm.x;
    // The machine is a painted sprite now (plan 2.5): a frame that
    // stands still and a crosshead that travels. It was a dozen
    // rectangles and circles, which is what the owner meant by a grey
    // machine made of shapes.
    //
    // Two ComfyUI passes with a tightened prompt both came back as a
    // drill press, with a post up the middle where the specimen hangs.
    // So the two pieces are authored pixel art in the Act 1 palette,
    // with the same 1px dark warm outline as the rest, rather than a
    // generated image that cannot be trusted to leave the middle open.
    const frameArt = hasArt(this, ART.utm_frame);
    this._rigScale = 1;
    if (frameArt) {
      const frame = addArt(this, ART.utm_frame, rigX, this._rigBaseY() + RIG_BASE_H, {
        anchor: 'ground', depth: 1,
      });
      if (frame) {
        this._rigScale = this._fitRigScale(frame);
        frame.setScale(frame.scaleX * this._rigScale, frame.scaleY * this._rigScale);
        L.add(frame);
      }
    } else {
      // Dev fallback, so a missing texture still shows a machine.
      L.add(this.add.rectangle(rigX, this._rigBaseY() + RIG_BASE_H / 2, RIG_BASE_W, RIG_BASE_H, COL_BASE)
        .setStrokeStyle(2, 0x111114).setDepth(2));
      [-1, 1].forEach((s) => {
        L.add(this.add.rectangle(
          rigX + s * COLUMN_DX, this._rigBaseY() - this._columnH() / 2,
          COLUMN_W, this._columnH(), COL_COLUMN,
        ).setStrokeStyle(1, 0x33363c).setDepth(1));
      });
      L.add(this.add.rectangle(rigX, this._crossbeamY(), CROSSBEAM_W, CROSSBEAM_H, COL_BEAM)
        .setStrokeStyle(2, 0x2c2e34).setDepth(2));
    }

    // The travelling crosshead. Everything downstream reads
    // `_crosshead.y`, so it stays a positioned object either way.
    this._crossheadY = this._crossheadHomeY();
    const headArt = hasArt(this, ART.utm_crosshead)
      ? addArt(this, ART.utm_crosshead, rigX, this._crossheadY, { anchor: 'icon', depth: 3 })
      : null;
    headArt?.setScale(headArt.scaleX * this._rigScale, headArt.scaleY * this._rigScale);
    this._crosshead = headArt || this.add.rectangle(
      rigX, this._crossheadY, CROSSHEAD_W, CROSSHEAD_H, 0x8a8e96,
    ).setStrokeStyle(2, 0x33363c).setDepth(3);
    L.add(this._crosshead);

    // The crosshead sprite draws its own grip, so the separate one is
    // invisible when the art is there — but it stays, because the
    // specimen's reach is measured from it.
    this._upperGrip = this.add.rectangle(
      rigX, this._crossheadY + CROSSHEAD_H / 2 + GRIP_H / 2,
      GRIP_W, GRIP_H, COL_GRIP,
    ).setStrokeStyle(1, 0x111114).setDepth(3).setVisible(!headArt);
    L.add(this._upperGrip);
    this._lowerGrip = this.add.rectangle(
      rigX, this._lowerGripTop() + GRIP_H / 2, GRIP_W, GRIP_H, COL_GRIP,
    ).setStrokeStyle(1, 0x111114).setDepth(3).setVisible(!frameArt);
    L.add(this._lowerGrip);
  }

  // ── Specimen ────────────────────────────────────────────────────────
  drawSpecimenForSample(materialId, ctx) {
    const mat = getMaterial(materialId);
    if (!mat) return;
    const rigX = this.layout.utm.x;
    const color = hexToInt(mat.visual.color);
    const grain = mat.visual.grainColor ? hexToInt(mat.visual.grainColor) : null;

    // Reset crosshead home.
    this._crossheadY = this._crossheadHomeY();
    if (this._crosshead) this._crosshead.y = this._crossheadY;
    if (this._upperGrip) this._upperGrip.y = this._crossheadY + CROSSHEAD_H / 2 + GRIP_H / 2;

    const upperGripBottom = this._crossheadY + CROSSHEAD_H / 2 + GRIP_H;
    const lowerGripTop = this._lowerGripTop();
    const cy = (upperGripBottom + lowerGripTop) / 2;
    const h = lowerGripTop - upperGripBottom;
    this._specimenHomeW = SPECIMEN_HOME_W;

    this._specimenRect = this.add.rectangle(rigX, cy, SPECIMEN_HOME_W, h, color)
      .setStrokeStyle(1, 0x111114).setDepth(2);
    ctx.specimenLayer.add(this._specimenRect);

    if (grain) {
      const g = this.add.graphics();
      g.lineStyle(1, grain, 0.7);
      for (let i = -2; i <= 2; i++) {
        g.lineBetween(rigX + i * 4, cy - h / 2 + 2, rigX + i * 4, cy + h / 2 - 2);
      }
      g.setDepth(2);
      this._specimenGrain = g;
      ctx.specimenLayer.add(g);
    } else {
      this._specimenGrain = null;
    }

    this._lastTeachingKey = null;
    this._setTeachingCallout(
      'Elastic: the sample should spring back until it reaches yield.',
      0x22c55e,
    );
  }

  // ── Per-tick deformation ────────────────────────────────────────────
  animateProgress(_progress01, sample, result, _ctx) {
    if (!this._specimenRect) return;
    const materialId = result?.summary?.materialId || result?.materialId;
    const mat = getMaterial(materialId);
    if (!mat) return;
    const fracStrain = mat.fractureStrain;

    // Crosshead pulls up proportional to current strain.
    const yOffset = (sample.strain / Math.max(1e-6, fracStrain))
      * this._crossheadTravel();
    const targetY = this._crossheadHomeY() - yOffset;
    if (this._crosshead) this._crosshead.y = targetY;
    if (this._upperGrip) this._upperGrip.y = targetY + CROSSHEAD_H / 2 + GRIP_H / 2;

    // Specimen height tracks the gap between grips; width thins per failure mode.
    this._applyDeformation(this._widthFactorFor(mat, sample, fracStrain));
    this._updateTeachingCallout(sample, result);
  }

  _widthFactorFor(mat, sample, fracStrain) {
    const t = sample.strain / Math.max(1e-6, fracStrain);
    if (mat.failureMode === 'ductile-necking') {
      // Steel: full width through 60%, then necks aggressively (~45% at fracture).
      if (t < 0.6) return 1;
      return 1 - 0.55 * ((t - 0.6) / 0.4);
    }
    if (mat.failureMode === 'ductile-stretch') {
      // Copper: thins uniformly along the whole length (~55% at fracture).
      return 1 - 0.45 * t;
    }
    // Wood (splinter): essentially holds width up to fracture.
    return 1 - 0.05 * t;
  }

  _applyDeformation(scaleX) {
    if (!this._specimenRect || !this._crosshead) return;
    const rigX = this.layout.utm.x;
    const upperGripBottom = this._crosshead.y + CROSSHEAD_H / 2 + GRIP_H;
    const lowerGripTop = this._lowerGripTop();
    const newH = lowerGripTop - upperGripBottom;
    const newY = (upperGripBottom + lowerGripTop) / 2;
    const newW = Math.max(2, this._specimenHomeW * scaleX);
    this._specimenRect.setPosition(rigX, newY);
    this._specimenRect.setSize(newW, Math.max(4, newH));

    if (this._specimenGrain) {
      this._specimenGrain.clear();
      const mat = getMaterial(this._activeSampleId);
      const grain = mat?.visual?.grainColor;
      if (grain) {
        this._specimenGrain.lineStyle(1, hexToInt(grain), 0.7);
        const half = newW / 2;
        const step = Math.max(2, newW / 4);
        for (let xo = -half + 2; xo <= half - 2; xo += step) {
          this._specimenGrain.lineBetween(
            rigX + xo, newY - newH / 2 + 2, rigX + xo, newY + newH / 2 - 2,
          );
        }
      }
    }
  }

  // ── Per-material failure animations ────────────────────────────────
  animateCompletion(result, ctx) {
    const materialId = result?.summary?.materialId || result?.materialId;
    const mat = getMaterial(materialId);
    if (!mat) return;
    const audioMgr = this.registry.get('audioManager');
    if (mat.failureMode === 'splinter') {
      this._animateSplinter(mat, ctx);
      audioMgr?.playSfx?.('ui_error');
    } else if (mat.failureMode === 'ductile-necking') {
      this._animateNeckSnap(mat, ctx);
      audioMgr?.playSfx?.('ui_error');
      this.cameras.main?.shake?.(150, 0.005);
    } else if (mat.failureMode === 'ductile-stretch') {
      this._animateStretchTear(mat, ctx);
      audioMgr?.playSfx?.('ui_error');
    }
  }

  /** Common helper: splits the specimen into two halves at the break point. */
  _splitSpecimen(color, ctx, { tiltTop = 0, tiltBot = 0 } = {}) {
    const sp = this._specimenRect;
    const cx = sp.x, cy = sp.y, sw = sp.width, sh = sp.height;
    sp.setVisible(false);
    if (this._specimenGrain) this._specimenGrain.setVisible(false);
    const top = this.add.rectangle(cx, cy - sh / 4, sw, sh / 2, color)
      .setStrokeStyle(1, 0x111114).setDepth(2).setRotation(tiltTop);
    const bot = this.add.rectangle(cx, cy + sh / 4, sw, sh / 2, color)
      .setStrokeStyle(1, 0x111114).setDepth(2).setRotation(tiltBot);
    ctx.effectsLayer.add(top); ctx.effectsLayer.add(bot);
    return { top, bot, cx, cy, sw, sh };
  }

  /** Mesquite — diagonal break + 8 splinters + dust. */
  _animateSplinter(mat, ctx) {
    if (!this._specimenRect) return;
    const wood = hexToInt(mat.visual.color);
    const grain = hexToInt(mat.visual.grainColor || mat.visual.color);
    const { top, bot, cx, cy, sh } = this._splitSpecimen(wood, ctx, { tiltTop: -0.15, tiltBot: 0.12 });

    this.tweens.add({ targets: top, y: cy - sh / 2 - 6, alpha: 0.9, duration: 400, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: bot, y: cy + sh / 2 + 6, alpha: 0.95, duration: 400, ease: 'Quad.easeOut' });

    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 30 + Math.random() * 30;
      const sp = this.add.rectangle(
        cx, cy, 3 + Math.random() * 3, 8 + Math.random() * 6,
        i % 2 === 0 ? wood : grain,
      ).setDepth(4).setRotation(Math.random() * Math.PI);
      ctx.effectsLayer.add(sp);
      this.tweens.add({
        targets: sp,
        x: cx + Math.cos(angle) * dist, y: cy + Math.sin(angle) * dist,
        rotation: sp.rotation + (Math.random() * 4 - 2),
        alpha: 0, duration: 700 + Math.random() * 200,
        ease: 'Quad.easeOut',
        onComplete: () => sp.destroy(),
      });
    }
    for (let i = 0; i < 3; i++) {
      const dust = this.add.circle(cx + (Math.random() - 0.5) * 10, cy, 6, 0xd6c19a, 0.6).setDepth(3);
      ctx.effectsLayer.add(dust);
      this.tweens.add({
        targets: dust, y: cy - 20 - Math.random() * 12, alpha: 0, scale: 1.6,
        duration: 600, onComplete: () => dust.destroy(),
      });
    }
  }

  /** Steel — clean horizontal break + white flash (camera shake handled in animateCompletion). */
  _animateNeckSnap(mat, ctx) {
    if (!this._specimenRect) return;
    const color = hexToInt(mat.visual.color);
    const { top, bot, cx, cy, sh } = this._splitSpecimen(color, ctx);

    const flash = this.add.circle(cx, cy, 14, 0xfffbeb, 0.85).setDepth(5);
    ctx.effectsLayer.add(flash);
    this.tweens.add({
      targets: flash, alpha: 0, scale: 2.2, duration: 220,
      onComplete: () => flash.destroy(),
    });
    this.tweens.add({ targets: top, y: cy - sh / 2, duration: 350, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: bot, y: cy + sh / 2, duration: 350, ease: 'Quad.easeOut' });
  }

  /** Copper — both halves curl at the tear; soft, no shake. */
  _animateStretchTear(mat, ctx) {
    if (!this._specimenRect) return;
    const color = hexToInt(mat.visual.color);
    const { top, bot, cx, cy, sw, sh } = this._splitSpecimen(color, ctx);

    const topTip = this.add.rectangle(cx + 4, cy - 2, sw * 0.7, 4, color)
      .setStrokeStyle(1, 0x111114).setDepth(3).setRotation(0.4);
    const botTip = this.add.rectangle(cx - 4, cy + 2, sw * 0.7, 4, color)
      .setStrokeStyle(1, 0x111114).setDepth(3).setRotation(-0.4);
    ctx.effectsLayer.add(topTip); ctx.effectsLayer.add(botTip);

    this.tweens.add({ targets: top, y: cy - sh / 2 - 4, duration: 600, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: bot, y: cy + sh / 2 + 4, duration: 600, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: topTip, y: cy - sh / 2 + 6, x: cx + 8, rotation: 1.0, duration: 700 });
    this.tweens.add({ targets: botTip, y: cy + sh / 2 - 6, x: cx - 8, rotation: -1.0, duration: 700 });
  }

  // ── Readout ─────────────────────────────────────────────────────────
  getReadoutFields(_progress01, sample, _summary) {
    if (!sample) {
      return [
        { label: 'Force', value: '0 N' },
        { label: 'Strain', value: '0.0%' },
        { label: 'Stress', value: '0 MPa' },
      ];
    }
    // Force = stress (MPa) × area (mm²); area = 100 mm².
    const force = (sample.stress || 0) * 100;
    return [
      { label: 'Force', value: `${Math.round(force).toLocaleString()} N` },
      { label: 'Strain', value: `${(sample.strain * 100).toFixed(1)}%` },
      { label: 'Stress', value: `${Math.round(sample.stress)} MPa` },
      { label: 'Phase', value: this._labelRegion(sample.region) },
    ];
  }

  getTestDurationMs() {
    return this._slowMode ? 7000 : 3500;
  }

  // ── Chart ───────────────────────────────────────────────────────────
  getChartConfig(result) {
    const comparisonCurves = this._getTestedMaterialCurves(result?.summary?.materialId || result?.materialId);
    const curveMax = this._getComparisonCurveMax(comparisonCurves);
    const sharedAxes = computeSharedStressStrainAxes(MATERIAL_IDS, {
      gaugeLengthMm: 50,
      crossSectionAreaMm2: 100,
    });
    const baseCfg = {
      title: comparisonCurves.length > 1 ? 'UTM COMPARISON' : 'STRESS vs STRAIN',
      xLabel: 'strain', yLabel: 'stress',
      xUnit: 'mm/mm', yUnit: 'MPa',
      regionColors: { elastic: 0x22c55e, plastic: 0xf59e0b, failure: 0xef4444 },
      comparisonCurves,
    };
    if (!result) {
      return {
        ...baseCfg,
        xMax: Math.max(sharedAxes.xMax, curveMax.x * 1.05),
        yMax: Math.max(sharedAxes.yMax, curveMax.y * 1.10),
      };
    }
    return {
      ...baseCfg,
      xMax: Math.max(sharedAxes.xMax, curveMax.x * 1.05),
      yMax: Math.max(sharedAxes.yMax, curveMax.y * 1.10),
    };
  }

  _getTestedMaterialCurves(activeMaterialId = null) {
    const state = this.registry.get('gameState') || {};
    const tested = Array.isArray(state.materialTestsCompleted)
      ? state.materialTestsCompleted
      : [];
    const ids = [...new Set(tested.filter(id => MATERIAL_IDS.includes(id)))];
    if (activeMaterialId && !ids.includes(activeMaterialId)) ids.push(activeMaterialId);
    return ids.map((id) => {
      const mat = getMaterial(id);
      const result = runTensileTest(id, { gaugeLengthMm: 50, crossSectionAreaMm2: 100 });
      return {
        id,
        label: mat?.name?.split(' ')[0] || id,
        color: hexToInt(mat?.visual?.color),
        curve: result?.curve || [],
        alpha: id === activeMaterialId ? 0.95 : 0.5,
        lineWidth: id === activeMaterialId ? 3 : 2,
      };
    }).filter(entry => entry.curve.length > 1);
  }

  _getComparisonCurveMax(curves) {
    return curves.reduce((acc, entry) => {
      entry.curve.forEach((point) => {
        acc.x = Math.max(acc.x, point.x || point.strain || 0);
        acc.y = Math.max(acc.y, point.y || point.stress || 0);
      });
      return acc;
    }, { x: 0, y: 0 });
  }

  getChartAnnotations(result) {
    if (!result || !Array.isArray(result.curve) || result.curve.length < 4) return null;
    const { yieldPoint, ultimatePoint } = detectFailurePoint(result.curve);
    const annotations = [];
    if (ultimatePoint) {
      annotations.push({
        xValue: ultimatePoint.strain, yValue: ultimatePoint.stress,
        label: `Ult ${Math.round(ultimatePoint.stress)} MPa`,
        color: 0xfbbf24,
      });
    }
    const mat = getMaterial(result.summary?.materialId || result.materialId);
    if (mat?.yieldStrengthMPa != null && yieldPoint && yieldPoint !== ultimatePoint) {
      annotations.push({
        xValue: yieldPoint.strain, yValue: yieldPoint.stress,
        label: `Yld ${Math.round(yieldPoint.stress)} MPa`,
        color: 0x60a5fa,
      });
    }
    return annotations.length ? annotations : null;
  }

  // ── Teaching layer ────────────────────────────────────────────────────────
  _buildSlowToggle() {
    const cfg = this.layout.slow_toggle;
    if (!cfg) return;
    this._slowMode = false;
    this._slowToggleBg = this.add.rectangle(cfg.x, cfg.y, cfg.w, cfg.h, 0x2c2e34)
      .setStrokeStyle(1, 0x4a4d55).setDepth(4)
      .setInteractive({ useHandCursor: true });
    this._slowToggleLabel = this.add.text(cfg.x, cfg.y, 'Slow replay: OFF', {
      fontSize: '10px', fontFamily: 'sans-serif', color: '#e7e9ee',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(5);
    this._slowToggleBg.on('pointerdown', () => {
      if (this._testInProgress) return;
      this._slowMode = !this._slowMode;
      this._slowToggleLabel.setText(`Slow replay: ${this._slowMode ? 'ON' : 'OFF'}`);
      this._slowToggleBg.setFillStyle(this._slowMode ? 0x14532d : 0x2c2e34);
    });
  }

  _setTeachingCallout(text, color = 0x22c55e) {
    const cfg = this.layout.teaching_callout;
    if (!cfg) return;
    // Back on screen if a takeaway card had hidden it.
    this._teachingCalloutBg?.setVisible(true);
    this._teachingCalloutText?.setVisible(true);

    if (!this._teachingCalloutBg) {
      this._teachingCalloutBg = this.add.rectangle(cfg.x, cfg.y, cfg.w, 38, 0x111827, 0.9)
        .setStrokeStyle(2, color).setDepth(CALLOUT_BG_DEPTH);
      this._teachingCalloutText = this.add.text(cfg.x, cfg.y, '', {
        fontSize: '10px', fontFamily: 'sans-serif', color: '#f8fafc',
        fontStyle: 'bold', align: 'center', wordWrap: { width: cfg.w - 18 },
      }).setOrigin(0.5).setDepth(CALLOUT_TEXT_DEPTH);
    }

    this._teachingCalloutBg.setStrokeStyle(2, color);
    this._teachingCalloutText.setText(text);
  }

  _updateTeachingCallout(sample, result) {
    if (!sample || !result?.curve) return;
    const { yieldPoint, ultimatePoint } = detectFailurePoint(result.curve);
    const materialId = result.summary?.materialId || result.materialId;
    const mat = getMaterial(materialId);
    const near = (a, b, tolerance) => Math.abs((a || 0) - (b || 0)) <= tolerance;

    let key = sample.region || 'elastic';
    let color = 0x22c55e;
    let text = 'Elastic: force removed now would mostly spring back.';

    if (yieldPoint && near(sample.strain, yieldPoint.strain, 0.002)) {
      key = 'yield';
      color = 0x60a5fa;
      text = 'Yield: permanent deformation starts here.';
    } else if (ultimatePoint && near(sample.strain, ultimatePoint.strain, 0.003)) {
      key = 'ultimate';
      color = 0xfbbf24;
      text = 'Ultimate strength: this is the peak load before failure takes over.';
    } else if (sample.region === 'plastic') {
      key = 'plastic';
      color = 0xf59e0b;
      text = `${mat?.name || 'Material'} is plastic now: its shape is changing for good.`;
    } else if (sample.region === 'failure') {
      key = 'failure';
      color = 0xef4444;
      text = this._failureCalloutFor(mat);
    }

    if (key === this._lastTeachingKey) return;
    this._lastTeachingKey = key;
    this._setTeachingCallout(text, color);
  }

  _failureCalloutFor(mat) {
    if (mat?.failureMode === 'splinter') return 'Failure: wood splinters suddenly after its fibers give way.';
    if (mat?.failureMode === 'ductile-necking') return 'Failure: steel necks down, then snaps at the thinnest point.';
    if (mat?.failureMode === 'ductile-stretch') return 'Failure: copper stretches a long way before tearing.';
    return 'Failure: the sample can no longer carry the load.';
  }

  _labelRegion(region) {
    if (region === 'plastic') return 'plastic';
    if (region === 'failure') return 'failure';
    return 'elastic';
  }

  // ── Quest dialogs ───────────────────────────────────────────────────
  _getUtmCompletionDialog() {
    return {
      speaker: 'Mr. Chen',
      text:
        'All three tested! Now we know which one to use. ' +
        'The data tells the story.\n\n' +
        'Mesquite splintered.\n' +
        'Steel necked, then snapped.\n' +
        'Copper stretched and stretched.\n\n' +
        "Strength alone isn't enough — it's strength per weight that matters for a bridge.",
    };
  }

  getProgressDialog(materialId, _result, remaining) {
    const mat = getMaterial(materialId);
    return {
      speaker: 'Mr. Chen',
      text: `Good — ${mat?.name || materialId} tested. ${remaining} more to go.\n\n` +
        'The data is starting to tell a story.',
    };
  }

  getFirstEntryHint() {
    return {
      speaker: 'Mr. Chen',
      text:
        "Welcome to the Materials Lab!\n\n" +
        "This is the Universal Testing Machine — the UTM. " +
        "It pulls each sample apart until it fails, and the chart shows the story.\n\n" +
        "Pick a material from the panel, then press START TEST. " +
        "Test all three to see which is best for the bridge.",
    };
  }

  // ── Completion dialog: append the "bring the data back" line + add
  //   structured journal entry on first all-tested completion. ──────────
  _emitCompletionDialog(result) {
    super._emitCompletionDialog(result);
    this._showComparisonPanel();
    // After base persists `load_test_completed`, append a structured
    // materialLog journal entry so the player can re-read it later.
    // Idempotent: don't double-append if the player re-runs the test.
    this._appendMaterialLogJournalOnce();
  }

  _markTestComplete(sampleId, result) {
    super._markTestComplete(sampleId, result);
    this._recordMaterialKnowledge(sampleId, result);
  }

  _recordMaterialKnowledge(sampleId, result) {
    const mat = getMaterial(sampleId);
    if (!mat || !result) return;
    const { yieldPoint, ultimatePoint, fracturePoint } = detectFailurePoint(result.curve || []);
    const state = this.registry.get('gameState') || {};
    const materialKnowledge = { ...(state.materialKnowledge || {}) };
    materialKnowledge[sampleId] = {
      tested: true,
      learnedFrom: SCENE_KEY,
      name: mat.name,
      category: mat.category,
      densityKgM3: mat.densityKgM3,
      elasticModulusGPa: result.summary?.elasticModulusGPa,
      yieldStrengthMPa: result.summary?.yieldStrengthMPa ?? null,
      ultimateStrengthMPa: result.summary?.ultimateStrengthMPa,
      fractureStrain: result.summary?.fractureStrain,
      maxForceN: Math.round(result.summary?.maxForceN || 0),
      strengthToWeightScore: result.scores?.strengthToWeightScore ?? null,
      failureMode: mat.failureMode,
      observedBehavior: this._materialBehaviorSummary(mat, result),
      yieldPoint: yieldPoint ? {
        strain: Number(yieldPoint.strain.toFixed(4)),
        stressMPa: Math.round(yieldPoint.stress),
      } : null,
      ultimatePoint: ultimatePoint ? {
        strain: Number(ultimatePoint.strain.toFixed(4)),
        stressMPa: Math.round(ultimatePoint.stress),
      } : null,
      fracturePoint: fracturePoint ? {
        strain: Number(fracturePoint.strain.toFixed(4)),
        stressMPa: Math.round(fracturePoint.stress),
      } : null,
      testedAt: Date.now(),
    };
    const updated = { ...state, materialKnowledge };
    this.registry.set('gameState', updated);
    saveGame(updated);
  }

  _materialBehaviorSummary(mat, result) {
    const strength = Math.round((result.scores?.strengthScore || 0) * 100);
    const strengthToWeight = Math.round((result.scores?.strengthToWeightScore || 0) * 100);
    if (mat.failureMode === 'splinter') {
      return `Splinters suddenly; strength ${strength}%, strength-to-weight ${strengthToWeight}%.`;
    }
    if (mat.failureMode === 'ductile-necking') {
      return `Necks before snapping; strength ${strength}%, strength-to-weight ${strengthToWeight}%.`;
    }
    if (mat.failureMode === 'ductile-stretch') {
      return `Stretches dramatically before tearing; strength ${strength}%, strength-to-weight ${strengthToWeight}%.`;
    }
    return `Tested in the UTM; strength ${strength}%, strength-to-weight ${strengthToWeight}%.`;
  }

  /** Append a structured journal entry for this test session.
   *  Idempotent via state.observations.includes('materials_lab_journaled'). */
  _appendMaterialLogJournalOnce() {
    const state = this.registry.get('gameState') || {};
    const obs = Array.isArray(state.observations) ? state.observations : [];
    if (obs.includes('materials_lab_journaled')) return;
    const log = Array.isArray(state.materialLog) ? state.materialLog : [];
    if (log.length === 0) return; // Nothing to journal.

    const journal = Array.isArray(state.journal) ? state.journal : [];
    const now = Date.now();
    const isoDate = new Date(now).toISOString().slice(0, 10);
    const entry = {
      kind: 'materialLog',
      label: `Materials Test Lab — ${isoDate}`,
      rows: log.map(r => ({ ...r })),
      capturedAt: now,
    };
    const updated = {
      ...state,
      journal: [...journal, entry],
      observations: [...obs, 'materials_lab_journaled'],
    };
    this.registry.set('gameState', updated);
    saveGame(updated);
  }

  // ── Append the "take it to Mr. Chen" line to the canonical dialog. ──
  getCompletionDialog() {
    const base = this._getUtmCompletionDialog();
    return {
      ...base,
      text: base.text +
        // First person: Mr. Chen is the speaker here, so "take it back to
        // Mr. Chen" was him talking about himself. No pronoun either.
        "\n\n Bring the data back to me - I'll want to see the numbers.",
    };
  }

  /**
   * Show or hide the floating cards a modal would print through.
   *
   * The teaching callout only comes back if the takeaway is not up:
   * they share a row on a phone, and only one of the two is ever meant
   * to be on screen (plan 0.5).
   */
  _setLabCardsVisible(visible) {
    this._takeawayBtn?.bg?.setVisible(visible);
    this._takeawayBtn?.lbl?.setVisible(visible);
    // The callout only comes back if the experiment is not finished:
    // once there is a conclusion, the hint that explained the chart
    // has had its turn (plan 0.5).
    const calloutWanted = visible && !this._takeawayBtn;
    this._teachingCalloutBg?.setVisible(calloutWanted);
    this._teachingCalloutText?.setVisible(calloutWanted);
  }

  _showComparisonPanel() {
    if (this._takeawayModal?.isOpen()) return;
    const lines = [
      'Steel: strongest, but heavy.',
      'Copper: stretches, but weak and heavy.',
      'Mesquite: strong enough and light for the bridge.',
    ];

    // The teaching callout stands down while the conclusion is up: on
    // a phone they share a row, and only one of the two is ever meant
    // to be on screen (plan 0.5).
    this._teachingCalloutBg?.setVisible(false);
    this._teachingCalloutText?.setVisible(false);

    this._takeawayModal = showLabModal(this, {
      title: 'Engineering takeaway',
      lines,
      onClose: () => {
        this._takeawayModal = null;
        this._showTakeawayButton();
      },
    });
  }

  /**
   * The small control that brings the takeaway back.
   *
   * The conclusion must stay reachable after it is dismissed — a child
   * who closes it should not have to re-run three tests to read it
   * again. 112x28 in the band between the chart and the instrument
   * row, the one gap on this bench with nothing in it.
   */
  _showTakeawayButton() {
    if (this._takeawayBtn) return;

    // Finger-sized, and placed by measurement rather than by a band
    // chosen in the layout file. The authored spot is still the
    // preference — freeScreenSpot starts there and moves only as far
    // as it must to clear the HUD and everything the bench has drawn.
    const bg = this.add.rectangle(0, 0, 10, 10, 0x111827, 0.95)
      .setStrokeStyle(2, 0xfbbf24)
      .setScrollFactor(0)
      .setDepth(STATION_BUTTON_DEPTH);
    const lbl = this.add.text(0, 0, 'Takeaway', {
      fontFamily: 'sans-serif', color: '#fbbf24', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(STATION_BUTTON_DEPTH + 2);
    // The label is NOT interactive. It sits inside the button, which
    // is bigger and already answers; making it a control of its own
    // gave it a text-sized hit area (57x14 CSS px) that counted as a
    // finger target and failed the floor. Phaser hit-tests only
    // interactive objects, so a press on the word still reaches the
    // button underneath.
    lbl.disableInteractive?.();

    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => this._showComparisonPanel());

    this._takeawayBtn = { bg, lbl };
    this._placeTakeawayButton();

    // On resize, not only when it is created (review item 8). The
    // bench re-lays itself out on rotation and the spot that was free
    // in portrait is the chart's x-axis label in landscape.
    if (!this._takeawayResize) {
      this._takeawayResize = () => this.time.delayedCall(60, () => {
        this._placeTakeawayButton();
      });
      this.scale.on('resize', this._takeawayResize, this);
      this.events.once('shutdown', () => {
        this.scale.off('resize', this._takeawayResize, this);
        this._takeawayResize = null;
      });
    }
  }

  /**
   * Size and position the Takeaway button for the screen it is on.
   *
   * Screen-fixed (scrollFactor 0) and 44+ CSS px every way, which is
   * the owner's floor for anything a child presses. The search is
   * given the button's own objects to ignore, so re-placing it does
   * not treat its previous position as an obstacle.
   */
  _placeTakeawayButton() {
    if (!this._takeawayBtn) return;
    const { bg, lbl } = this._takeawayBtn;
    const cam = this.cameras.main;
    const zoom = Math.max(cam?.zoom || 1, 0.01);

    const wPx = Math.max(104, MIN_TAP_PX * 2);
    const hPx = MIN_TAP_PX;

    const cfg = this.layout?.comparison_panel;
    let prefer = null;
    if (cfg) {
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      prefer = {
        x: (cfg.x - cam.scrollX - ox) * zoom + ox,
        y: (cfg.y - cam.scrollY - oy) * zoom + oy,
      };
    }

    const spot = this.freeScreenSpot(wPx, hPx, prefer, [bg, lbl])
      // Nothing free at this size: the bottom-left corner above the
      // d-pad is the least-bad fallback, and the overlap test will
      // say so out loud rather than this failing silently.
      || { x: wPx / 2 + 8, y: cam.height - hPx / 2 - 8 };

    const at = this.screenToFixed(spot.x, spot.y);
    bg.setPosition(at.x, at.y).setSize(wPx / zoom, hPx / zoom);
    bg.input?.hitArea?.setSize?.(wPx / zoom, hPx / zoom);
    lbl.setPosition(at.x, at.y)
      .setFontSize(`${Math.max(12, Math.ceil(12 / zoom))}px`);
  }

  // ─── Alt chart mode: density bars ───────────────────────────────────
  getAlternateChartMode() {
    return {
      label: 'Density',
      isAvailable: () => {
        const state = this.registry.get('gameState') || {};
        return Array.isArray(state.materialLog) && state.materialLog.length > 0;
      },
    };
  }

  drawAlternateChart(g, geom) {
    const state = this.registry.get('gameState') || {};
    const log = Array.isArray(state.materialLog) ? state.materialLog : [];
    const tested = Array.isArray(state.materialTestsCompleted)
      ? state.materialTestsCompleted : [];
    const allMaterials = MATERIAL_IDS.map((id) => {
      const m = MATERIALS[id];
      return {
        id,
        name: m.name,
        color: hexToInt(m.visual.color),
        ultimateStrengthMPa: m.ultimateStrengthMPa,
      };
    });
    return renderDensityChart(this, g, {
      x: geom.x, y: geom.y, w: geom.w, h: geom.h,
      allMaterials,
      materialLog: log,
      testedIds: tested,
    });
  }

  // ─── Left-bay instrument mounting ───────────────────────────────────
  _mountLeftBayInstruments() {
    const layout = this._instrumentLayout();
    const state = this.registry.get('gameState') || {};
    const inv = Array.isArray(state.inventory) ? state.inventory : [];

    const samples = MATERIAL_IDS.map((id) => {
      const m = MATERIALS[id];
      const itemAliases = SAMPLE_ITEM_IDS[id] || [];
      const hasItem = itemAliases.some(alias => inv.includes(alias));
      return {
        id,
        name: m.name,
        color: hexToInt(m.visual.color),
        hasItem,
      };
    });

    // Scale station — buttons enabled only when player owns sample.
    this._scale = createScaleStation(this, {
      x: layout.scaleX,
      platformY: layout.scalePlatformY,
      displayY: layout.scaleDisplayY,
      samples,
      // computeMass: 10 cm³ uniform coupon × densityKgM3 → grams.
      // This is the ONE place that reads materialDatabase density for a
      // mass value; scaleStation never reads it directly.
      computeMass: (id) => {
        const m = MATERIALS[id];
        if (!m || !Number.isFinite(m.densityKgM3)) return 0;
        return (m.densityKgM3 * 10) / 1000; // 10 cm³ in m³ × kg/m³ → g
      },
      getRecorded: () => {
        const live = this.registry.get('gameState') || {};
        return Array.isArray(live.materialLog) ? live.materialLog : [];
      },
      onRecord: (entry) => this._recordMass(entry),
    });

    // Calipers / coupon — emits a Lab-Notes dialog and writes 'volume_known'.
    this._calipers = createCalipers(this, {
      x: layout.calipersX,
      y: layout.calipersY,
      onClick: () => this._onCalipersClick(),
    });

    // Density slate — opens a panel summarizing recorded measurements.
    this._slate = createDensitySlate(this, {
      x: layout.slateX,
      y: layout.slateY,
      panel: layout.slatePanel,
      getRecorded: () => {
        const live = this.registry.get('gameState') || {};
        return Array.isArray(live.materialLog) ? live.materialLog : [];
      },
      onAutoFill: (id, _name) => this._onSlateAutoFill(id),
      // A modal owns the screen. The takeaway card and the teaching
      // callout live in the UI band, which is ABOVE the old panel's
      // world depth — they printed through the slate's title and table
      // (review MUST 4). They stand down while it is open.
      onOpen: () => this._setLabCardsVisible(false),
      onClose: () => this._setLabCardsVisible(true),
    });

    // Also expose each as a proximity-prompt interactable so the player
    // can walk up and press E. Click-to-interact stays available too.
    // Each station prints its own sign — "SCALE", "Coupons: 10 cm³
    // uniform", "Density Slate" — so the generic caption was a second copy
    // of the same word landing on the chart's axis label and on the
    // neighbouring station's note. The scale's sign sits exactly where the
    // interact prompt goes, so that one prompt hangs below the display.
    // The sprite sits beside the LCD (artX/artY), not on it: a 64x64
    // brass scale centred on its own display hid the SCALE label and the
    // grams completely (plan 0.12.2). The hotspot stays on the display so
    // walking up to the readout is still what triggers the prompt.
    this.addInteractable({
      x: layout.scaleArtX ?? layout.scaleX, y: layout.scaleArtY ?? layout.scaleDisplayY,
      radius: 70,
      icon: ART.lab_scale, label: 'Scale',
      showNameLabel: false,
      promptOffset: 34,
      // While RECORD is on screen the prompt stands down: they share the
      // same patch of bench, and RECORD is the one to press.
      promptSuppressed: () => Boolean(this._scale?.isAwaitingInput?.()),
      onInteract: () => { /* scale buttons handle their own clicks */ },
    });
    this.addInteractable({
      x: layout.calipersX, y: layout.calipersY, radius: 60,
      icon: ART.lab_coupons, label: 'Coupons',
      showNameLabel: false,
      onInteract: () => this._onCalipersClick(),
    });
    // No clipboard sprite here. It was drawn on the same point as the
    // slate station, so it covered the station's own board and the word
    // SLATE, and its baked-in writing is unreadable at this size — the
    // plan wants that sprite redrawn with no text in the image (0.12.4,
    // art chain, Phase 1). Until then the station's own legible board is
    // the face; `icon: null` means "the scene already drew this prop".
    this.addInteractable({
      x: layout.slateX, y: layout.slateY, radius: 60,
      icon: null, label: 'Density Slate',
      showNameLabel: false,
      onInteract: () => this._slate?.openPanel?.(),
    });
  }

  /** Push a measurement into state.materialLog and persist.
   *  When all 3 are recorded, also push 'masses_measured'. */
  _recordMass({ id, name, massGrams }) {
    const state = this.registry.get('gameState') || {};
    const log = Array.isArray(state.materialLog) ? state.materialLog : [];
    if (log.find(r => r.id === id)) return; // No double-record.

    const entry = { id, name, massGrams, recordedAt: Date.now() };
    const newLog = [...log, entry];
    const obs = Array.isArray(state.observations) ? state.observations : [];
    const newObs = [...obs];
    if (newLog.length >= MATERIAL_IDS.length && !newObs.includes('masses_measured')) {
      newObs.push('masses_measured');
    }
    const updated = { ...state, materialLog: newLog, observations: newObs };
    this.registry.set('gameState', updated);
    saveGame(updated);

    // If chart is in alt mode, re-render to reflect the new bar.
    if (this._chartMode === 'alt') {
      this.setChartMode('alt');
    }
  }

  /** Calipers click — Lab-Notes dialog + 'volume_known' observation. */
  _onCalipersClick() {
    const state = this.registry.get('gameState') || {};
    const obs = Array.isArray(state.observations) ? state.observations : [];
    if (!obs.includes('volume_known')) {
      const updated = { ...state, observations: [...obs, 'volume_known'] };
      this.registry.set('gameState', updated);
      saveGame(updated);
    }
    this.registry.set('dialogEvent', {
      speaker: 'Lab Notes',
      text:
        'All three coupons are machined to 10 cm³.\n\n' +
        'Density = mass ÷ volume.\n' +
        'So whatever the scale reads, divide by 10 to get g/cm³.',
      choices: null,
      step: null,
    });
  }

  /** Slate auto-fill — write derivedAnswers + 'densities_calculated'. */
  _onSlateAutoFill(id) {
    const state = this.registry.get('gameState') || {};
    const obs = Array.isArray(state.observations) ? state.observations : [];
    const newObs = obs.includes('densities_calculated')
      ? obs : [...obs, 'densities_calculated'];
    const updated = {
      ...state,
      derivedAnswers: { ...(state.derivedAnswers || {}), lightestMaterial: id },
      observations: newObs,
    };
    this.registry.set('gameState', updated);
    saveGame(updated);
  }
}

// ── HMR ────────────────────────────────────────────────────────────────
registerSceneHmr(SCENE_KEY, import.meta.hot, MaterialLabScene);
