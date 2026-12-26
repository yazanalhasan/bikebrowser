/**
 * AltiplanoScene — Act 2, Mexico & Andes, slice 1: a highland cooperative.
 *
 * Mechanics: language trust (phrases learned at the Courtesy Board and used at
 * the gate, the weigh house and the records window), a trade counter whose
 * price follows trust, and the range plan for the child's own e-bike across
 * cold, thin air to the brine ponds.
 * Teaches: cold-battery behaviour, altitude, energy budgeting, reading a
 * test record, and why asking politely opens doors.
 *
 * Every rule lives in systems/altiplano*.js (pure, unit-tested). This scene
 * draws the world from public/layouts/altiplano.layout.json, opens a dialog
 * for each station and writes back whatever the rules return.
 */

import BaseSubScene from './BaseSubScene.js';
import { saveGame } from '../systems/saveSystem.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { loadLayout } from '../utils/loadLayout.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { groundDepth } from '../../../game/assets/act1Art.js';
import { DEPTHS } from '../../../game/art/artConfig.js';
import { addSceneTitle } from '../ui/sceneTitle.js';
import { openStation, applyAction, actionForChoice } from '../systems/altiplanoFlow.js';
import { isSituationDone, pondsOpen, getAltiplanoState } from '../systems/altiplanoQuest.js';
import { ITEM_IDS } from '../data/altiplano.js';
import { zoneLabel, guideLabel, arrivalDialog } from '../systems/andesFlow.js';

const SCENE_KEY = 'AltiplanoScene';

export default class AltiplanoScene extends BaseSubScene {
  static layoutEditorConfig = {
    layoutAssetKey: 'altiplanoLayout',
    layoutPath: 'layouts/altiplano.layout.json',
  };

  constructor() {
    super(SCENE_KEY);
  }

  getSceneKey() { return SCENE_KEY; }
  getLocationId() { return 'andes_altiplano'; }
  getWorldSize() { return { width: 1100, height: 1080 }; }

  preload() {
    super.preload?.();
    this.load.json('altiplanoLayout', 'layouts/altiplano.layout.json');
  }

  /**
   * Arriving from the world map drops the player at a fixed point the map
   * picks for every location. Here that point is inside the yard, which
   * would skip the gate. Mark the saved position as belonging to the map so
   * the base class uses this scene's registered spawn (the plaza by the
   * road) instead.
   */
  init(data) {
    super.init(data);
    if (data?.origin === 'WorldMapScene') {
      const st = this.registry.get('gameState');
      if (st?.player?.scene === SCENE_KEY) {
        this.registry.set('gameState', { ...st, player: { ...st.player, scene: 'WorldMapScene' } });
      }
    }
  }

  createWorld() {
    this.layout = loadLayout(this, 'altiplanoLayout');
    const L = this.layout;
    this.registry.get('audioManager')?.playSfx?.('hus_andes_herd_ambience');
    this._stationProps = {};
    this._gateObjects = {};

    // ── Backdrop and ground ─────────────────────────────────────────────
    {
      const o = L.backdrop;
      this.addBackdropTexture(ART.altiplano_backdrop, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
    }
    {
      const o = L.ground_plain;
      this.addGroundTexture(ART.altiplano_ground, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
    }
    {
      const o = L.ground_salt;
      // A ragged-edged crust patch laid on the gravel, under every prop and character.
      const patch = this.add.image(o.x, o.y, ART.altiplano_salt_patch);
      patch.setDepth(DEPTHS.groundDecor);
      this._saltPatch = patch;
    }

    // ── Props (feet on y), with a collider fitted to what is drawn ───────
    for (const p of L.props) {
      const sprite = this.addProp(ART[p.art], p.x, p.y, { maxPx: p.maxPx, depth: groundDepth(p.y) });
      if (p.art === 'altiplano_coop_gate') this._coopGate = sprite;
      this._contactShadow(sprite, p.x, p.y);
      const c = p.collider;
      if (c && sprite) this.addWall(p.x, p.y - Math.round(c.h / 2), c.w, c.h);
    }

    // ── Yard walls (the drawn stone wall carries these colliders) ───────
    for (const key of ['yard_wall_left', 'yard_wall_right']) {
      const w = L[key];
      this.addWall(w.x, w.y, w.w, w.h);
    }

    // ── Rope barriers: the gate and the pond path ───────────────────────
    this._gateObjects.gate = this._makeRope(L.gate_rope, 'altiplano_rope_h');
    this._gateObjects.pond = this._makeRope(L.pond_rope, 'altiplano_rope_v');

    // ── Boundary ────────────────────────────────────────────────────────
    for (const key of ['boundary_top', 'boundary_left', 'boundary_right', 'boundary_bottom_left', 'boundary_bottom_right']) {
      const b = L[key];
      this.addWall(b.x, b.y, b.w, b.h);
    }

    // ── Exit back to the map ────────────────────────────────────────────
    // The base class registers its own bottom exit; the layout's strip is the same place.

    // ── Stations ────────────────────────────────────────────────────────
    const S = L.stations;
    this._station('guide', S.guide);
    this._station('courtesy', S.courtesy);
    this._station('gate', S.gate);
    this._station('weighhouse', S.weighhouse);
    this._station('records', S.records);
    this._station('counter', S.counter);
    this._station('routeboard', S.routeboard);
    this._station('ebike', S.ebike);
    this._brineStation = this._station('brine', S.brine);
    this._station('silver', S.silver);
    this._station('quinoa', S.quinoa);

    // ── Landmark zones along the old road ───────────────────────────────
    this._drawRoad(L.road);
    for (const [id, cfg] of Object.entries(L.zones)) this._station(id, { ...cfg, label: zoneLabel(id) });

    for (const [id, cfg] of Object.entries(L.guides)) this._station(id, { ...cfg, label: guideLabel(id) });

    this._station('herd', S.herd);

    this.registry.set('husbandryBench', null);
    this.events.once('shutdown', () => this.closeHusbandryBench());

    this._refreshWorld();
    this._tellFirstStory();
    addSceneTitle(this, 'Altiplano Cooperative', { color: '#f5e6c8', stroke: '#3d2b1f' });
  }

  /**
   * A soft warm-grey contact shadow under a prop so it sits on the ground instead of floating on it.
   * Drawn from the sprite's own displayed width, never from a pixel literal.
   */
  _contactShadow(sprite, x, y) {
    if (!sprite || sprite.displayWidth < 36) return null;
    const w = Math.round(sprite.displayWidth * 0.82);
    const h = Math.max(6, Math.round(w * 0.16));
    const shade = this.add.ellipse(x, y - 2, w, h, 0x2a1a14, 0.2);
    shade.setDepth(DEPTHS.shadows);
    return shade;
  }

  /** The first visit opens with the region's legend; it is remembered in the save. */
  _tellFirstStory() {
    const first = this._state() && arrivalDialog(this._state());
    if (!first) return;
    this.registry.set('gameState', first.state);
    saveGame(first.state);
    this.registry.set('dialogEvent', first.dialog);
  }

  /** Flat paving stones along the road rect, drawn under every prop and character. */
  _drawRoad(o) {
    const g = this.add.graphics().setDepth(DEPTHS.groundDecor);
    const step = o.h + 8;
    for (let x = o.x - o.w / 2; x < o.x + o.w / 2; x += step) {
      g.fillStyle(0x3d2b1f, 0.55).fillRoundedRect(x, o.y - o.h / 2, o.h + 4, o.h, 5);
      g.fillStyle(0xb9a58a, 1).fillRoundedRect(x + 2, o.y - o.h / 2 + 1, o.h, o.h - 4, 4);
    }
  }

  /**
   * A rope barrier: one collider over the whole span and the rope sprite repeated along its long side, so
   * the collider is always backed by visible rope. Returns every sprite so the scene can hide them together.
   */
  _makeRope(o, artSlot) {
    const key = ART[artSlot];
    const vertical = o.h > o.w;
    const span = vertical ? o.h : o.w;
    const n = key ? Math.max(1, Math.ceil(span / o.maxPx)) : 0;
    const step = span / Math.max(1, n);
    const sprites = [];
    for (let i = 0; i < n; i += 1) {
      const x = vertical ? o.x : o.x - span / 2 + step * (i + 0.5);
      const y = vertical ? o.y - span / 2 + step * (i + 1) : o.y + o.h / 2;
      const sprite = this.addProp(key, x, y, { maxPx: Math.min(o.maxPx, Math.ceil(step) + 4), depth: groundDepth(y) });
      if (sprite) sprites.push(sprite);
    }
    const wall = this.addWall(o.x, o.y, o.w, o.h);
    return { sprites, wall, open: false };
  }

  _station(id, cfg) {
    // Draw the prop if the station has its own art; otherwise it sits on art the scene already drew.
    let artKey = null;
    if (cfg.art && ART[cfg.art]) {
      artKey = ART[cfg.art];
      const sprite = this.addProp(artKey, cfg.x, cfg.y, { maxPx: cfg.maxPx, depth: groundDepth(cfg.y) });
      this._stationProps[id] = sprite;
    }
    return this.addInteractable({
      x: cfg.x, y: cfg.y - (cfg.maxPx ? Math.round(cfg.maxPx / 3) : 0),
      icon: null, label: cfg.label, radius: cfg.radius || 64, showNameLabel: true,
      onInteract: () => this._open(id),
    });
  }

  // ── State and dialogs ─────────────────────────────────────────────────

  _state() { return this.registry.get('gameState'); }

  _open(stationId) {
    const dialog = openStation(this._state(), stationId);
    this.registry.set('dialogEvent', dialog);
    this._refreshWorld();
  }

  /** Called by GameContainer when a choice or Continue is pressed. */
  advanceFromDialog(choiceIndex) {
    const dialog = this.registry.get('dialogEvent');
    if (dialog?.step?.type !== 'altiplano') return super.advanceFromDialog(choiceIndex);
    const action = actionForChoice(dialog, choiceIndex);
    if (!action) {
      // A stale index must not close the box on a child who tapped a moving button.
      return undefined;
    }
    this._apply(action);
    return undefined;
  }

  _apply(action) {
    const before = this._state();
    const result = applyAction(before, action, Date.now());
    if (result.state !== before) {
      this.registry.set('gameState', result.state);
      saveGame(result.state);
    }
    const audioMgr = this.registry.get('audioManager');
    for (const fx of result.effects || []) {
      if (fx.type === 'sfx') audioMgr?.playSfx?.(fx.key);
      if (fx.type === 'husbandryBench') this._openHusbandryBench(fx.speciesId);
    }
    if (!before?.regionProgress?.regions?.andes?.completed
      && result.state?.regionProgress?.regions?.andes?.completed) {
      audioMgr?.playSfx?.('andes_region_complete');
    }
    this.registry.set('dialogEvent', result.dialog || null);
    this._refreshWorld();
  }

  // ── Jamilla's herd bench (a React panel over the scene) ───────────────

  /** The world holds still and lets go of the arrow keys, so the slider gets them. */
  _openHusbandryBench(speciesId) {
    this.input.keyboard.resetKeys();
    this.input.keyboard.disableGlobalCapture();
    this.registry.set('sceneModalOpen', true);
    this.registry.set('husbandryBench', { speciesId, sceneKey: SCENE_KEY });
    this.scene.pause();
  }

  closeHusbandryBench() {
    if (!this.registry.get('husbandryBench')) return;
    this.registry.set('husbandryBench', null);
    this.registry.set('sceneModalOpen', false);
    this.input.keyboard.enableGlobalCapture();
    if (this.scene.isPaused()) this.scene.resume();
  }

  /** Called by the panel's Finish button with {speciesId, conceptId, predictedCorrect}. */
  finishHusbandry(payload) {
    this.closeHusbandryBench();
    this._apply({ t: 'andes_herd_done', ...payload });
  }

  /** Redraw what depends on state: the two ropes and the brine jar. */
  _refreshWorld() {
    const st = this._state();
    if (!st) return;
    this._setRope(this._gateObjects.gate, !isSituationDone(st, 'gate_arrive'));
    this._setGateLeaf(!isSituationDone(st, 'gate_arrive'));
    this._setRope(this._gateObjects.pond, !pondsOpen(st));
    const taken = getAltiplanoState(st).samplesTaken.brine || (st.inventory || []).includes(ITEM_IDS.brine);
    this._stationProps.brine?.setVisible(!taken);
  }

  /**
   * The drawn gate must agree with what the child can walk through: closed, the whole gate shows; open,
   * only the two stone-and-timber posts stay and the rails are gone (the same texture, cropped twice).
   */
  _setGateLeaf(closed) {
    const g = this._coopGate;
    if (!g) return;
    const frameW = g.frame.width;
    const frameH = g.frame.height;
    const post = Math.round(frameW * 0.17);
    const leaf = frameW - 2 * post;
    if (closed) {
      g.setCrop();
      this._coopGateLeaf?.setVisible(false);
      this._coopGateRight?.setVisible(false);
      return;
    }
    g.setCrop(0, 0, post, frameH);
    // A cropped image keeps each part where it was, so a clone at the gate's own left edge shows its crop in place.
    const left = g.x - g.displayWidth / 2;
    const sx = g.scaleX;
    const clone = (x, scaleX, cropX, cropW) => this.add.image(x, g.y, g.texture.key)
      .setOrigin(0, g.originY).setScale(scaleX, g.scaleY).setDepth(g.depth).setCrop(cropX, 0, cropW, frameH);
    // The leaf swings open against the left post: seen end-on it is the same board, squeezed narrow.
    const leafScale = sx * 0.22;
    if (!this._coopGateLeaf) this._coopGateLeaf = clone(left + post * sx - post * leafScale, leafScale, post, leaf);
    if (!this._coopGateRight) this._coopGateRight = clone(left, sx, frameW - post, post);
    this._coopGateLeaf.setVisible(true);
    this._coopGateRight.setVisible(true);
  }

  _setRope(rope, closed) {
    if (!rope) return;
    rope.open = !closed;
    for (const sp of rope.sprites || []) sp.setVisible(closed);
    if (rope.wall?.body) rope.wall.body.enable = closed;
  }

  /** Test and QA read-out: where every station is on screen, and what is open. */
  debugState() {
    const st = this._state();
    return {
      gateOpen: Boolean(this._gateObjects?.gate?.open),
      pondOpen: Boolean(this._gateObjects?.pond?.open),
      stations: (this._interactables || []).map((i) => ({ label: i.label, x: i.x, y: i.y, radius: i.radius })),
      player: this.player?.sprite ? { x: this.player.sprite.x, y: this.player.sprite.y } : null,
      altiplano: getAltiplanoState(st),
    };
  }

  setupChallenges() { /* The language and the ride are the challenge; no quiz boxes here. */ }
}

registerSceneHmr(SCENE_KEY, import.meta.hot, AltiplanoScene);
