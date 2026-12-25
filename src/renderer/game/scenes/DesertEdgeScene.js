/**
 * DesertEdgeScene — the open desert just south of Zuzu's street.
 *
 * Split out of `StreetBlockScene` on 2026-11-26 at the owner's request: the
 * Sonoran flora, the fauna and every foraging interaction used to share one
 * 1000x700 screen with five houses, four neighbours, two bikes and the road,
 * and it was too busy for a young child to read. Home Street keeps the
 * people and the buildings; this scene keeps the living desert.
 *
 * Local playable scene with:
 *   - Desert floor and a sandy trail back to the gate
 *   - Eleven forageable Sonoran plants
 *   - Javelina, jackrabbit and coyote (the food-chain trio)
 *   - The wilted-plant puzzle
 *   - Exit north back to Home Street
 *
 * Nothing about the plants, animals or foraging behaviour is implemented
 * here: it all comes from `systems/foragingScenery.js` driven by
 * `public/layouts/desert-edge.layout.json`. Adding or moving a plant is a
 * layout edit, and no quest in `data/quests.js` names this scene — quests
 * ask for items and observations, which this scene grants exactly as the
 * street used to (arc.md §4).
 *
 * World size: 1000x700, matching Home Street so the camera behaves the same.
 */

import LocalSceneBase from './LocalSceneBase.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { loadLayout } from '../utils/loadLayout.js';
import { preloadGameAssets } from '../../../game/assets/preloadGameAssets.js';
import { registerZuzuAnimations } from '../../../game/characters/registerCharacterAnimations.js';
import { createWorldLabel } from '../../../game/ui/WorldLabel.js';
import {
  preloadEcologyAssets,
  ECOLOGY_ASSET_KEYS,
} from '../systems/ecology/ecologyAssetManifest.js';
import { northGateCenterY, keepInViewX } from '../utils/localCameraFit.js';
import { WORLD_SIGN_ART_DEPTH } from '../systems/labelLayout.js';
import { mountLayoutFlora, mountLayoutFauna } from '../systems/foragingScenery.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { groundDepth } from '../../../game/assets/act1Art.js';
import {
  hudReservedRects, HUD_RAIL_PX, computeRightPlayableInset,
} from '../ui/safeZones.js';

const SCENE_KEY = 'DesertEdgeScene';

export default class DesertEdgeScene extends LocalSceneBase {
  static layoutEditorConfig = {
    layoutAssetKey: 'desertEdgeLayout',
    layoutPath: 'layouts/desert-edge.layout.json',
  };

  constructor() {
    super(SCENE_KEY);
  }

  getWorldSize() {
    return { width: 1000, height: 700 };
  }

  preload() {
    super.preload?.();
    preloadGameAssets(this);
    this.load.json('desertEdgeLayout', 'layouts/desert-edge.layout.json');
    preloadEcologyAssets(this);
  }

  createWorld() {
    this.layout = loadLayout(this, 'desertEdgeLayout');
    registerZuzuAnimations(this);

    // === GROUND ===
    {
      const o = this.layout.ground;
      this.addGroundTexture(
        ART.desertforaging_ground, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, { depth: -10 },
      );
    }

    // Sandy trail down from the gate, so the way home is visible from
    // anywhere in the scene.
    {
      const o = this.layout.trail;
      const key = ECOLOGY_ASSET_KEYS.terrain?.sand;
      if (key && this.hasArtTexture(key)) {
        this.addGroundTexture(key, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, { depth: -8 });
      } else {
        this.add.rectangle(o.x, o.y, o.w, o.h, 0xe2c99a, 0.45).setDepth(-8);
      }
    }

    // === DECOR (non-interactive scenery) ===
    for (const d of this.layout.decor || []) {
      const key = ECOLOGY_ASSET_KEYS.plants[d.key];
      if (!key || !this.hasArtTexture(key)) continue;
      this.addProp(key, d.x, d.y, {
        displayHeight: d.height || 140,
        depth: groundDepth(d.y),
      });
    }

    // === FLORA + FAUNA (layout-driven, shared system) =========================
    // Every plant, its interaction zone, its proximity label and its
    // EcologyEntity; then the animals. Identical behaviour to the street's
    // old inline implementation, so quest forage and observe steps are
    // unaffected.
    this._flora = mountLayoutFlora(this, this.layout.plants, { sceneKey: SCENE_KEY });
    this._ecologyPlants = this._flora.plants;
    this._ecologyEntities = this._flora.entities;
    this._ecologyAnimalEntities = mountLayoutFauna(this, this.layout.animals, {
      sceneKey: SCENE_KEY,
    });

    // === SIGNS ===
    {
      const o = this.layout.scene_label;
      this._sceneLabel = createWorldLabel(this, o.x, o.y, 'Desert Edge', { depth: 20, fontSize: 13 });
    }
    {
      const o = this.layout.street_sign;
      this._streetSign = this._drawWaySign(o.x, o.y, 'Home Street', 'up');
    }

    // === EXIT: north back to Home Street ===
    for (const o of [this.layout.exit_zone_sign, this.layout.exit_zone_north]) {
      this.addExit({
        x: o.x, y: o.y,
        width: o.w, height: o.h,
        targetScene: 'StreetBlockScene',
        targetSpawn: 'fromDesertEdge',
        label: null,
      });
    }
    // A child taps the sign that names the way home. One handler: both zones
    // above lead to the same place.
    const exit = this._exits[this._exits.length - 1];
    this._streetSign.setInteractive({ useHandCursor: true })
      .on('pointerdown', () => exit.onInteract());

    // === WORLD BOUNDS ===
    for (const key of ['wall_south', 'wall_west', 'wall_east', 'wall_north_west', 'wall_north_east']) {
      const o = this.layout[key];
      if (o) this.addWall(o.x, o.y, o.w, o.h);
    }
  }

  /**
   * A signed arrow a young child can read: a board with the destination and
   * a big triangle pointing the way out.
   *
   * @param {'up'|'down'} direction which way the arrow points
   */
  _drawWaySign(x, y, text, direction = 'up') {
    // One container, so board, arrow and words move together when the HUD
    // dodge slides the sign clear of the icon rail.
    const sign = this.add.container(x, y)
      .setDepth(WORLD_SIGN_ART_DEPTH).setSize(184, 40);
    sign.setData('hudDodgeGroup', true);
    // It marks the gate: slide along it, never follow the view up or down.
    sign.setData('hudDodgeAxis', 'x');

    const gfx = this.add.graphics();
    gfx.fillStyle(0x8a5a2b, 1);
    gfx.fillRoundedRect(-92, -20, 184, 40, 8);
    gfx.lineStyle(3, 0xf0d9a8, 0.95);
    gfx.strokeRoundedRect(-92, -20, 184, 40, 8);

    const words = this.add.text(14, 0, text, {
      fontFamily: 'sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Arrow
    const tip = direction === 'up' ? -13 : 13;
    const base = direction === 'up' ? 11 : -11;
    const arrow = this.add.triangle(-56, 0, 0, base, 22, base, 11, tip, 0xfacc15, 1);
    sign.add([gfx, words, arrow]);
    return sign;
  }

  _fitLocalCamera() {
    super._fitLocalCamera();
    this._syncRightPlayableBound();
  }

  /**
   * Upright screens: let the view reach above the north gate, or Zuzu and
   * the way home sit under the title, quest card and toast.
   */
  _frameFollowCamera() {
    super._frameFollowCamera();
    const cam = this.cameras?.main;
    const fit = this._cameraFit;
    if (!cam || !fit || !this.layout) return;
    const o = fit.portrait ? this.layout.street_sign_portrait : this.layout.street_sign;
    // The view follows Zuzu sideways, so slide the sign along to stay whole.
    // Its height never changes: it still marks the north edge. Set before the
    // HUD dodge runs, which takes this as the sign's home.
    if (this._streetSign) {
      const x = keepInViewX({
        x: o.x,
        width: this._streetSign.width,
        centerX: cam.midPoint.x,
        viewWidth: fit.viewWidth,
        margin: this.layout.north_gate_view.side,
      });
      this._streetSign.setPosition(x, o.y);
      this._streetSign.setData('hudHomeX', null).setData('hudHomeY', null);
    }
    // Upright, the title pill already names the scene, and this copy of it
    // would draw over Zuzu at the east side of the gate.
    if (this._sceneLabel) this._sceneLabel.visible = !fit.portrait;
    if (!fit.portrait) return;

    // The HUD cards in the top-left column, as they are on the page now.
    const bottoms = hudReservedRects(cam.width, cam.height, this.game?.canvas)
      .filter((r) => r.x < cam.width / 2 && r.y < cam.height / 2)
      .map((r) => r.y + r.h);
    const view = this.layout.north_gate_view;
    const centerY = northGateCenterY({
      playerY: this.player?.sprite?.y ?? this.getWorldSize().height / 2,
      holdY: view.y,
      viewHeight: fit.viewHeight,
      worldHeight: this.getWorldSize().height,
      hudBottom: Math.max(0, ...bottoms) / fit.zoom,
      topY: o.y - this._streetSign.height / 2,
      gap: view.gap,
    });
    cam.centerOn(cam.midPoint.x, centerY);
  }

  update(time, delta) {
    super.update(time, delta);
    // Re-sync once if the React HUD mounted after initial camera fit.
    this._syncRightPlayableBound();
  }

  /**
   * Keep Zuzu from walking behind the right-hand HUD icon rail on tablet
   * and phone viewports (no east exit exists in DesertEdgeScene).
   */
  _syncRightPlayableBound() {
    const cam = this.cameras?.main;
    if (!cam || !this.physics?.world) return;
    const world = this.getWorldSize();
    const rects = hudReservedRects(cam.width, cam.height, this.game?.canvas);
    const rightRailRects = rects.filter(
      (r) => r.x >= cam.width - 100 && r.y < cam.height - 120 && r.name !== 'heading',
    );
    const rightRailLeft = rightRailRects.length > 0
      ? Math.min(...rightRailRects.map((r) => r.x))
      : cam.width - HUD_RAIL_PX;
    const inset = computeRightPlayableInset({
      worldWidth: world.width,
      camWidth: cam.width,
      camZoom: cam.zoom || 1,
      rightRailLeft,
      margin: 6,
    });
    const boundW = Math.max(700, world.width - inset);
    if (this._rightPlayableBoundW !== boundW) {
      this._rightPlayableBoundW = boundW;
      this.physics.world.setBounds(0, 0, boundW, world.height);
    }
    const sprite = this.player?.sprite;
    if (sprite?.body) {
      const halfW = (sprite.displayWidth || 36) / 2;
      const maxX = boundW - halfW;
      if (sprite.x > maxX) {
        sprite.x = maxX;
        sprite.body.reset(maxX, sprite.y);
      }
    }
  }
}

// ── HMR ──────────────────────────────────
registerSceneHmr('DesertEdgeScene', import.meta.hot, DesertEdgeScene);
