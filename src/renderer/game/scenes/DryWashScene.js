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
import {
  BRIDGE_BUILD_PROMPT,
  BRIDGE_DECK_SPEC,
  BRIDGE_MESQUITE_BLUEPRINT,
  getBridgeBlueprint,
} from '../data/blueprints/bridgeBlueprint.js';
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
  buildFailureRetryMessage, describeLoadTest, runLoadTest, sagPixels,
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

/**
 * The height the camera is centred on now. `midPoint` is only refreshed when
 * the camera renders, so just after `centerOn` it still holds the old value:
 * the build camera kept that and looked 44 px past the ground at 1440x900.
 */
function cameraCenterY(cam) {
  return cam.scrollY + cam.height / 2;
}

/**
 * Living Basin ("shimmering oobleck mud") stays hidden during the Bridge Quest
 * so it never overlaps the bridge span; it appears once the Living Fluid side
 * quest is active or completed.
 * @param {object} state
 * @returns {boolean}
 */
export function shouldShowLivingBasin(state) {
  if (!state) return false;
  if (state.activeQuest?.id === 'the_living_fluid') return true;
  if (Array.isArray(state.completedQuests) && state.completedQuests.includes('the_living_fluid')) {
    return true;
  }
  return false;
}

/**
 * Far Trail lock indicator is shown only before the bridge is built.
 * @param {object} state
 * @returns {boolean}
 */
export function shouldShowLockedTrail(state) {
  return !state?.bridgeBuilt;
}

/**
 * Compute the loaded-bike container Y so the tires sit directly on the
 * wooden bridge deck riding surface (and dip with the planks under load).
 */
export function computeBridgeRideRigY({
  rideSurfaceY = BRIDGE_DECK_SPEC.rideSurfaceY,
  wheelContactFromBottom = BRIDGE_DECK_SPEC.bikeWheelContactFromBottom,
  bikeSpriteOffsetY = BIKE_BASE_OFFSET,
  sagOffsetPx = 0,
} = {}) {
  return rideSurfaceY + wheelContactFromBottom - bikeSpriteOffsetY + sagOffsetPx;
}

/**
 * Compute a screen-fixed safe position and wrap width for the load-test
 * readout banner so it never clips on phone (390x844), tablet, or desktop.
 *
 * On a narrow screen the banner hangs by its top edge (originY 0) from the
 * lowest thing above it: the measured HUD stack (quest card, Zuzubucks), a
 * toast, or the material buttons. A fixed height put line 1 under the quest
 * card and line 2 under the buttons (card #201).
 *
 * @param {{camWidth:number, camHeight:number, layout:object,
 *   hudStackBottom?:number|null, toastBottom?:number|null,
 *   pickerBottom?:number|null}} opts  layout is `load_readout` from
 *   dry-wash.layout.json
 * @returns {{x:number, y:number, originY:number, wrapWidth:number}}
 */
export function computeReadoutScreenPos({
  camWidth, camHeight, layout,
  hudStackBottom = null, toastBottom = null, pickerBottom = null,
}) {
  const narrow = camWidth < layout.narrow_below_w;
  const rightPad = narrow ? layout.right_rail + layout.rail_gap : layout.right_pad;
  const safeWidth = Math.max(layout.min_w, camWidth - layout.left_pad - rightPad);
  const wrapWidth = Math.min(layout.max_wrap_w, safeWidth - layout.wrap_inset);
  const x = layout.left_pad + safeWidth / 2;
  if (narrow) {
    const stackBottom = Number.isFinite(hudStackBottom)
      ? hudStackBottom : layout.hud_fallback_bottom;
    const y = Math.max(stackBottom, toastBottom || 0, pickerBottom || 0) + layout.anchor_gap;
    return { x, y, originY: 0, wrapWidth };
  }
  const y = Math.max(layout.wide_min_y,
    Math.min(camHeight * layout.wide_y_ratio, layout.wide_max_y));
  return { x, y, originY: 0.5, wrapWidth };
}


/**
 * Screen-fixed layout for the Mesquite / Steel / Copper selector.
 *
 * On a narrow (portrait phone) viewport the top-left HUD stack — Goals,
 * the quest card and Zuzubucks — reaches well below y=118, so the old
 * fixed row sat underneath the quest card and only Copper could be tapped
 * (QA P2 on PR #33). On narrow screens the row is placed just below the
 * measured bottom of that HUD stack (fallback 172 when the DOM is not
 * measurable), and centred in the strip left of the right HUD rail.
 *
 * @param {{camWidth:number, camHeight:number, hudStackBottom?:number|null, rightRailPx?:number}} opts
 * @returns {{narrow:boolean, y:number, pillW:number, pillH:number, gap:number,
 *            centers:number[], left:number, right:number}}
 */
export function computeMaterialPickerLayout({
  camWidth, camHeight, hudStackBottom = null, rightRailPx = 64,
} = {}) {
  const narrow = camWidth < 640;
  const pillW = camWidth < 460 ? 78 : 92;
  const pillH = 28;
  const gap = camWidth < 460 ? 6 : 8;
  const totalW = 3 * pillW + 2 * gap;
  const leftPad = 12;
  const rightLimit = narrow ? camWidth - rightRailPx - 8 : camWidth - 12;
  let left = (leftPad + rightLimit) / 2 - totalW / 2;
  left = Math.max(leftPad, Math.min(left, rightLimit - totalW));

  let y;
  if (narrow) {
    const stackBottom = Number.isFinite(hudStackBottom) ? hudStackBottom : 172;
    y = stackBottom + 10 + pillH / 2;
    // Never drift down into the plank outlines / bridge crossing band.
    y = Math.min(y, Math.max(stackBottom + pillH / 2 + 4, camHeight * 0.34));
  } else {
    y = 88;
  }
  const centers = [0, 1, 2].map((i) => left + pillW / 2 + i * (pillW + gap));
  return { narrow, y, pillW, pillH, gap, centers, left, right: left + totalW };
}

/**
 * Where the camera should look while the completion dialog is showing.
 *
 * On a narrow phone the view is ~390 world units wide. Following Zuzu to
 * the far bank (x ~= 715) pushed the finished bridge (x 155..675) ~80%
 * off the left edge (QA P2 on PR #33). On narrow screens, frame the
 * finished bridge span instead; wider screens already show the whole room.
 *
 * @param {{camWidth:number, viewWidth:number, worldWidth:number, bridgeMidX?:number}} opts
 * @returns {{hold:boolean, x:number|null}}
 */
export function computeCompletionCameraFrame({
  camWidth, viewWidth, worldWidth,
  bridgeMidX = (BRIDGE_DECK_SPEC.spanX0 + BRIDGE_DECK_SPEC.spanX1) / 2,
} = {}) {
  if (!(camWidth < 640) || !(viewWidth < worldWidth)) return { hold: false, x: null };
  const half = viewWidth / 2;
  const x = Math.min(Math.max(bridgeMidX, half), worldWidth - half);
  return { hold: true, x };
}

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

    this._livingBasinRendered = false;
    this._lockedTrailObjects = [];
    this._materialPickerObjects = [];
    if (shouldShowLivingBasin(state)) {
      this._renderLivingBasin();
    }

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

    // ── Far-side locked trail indicator (cleared once bridge is built) ──
    if (shouldShowLockedTrail(state)) {
      this._renderLockedTrail(width, height);
    }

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

    this.events.once('shutdown', () => {
      this._bridgeRideActive = false;
      this.registry?.set?.('bridgePayoffActive', false);
      this._destroyMaterialPicker();
    });
  }

  /**
   * While the bridge is being built and load-tested, companions wait on the
   * near ground, clear of the plank outlines, the rider and the load label
   * (card #202). No Talk chip while the test ride runs.
   */
  getCompanionHold() {
    if (!this._buildPhaseActive) return null;
    if (this.registry.get('gameState')?.bridgeBuilt) return null;
    const { x, y } = this.layout.companion_wait;
    return { x, y, quiet: Boolean(this._bridgeRideActive) };
  }

  onUpdate(delta) {
    if (this._livingBasinRendered) {
      this._updateLivingBasinQuest(delta);
    }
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
    this._livingBasinRendered = true;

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
    if (hasArt(this, ART.bridge_broken_remnants)) {
      this._brokenRemnants = this.add.image(415, 400, ART.bridge_broken_remnants)
        .setOrigin(0.5, 0.5)
        .setDepth(4);
      return;
    }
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
    const lockProp = this.addProp(ART.trail_lock, this.layout.locked_trail_lock_icon.x,
      this.layout.locked_trail_lock_icon.y + 12, { maxPx: 34, depth: 3, alpha: 0.85 });
    const label = this.add.text(this.layout.locked_trail_label.x, this.layout.locked_trail_label.y, 'Far Trail', {
      fontSize: '10px', fontFamily: 'sans-serif',
      color: '#4a3520', fontStyle: 'bold',
      stroke: '#fef3c7', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH).setAlpha(0.9);
    this._lockedTrailObjects = [g, lockProp, label].filter(Boolean);
  }

  /** Remove the Far Trail lock visuals once the bridge is built. @private */
  _clearLockedTrail() {
    for (const obj of this._lockedTrailObjects || []) {
      try { obj.destroy(); } catch { /* swallow */ }
    }
    this._lockedTrailObjects = [];
  }

  /** Remove broken-bridge debris once the new bridge is built. @private */
  _clearBrokenRemnants() {
    if (this._brokenRemnants) {
      try { this._brokenRemnants.destroy(); } catch { /* swallow */ }
      this._brokenRemnants = null;
    }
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
  _mountConstruction(materialId) {
    this._buildPhaseActive = true;
    // Keep "Extreme heat!" away for the whole build + retry phase, not only
    // the ride (QA P2 NICE 2 on PR #33). Cleared when the bridge completes
    // or the scene shuts down.
    this.registry.set('bridgePayoffActive', true);
    const state = this.registry.get('gameState') || {};
    const chosen = materialId || state.bridgeMaterialChoice || 'mesquite_wood';
    this._activeBlueprint = getBridgeBlueprint(chosen);
    this._placedBeamSprites = [];

    this._construction = new ConstructionSystem(this, this._activeBlueprint, {
      layer: this,
      drawGhost: (slot, layer) => this._drawGhostBeam(slot, layer),
      drawPlaced: (slot, layer) => this._drawPlacedBeam(slot, layer),
      onPlace: (slot, scene) => this._onPlaceBeam(slot, scene),
      onAllPlaced: (scene, system) => this._onAllPlaced(scene, system),
      autoCompleteAfterAllPlaced: false,
    });
    this._construction.mount();
    this._frameBridgeForBuild();
    this._renderMaterialPicker();

    // Hint banner so the player knows what to do.
    this.time.delayedCall(400, () => {
      if (this._bridgeRideActive) return;
      const audioMgr = this.registry.get('audioManager');
      audioMgr?.playSfx?.('ui_panel_open');
      this.registry.set('mcpAlert', {
        id: 'dry_wash_build_intro',
        message: BRIDGE_BUILD_PROMPT,
        severity: 'info',
      });
    });
  }

  /**
   * Switch the active bridge material (Mesquite, Steel, or Copper) before or
   * during build so players can test steel/copper collapse or build with mesquite.
   * @param {'mesquite_wood'|'structural_steel'|'copper'} materialId
   */
  selectBridgeMaterial(materialId) {
    if (this._bridgeRideActive) return;
    const bp = getBridgeBlueprint(materialId);
    const state = this.registry.get('gameState') || {};
    if (state.bridgeBuilt) return;

    const updated = {
      ...state,
      bridgeMaterialChoice: bp.material,
      bridgeBuiltSlots: [],
    };
    this.registry.set('gameState', updated);
    saveGame(updated);

    if (this._construction) {
      this._construction.unmount();
      this._construction = null;
    }
    this._placedBeamSprites = [];
    this._destroyMaterialPicker();
    if (this._loadTestReadout) {
      try { this._loadTestReadout.destroy(); } catch { /* swallow */ }
      this._loadTestReadout = null;
    }
    this._mountConstruction(bp.material);
  }

  /**
   * Compact screen-fixed material selector pill bar shown during build phase
   * so players can pick Mesquite, Steel, or Copper and test the load.
   * @private
   */
  _renderMaterialPicker() {
    this._destroyMaterialPicker();
    const cam = this.cameras?.main;
    if (!cam) return;

    const activeId = this._activeBlueprint?.material || 'mesquite_wood';
    const options = [
      { id: 'mesquite_wood', label: 'Mesquite', fill: 0x92400e },
      { id: 'structural_steel', label: 'Steel', fill: 0x475569 },
      { id: 'copper', label: 'Copper', fill: 0xb45309 },
    ];
    const layout = computeMaterialPickerLayout({
      camWidth: cam.width,
      camHeight: cam.height,
      hudStackBottom: this._measureHudStackBottom(),
    });
    const { pillW, pillH, y } = layout;

    const objs = [];
    options.forEach((opt, idx) => {
      const x = layout.centers[idx];
      const selected = opt.id === activeId;
      const bg = this.add.rectangle(x, y, pillW, pillH, selected ? opt.fill : 0x1e293b, selected ? 0.96 : 0.78)
        .setStrokeStyle(selected ? 2.5 : 1.5, selected ? 0xfde047 : 0x94a3b8, 1)
        .setScrollFactor(0)
        .setDepth(CALLOUT_TEXT_DEPTH + 2)
        .setInteractive({ useHandCursor: true })
        .setName(`bridge_material_${opt.id}`);
      const txt = this.add.text(x, y, opt.label, {
        fontSize: cam.width < 460 ? '11px' : '12px',
        fontFamily: 'sans-serif',
        fontStyle: 'bold',
        color: selected ? '#fef9c3' : '#e2e8f0',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(CALLOUT_TEXT_DEPTH + 3);

      bg.on('pointerdown', () => {
        if (opt.id !== this._activeBlueprint?.material) {
          this.selectBridgeMaterial(opt.id);
        }
      });
      objs.push(bg, txt);
    });
    this._materialPickerObjects = objs;
  }

  /**
   * Bottom (in camera/CSS px) of the top-left HUD stack (Goals, quest card,
   * Zuzubucks), or null when it cannot be measured.
   * @private
   */
  _measureHudStackBottom() {
    return this._measureDomBottom('[data-hud-fades-at-prop]');
  }

  /**
   * Bottom (in camera/CSS px) of a DOM overlay, or null when it is absent or
   * cannot be measured.
   * @private
   */
  _measureDomBottom(selector) {
    try {
      if (typeof document === 'undefined') return null;
      const canvas = this.game?.canvas;
      const stack = document.querySelector(selector);
      if (!canvas || !stack) return null;
      const c = canvas.getBoundingClientRect();
      const r = stack.getBoundingClientRect();
      if (!c.height || !r.height) return null;
      const cam = this.cameras?.main;
      const scale = cam ? cam.height / c.height : 1;
      return (r.bottom - c.top) * scale;
    } catch {
      return null;
    }
  }

  _setMaterialPickerVisible(visible) {
    for (const obj of this._materialPickerObjects || []) {
      try { obj.setVisible(visible); } catch { /* swallow */ }
    }
  }

  _destroyMaterialPicker() {
    for (const obj of this._materialPickerObjects || []) {
      try { obj.destroy(); } catch { /* swallow */ }
    }
    this._materialPickerObjects = [];
  }

  /**
   * Render only the placed beams (post-build phase).
   * @private
   */
  _renderFinishedBridgeOnly() {
    this._activeBlueprint = BRIDGE_MESQUITE_BLUEPRINT;
    for (const slot of BRIDGE_MESQUITE_BLUEPRINT.slots) {
      this._drawPlacedBeam(slot, this);
    }
  }

  // ── Render hooks (passed to ConstructionSystem) ───────────────────

  /**
   * Ghost-beam — high-contrast glowing outline with a pulsing "+" tap badge
   * so every empty plank slot reads clearly on desktop, tablet, and phone.
   * @private
   */
  _drawGhostBeam(slot, layer) {
    const w = slot.w || BRIDGE_DECK_SPEC.slotWidth;
    const h = BRIDGE_DECK_SPEC.plankDisplayHeight;
    const bp = this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT;

    // Dark outer backing + bright gold outline + soft fill for unmistakable
    // contrast against both brown wash dirt and bright desert sand.
    const backing = layer.add.rectangle(slot.x, slot.y, w + 4, h + 4, 0x451a03, 0.28)
      .setStrokeStyle(3, 0x451a03, 0.85)
      .setDepth(4.5);
    const frame = layer.add.rectangle(slot.x, slot.y, w, h, 0xfef08a, 0.24)
      .setStrokeStyle(3, 0xfde047, 1)
      .setDepth(5.2);

    const badgeBg = layer.add.circle(slot.x, slot.y, 11, 0x451a03, 0.92)
      .setStrokeStyle(2, 0xfde047, 1)
      .setDepth(5.4);
    const badgePlus = layer.add.text(slot.x, slot.y - 1, '+', {
      fontSize: '15px',
      fontFamily: 'sans-serif',
      color: '#fef08a',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(5.5);

    this.tweens.add({
      targets: [frame, badgeBg, badgePlus],
      alpha: { from: 1, to: 0.58 },
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const cleanup = () => {
      for (const extra of [backing, frame, badgeBg, badgePlus]) {
        try { extra.destroy(); } catch { /* swallow */ }
      }
    };

    if (hasArt(this, ART.bridge_plank)) {
      const ghost = layer.add.image(slot.x, slot.y, ART.bridge_plank)
        .setDisplaySize(w, h)
        .setAlpha(0.42)
        .setDepth(5);
      if (bp.tint) ghost.setTint(bp.tint);
      ghost.once('destroy', cleanup);
      return ghost;
    }

    const ghost = layer.add.rectangle(slot.x, slot.y, w, h, 0xfef08a, 0.12)
      .setDepth(5);
    ghost.once('destroy', cleanup);
    return ghost;
  }

  /**
   * Placed beam — solid plank tinted to match the active material
   * (Mesquite wood, Steel, or Copper).
   * @private
   */
  _drawPlacedBeam(slot, layer) {
    const w = slot.w || BRIDGE_DECK_SPEC.slotWidth;
    const h = BRIDGE_DECK_SPEC.plankDisplayHeight;
    const bp = this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT;

    if (hasArt(this, ART.bridge_plank)) {
      const plank = layer.add.image(slot.x, slot.y, ART.bridge_plank)
        .setDisplaySize(w, h)
        .setDepth(6);
      if (bp.tint) plank.setTint(bp.tint);
      plank.setData('homeY', slot.y);
      if (!this._placedBeamSprites) this._placedBeamSprites = [];
      this._placedBeamSprites.push(plank);
      return plank;
    }

    const beam = layer.add.rectangle(slot.x, slot.y, w, slot.h || 18, bp.fallbackFill || 0x8b5a2b)
      .setStrokeStyle(2, bp.fallbackStroke || 0x4a2e16)
      .setDepth(6);
    beam.setData('homeY', slot.y);
    if (!this._placedBeamSprites) this._placedBeamSprites = [];
    this._placedBeamSprites.push(beam);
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
   * onPlace — gate mesquite placement on having mesquite_wood_sample.
   * Steel and copper samples can also be tested once on build_bridge.
   * @private
   */
  _onPlaceBeam(_slot, scene) {
    const state = scene.registry.get('gameState') || {};
    const inv = state.inventory || [];
    const bp = this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT;
    const onBuildStep = Boolean(this._buildPhaseActive);

    if (bp.material === 'mesquite_wood' && !inv.includes('mesquite_wood_sample')) {
      scene.registry.set('mcpAlert', {
        id: 'dry_wash_no_mesquite',
        message: 'You need a mesquite wood sample to place a beam. Forage one first.',
        severity: 'warning',
      });
      const audioMgr = scene.registry.get('audioManager');
      audioMgr?.playSfx?.('ui_error');
      return false;
    }
    if (bp.material !== 'mesquite_wood' && !onBuildStep && bp.requiredItem && !inv.includes(bp.requiredItem)) {
      scene.registry.set('mcpAlert', {
        id: 'dry_wash_no_material',
        message: `You need a ${bp.materialLabel.toLowerCase()} sample to test this plank.`,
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
   * onAllPlaced — runs the bike load-test animation ON the bridge deck,
   * suppressing heat alerts, tracking the bike on narrow phone viewports,
   * and branching to either a safe collapse + retry (steel/copper) or
   * completion + trail unlock (mesquite).
   * @private
   */
  _onAllPlaced(scene, system) {
    return new Promise((resolve) => {
      const audioMgr = scene.registry.get('audioManager');
      const blueprint = this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT;
      const slots = blueprint.slots;
      const left = Math.min(...slots.map((slot) => slot.x - slot.w / 2));
      const right = Math.max(...slots.map((slot) => slot.x + slot.w / 2));

      const result = runLoadTest({ materialId: blueprint.material });
      this._lastLoadTest = result;
      audioMgr?.playSfx?.(result.held ? 'ui_success' : 'ui_error');

      // Suppress ambient heat warnings and clear any active toast so the
      // payoff ride is completely uninterrupted.
      this._bridgeRideActive = true;
      scene.registry.set('bridgePayoffActive', true);
      scene.registry.set('mcpAlert', null);
      this._setMaterialPickerVisible(false);
      if (this._loadTestReadout) {
        try { this._loadTestReadout.destroy(); } catch { /* swallow */ }
        this._loadTestReadout = null;
      }

      // Seat the loaded bike tires directly on the wooden deck surface.
      const rigBaseY = computeBridgeRideRigY({
        rideSurfaceY: BRIDGE_DECK_SPEC.rideSurfaceY,
        wheelContactFromBottom: BRIDGE_DECK_SPEC.bikeWheelContactFromBottom,
        bikeSpriteOffsetY: BIKE_BASE_OFFSET,
        sagOffsetPx: 0,
      });
      const bike = this._createLoadedBikeTestRig(scene, left - 44, rigBaseY);

      const dip = sagPixels(result);
      const planks = this._placedBeamSprites || [];

      this._hidePlayerForRide();
      this._rideStartedAt = (typeof performance !== 'undefined'
        && performance.now) ? performance.now() : 0;
      this._rideEndedAt = null;

      // On narrow viewports (e.g. phone 390x844), track the bike smoothly
      // with a slight right-rail offset so the bike & label never clip.
      const cam = scene.cameras?.main;
      const worldWidth = this.getWorldSize().width;
      const viewWidth = cam ? cam.width / cam.zoom : worldWidth;
      const trackRideCamera = Boolean(cam && viewWidth < (right - left) + 120);
      const rightRailShift = (cam && cam.width < 640) ? 28 / cam.zoom : 0;
      if (trackRideCamera && cam) {
        const half = viewWidth / 2;
        const startCamX = Math.min(Math.max(bike.x + rightRailShift, half), worldWidth - half);
        cam.centerOn(startCamX, cameraCenterY(cam));
      }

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
        x: right + 44,
        duration: RIDE_MS,
        ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          const bx = bike.x;
          let maxNear = 0;
          for (const plank of planks) {
            if (!plank.scene) continue;
            const home = plank.getData('homeY');
            if (home == null) continue;
            const span = (plank.displayWidth || BRIDGE_DECK_SPEC.slotWidth) * 1.1;
            const near = Math.max(0, 1 - Math.abs(plank.x - bx) / span);
            if (near > maxNear) maxNear = near;
            plank.y = home + dip * near;
          }
          // Ride down into the local plank sag so tires stay on the deck.
          bike.y = rigBaseY + dip * maxNear;

          if (trackRideCamera && cam) {
            const half = viewWidth / 2;
            const camX = Math.min(Math.max(bx + rightRailShift, half), worldWidth - half);
            cam.centerOn(camX, cameraCenterY(cam));
          }

          if (!result.held && tween.progress > 0.45) {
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
          this._showLoadTestResult(scene, result);
          try { bike.destroy(); } catch { /* swallow */ }
          this._rideEndedAt = (typeof performance !== 'undefined'
            && performance.now) ? performance.now() : 0;
          this._bridgeRideActive = false;
          this._destroyMaterialPicker();
          this._clearLockedTrail();
          this._clearBrokenRemnants();
          this._restorePlayerAfterRide(right + 40, BRIDGE_DECK_SPEC.rideSurfaceY);
          scene.time.delayedCall(1200, () => {
            // The bridge is built: ambient heat hints may return.
            scene.registry.set('bridgePayoffActive', false);
            if (!this._frameFinishedBridgeForCompletion()) {
              this._releaseBridgeCamera();
            }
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

  _frameBridgeForBuild() {
    const cam = this.cameras?.main;
    const slots = (this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT).slots;
    if (!cam || !slots?.length) return;

    if (!this._cameraBeforeBuild) {
      this._cameraBeforeBuild = { mode: this._cameraMode };
    }
    this._cameraMode = 'held';
    cam.stopFollow();
    this._aimBridgeCamera();
  }

  _aimBridgeCamera({ instant = false } = {}) {
    const cam = this.cameras?.main;
    if (!cam || !this._cameraBeforeBuild) return;
    const target = bridgeCameraTarget({
      slots: (this._activeBlueprint || BRIDGE_MESQUITE_BLUEPRINT).slots,
      placedIds: (this.registry.get('gameState') || {}).bridgeBuiltSlots || [],
      viewWidth: cam.width / cam.zoom,
      worldWidth: this.getWorldSize().width,
    });
    const y = cameraCenterY(cam);
    // The build can be framed before the first fit (from createWorld); that
    // pan still aims at the unfitted height, so a re-fit has to stop it.
    if (instant) cam.panEffect?.reset?.();
    if (instant) cam.centerOn(target.x, y);
    else cam.pan(target.x, y, 350, 'Sine.easeInOut', true);
  }

  _fitLocalCamera() {
    super._fitLocalCamera();
    if (this._completionFrameActive) {
      this._frameFinishedBridgeForCompletion();
    } else if (this._cameraBeforeBuild) {
      this._cameraMode = 'held';
      this._aimBridgeCamera({ instant: true });
    }
    if (this._buildPhaseActive && !this._bridgeRideActive) {
      this._renderMaterialPicker();
    }
  }

  /**
   * On narrow screens, keep the camera held on the finished bridge while the
   * completion dialog is showing, then hand it back to Zuzu once the dialog
   * closes. Returns true when the narrow framing was applied.
   * @private
   */
  _frameFinishedBridgeForCompletion() {
    const cam = this.cameras?.main;
    if (!cam) return false;
    const frame = computeCompletionCameraFrame({
      camWidth: cam.width,
      viewWidth: cam.width / cam.zoom,
      worldWidth: this.getWorldSize().width,
    });
    if (!frame.hold) return false;
    if (!this._cameraBeforeBuild) {
      this._cameraBeforeBuild = { mode: this._cameraMode };
    }
    this._cameraMode = 'held';
    cam.stopFollow();
    cam.panEffect?.reset?.();
    cam.centerOn(frame.x, cameraCenterY(cam));
    this._completionFrameActive = true;
    this._completionDialogSeen = Boolean(this.registry.get('dialogEvent'));
    if (!this._completionDialogWatch) {
      this._completionDialogWatch = (_parent, value) => {
        if (!this._completionFrameActive) return;
        if (value) {
          this._completionDialogSeen = true;
          return;
        }
        if (!this._completionDialogSeen) return;
        this._releaseCompletionFrame();
      };
      this.registry.events.on('changedata-dialogEvent', this._completionDialogWatch);
      this.events.once('shutdown', () => this._stopCompletionDialogWatch());
    }
    return true;
  }

  _releaseCompletionFrame() {
    if (!this._completionFrameActive) return;
    this._completionFrameActive = false;
    this._completionDialogSeen = false;
    this._stopCompletionDialogWatch();
    this._releaseBridgeCamera();
  }

  _stopCompletionDialogWatch() {
    if (!this._completionDialogWatch) return;
    try { this.registry?.events?.off?.('changedata-dialogEvent', this._completionDialogWatch); } catch { /* swallow */ }
    this._completionDialogWatch = null;
  }

  _releaseBridgeCamera() {
    const cam = this.cameras?.main;
    const before = this._cameraBeforeBuild;
    if (!cam || !before) return;
    this._cameraBeforeBuild = null;
    cam.panEffect?.reset?.();
    super._fitLocalCamera();
  }

  /**
   * The deck did not hold (steel or copper): planks sag and tilt safely,
   * Zuzu hops back to the near bank, Mr. Chen gives an encouraging retry
   * prompt, and the blueprint resets cleanly so the player can try another
   * material (like mesquite).
   * @private
   */
  _failLoadTest(scene, bike, planks, result, resolve) {
    this._clearBridgeRideCues();
    // Safe and silly, never scary: planks clatter, a soft slide-whistle
    // "womp" and a light splash as the deck and bike drop.
    this._playBridgeSfx(scene, 'bridge_comic_collapse');
    planks.forEach((plank, idx) => {
      scene.tweens.add({
        targets: plank,
        y: '+=42',
        angle: idx < planks.length / 2 ? 7 : -7,
        duration: 650,
        ease: 'Quad.easeIn',
      });
    });

    scene.tweens.add({
      targets: bike,
      y: '+=40',
      angle: 6,
      duration: 650,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this._showLoadTestResult(scene, result);
        try { bike.destroy(); } catch { /* swallow */ }
        this._rideEndedAt = (typeof performance !== 'undefined'
          && performance.now) ? performance.now() : 0;
        this._bridgeRideActive = false;
        // Retry phase: keep heat hints suppressed (build phase still active).
        scene.registry.set('bridgePayoffActive', Boolean(this._buildPhaseActive));
        this._restorePlayerAfterRide();

        // Reset the failed bridge cleanly so the player can retry immediately.
        this._resetBridgeAfterCollapse();

        scene.registry.set('dialogEvent', {
          speaker: 'Mr. Chen',
          text: buildFailureRetryMessage(result),
          choices: null,
          step: null,
          placement: 'top',
        });

        scene.time.delayedCall(600, () => {
          resolve();
        });
      },
    });
  }

  /**
   * Clear collapsed planks and reset ConstructionSystem back to fresh outlines
   * so the player can pick another material and retry.
   * @private
   */
  _resetBridgeAfterCollapse() {
    const state = this.registry.get('gameState') || {};
    const updated = {
      ...state,
      bridgeBuiltSlots: [],
    };
    this.registry.set('gameState', updated);
    saveGame(updated);

    if (this._construction) {
      this._construction.unmount();
      this._construction = null;
    }
    for (const plank of this._placedBeamSprites || []) {
      try { plank.destroy(); } catch { /* swallow */ }
    }
    this._placedBeamSprites = [];

    // Remount fresh outlines with the material selector visible.
    this._mountConstruction(this._activeBlueprint?.material || 'mesquite_wood');
  }

  /**
   * Screen-fixed load-test readout banner, positioned inside the safe viewport
   * so it never clips on phone (390x844), tablet (1024x768), or desktop (1280x720).
   * @private
   */
  _showLoadTestResult(scene, result) {
    if (this._loadTestReadout) {
      try { this._loadTestReadout.destroy(); } catch { /* swallow */ }
      this._loadTestReadout = null;
    }
    const cam = scene.cameras.main;
    // Measured again while the banner is up: the quest card changes height
    // as the quest advances, and toasts come and go above it.
    const place = () => {
      // A collapse brings the material buttons back under the HUD stack.
      const hudStackBottom = this._measureHudStackBottom();
      const picker = result.held ? null : computeMaterialPickerLayout({
        camWidth: cam.width, camHeight: cam.height, hudStackBottom,
      });
      return computeReadoutScreenPos({
        camWidth: cam.width,
        camHeight: cam.height,
        layout: this.layout.load_readout,
        hudStackBottom,
        toastBottom: this._measureDomBottom('.game-toast-stack'),
        pickerBottom: picker ? picker.y + picker.pillH / 2 : null,
      });
    };
    const { x, y, originY, wrapWidth } = place();
    const text = scene.add.text(x, y, describeLoadTest(result), {
      fontSize: cam.width < 460 ? '12px' : '13px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: result.held ? '#14532d' : '#7f1d1d',
      backgroundColor: '#fef3c7',
      padding: { x: 10, y: 6 },
      align: 'center',
      wordWrap: { width: wrapWidth },
    }).setOrigin(0.5, originY).setScrollFactor(0).setDepth(CALLOUT_TEXT_DEPTH + 4)
      .setName('bridge_load_readout');
    const follow = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        const next = place();
        text.setOrigin(0.5, next.originY).setPosition(next.x, next.y);
      },
    });
    text.once('destroy', () => follow.remove());
    this._loadTestReadout = text;
    scene.time.delayedCall(5200, () => {
      try { text.destroy(); } catch { /* swallow */ }
      if (this._loadTestReadout === text) this._loadTestReadout = null;
    });
  }

  // ── NPC interaction ───────────────────────────────────────────────

  _hidePlayerForRide() {
    if (!this.player || this._playerHiddenForRide) return;
    this._playerHiddenForRide = {
      x: this.player.sprite?.x ?? 0,
      y: this.player.sprite?.y ?? 0,
    };
    this.player.setHidden(true);
  }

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

    // Subtle tire-contact shadow right on the wooden deck surface.
    const wheelLineY = BIKE_BASE_OFFSET - BRIDGE_DECK_SPEC.bikeWheelContactFromBottom;
    const shadow = scene.add.ellipse(0, wheelLineY, 62, 10, 0x1c1917, 0.35);

    const riding = scene.textures.exists('zuzu_atlas')
      && scene.textures.get('zuzu_atlas').has('zuzu_bike_idle');
    let bike;
    if (riding) {
      bike = scene.add.image(0, BIKE_BASE_OFFSET, 'zuzu_atlas', 'zuzu_bike_idle')
        .setOrigin(0.5, 1);
    } else {
      bike = scene.add.graphics();
      bike.lineStyle(5, 0x2563eb, 1);
      bike.strokeCircle(-24, 10, 14);
      bike.strokeCircle(24, 10, 14);
      bike.lineStyle(4, 0x0f172a, 1);
      bike.lineBetween(-24, 10, -6, -12);
      bike.lineBetween(-6, -12, 10, 10);
      bike.lineBetween(10, 10, -24, 10);
      bike.lineBetween(10, 10, 24, 10);
      bike.lineBetween(-6, -12, 24, 10);
      bike.lineBetween(24, 10, 30, -12);
      bike.lineBetween(22, -14, 34, -18);
      bike.lineBetween(-6, -12, -12, -22);
    }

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

    const label = scene.add.text(0, 30, '100 kg load test', {
      fontSize: '12px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#14532d',
      stroke: '#fef3c7',
      strokeThickness: 3,
    }).setOrigin(0.5);

    rig.add([shadow, bike, ...load, label]);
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
        choices: null, step: null, placement: 'top',
      });
      return;
    }
    const onBuildStep = isOnStep(state, 'bridge_collapse', 'build_bridge');
    if (onBuildStep) {
      this.registry.set('dialogEvent', {
        speaker: 'Mr. Chen',
        text:
          `${BRIDGE_BUILD_PROMPT} across the wash. You can switch between Mesquite, Steel, and Copper above — ` +
          "once all four planks are down, we'll roll a loaded bike across to test it.",
        choices: null, step: null, placement: 'top',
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
