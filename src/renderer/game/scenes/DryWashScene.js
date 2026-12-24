/**
 * DryWashScene — Arizona dry-wash arroyo where the bridge_collapse quest
 * culminates.
 *
 * Three behavioral phases driven by save state:
 *
 *   1. Visit phase — bridge_collapse not yet at build_bridge step.
 *      Broken bridge remnants visible. Mr. Chen nudges the player toward
 *      the testing flow. No construction available.
 *
 *   2. Build phase — bridge_collapse active and on the 'build_bridge' step
 *      and !state.bridgeBuilt. Mounts the ConstructionSystem with the
 *      mesquite blueprint. Player clicks ghost beams to place them.
 *      After the last beam is placed the host runs a load-test bike
 *      animation, then explicitly calls system.completeBuild() to emit
 *      the observation + Mr. Chen's "It holds!" dialog.
 *
 *   3. Post-build phase — state.bridgeBuilt === true.
 *      Renders the completed bridge (no ghosts, no construction system),
 *      so revisits show the result of the player's work.
 *
 * The far-side trail stays locked (🔒) through this dispatch — the
 * neighborhood-unlock dispatch will handle that.
 */

import LocalSceneBase from './LocalSceneBase.js';
import { bridgeCameraTarget } from '../systems/construction/bridgeCamera.js';
import { saveGame } from '../systems/saveSystem.js';
import { getCurrentStep } from '../systems/questSystem.js';
import { ConstructionSystem } from '../systems/construction/constructionSystem.js';
import { BRIDGE_MESQUITE_BLUEPRINT } from '../data/blueprints/bridgeBlueprint.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import {
  applySeamlessEntry,
  attachEdgeSensor,
  performSeamlessTransition,
} from '../systems/seamlessTraversal.js';
import { loadLayout } from '../utils/loadLayout.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { addDryWashBackdrop } from '../systems/parallax.js';
import {
  bakeDryWash, STRIP_H,
} from '../systems/groundBake.js';
import { DECAL_DEPTH, dryWashScatter } from './dryWashScatter.js';
import { WORLD_SIGN_DEPTH } from '../systems/labelLayout.js';
import {
  describeLoadTest, runLoadTest, sagPixels,
} from '../systems/construction/loadTest.js';
import { CALLOUT_TEXT_DEPTH } from '../systems/labelLayout.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { groundDepth, hasArt } from '../../../game/assets/act1Art.js';
import { isOnStep } from '../systems/questSteps.js';
import { addSceneTitle } from '../ui/sceneTitle.js';

const SCENE_KEY = 'DryWashScene';

/**
 * How far above the rig's origin the bike's wheels sit.
 *
 * `zuzu_bike_idle` is drawn at (0, 20) with a (0.5, 1) origin,
 * so the wheels are 20px below the rig's y. Seating the rider on
 * a deck means putting the rig 20px above the deck's top — the
 * old code used a flat -42 and left him floating (review MUST 18).
 */
const BIKE_BASE_OFFSET = 20;

// The build phase is found by step id, never by number. The number used to
// be 14; inserting `weigh_samples` into bridge_collapse moved build_bridge
// to 15 and this scene silently fell back to its first-visit line, so Act 1
// could not be finished at all. See systems/questSteps.js.

// Wash channel geometry — kept at module scope so the construction system's
// blueprint coords (also y≈400) and the broken-bridge remnant decals stay
// visually consistent.
const WASH_Y = 400;
const WASH_HALF_HEIGHT = 40;
const LIVING_BASIN_MIN_SPEED = 220;
const LIVING_BASIN_CROSS_MS = 650;

/**
 * How long the test ride takes, in milliseconds.
 *
 * It was 2500 at a constant speed, which the owner found too fast
 * to follow. Five seconds with an ease in and out is about three
 * times as long to watch, and the plank dip follows the bike's x so
 * it slows down with him.
 */

export const RIDE_MS = 7000;

/** Painted ground, banks, pebbles, stones and twigs (TexturePacker). */
const DRYWASH_ATLAS = 'drywash_atlas';

/** Puddle decals are muted: the brief caps them at 0.6. */
const PUDDLE_ALPHA = 0.55;

export default class DryWashScene extends LocalSceneBase {
  static layoutEditorConfig = {
    layoutAssetKey: 'dryWashLayout',
    layoutPath: 'layouts/dry-wash.layout.json',
  };

  constructor() {
    super(SCENE_KEY);
    /** @type {ConstructionSystem|null} */
    this._construction = null;
    this._buildPhaseActive = false;
    this._livingBasinFastMs = 0;
    this._livingBasinSlowAlertAt = 0;
  }

  getSceneKey() { return SCENE_KEY; }
  getWorldSize() { return { width: 900, height: 600 }; }

  /**
   * The sky is painted well past the top of the world, so the world
   * outline has no business crossing it: a tall phone sees above y 0.
   */
  getOpenWorldEdges() { return ['top']; }

  // ── Lifecycle ──────────────────────────────────────────────────────

  preload() {
    super.preload?.();
    this.load.json('dryWashLayout', 'layouts/dry-wash.layout.json');
  }

  /**
   * Stash incoming scene-start data so create() can apply seamless-entry
   * placement after the player is constructed. Phaser passes whatever the
   * caller sent via `scene.start(key, data)`. World-map travel sends no
   * `entryEdge` → applySeamlessEntry is a no-op and the original spawn
   * behavior in LocalSceneBase.create() runs unchanged.
   *
   * @param {{ entryEdge?: string, vx?: number, vy?: number, facing?: string, seamless?: boolean }} [data]
   */
  init(data) {
    this._initData = data || null;
  }

  /**
   * Extends LocalSceneBase.create() to:
   *   1. Apply any seamless-entry payload (repositions player to the
   *      entry edge, restores velocity + facing). No-op when entered via
   *      world-map travel.
   *   2. Attach the cardinal edge sensors. West is the way home: it goes
   *      through the same door as the south exit (MUST 0.15 — it used to
   *      drop the player into the retired NeighborhoodScene).
   */
  create() {
    super.create();
    applySeamlessEntry(this, this._initData);
    // After super.create(): the scatter keeps clear of the player's
    // spawn and of every interactable, and both exist only now.
    this._mountGroundProps();
    attachEdgeSensor(this, this.player, (edge) => {
      // The west bank is the way home. It takes the same door as the
      // south exit zone, so a child who wanders off that edge lands on
      // the world map instead of in a retired scene (MUST 0.15).
      if (edge === 'west') {
        transitionTo(this, 'WorldMapScene', 'fromDryWash');
        return;
      }
      performSeamlessTransition(this, edge, this.player);
    });
  }

  // ── World construction ─────────────────────────────────────────────

  createWorld() {
    this.layout = loadLayout(this, 'dryWashLayout');
    const { width, height } = this.getWorldSize();
    const state = this.registry.get('gameState') || {};

    // Mark first visit (used by future quest-hint UI; not gating).
    if (!state.visitedDryWash) {
      const updated = { ...state, visitedDryWash: true };
      this.registry.set('gameState', updated);
      saveGame(updated);
    }

    // ── Sonoran parallax backdrop (brief section 3) ──
    //
    // What was here: the world map's daytime sky PNG squashed into
    // this scene's sky rectangle, and the canyon wall as a repeated
    // tileSprite. A squashed sky and a repeated wall are both visible
    // the moment the camera moves, and the owner saw both.
    //
    // Four painted layers now, back to front, at the brief's scroll
    // factors (0.10 / 0.25 / 0.50 / 0.75). One Image each, no tiling.
    this._backdrop = addDryWashBackdrop(this);
    // ── The wash and the playable ground, baked once (brief §4) ──
    //
    // What was here, in order: one 82x92 tile repeated as a
    // tileSprite with a puddle painted into it; then eight tiles of
    // procedural noise, which met every number in the brief and were
    // not painted ground; and a wash channel made of three Graphics
    // rectangles with a fillRect edge and fillCircle pebbles.
    //
    // Now: painted cracked earth, mud and bank strips from the
    // `drywash` atlas, placed by a seeded plan and baked into ONE
    // texture at integer pixels. Nothing tiles at runtime and nothing
    // in the ground is a Graphics shape.
    {
      const wash = this.layout.wash_channel;
      // The far bank strip's boundary sits half a strip down, so the
      // bake starts that far above the top of the wash.
      const top = wash.y - wash.half_height - STRIP_H / 2;
      const area = { x: 0, y: top, w: width, h: height - top };
      const baked = bakeDryWash(this, area, { atlas: DRYWASH_ATLAS, depth: 0 });
      // Past the sides and the bottom of the world the same ground
      // carries on, mirrored (a wide window at a whole-number zoom sees
      // out there).
      if (baked) this.addMirrorApron(baked);
      if (!baked) {
        // The atlas is not loaded: fall back to the old bank texture
        // rather than leaving a hole in the world.
        const o = this.layout.ground_far;
        this.addGroundTexture(ART.drywash_bank, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      }
    }

    this._renderLivingBasin();

    // The three fillTriangle "mesas" are gone: the painted peaks and
    // foothills layers are the distance now (brief section 3.4).

    // ── Decorative cacti / brush ──
    this.addProp(ART.saguaro, this.layout.cactus_left.x, this.layout.cactus_left.y + 22, { depth: 2 });
    this.addProp(ART.saguaro, this.layout.cactus_right.x, this.layout.cactus_right.y + 18, { maxPx: 76, depth: 2 });
    this.addProp(ART.desert_shrub, this.layout.brush_right.x, this.layout.brush_right.y + 12, { maxPx: 40, depth: 2 });
    this.addProp(ART.desert_shrub, this.layout.brush_left.x, this.layout.brush_left.y + 10, { maxPx: 32, depth: 2 });

    // ── Monsoon warning sign ──
    this._renderMonsoonSign(this.layout.monsoon_sign.x, this.layout.monsoon_sign.y);

    // ── Broken bridge remnants — only visible until built ──
    if (!state.bridgeBuilt) {
      this._renderBrokenRemnants();
    }

    // ── Far-side locked trail indicator ──
    this._renderLockedTrail(width, height);

    // ── Mr. Chen NPC on the near side ──
    this._chenLastInteract = 0;
    // Same painted frame as the Home Street Chen. Without it `Npc` falls back
    // to `_buildHumanoid`, a box-and-circle placeholder, so the same person
    // looked like two different characters depending on the scene.
    this.addNpc({
      id: 'mr_chen',
      name: 'Mr. Chen',
      x: this.layout.mr_chen_npc.x, y: this.layout.mr_chen_npc.y,
      color: 0x6b3410,
      atlasFrame: 'npc_mr_chen_idle',
      onInteract: () => this._onMrChenInteract(),
    });

    // ── Scene title ──
    addSceneTitle(this, 'Dry Wash', { color: '#7c2d12', stroke: '#fef3c7' });

    // ── Exit back to world map ──
    this.addExit({
      x: this.layout.exit_zone_south.x, y: this.layout.exit_zone_south.y,
      width: this.layout.exit_zone_south.w, height: this.layout.exit_zone_south.h,
      targetScene: 'WorldMapScene',
      targetSpawn: 'fromDryWash',
      label: 'Back to World Map',
    });

    // ── Phase routing — visit / build / post-build ──
    this._initPhaseFromState(state);
  }

  onUpdate(delta) {
    this._updateLivingBasinQuest(delta);
  }

  // ── Visual subroutines ─────────────────────────────────────────────

  /**
   * Everything loose on the ground: shrubs, cacti, stones, gravel,
   * twigs, the pebbles and dirt clumps along the banks, and the damp
   * patches in the low spots.
   *
   * Seeded, on its own layer, never in a path (brief §4.3). The
   * positions come from `dryWashScatter()`, which is pure, so the test
   * asks it the same question the scene does.
   * @private
   */
  _mountGroundProps() {
    if (!this.textures.exists(DRYWASH_ATLAS)) return;
    const { width, height } = this.getWorldSize();
    const spawn = this.player?.sprite
      ? { x: this.player.sprite.x, y: this.player.sprite.y } : null;
    const interactables = (this._interactables || [])
      .map((i) => ({ x: i.x, y: i.y, r: i.radius || 60 }));
    const plan = dryWashScatter({
      layout: this.layout, width, height, spawn, interactables,
    });
    this._groundProps = [];

    // Damp patches, only where the layout says the ground is low.
    for (const spot of plan.puddles) {
      const img = this.add.image(spot.x, spot.y, DRYWASH_ATLAS, spot.frame)
        .setOrigin(0.5).setAlpha(PUDDLE_ALPHA).setDepth(DECAL_DEPTH)
        .setScale(spot.scale || 1).setName(`decal:${spot.frame}`);
      this._groundProps.push(img);
    }

    for (const p of [...plan.props, ...plan.banks]) {
      let obj;
      if (p.art) {
        // A plant that already ships: same art, same helper, same
        // feet-on-the-line anchor as every other scene.
        obj = this.addProp(ART[p.art], p.x, p.y, {
          maxPx: p.maxPx, depth: groundDepth(p.y),
        });
      } else {
        obj = this.add.image(p.x, p.y, DRYWASH_ATLAS, p.frame)
          .setOrigin(0.5, p.decal ? 0.5 : 1)
          .setDepth(p.decal ? DECAL_DEPTH : groundDepth(p.y));
        if (p.maxPx) {
          const k = p.maxPx / Math.max(obj.width, obj.height);
          obj.setScale(k);
        }
      }
      obj?.setName?.(`${p.decal ? 'decal' : 'prop'}:${p.id}`);
      if (obj) this._groundProps.push(obj);
    }
  }

  _renderLivingBasin() {
    const basin = this.layout.living_basin;
    if (!basin) return;

    const g = this.add.graphics().setDepth(2.5);
    g.fillStyle(0x6d4c41, 0.78);
    g.fillEllipse(basin.x, basin.y, basin.w, basin.h);
    g.fillStyle(0x7c3aed, 0.18);
    g.fillEllipse(basin.x - 18, basin.y - 4, basin.w * 0.72, basin.h * 0.52);
    g.fillStyle(0x38bdf8, 0.22);
    g.fillEllipse(basin.x + 32, basin.y + 8, basin.w * 0.42, basin.h * 0.32);

    const shimmer = this.add.text(basin.x, basin.y - 52, 'shimmering oobleck mud', {
      fontSize: '13px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#3b0764',
      stroke: '#fef3c7',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(6);
    this.tweens.add({
      targets: [g, shimmer],
      alpha: 0.68,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.addInteractable({
      x: basin.x,
      y: basin.y,
      label: 'Living Basin',
      icon: ART.living_basin,
      radius: basin.interactionRadius || 140,
      metadata: { questObservation: 'fluid_zone_found' },
      onInteract: () => this._handleLivingBasinInteract(),
    });
  }

  _isPlayerInLivingBasin() {
    const basin = this.layout.living_basin;
    const sprite = this.player?.sprite;
    if (!basin || !sprite) return false;
    const dx = Math.abs(sprite.x - basin.x);
    const dy = Math.abs(sprite.y - basin.y);
    return dx <= basin.w / 2 && dy <= basin.h / 2;
  }

  _markObservation(observation) {
    const state = this.registry.get('gameState') || {};
    if (state.observations?.includes(observation)) return state;
    const updated = {
      ...state,
      observations: [...(state.observations || []), observation],
    };
    this.registry.set('gameState', updated);
    saveGame(updated);
    return updated;
  }

  _handleLivingBasinInteract() {
    const state = this.registry.get('gameState') || {};
    const step = getCurrentStep(state);
    const audioMgr = this.registry.get('audioManager');
    audioMgr?.playSfx?.('interaction_ping');

    if (state.activeQuest?.id !== 'the_living_fluid') {
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu',
        text: 'This mud shimmers strangely. It looks like clay mixed with plant slime, almost like natural oobleck.',
        choices: null,
        step: null,
      });
      return;
    }

    if (step?.id === 'find_basin') {
      this._markObservation('fluid_zone_found');
      audioMgr?.playSfx?.('ui_success');
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu',
        text: 'Found it! The ground is shimmering because clay, water, and plant secretions are making an oobleck-like suspension.',
        choices: null,
        step,
      });
      return;
    }

    this.registry.set('dialogEvent', {
      speaker: 'Zuzu',
      text: 'This is the Living Basin. To cross it, I need to keep moving through the shimmering patch without stopping.',
      choices: null,
      step: step || null,
    });
  }

  _updateLivingBasinQuest(delta) {
    const state = this.registry.get('gameState') || {};
    if (state.activeQuest?.id !== 'the_living_fluid') return;

    const step = getCurrentStep(state);
    if (
      step?.id === 'find_basin'
      && !state.observations?.includes('fluid_zone_found')
      && this._isPlayerInLivingBasin()
    ) {
      this._markObservation('fluid_zone_found');
      const audioMgr = this.registry.get('audioManager');
      audioMgr?.playSfx?.('ui_success');
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu',
        text: 'Found it! The ground is shimmering because clay, water, and plant secretions are making an oobleck-like suspension.',
        choices: null,
        step,
      });
      return;
    }

    if (step?.id !== 'cross_basin' || state.observations?.includes('basin_crossed')) return;

    if (!this._isPlayerInLivingBasin()) {
      this._livingBasinFastMs = 0;
      return;
    }

    const body = this.player?.sprite?.body;
    const speed = body ? Math.hypot(body.velocity.x, body.velocity.y) : 0;
    if (speed >= LIVING_BASIN_MIN_SPEED) {
      this._livingBasinFastMs += delta;
      if (this._livingBasinFastMs >= LIVING_BASIN_CROSS_MS) {
        this._markObservation('basin_crossed');
        const audioMgr = this.registry.get('audioManager');
        audioMgr?.playSfx?.('ui_success');
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: 'I kept moving and stayed on top! The fast force made the oobleck-like mud resist, so it behaved more like a solid.',
          choices: null,
          step,
        });
      }
      return;
    }

    this._livingBasinFastMs = Math.max(0, this._livingBasinFastMs - delta * 0.5);
    if (this.time.now - this._livingBasinSlowAlertAt > 1800) {
      this._livingBasinSlowAlertAt = this.time.now;
      this.registry.set('mcpAlert', {
        id: 'living_basin_move',
        message: 'Keep moving through the shimmering basin. If you stop, the mud yields.',
        severity: 'info',
      });
    }
  }

  /**
   * Cracked plank stumps + half-buried debris on both sides of the wash.
   * @private
   */
  _renderBrokenRemnants() {
    const g = this.add.graphics();
    g.lineStyle(0);

    // Near-side stub (left edge of wash)
    g.fillStyle(0x6b4423);
    g.fillRect(this.layout.broken_stub_near.x, this.layout.broken_stub_near.y, this.layout.broken_stub_near.w, this.layout.broken_stub_near.h);
    // Cracked end
    g.fillStyle(0x4a2e16);
    g.fillTriangle(this.layout.broken_stub_near_crack.x1, this.layout.broken_stub_near_crack.y1, this.layout.broken_stub_near_crack.x2, this.layout.broken_stub_near_crack.y2, this.layout.broken_stub_near_crack.x3, this.layout.broken_stub_near_crack.y3);

    // Near-side stub (slightly out into wash)
    g.fillStyle(0x6b4423);
    g.fillRect(this.layout.broken_stub_near_2.x, this.layout.broken_stub_near_2.y, this.layout.broken_stub_near_2.w, this.layout.broken_stub_near_2.h);

    // Far-side stub
    g.fillStyle(0x6b4423);
    g.fillRect(this.layout.broken_stub_far.x, this.layout.broken_stub_far.y, this.layout.broken_stub_far.w, this.layout.broken_stub_far.h);
    g.fillStyle(0x4a2e16);
    g.fillTriangle(this.layout.broken_stub_far_crack.x1, this.layout.broken_stub_far_crack.y1, this.layout.broken_stub_far_crack.x2, this.layout.broken_stub_far_crack.y2, this.layout.broken_stub_far_crack.x3, this.layout.broken_stub_far_crack.y3);

    // Loose half-buried beam in wash floor
    g.fillStyle(0x5a3920);
    g.fillRect(this.layout.broken_beam_1.x, this.layout.broken_beam_1.y, this.layout.broken_beam_1.w, this.layout.broken_beam_1.h);
    g.fillRect(this.layout.broken_beam_2.x, this.layout.broken_beam_2.y, this.layout.broken_beam_2.w, this.layout.broken_beam_2.h);

    // Splintered debris dots
    g.fillStyle(0x3a2310);
    g.fillCircle(this.layout.broken_debris_1.x, this.layout.broken_debris_1.y, 3);
    g.fillCircle(this.layout.broken_debris_2.x, this.layout.broken_debris_2.y, 2);
    g.fillCircle(this.layout.broken_debris_3.x, this.layout.broken_debris_3.y, 3);
    g.fillCircle(this.layout.broken_debris_4.x, this.layout.broken_debris_4.y, 2);

    // Tag the remnant graphics so we can hide it after build (defensive
    // — current flow re-renders the whole scene on revisit, so this is
    // mostly belt-and-suspenders).
    this._brokenRemnants = g;
  }

  /**
   * Wooden monsoon warning sign post.
   * @private
   */
  _renderMonsoonSign(x, y) {
    // The painted monsoon sign carries the post, the board and the warning
    // mark; the UI still writes the word so it stays legible and localisable.
    this.addProp(ART.warning_sign, x, y + 60, { displayHeight: 96, depth: 2 });
    // 10px, not 7: on a phone the world draws at zoom 1, so 7px is
    // 7 CSS px and the warning on the flood sign cannot be read at all
    // (plan 0.5's floor for a label is 10).
    // In the sign band, so the per-frame HUD dodge can move it:
    // at depth 3 it was below the band and sat 47% under the Back
    // button at 844x390 with nothing watching.
    this.add.text(x, y + 9, 'MONSOON', {
      fontSize: '10px', fontFamily: 'sans-serif',
      fontStyle: 'bold', color: '#fef3c7',
    }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);
  }

  /** Faint outline of a far-side trail with a 🔒 icon. @private */
  _renderLockedTrail(width, height) {
    const g = this.add.graphics();
    g.lineStyle(2, 0x6b5b3a, 0.45);
    g.beginPath();
    g.moveTo(this.layout.locked_trail_start.x, this.layout.locked_trail_start.y);
    g.lineTo(this.layout.locked_trail_mid.x, this.layout.locked_trail_mid.y);
    g.lineTo(this.layout.locked_trail_end.x, this.layout.locked_trail_end.y);
    g.strokePath();
    this.addProp(ART.trail_lock, this.layout.locked_trail_lock_icon.x,
      this.layout.locked_trail_lock_icon.y + 12, { maxPx: 34, depth: 3, alpha: 0.85 });
    this.add.text(this.layout.locked_trail_label.x, this.layout.locked_trail_label.y, 'Far Trail', {
      fontSize: '10px', fontFamily: 'sans-serif',
      color: '#4a3520', fontStyle: 'bold',
      stroke: '#fef3c7', strokeThickness: 2,
      // On the sign layer, so it steps out from under the HUD like every
      // other sign (systems/hudDodge.js). At depth 3 nothing moved it:
      // on a phone held sideways, at a whole-number zoom, it sat 45%
      // under the notebook button.
    }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH).setAlpha(0.9);
  }

  // ── Phase routing ──────────────────────────────────────────────────

  /** @private */
  _initPhaseFromState(state) {
    if (state.bridgeBuilt) {
      // Post-build — render the finished bridge, no construction system.
      this._renderFinishedBridgeOnly();
      return;
    }
    const onBuildStep = isOnStep(state, 'bridge_collapse', 'build_bridge');
    if (onBuildStep) {
      this._mountConstruction();
    }
    // else — visit phase, nothing extra to do.
  }

  /**
   * Mount the ConstructionSystem with the mesquite blueprint. Wires
   * onPlace (inventory check) and onAllPlaced (bike load-test animation).
   * Uses autoCompleteAfterAllPlaced=false — this scene calls
   * completeBuild() explicitly after the bike crosses.
   * @private
   */
  _mountConstruction() {
    this._buildPhaseActive = true;
    this._construction = new ConstructionSystem(this, BRIDGE_MESQUITE_BLUEPRINT, {
      layer: this,
      drawGhost: (slot, layer) => this._drawGhostBeam(slot, layer),
      drawPlaced: (slot, layer) => this._drawPlacedBeam(slot, layer),
      onPlace: (slot, scene) => this._onPlaceBeam(slot, scene),
      onAllPlaced: (scene, system) => this._onAllPlaced(scene, system),
      autoCompleteAfterAllPlaced: false,
    });
    this._construction.mount();
    this._frameBridgeForBuild();

    // Hint banner so the player knows what to do.
    this.time.delayedCall(400, () => {
      const audioMgr = this.registry.get('audioManager');
      // 'ui_open' was never a key; the panel sound is 'ui_panel_open'.
      audioMgr?.playSfx?.('ui_panel_open');
      this.registry.set('mcpAlert', {
        id: 'dry_wash_build_intro',
        message: 'Click each ghost beam to place a mesquite plank across the wash.',
        severity: 'info',
      });
    });
  }

  /**
   * Render only the placed beams (post-build phase). Uses the same
   * drawPlaced primitive the construction system uses, so visual
   * consistency holds.
   * @private
   */
  _renderFinishedBridgeOnly() {
    for (const slot of BRIDGE_MESQUITE_BLUEPRINT.slots) {
      this._drawPlacedBeam(slot, this);
    }
  }

  // ── Render hooks (passed to ConstructionSystem) ───────────────────

  /**
   * Ghost-beam — a translucent dashed rectangle marking where a beam goes.
   * The returned object becomes the click target.
   * @private
   */
  _drawGhostBeam(slot, layer) {
    const w = slot.w || 130;
    const h = slot.h || 18;
    // The ghost is the plank itself at a third alpha: "a plank goes
    // here", drawn in the thing it is asking for. It was a transparent
    // rectangle with Graphics hatching over it (review MUST 13).
    if (hasArt(this, ART.bridge_plank)) {
      const ghost = layer.add.image(slot.x, slot.y, ART.bridge_plank)
        .setDisplaySize(w, h + 6)
        .setAlpha(0.33)
        .setDepth(5);
      const frame = layer.add.rectangle(slot.x, slot.y, w, h + 6)
        .setStrokeStyle(2, 0xfbbf24, 0.9)
        .setDepth(5);
      ghost.once('destroy', () => {
        try { frame.destroy(); } catch { /* swallow */ }
      });
      return ghost;
    }
    // Use a Rectangle as the click target — it has a built-in hit area.
    const ghost = layer.add.rectangle(slot.x, slot.y, w, h, 0xffffff, 0)
      .setStrokeStyle(2, 0xfacc15, 0.85)
      .setDepth(3);
    // Decorative hatch overlay
    const hatch = layer.add.graphics();
    hatch.lineStyle(1, 0xfacc15, 0.45);
    for (let i = -w / 2 + 6; i < w / 2; i += 10) {
      hatch.lineBetween(slot.x + i, slot.y - h / 2 + 1, slot.x + i + 6, slot.y + h / 2 - 1);
    }
    hatch.setDepth(3);
    // Tag hatch on the ghost so it's destroyed alongside it.
    ghost.once('destroy', () => { try { hatch.destroy(); } catch { /* swallow */ } });

    // Pulsing "place me" glow
    const glow = layer.add.text(slot.x, slot.y - 22, '+', {
      fontSize: '20px', fontFamily: 'sans-serif',
      color: '#facc15', fontStyle: 'bold',
      stroke: '#7c2d12', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(4);
    this.tweens.add({
      targets: glow, alpha: 0.4, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
    ghost.once('destroy', () => { try { glow.destroy(); } catch { /* swallow */ } });

    return ghost;
  }

  /**
   * Placed beam — a solid mesquite plank.
   * @private
   */
  _drawPlacedBeam(slot, layer) {
    const w = slot.w || 130;
    const h = slot.h || 18;
    // A painted mesquite plank (review MUST 13). It was a rectangle
    // with two Graphics lines scratched across it for grain.
    if (hasArt(this, ART.bridge_plank)) {
      const plank = layer.add.image(slot.x, slot.y, ART.bridge_plank)
        .setDisplaySize(w, h + 6)
        .setDepth(6);
      // The load test bends the deck, so each plank has to know where
      // it rests.
      plank.setData('homeY', slot.y);
      if (!this._placedBeamSprites) this._placedBeamSprites = [];
      this._placedBeamSprites.push(plank);
      return plank;
    }
    const beam = layer.add.rectangle(slot.x, slot.y, w, h, 0x8b5a2b)
      .setStrokeStyle(2, 0x4a2e16)
      .setDepth(3);
    // Wood-grain stripes
    const grain = layer.add.graphics();
    grain.lineStyle(1, 0x6b3f1a, 0.7);
    grain.lineBetween(slot.x - w / 2 + 4, slot.y - 3, slot.x + w / 2 - 4, slot.y - 3);
    grain.lineBetween(slot.x - w / 2 + 4, slot.y + 3, slot.x + w / 2 - 4, slot.y + 3);
    grain.setDepth(4);
    beam.once('destroy', () => { try { grain.destroy(); } catch { /* swallow */ } });
    return beam;
  }

  // ── Bridge Quest sounds ───────────────────────────────────────────

  /**
   * Play one Bridge Quest sound through the scene's audio manager.
   * Best-effort, like every other sound call here: muted, locked or
   * headless audio (no manager, no AudioContext) simply plays nothing.
   * @private
   */
  _playBridgeSfx(scene, key) {
    try {
      const audioMgr = (scene || this).registry?.get('audioManager');
      audioMgr?.playSfx?.(key);
    } catch { /* swallow */ }
  }

  /** Cancel the creak / roll cues still queued for the test ride. @private */
  _clearBridgeRideCues() {
    for (const cue of this._bridgeRideCues || []) {
      try { cue.remove(false); } catch { /* swallow */ }
    }
    this._bridgeRideCues = [];
  }

  // ── ConstructionSystem callbacks ──────────────────────────────────

  /**
   * onPlace — gate placement on having at least one mesquite_wood_sample.
   * Per spec we don't actually consume; placing 4 beams from 1 sample is
   * acceptable gameplay simplification.
   * @private
   */
  _onPlaceBeam(_slot, scene) {
    const state = scene.registry.get('gameState') || {};
    const inv = state.inventory || [];
    if (!inv.includes('mesquite_wood_sample')) {
      scene.registry.set('mcpAlert', {
        id: 'dry_wash_no_mesquite',
        message: 'You need a mesquite wood sample to place a beam. Forage one first.',
        severity: 'warning',
      });
      const audioMgr = scene.registry.get('audioManager');
      audioMgr?.playSfx?.('ui_error');
      return false;
    }
    // The plank lands: a hollow wooden thud as it seats on the beams.
    this._playBridgeSfx(scene, 'bridge_plank_thud');
    // Once the plank is recorded, look at the next empty slot.
    scene.time.delayedCall(250, () => this._aimBridgeCamera());
    return true;
  }

  /**
   * onAllPlaced — runs the bike load-test animation, then explicitly
   * resolves so the host can call completeBuild(). Returns a Promise
   * the system awaits.
   * @private
   */
  _onAllPlaced(scene, system) {
    return new Promise((resolve) => {
      const audioMgr = scene.registry.get('audioManager');

      const blueprint = BRIDGE_MESQUITE_BLUEPRINT;
      const slots = blueprint.slots;
      const left = Math.min(...slots.map((slot) => slot.x - slot.w / 2));
      const right = Math.max(...slots.map((slot) => slot.x + slot.w / 2));
      const bridgeY = slots.reduce((sum, slot) => sum + slot.y, 0) / slots.length;
      const deckH = slots[0].h || 18;

      // What the bridge actually does under 100 kg, from what it is
      // made of (review MUST 18). This used to be an animation with
      // no outcome: the bike rolled across whatever the deck was.
      const result = runLoadTest({ materialId: blueprint.material });
      this._lastLoadTest = result;
      audioMgr?.playSfx?.(result.held ? 'ui_success' : 'ui_error');

      // Seated on the deck, not hovering over it. The rig sat at
      // bridgeY - 42 with the bike drawn at +20 from a (0.5, 1)
      // origin, which left its wheels 13px above a deck top at
      // bridgeY - deckH/2.
      const deckTop = bridgeY - deckH / 2;
      const bike = this._createLoadedBikeTestRig(
        scene, left - 56, deckTop - BIKE_BASE_OFFSET,
      );

      const dip = sagPixels(result);
      const planks = this._placedBeamSprites || [];

      // One Zuzu on screen at a time. The test rider IS Zuzu, so the
      // player standing at the bank while a second Zuzu rides past
      // reads as a bug to a child (owner report, 2026-11-28). He goes
      // away for the ride and comes back at whichever end the test
      // leaves him at.
      this._hidePlayerForRide();
      // The scene times its own ride. The first version of the e2e
      // set these itself, which made the measurement a statement
      // about the test rather than about the game.
      this._rideStartedAt = (typeof performance !== 'undefined'
        && performance.now) ? performance.now() : 0;
      this._rideEndedAt = null;
      this._bridgeRideActive = true;

      // Sound of the test ride. The bike rolls onto the deck and the
      // timber flexes (creak), then the wheels clatter over the planks
      // while it crosses. The ride is eased and lasts RIDE_MS (7 s), so
      // the 1.85 s roll is played a few times along the way. A bridge
      // that will not hold creaks sooner and harder. Every cue is
      // cancelled when the ride ends or the deck gives way.
      this._clearBridgeRideCues();
      this._bridgeRideCues = [];
      const cue = (ms, key) => {
        this._bridgeRideCues.push(scene.time.delayedCall(ms, () => this._playBridgeSfx(scene, key)));
      };
      this._playBridgeSfx(scene, 'bridge_bike_roll');
      cue(result.held ? 450 : 250, 'bridge_wood_creak');
      const rideEnd = result.held ? RIDE_MS : RIDE_MS * 0.45;
      for (let at = 1750; at + 1850 <= rideEnd + 100; at += 1750) cue(at, 'bridge_bike_roll');
      if (!result.held) cue(Math.max(0, rideEnd - 900), 'bridge_wood_creak');

      scene.tweens.add({
        targets: bike,
        // Three times as long, and eased, because a child has to be
        // able to WATCH this: it is the moment the chapter pays off
        // and it went by in 2.5 seconds at a constant speed.
        x: right + 56,
        duration: RIDE_MS,
        ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          // The deck bends under the wheel: each plank dips by how
          // close the load is to it, so the sag travels with the bike.
          const bx = bike.x;
          for (const plank of planks) {
            if (!plank.scene) continue;
            const home = plank.getData('homeY');
            if (home == null) continue;
            const span = (plank.displayWidth || 130) * 1.1;
            const near = Math.max(0, 1 - Math.abs(plank.x - bx) / span);
            plank.y = home + dip * near;
          }
          if (!result.held && tween.progress > 0.45) {
            // It did not hold. Stop in the middle and drop.
            tween.stop();
            this._failLoadTest(scene, bike, planks, result, resolve);
          }
        },
        onComplete: () => {
          this._clearBridgeRideCues();
          // It held, with Zuzu across: a warm celebratory chime.
          if (result.held) this._playBridgeSfx(scene, 'bridge_hold_chime');
          for (const plank of planks) {
            const home = plank.getData('homeY');
            if (plank.scene && home != null) plank.y = home;
          }
          this._showLoadTestResult(scene, bridgeY, result);
          // The rider goes BEFORE the player comes back. Restoring
          // first and destroying the bike 1.2s later put two Zuzus on
          // screen for those 1.2 seconds — the thing the hide was for
          // (review of fd194ce, item 2).
          try { bike.destroy(); } catch { /* swallow */ }
          this._rideEndedAt = (typeof performance !== 'undefined'
            && performance.now) ? performance.now() : 0;
          this._bridgeRideActive = false;
          // It held: he is on the far bank now.
          this._restorePlayerAfterRide(right + 40, deckTop);
          scene.time.delayedCall(1200, () => {
            this._releaseBridgeCamera();
            // Explicitly call completeBuild — autoCompleteAfterAllPlaced is false.
            try { system.completeBuild(); } catch (e) {
              // eslint-disable-next-line no-console
              console.warn('[DryWashScene] completeBuild threw', e);
            }
            resolve();
          });
        },
      });
    });
  }

  /**
   * Keep the work on screen while the bridge is being built.
   *
   * The four slots span 520 world units. Where the whole span fits the
   * screen at the room's own zoom (every landscape size), the camera
   * centres on the bridge. Where it does not (a portrait phone shows
   * about 390), the camera stays at the room's zoom and looks at the
   * NEXT EMPTY SLOT, moving on each time a plank goes down.
   *
   * Two things this replaces, both found at 390x844 on 2026-11-29:
   *   - it used to zoom OUT to fit the span (0.65 on that phone). That
   *     shrank a 44 px plank to a 12 px sliver, opened dark bands above
   *     and below the room and a strip of sky under the horizon, and
   *     broke the rule that a walking room never drops below zoom 1;
   *   - and the pan never happened at all: the base scene re-frames the
   *     camera on Zuzu every update while it is in 'follow' mode, so the
   *     view snapped back to him and the fourth slot stayed off the
   *     right-hand edge (the carried drywash-bridge failure: 3 of 4
   *     beams by touch). The camera is HELD for the build, which stops
   *     that re-framing, and handed back afterwards.
   *
   * @private
   */
  _frameBridgeForBuild() {
    const cam = this.cameras?.main;
    const slots = BRIDGE_MESQUITE_BLUEPRINT.slots;
    if (!cam || !slots?.length) return;

    if (!this._cameraBeforeBuild) {
      this._cameraBeforeBuild = { mode: this._cameraMode };
    }
    // Any value but 'follow' stops LocalSceneBase.update re-framing.
    this._cameraMode = 'held';
    cam.stopFollow();
    this._aimBridgeCamera();
  }

  /**
   * Point the held camera at the bridge, or at the next empty slot when
   * the bridge is wider than the screen. Called when the build opens,
   * after each plank, and after a resize.
   * @private
   */
  _aimBridgeCamera({ instant = false } = {}) {
    const cam = this.cameras?.main;
    if (!cam || !this._cameraBeforeBuild) return;
    const target = bridgeCameraTarget({
      slots: BRIDGE_MESQUITE_BLUEPRINT.slots,
      placedIds: (this.registry.get('gameState') || {}).bridgeBuiltSlots || [],
      viewWidth: cam.width / cam.zoom,
      worldWidth: this.getWorldSize().width,
    });
    // Sideways only: the room's own framing already chose the height.
    const y = cam.midPoint.y;
    if (instant) cam.centerOn(target.x, y);
    else cam.pan(target.x, y, 350, 'Sine.easeInOut', true);
  }

  /** A resize re-fits the room; the build takes the camera back. */
  _fitLocalCamera() {
    super._fitLocalCamera();
    if (this._cameraBeforeBuild) {
      this._cameraMode = 'held';
      this._aimBridgeCamera({ instant: true });
    }
  }

  /**
   * Give the camera back to the player once the build is over.
   * @private
   */
  _releaseBridgeCamera() {
    const cam = this.cameras?.main;
    const before = this._cameraBeforeBuild;
    if (!cam || !before) return;
    this._cameraBeforeBuild = null;
    cam.panEffect?.reset?.();
    // The base scene's own fit puts back the zoom, the mode and the
    // framing on Zuzu, exactly as on entering the room.
    super._fitLocalCamera();
  }

  /**
   * The deck did not hold: it drops, the bike goes with it, and Mr
   * Chen says what the numbers were. The build does NOT complete —
   * a bridge that failed its load test is not a bridge.
   * @private
   */
  _failLoadTest(scene, bike, planks, result, resolve) {
    this._clearBridgeRideCues();
    // Safe and silly, never scary: planks clatter, a soft slide-whistle
    // "womp" and a light splash as the deck and bike drop.
    this._playBridgeSfx(scene, 'bridge_comic_collapse');
    scene.tweens.add({
      targets: [bike, ...planks],
      y: '+=46',
      angle: 6,
      duration: 650,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this._showLoadTestResult(scene, bike.y, result);
        scene.registry.set('dialogEvent', {
          speaker: 'Mr. Chen',
          text: `${describeLoadTest(result)}\n\nBack to the lab — the `
            + 'numbers were there before we built it.',
          choices: null,
          step: null,
        });
        // The rider goes first here too.
        try { bike.destroy(); } catch { /* swallow */ }
        this._rideEndedAt = (typeof performance !== 'undefined'
          && performance.now) ? performance.now() : 0;
        this._bridgeRideActive = false;
        // It did not hold, so he never crossed: he is back where he
        // started, not on the far bank.
        this._restorePlayerAfterRide();
        scene.time.delayedCall(900, () => {
          this._releaseBridgeCamera();
          resolve();
        });
      },
    });
  }

  /**
   * The reading, where the child is already looking.
   * @private
   */
  _showLoadTestResult(scene, y, result) {
    const cam = scene.cameras.main;
    const text = scene.add.text(cam.worldView.centerX, y - 64,
      describeLoadTest(result), {
        fontSize: '13px',
        fontFamily: 'sans-serif',
        fontStyle: 'bold',
        color: result.held ? '#14532d' : '#7f1d1d',
        backgroundColor: '#fef3c7',
        padding: { x: 8, y: 5 },
        align: 'center',
        wordWrap: { width: Math.min(360, cam.worldView.width - 32) },
      }).setOrigin(0.5).setDepth(CALLOUT_TEXT_DEPTH);
    this._loadTestReadout = text;
    scene.time.delayedCall(5200, () => {
      try { text.destroy(); } catch { /* swallow */ }
    });
  }

  // ── NPC interaction ───────────────────────────────────────────────

  /**
   * Take the player off the screen for the test ride.
   *
   * The rider is Zuzu. Two of him is the kind of thing a child notices
   * immediately and an adult stops seeing. `setHidden` already takes
   * the sprite, the name tag and the shadow together, and stops him
   * answering the keyboard while he is away.
   */
  _hidePlayerForRide() {
    if (!this.player || this._playerHiddenForRide) return;
    this._playerHiddenForRide = {
      x: this.player.sprite?.x ?? 0,
      y: this.player.sprite?.y ?? 0,
    };
    this.player.setHidden(true);
  }

  /**
   * Put him back, at the end of the bridge the test left him at.
   *
   * @param {number} x
   * @param {number} y
   */
  _restorePlayerAfterRide(x, y) {
    if (!this.player || !this._playerHiddenForRide) return;
    const home = this._playerHiddenForRide;
    this._playerHiddenForRide = null;
    const toX = Number.isFinite(x) ? x : home.x;
    const toY = Number.isFinite(y) ? y : home.y;
    this.player.sprite?.setPosition(toX, toY);
    this.player.container?.setPosition(toX, toY);
    this.player.setHidden(false);
  }

  _createLoadedBikeTestRig(scene, x, y) {
    const rig = scene.add.container(x, y).setDepth(8);

    // Zuzu on his bike, from the one frame in the atlas that draws
    // exactly that — `zuzu_bike_idle` (plan 2.6 row e / 3.1).
    //
    // It has been in the repo since the atlas landed and nothing ever
    // showed it. What rolled across the finished bridge instead was a
    // bicycle made of eleven Graphics lines with `zuzu_idle_down`
    // squashed from 96x112 into a 26x30 box on top of it — a standing
    // boy, flattened, hovering over a wire-frame bike, at the moment
    // the chapter pays off.
    const riding = scene.textures.exists('zuzu_atlas')
      && scene.textures.get('zuzu_atlas').has('zuzu_bike_idle');
    let bike;
    if (riding) {
      bike = scene.add.image(0, 20, 'zuzu_atlas', 'zuzu_bike_idle')
        .setOrigin(0.5, 1);
    } else {
      // Dev fallback: the old wire bike, so a missing atlas still shows
      // something rolling.
      bike = scene.add.graphics();
      bike.lineStyle(5, 0x2563eb, 1);
      bike.strokeCircle(-24, 16, 15);
      bike.strokeCircle(24, 16, 15);
      bike.lineStyle(4, 0x0f172a, 1);
      bike.lineBetween(-24, 16, -6, -6);
      bike.lineBetween(-6, -6, 10, 16);
      bike.lineBetween(10, 16, -24, 16);
      bike.lineBetween(10, 16, 24, 16);
      bike.lineBetween(-6, -6, 24, 16);
      bike.lineBetween(24, 16, 30, -6);
      bike.lineBetween(22, -8, 34, -12);
      bike.lineBetween(-6, -6, -12, -16);
    }

    // The 100 kg load, strapped on: two painted panniers either side.
    // They were four rounded rectangles (review MUST 18).
    const load = [];
    if (hasArt(scene, ART.bike_pannier)) {
      const rear = scene.add.image(-34, -6, ART.bike_pannier)
        .setDisplaySize(22, 22);
      const front = scene.add.image(34, -12, ART.bike_pannier)
        .setDisplaySize(22, 22)
        .setFlipX(true);
      load.push(rear, front);
    } else {
      const g = scene.add.graphics();
      g.fillStyle(0xf59e0b, 1);
      g.fillRoundedRect(-44, -14, 18, 16, 3);
      g.fillRoundedRect(26, -20, 18, 18, 3);
      g.lineStyle(2, 0x78350f, 1);
      g.strokeRoundedRect(-44, -14, 18, 16, 3);
      g.strokeRoundedRect(26, -20, 18, 18, 3);
      load.push(g);
    }

    const label = scene.add.text(0, 42, '100 kg load test', {
      fontSize: '13px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#14532d',
      stroke: '#fef3c7',
      strokeThickness: 3,
    }).setOrigin(0.5);

    rig.add([bike, ...load, label]);
    return rig;
  }

  /** @private */
  _onMrChenInteract() {
    const state = this.registry.get('gameState') || {};
    const step = getCurrentStep(state);

    if (state.activeQuest?.id === 'the_living_fluid') {
      if (step?.id === 'find_basin') {
        this.registry.set('dialogEvent', {
          speaker: 'Mr. Chen',
          text:
            "The Living Basin is the shimmering purple-brown patch in the middle of this wash. " +
            "The bridge and the basin share the same arroyo, but this experiment is about the mud, not the planks.",
          choices: null,
          step,
        });
        return;
      }

      if (step?.id === 'cross_basin') {
        this.registry.set('dialogEvent', {
          speaker: 'Mr. Chen',
          text:
            "Now cross the shimmering mud without stopping. Slow pressure lets it flow, " +
            "but quick motion makes the particles jam together and act solid.",
          choices: null,
          step,
        });
        return;
      }

      this.registry.set('dialogEvent', {
        speaker: 'Mr. Chen',
        text:
          "This wash has two lessons in it now: the mesquite bridge teaches structures, " +
          "and the Living Basin teaches non-Newtonian fluids.",
        choices: null,
        step: step || null,
      });
      return;
    }

    if (state.bridgeBuilt) {
      this.registry.set('dialogEvent', {
        speaker: 'Mr. Chen',
        text:
          "Beautiful work, Zuzu. The mesquite holds up just like the data said it would. " +
          "Every time you cross this wash now, that's engineering you can stand on.",
        choices: null, step: null,
      });
      return;
    }
    const onBuildStep = isOnStep(state, 'bridge_collapse', 'build_bridge');
    if (onBuildStep) {
      this.registry.set('dialogEvent', {
        speaker: 'Mr. Chen',
        text:
          "Place each mesquite beam across the wash — click the yellow outlines. " +
          "Once they're all down, we'll roll a loaded bike across to test it.",
        choices: null, step: null,
      });
      return;
    }
    // Visit phase
    this.registry.set('dialogEvent', {
      speaker: 'Mr. Chen',
      text:
        "This is the wash that floods every monsoon, Zuzu. The old bridge gave out. " +
        "Before we rebuild, we have to pick the RIGHT material — collect samples, " +
        "weigh them, test their strength. Come find me back at the lab when you're ready.",
      choices: null, step: null,
    });
  }
}

// ── HMR ──────────────────────────────────────────────────────────
registerSceneHmr(SCENE_KEY, import.meta.hot, DryWashScene);
