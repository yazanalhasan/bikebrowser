/**
 * OverworldScene — macro navigation map.
 *
 * Purpose:
 *   - See the whole neighborhood from above
 *   - Travel between locations
 *   - View quest markers and objectives
 *   - See which areas are locked/unlocked
 *
 * This is NOT the main gameplay scene. Players spend short periods
 * here before entering local playable scenes.
 *
 * Locations appear as interactive markers. Walking near one and
 * pressing action (or tapping) enters that local scene.
 */

import Phaser from 'phaser';
import Player from '../entities/Player.js';
import { saveGame } from '../systems/saveSystem.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { getLocalScenes, isSceneUnlocked } from '../systems/sceneRegistry.js';
import { sceneHasActiveQuestTarget } from '../systems/questZoneHints.js';
import { formatInteractPrompt } from '../ui/interactPrompt.js';
import {
  WORLD, BOUNDARY_PADDING, CAMERA, clampToWorld,
} from '../data/neighborhoodLayout.js';
import MCPSystem from '../systems/MCPSystem.js';
import { getUnlockProgress } from '../systems/sceneRegistry.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { loadLayout } from '../utils/loadLayout.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { addArt } from '../../../game/assets/act1Art.js';
import { preloadGameAssets } from '../../../game/assets/preloadGameAssets.js';
import {
  WORLD_SIGN_ART_DEPTH, WORLD_SIGN_DEPTH, ATLAS_ZUZU_DRAWN,
  labelsOverlap,
} from '../systems/labelLayout.js';
import { dodgeHud } from '../systems/hudDodge.js';
import { hudReservedRects, liveToastRects } from '../ui/safeZones.js';
import { arrivalScroll, unionRect } from '../systems/arrivalView.js';
import { boxOnScreen, nameOnPin } from '../systems/mapPinNames.js';

const SCENE_KEY = 'OverworldScene';

// The Sonoran tileset frames used to lay the overworld ground.
const SONORAN_TILES = 'sonoran_tiles';
const TILE = { grass: 1, road: 2, kerb: 4, sand: 6 };
const ENTER_RADIUS = 70; // how close player must be to enter a location
const ARRIVAL_WALK = 8; // px of walking that ends the arrival view
const ARRIVAL_EASE = 0.95; // per frame, back to the ordinary follow

export default class OverworldScene extends Phaser.Scene {
  static layoutEditorConfig = {
    layoutAssetKey: 'overworldLayout',
    layoutPath: 'layouts/overworld.layout.json',
  };

  constructor() {
    super({ key: SCENE_KEY });
  }

  preload() {
    this.load.json('overworldLayout', 'layouts/overworld.layout.json');
    // Act 1 art: marker icons, props and the Sonoran tileset that builds the
    // neighborhood ground below.
    preloadGameAssets(this);
  }

  /**
   * Lay the overworld ground from the Sonoran tileset: sand base, grass
   * blocks, then the road cross with concrete kerbs. Tile indices are the
   * tileset's own frames (0/1 grass, 2 road, 4 kerb, 6 sand).
   * @private
   */
  _buildGround() {
    const L = this.layout;
    const tile = (frame, x, y, w, h, depth) => {
      if (!this.textures.exists(SONORAN_TILES)) return null;
      return this.add.tileSprite(x, y, w, h, SONORAN_TILES, frame)
        .setOrigin(0, 0)
        .setDepth(depth);
    };

    const base = L.ground_desert_margin;
    tile(TILE.sand, base.x, base.y, base.w, base.h, 0);
    for (const b of L.ground_grass_blocks || []) {
      tile(TILE.grass, b.x, b.y, b.w, b.h, 1);
    }
    for (const s of L.sidewalks || []) {
      tile(TILE.kerb, s.x, s.y, s.w, s.h, 2);
    }
    const rv = L.road_vertical;
    const rh = L.road_horizontal;
    tile(TILE.road, rv.x, rv.y, rv.w, rv.h, 3);
    tile(TILE.road, rh.x, rh.y, rh.w, rh.h, 3);
  }

  create() {
    this.layout = loadLayout(this, 'overworldLayout');
    this._transitioning = false;
    this.registry.set('activeSceneKey', SCENE_KEY);
    const state = this.registry.get('gameState');

    // --- Physics world bounds ---
    this.physics.world.setBounds(
      BOUNDARY_PADDING.left,
      BOUNDARY_PADDING.top,
      WORLD.width - BOUNDARY_PADDING.left - BOUNDARY_PADDING.right,
      WORLD.height - BOUNDARY_PADDING.top - BOUNDARY_PADDING.bottom,
    );

    // --- World map ---
    // Built from the 8-tile Sonoran tileset rather than a single painted
    // plate: `neighborhood_world_v1.png` was never in the repo, so this used
    // to render as a missing texture. Geometry lives in the layout JSON.
    this._buildGround();

    // --- Location markers ---
    this._locationMarkers = [];
    const localScenes = getLocalScenes();

    for (const sceneDef of localScenes) {
      if (!sceneDef.worldPos) continue;
      const { x, y } = sceneDef.worldPos;
      const unlocked = isSceneUnlocked(sceneDef.key, state);

      // Marker circle
      const markerColor = unlocked ? 0xfbbf24 : 0x6b7280;
      // The whole pin — ring, icon, name, prompt — rides in the sign
      // band. The child walks this map, and at depth 10-12 they stood on
      // top of the place they were trying to read (plan 0.12).
      const marker = this.add.circle(x, y, this.layout.marker_circle.r, markerColor, 0.7)
        .setStrokeStyle(this.layout.marker_circle.stroke_width, unlocked ? 0xf59e0b : 0x4b5563)
        .setDepth(WORLD_SIGN_ART_DEPTH);

      // Icon — painted marker art; the lock is art too when the scene is shut.
      const iconKey = unlocked ? sceneDef.iconArt : ART.map_lock;
      const icon = addArt(this, iconKey, x, y, {
        anchor: 'icon', maxPx: 30, depth: WORLD_SIGN_ART_DEPTH + 1,
      });

      // Name label
      const label = this.add.text(x, y + this.layout.marker_label.y_offset, sceneDef.name, {
        fontSize: '12px', fontFamily: 'sans-serif',
        fontStyle: 'bold',
        color: unlocked ? '#78350f' : '#6b7280',
        stroke: '#ffffff', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);

      // Enter prompt (hidden) OR lock hint
      let prompt;
      const bar = [];
      if (unlocked) {
        prompt = this.add.text(x, y + this.layout.marker_prompt.y_offset, formatInteractPrompt('Enter', { scene: this }), {
          fontSize: '13px', fontFamily: 'sans-serif',
          fontStyle: 'bold', color: '#ffffff',
          backgroundColor: '#1e40af',
          padding: { x: 6, y: 3 },
        }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH + 1).setVisible(false);
      } else {
        // Show lock requirements
        const progress = getUnlockProgress(sceneDef.key, state);
        prompt = this.add.text(x, y + this.layout.marker_prompt.y_offset, progress.hint, {
          fontSize: '10px', fontFamily: 'sans-serif',
          color: '#ffffff',
          backgroundColor: '#6b7280',
          padding: { x: 4, y: 2 },
          wordWrap: { width: 160 },
        }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH + 1).setVisible(false);

        // Progress bar under locked marker
        if (progress.progress > 0 && progress.progress < 1) {
          const barW = this.layout.progress_bar.w;
          bar.push(this.add.rectangle(x, y + this.layout.progress_bar.y_offset, barW, this.layout.progress_bar.h, 0x4b5563).setDepth(WORLD_SIGN_ART_DEPTH + 1));
          bar.push(this.add.rectangle(x - barW / 2 + (barW * progress.progress) / 2, y + this.layout.progress_bar.y_offset, barW * progress.progress, this.layout.progress_bar.h, 0xfbbf24).setOrigin(0, 0.5).setDepth(WORLD_SIGN_ART_DEPTH + 2));
        }
      }

      // Quest indicator
      const hasQuest = this._hasQuestAt(sceneDef.key, state);
      let questMarker = null;
      if (hasQuest && unlocked) {
        questMarker = addArt(
          this, ART.ui_exclaim,
          x + this.layout.marker_quest_indicator.x_offset,
          y + this.layout.marker_quest_indicator.y_offset,
          { anchor: 'icon', maxPx: 24, depth: 12 },
        );
      }

      this._locationMarkers.push({
        sceneDef, x, y, unlocked, marker, icon, label, prompt, bar, questMarker,
      });
    }

    // --- Player ---
    // A saved position, unless this is an arrival: a transition names its
    // spawn, and a scene started directly is named by where it came from.
    const saved = state?.player?.scene === SCENE_KEY;
    const arriving = saved ? state.player.spawn : this._resolveSpawnName(state);
    const { x: spawnX, y: spawnY } = arriving
      ? this.layout[`spawn_${arriving}`] || this.layout.spawn_default
      : clampToWorld(state.player);

    this.player = new Player(this, spawnX, spawnY);
    // Keep the resolved point, so a reload does not depend on the name.
    if (saved && arriving) this._savePosition({ x: spawnX, y: spawnY });

    // --- Camera ---
    const cam = this.cameras.main;
    // The sand reaches past the world, and the camera may follow it there.
    const sand = this.layout.ground_desert_margin;
    cam.setBounds(sand.x, sand.y, sand.w, sand.h);
    cam.startFollow(this.player.sprite, true, CAMERA.lerpX, CAMERA.lerpY);
    cam.setDeadzone(CAMERA.deadzoneWidth, CAMERA.deadzoneHeight);
    cam.fadeIn(350, 0, 0, 0);
    this._arrival = { x: spawnX, y: spawnY, key: '' };

    // --- Input ---
    this.actionKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    this.input.on('pointerdown', (pointer) => {
      this._handlePointerDown(pointer);
    });

    // --- Audio ---
    const audioMgr = this.registry.get('audioManager');
    if (audioMgr) audioMgr.transitionToScene(SCENE_KEY);

    // --- Scene label ---
    this.add.text(this.layout.map_label.x, this.layout.map_label.y, 'Neighborhood Map', {
      fontSize: '16px', fontFamily: 'sans-serif', color: '#78350f',
      fontStyle: 'bold', stroke: '#fef3c7', strokeThickness: 3,
      // The sign band, so the shared HUD dodge moves it: at depth 5
      // it was outside the band and sat 19% under the Move-down
      // button at 844x390.
    }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);

    // --- MCP ---
    this.mcp = new MCPSystem(this);
    this.mcp.init({ sceneKey: SCENE_KEY });
    this.registry.set('mcp', this.mcp);
    if (typeof window !== 'undefined') window.mcp = this.mcp;
  }

  update(time, delta) {
    if (!this.player) return;
    // Skip the tick if the sprite was torn down by a pause/unmount race.
    if (!this.player.sprite || !this.player.sprite.active || !this.player.sprite.body) return;

    const pos = this.player.update();

    this._holdArrivalView();

    // Update location marker proximity
    this._updateMarkerProximity();

    // Action key → enter nearest location
    if (Phaser.Input.Keyboard.JustDown(this.actionKey)) {
      this._handleActionKey();
    }

    // MCP tick
    if (this.mcp) this.mcp.update(delta, time);

    // Periodic save
    if (this.game.getFrame() % 120 === 0) {
      this._savePosition(pos);
    }
  }

  // ── Arrival view ───────────────────────────────────────────────────────────

  /**
   * Until the child walks, hold the view where no place sits under a HUD
   * control (card #949); then ease back to the ordinary follow. Worked
   * out again when the screen or the HUD changes, since the HUD mounts
   * after the scene does.
   * @private
   */
  _holdArrivalView() {
    const cam = this.cameras.main;
    const { sprite } = this.player;
    const start = this._arrival;
    if (start && Math.hypot(sprite.x - start.x, sprite.y - start.y) > ARRIVAL_WALK) {
      this._arrival = null;
    }
    if (!this._arrival) {
      const { x, y } = cam.followOffset;
      if (x || y) {
        const ease = (v) => (Math.abs(v) < 1 ? 0 : v * ARRIVAL_EASE);
        cam.setFollowOffset(ease(x), ease(y));
      }
      return;
    }

    const hud = hudReservedRects(cam.width, cam.height, this.game.canvas);
    const key = JSON.stringify([cam.width, cam.height, hud]);
    if (key !== start.key) {
      start.key = key;
      start.view = arrivalScroll({
        bounds: this.layout.ground_desert_margin,
        view: cam,
        places: this._placeRects(),
        hud,
        player: this._playerRect(),
        clearTop: this.layout.arrival_player_clear_top.h,
        home: { x: sprite.x - cam.width / 2, y: sprite.y - cam.height / 2 },
      });
    }
    const { x, y } = start.view;
    cam.setFollowOffset(sprite.x - (x + cam.width / 2), sprite.y - (y + cam.height / 2));
    cam.setScroll(x, y);
  }

  /** All that is drawn of Zuzu: the art stands well above the hitbox. */
  _playerRect() {
    const { container, label, sprite } = this.player;
    const rect = (b) => ({
      x: b.x, y: b.y, w: b.width, h: b.height,
    });
    // The vector fallback fits its hitbox; the atlas cell is mostly clear.
    let body = rect(sprite.getBounds());
    if (this.player._usesAtlasAvatar) {
      const d = ATLAS_ZUZU_DRAWN;
      const k = container.scaleY;
      body = {
        x: container.x + d.left * k,
        y: container.y + d.top * k,
        w: (d.right - d.left) * k,
        h: (d.bottom - d.top) * k,
      };
    }
    return unionRect([body, rect(label.getBounds())]);
  }

  /** World rects of each pin, name and badge, at their authored positions. */
  _placeRects() {
    const L = this.layout;
    const r = L.marker_circle.r + L.marker_circle.stroke_width;
    return this._locationMarkers.map(({
      x, y, label, questMarker,
    }) => {
      const parts = [
        { x: x - r, y: y - r, w: r * 2, h: r * 2 },
        {
          x: x - label.width / 2,
          y: y + L.marker_label.y_offset - label.height / 2,
          w: label.width,
          h: label.height,
        },
      ];
      if (questMarker) {
        const b = questMarker.getBounds();
        parts.push({
          x: b.x, y: b.y, w: b.width, h: b.height,
        });
      }
      return parts;
    });
  }

  // ── Location marker interaction ────────────────────────────────────────────

  /** The player's drawn art: it stands on his feet, the container's y. */
  _playerArtBox() {
    const { w, h } = this.layout.player_art;
    const him = this.player.container;
    return { x: him.x - w / 2, y: him.y - h, width: w, height: h };
  }

  /**
   * The pins are drawn in the sign band, above the player, so a pin he
   * walks onto hides whole until he moves off it. Its prompt is how the
   * place is entered, so that one moves above his head instead.
   * Runs before the HUD dodge, which then treats the prompt's new height
   * as its home.
   */
  _clearPinsOffPlayer() {
    const player = this._playerArtBox();
    const { r, stroke_width: stroke } = this.layout.marker_circle;
    const half = r + stroke / 2;
    for (const loc of this._locationMarkers) {
      const ring = { x: loc.x - half, y: loc.y - half, width: half * 2, height: half * 2 };
      const parts = [loc.marker, loc.icon, ...loc.bar, loc.questMarker].filter(Boolean);
      const covered = [ring, ...parts.slice(1).map((part) => part.getBounds())]
        .some((box) => labelsOverlap(box, player));
      for (const part of parts) part.setVisible(!covered);

      const { width, height } = loc.prompt;
      const y = loc.y + this.layout.marker_prompt.y_offset;
      const box = { x: loc.x - width / 2, y: y - height / 2, width, height };
      loc.prompt.x = loc.x;
      loc.prompt.y = labelsOverlap(box, player)
        ? player.y - this.layout.player_art.prompt_gap - height / 2
        : y;
    }
  }

  /**
   * The HUD dodge can push a lifted prompt back down onto him, under the
   * heat cue on a phone. It then goes beside him, on the side with more
   * screen.
   */
  _stepPromptsBesidePlayer() {
    const player = this._playerArtBox();
    const gap = this.layout.player_art.prompt_gap;
    const toRight = this.player.container.x < this.cameras.main.midPoint.x;
    for (const loc of this._locationMarkers) {
      if (!labelsOverlap(loc.prompt.getBounds(), player)) continue;
      const reach = gap + loc.prompt.width / 2;
      loc.prompt.x = toRight ? player.x + player.width + reach : player.x - reach;
    }
  }

  /**
   * Show a pin's name only while it sits against an on-screen pin, can be
   * read whole, and is not across the player.
   * Runs after the HUD dodge, which is what moves names; the dodge
   * skips hidden text, so every name is made visible before it.
   */
  _tieNamesToPins() {
    const cam = this.cameras.main;
    const yOffset = this.layout.marker_label.y_offset;
    const { r, stroke_width: stroke } = this.layout.marker_circle;
    const half = r + stroke / 2;
    const player = this._playerArtBox();
    for (const loc of this._locationMarkers) {
      const pin = { x: loc.x - half, y: loc.y - half, width: half * 2, height: half * 2 };
      const name = loc.label.getBounds();
      // A name never stands without its pin.
      loc.label.setVisible(loc.marker.visible
        && boxOnScreen(pin, cam)
        && boxOnScreen(name, cam)
        && nameOnPin(loc.label, loc, yOffset)
        && !labelsOverlap(name, player));
    }
  }

  /** Whether an alert card is drawn over any part of a world object. */
  _underAlert(obj) {
    const cam = this.cameras.main;
    const b = obj.getBounds();
    const box = {
      x: (b.x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2,
      y: (b.y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2,
      width: b.width * cam.zoom,
      height: b.height * cam.zoom,
    };
    return liveToastRects(this.game.canvas)
      .some((r) => labelsOverlap(box, { x: r.x, y: r.y, width: r.w, height: r.h }));
  }

  _updateMarkerProximity() {
    for (const loc of this._locationMarkers) loc.label.setVisible(true);
    this._clearPinsOffPlayer();
    dodgeHud(this);
    this._stepPromptsBesidePlayer();
    this._tieNamesToPins();
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    for (const loc of this._locationMarkers) {
      const dx = px - loc.x;
      const dy = py - loc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const isNear = dist < ENTER_RADIUS;
      const isNearUnlocked = isNear && loc.unlocked;
      const isNearLocked = isNear && !loc.unlocked;

      // The alert card says what a lock prompt says, so the prompt waits
      // rather than show as a sliver from under it.
      loc.prompt.setVisible(isNear && !(isNearLocked && this._underAlert(loc.prompt)));

      // Pulse effect when near
      if (isNearUnlocked) {
        const pulse = 1 + Math.sin(this.time.now * 0.005) * 0.08;
        loc.marker.setScale(pulse);
      } else {
        loc.marker.setScale(1);
      }

      // AI hint when approaching locked region (once per visit)
      if (isNearLocked && !loc._hintedLock) {
        loc._hintedLock = true;
        const mcp = this.registry.get('mcp');
        if (mcp) {
          const progress = getUnlockProgress(loc.sceneDef.key, this.registry.get('gameState'));
          mcp._pushAlert?.('region_locked',
            `${loc.sceneDef.name} is locked. ${progress.hint}`,
            'info');
        }
      }
      if (!isNear) loc._hintedLock = false;
    }
  }

  _enterNearestLocation() {
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    let nearest = null;
    let nearestDist = Infinity;

    for (const loc of this._locationMarkers) {
      if (!loc.unlocked) continue;
      const dx = px - loc.x;
      const dy = py - loc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < ENTER_RADIUS && dist < nearestDist) {
        nearest = loc;
        nearestDist = dist;
      }
    }

    if (nearest) {
      transitionTo(this, nearest.sceneDef.key, 'fromOverworld');
      return true;
    }
    return false;
  }

  _handleActionKey() {
    return this._enterNearestLocation();
  }

  _handlePointerDown(pointer) {
    for (const loc of this._locationMarkers) {
      if (!loc.unlocked) continue;
      const dx = pointer.worldX - loc.x;
      const dy = pointer.worldY - loc.y;
      // The prompt moves off a pin he stands on, so it takes its own press.
      const onPrompt = loc.prompt.visible
        && loc.prompt.getBounds().contains(pointer.worldX, pointer.worldY);
      if (onPrompt || Math.sqrt(dx * dx + dy * dy) < 40) {
        // Check if player is close enough
        const pdx = this.player.sprite.x - loc.x;
        const pdy = this.player.sprite.y - loc.y;
        if (Math.sqrt(pdx * pdx + pdy * pdy) < ENTER_RADIUS) {
          transitionTo(this, loc.sceneDef.key, 'fromOverworld');
        }
        return;
      }
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  _hasQuestAt(sceneKey, state) {
    return sceneHasActiveQuestTarget(sceneKey, state);
  }

  _resolveSpawnName(state) {
    const prev = state?.player?.scene;
    if (!prev || prev === SCENE_KEY) return 'default';
    // Map previous scene to a spawn name
    const spawnMap = {
      ZuzuGarageScene: 'fromGarage',
      StreetBlockScene: 'fromStreet',
      DogParkScene: 'fromDogPark',
      LakeEdgeScene: 'fromLakeEdge',
      SportsFieldsScene: 'fromSportsFields',
      CommunityPoolScene: 'fromCommunityPool',
      DesertTrailScene: 'fromDesertTrail',
      MountainScene: 'fromMountain',
      // No legacy keys here: loadGame rewrites a retired scene key
      // before the game boots, so `prev` is always a live scene.
    };
    return spawnMap[prev] || 'default';
  }

  _savePosition(pos) {
    const state = this.registry.get('gameState');
    if (!state) return;
    const updated = {
      ...state,
      player: { x: Math.round(pos.x), y: Math.round(pos.y), scene: SCENE_KEY },
    };
    this.registry.set('gameState', updated);
    saveGame(updated);
  }
}

// ── HMR ──────────────────────────────────────────────────────────────
registerSceneHmr('OverworldScene', import.meta.hot, OverworldScene);
