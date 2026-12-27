/**
 * Companion system — someone who walks with the player.
 *
 * Today: Jamilla, Zuzu's older sister in Act 1. She appears beside him in
 * the neighborhood, the desert and at the lake, and can be talked to. She
 * is NOT a second controllable character, and she does not fight, fetch,
 * or replace the bike, the lab or the quest engine. Her lines live in
 * `data/companions.js`. She does give quests (the Act 1 biology ones), but
 * not from here: this module only mounts and moves her, and what happens
 * when the child talks to her is `systems/companionQuestTurn.js`.
 *
 * Scales to: any later travelling companion. The follow behaviour, the
 * sheet-driven sprite and the save record are companion-agnostic; who is
 * following comes from `data/companions.js`.
 *
 * World-model primitive integration (arc.md §8.1):
 * - Environmental primitives consulted: none. The companion follows the
 *   player in scene-local pixels; she does not read biome or terrain, and
 *   she does not place landmarks (§8.3/§8.6 do not apply).
 * - Progression primitives updated: none. Mounting or talking to a
 *   companion writes no discovery state, no knowledge state (§8.5 gating
 *   respected — this module never queries the knowledge-state API) and no
 *   quest state. Language practice is recorded by `languageLayer.js` when
 *   the player practises a card, not by this module.
 * - Act 1 -> Act 3 scaling: one code path for every act. No act-specific
 *   branch (§8.2); a new companion is a data row, not a new code path.
 *
 * No scene imports.
 */

import { ACT1_CHARACTER_SHEETS, sheetFrame, groundDepth } from '../../../game/assets/act1Art.js';
import { CHARACTER_PIXEL_SCALE } from '../../../game/art/artConfig.js';
import {
  COMPANION_LABEL_DEPTH, COMPANION_PROMPT_DEPTH,
} from './labelLayout.js';
import { formatInteractPrompt } from '../ui/interactPrompt.js';

/** How far behind the player the companion settles, in pixels. */
export const COMPANION_FOLLOW_DISTANCE = 96;
/** Minimum personal-space separation so she never stands on top of Zuzu. */
export const COMPANION_MIN_SEPARATION = 76;
/** Deliberate talk-prompt radius (strictly tighter than follow distance so trailing never spams Talk). */
export const COMPANION_TALK_PROMPT_RADIUS = 86;
/** Quiet window after closing a companion chat before Talk reappears. */
export const COMPANION_PROMPT_COOLDOWN_MS = 3500;

/**
 * Pure check for whether the companion's floating Talk chip should show.
 */
export function shouldShowCompanionPrompt({
  dist,
  otherPrompting = false,
  now = 0,
  lastTalkedAt = 0,
}) {
  if (otherPrompting) return false;
  if (!(dist < COMPANION_TALK_PROMPT_RADIUS)) return false;
  if (lastTalkedAt && now - lastTalkedAt < COMPANION_PROMPT_COOLDOWN_MS) return false;
  return true;
}
/**
 * Where the "Talk" chip goes. Above her head, unless a world sign is there:
 * signs are drawn over the chip, and at the west gate of Home Street the
 * words were behind the "Back to Garage" board. Then it goes under her name
 * tag, beside the sign or above it, whichever is clear first.
 *
 * @param {{x:number,y:number}} feet the companion's position
 * @param {{width:number,height:number}} chip
 * @param {Array<{left:number,top:number,right:number,bottom:number}>} [signs]
 * @returns {{x:number,y:number}} the chip's centre
 */
export function placeCompanionPrompt(feet, chip, signs = []) {
  const halfW = chip.width / 2;
  const halfH = chip.height / 2;
  const hits = (at) => signs.find((s) => at.x - halfW < s.right && s.left < at.x + halfW
    && at.y - halfH < s.bottom && s.top < at.y + halfH);
  const usual = { x: feet.x, y: feet.y - 70 };
  const sign = hits(usual);
  if (!sign) return usual;
  const x = Math.max(feet.x, halfW + 4);
  const candidates = [
    { x, y: feet.y + 34 + halfH },
    { x: sign.right + halfW + 4, y: usual.y },
    { x, y: sign.top - halfH - 4 },
  ];
  return candidates.find((at) => !hits(at)) || candidates[2];
}

const FOLLOW_DISTANCE = COMPANION_FOLLOW_DISTANCE;
/** Beyond this, she hurries to catch up. */
const CATCH_UP_DISTANCE = 190;
/** Below this player speed she stops walking and idles. */
const MOVING_SPEED = 12;
/** Walk-cycle frames per second. */
const WALK_FPS = 7;

/**
 * Pure per-frame step for a trailing companion.
 * Maintains comfortable spacing behind the player and gently steps away if
 * the player walks directly onto the companion.
 */
export function stepCompanionPosition(pos, target, delta, avoidHotspots = []) {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);

  let nextX = pos.x;
  let nextY = pos.y;
  let moving = false;

  if (dist < COMPANION_MIN_SEPARATION) {
    const ux = dist > 0.5 ? -dx / dist : -0.94;
    const uy = dist > 0.5 ? -dy / dist : 0.34;
    const step = (95 * delta) / 1000;
    const travel = Math.min(step, COMPANION_MIN_SEPARATION - dist);
    nextX = pos.x + ux * travel;
    nextY = pos.y + uy * travel;
    moving = travel > (MOVING_SPEED * delta) / 1000;
  } else if (dist > FOLLOW_DISTANCE) {
    const speed = dist > CATCH_UP_DISTANCE ? 150 : 95;
    const step = (speed * delta) / 1000;
    const travel = Math.min(step, dist - FOLLOW_DISTANCE);
    nextX = pos.x + (dx / dist) * travel;
    nextY = pos.y + (dy / dist) * travel;
    moving = travel > (MOVING_SPEED * delta) / 1000;
  }

  // Keep companion clear of interactable hotspots (GPS posts, docks, signs, exits)
  // so she never stands on top of a prop or steals its prompt area.
  if (Array.isArray(avoidHotspots) && avoidHotspots.length > 0) {
    for (const obs of avoidHotspots) {
      if (!obs || typeof obs.x !== 'number' || typeof obs.y !== 'number') continue;
      const clearance = Math.max(56, obs.radius || 65);
      const odx = nextX - obs.x;
      const ody = nextY - obs.y;
      const odist = Math.hypot(odx, ody);
      if (odist < clearance) {
        // Prefer stepping away from the hotspot (and slightly south/left if centered)
        const ux = odist > 0.5 ? odx / odist : -0.78;
        const uy = odist > 0.5 ? ody / odist : 0.62;
        const nudge = Math.min((120 * delta) / 1000, clearance - odist);
        nextX += ux * nudge;
        nextY += uy * nudge;
        if (nudge > (MOVING_SPEED * delta) / 1000) moving = true;
      }
    }
  }

  return { x: nextX, y: nextY, moving };
}

// Sheet row order for the Act 1 companion sheets. jamilla_walk is in Zuzu's
// walk order (down, left, right, up); jamilla_idle is in Zuzu's idle order
// (down, right, left, up).
const WALK_ROWS = { down: 0, left: 1, right: 2, up: 3 };
const IDLE_ROWS = { down: 0, right: 1, left: 2, up: 3 };

/**
 * Mount a companion in a scene.
 *
 * Safe to call from any scene's createWorld(); returns null when the
 * companion's art is not loaded, so a scene never half-builds her.
 *
 * @param {Phaser.Scene} scene
 * @param {object} config
 * @param {string} config.id            companion id (e.g. 'jamilla')
 * @param {string} config.name          display name
 * @param {string} config.walkSheet     character-sheet slot for walking
 * @param {string} config.idleSheet     character-sheet slot for idling
 * @param {number} config.x             spawn x
 * @param {number} config.y             spawn y
 * @param {function} [config.onInteract] called when the player talks to her
 * @returns {object|null} the companion handle, or null if art is missing
 */
export function mountCompanion(scene, config) {
  const walk = ACT1_CHARACTER_SHEETS[config.walkSheet];
  const idle = ACT1_CHARACTER_SHEETS[config.idleSheet];
  if (!walk || !idle) return null;
  if (!scene.textures?.exists?.(walk.key) || !scene.textures.exists(idle.key)) return null;

  const originY = idle.feetY / idle.frameHeight;

  const shadow = scene.add.ellipse(config.x, config.y, 28, 8, 0x000000, 0.2)
    .setDepth(groundDepth(config.y) - 0.5);

  const sprite = scene.add.sprite(config.x, config.y, idle.key, sheetFrame(config.idleSheet, 0))
    .setOrigin(0.5, originY)
    .setScale(CHARACTER_PIXEL_SCALE)
    .setDepth(groundDepth(config.y));

  const label = scene.add.text(config.x, config.y + 12, config.name, {
    fontSize: '12px',
    fontFamily: 'sans-serif',
    fontStyle: 'bold',
    color: '#1e293b',
    backgroundColor: 'rgba(255,255,255,0.85)',
    padding: { x: 5, y: 2 },
  }).setOrigin(0.5, 0).setDepth(COMPANION_LABEL_DEPTH);

  const prompt = scene.add.text(config.x, config.y - 70, formatInteractPrompt('Talk', { scene }), {
    fontSize: '12px',
    fontFamily: 'sans-serif',
    color: '#ffffff',
    backgroundColor: '#1e293b',
    padding: { x: 6, y: 3 },
  }).setOrigin(0.5).setDepth(COMPANION_PROMPT_DEPTH).setVisible(false);

  const companion = {
    id: config.id,
    name: config.name,
    sprite,
    shadow,
    label,
    prompt,
    onInteract: config.onInteract || (() => {}),
    _facing: 'down',
    _state: 'idle',
    _frameTime: 0,
    _frameIndex: 0,
    _nearby: false,

    /** True when the player is close enough to talk. */
    isNearby() { return this._nearby; },

    /** Called by the scene when the player presses the action key. */
    interact() { if (this._nearby) this.onInteract(); },

    /**
     * Follow the player. Call from the scene's update().
     * @param {{x:number,y:number}} target the player sprite
     * @param {number} delta ms since the last frame
     * @param {Array} [avoidHotspots] spots she steps away from
     * @param {{x:number,y:number,quiet?:boolean}|null} [hold] wait here
     *   instead of following (e.g. clear of a build site). She is placed
     *   there at once, so she never walks across what she is clearing.
     *   `quiet` also withholds the Talk chip and E.
     */
    update(target, delta, avoidHotspots = [], hold = null) {
      if (!target) return;
      if (hold) {
        sprite.x = hold.x;
        sprite.y = hold.y;
      }
      const dx = target.x - sprite.x;
      const dy = target.y - sprite.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      this._nearby = !hold?.quiet && dist < 105;
      // She follows Zuzu everywhere, so her "Talk" chip was permanently in
      // the same patch of screen as whatever prop prompt was showing — and
      // it promised an action E would not perform, because a prop you walk
      // up to beats a friend who walks up to you (see
      // LocalSceneBase._handleActionKey). Yield while a prop is prompting.
      // ...and to an NPC for the same reason: `_handleActionKey` tries
      // NPCs first, then props, then her. Two "Talk" chips on screen told
      // the child E would reach either one.
      const registry = scene.registry;
      // ...and to an exit/door: exits are E candidates too, and when an
      // exit wins, E takes the exit, so her "Talk" chip must not promise
      // a talk that E will not perform (LocalSceneBase sets
      // exitPromptVisible when the winning target is an exit).
      const otherPrompting = registry?.get?.('worldTargetNearby') === true
        || registry?.get?.('propPromptVisible') === true
        || registry?.get?.('npcPromptVisible') === true
        || registry?.get?.('exitPromptVisible') === true;
      prompt.setVisible(this._nearby && !otherPrompting);
      const talkedMap = registry?.get?.('companionTalkedAt') || {};
      const lastTalkedAt = talkedMap[config.id] || 0;
      if (prompt.visible && !shouldShowCompanionPrompt({
        dist,
        otherPrompting,
        now: Date.now(),
        lastTalkedAt,
      })) {
        prompt.setVisible(false);
      }

      const nextPos = hold
        ? { x: hold.x, y: hold.y, moving: false }
        : stepCompanionPosition(sprite, target, delta, avoidHotspots);
      sprite.x = nextPos.x;
      sprite.y = nextPos.y;
      this._setState(nextPos.moving ? 'walk' : 'idle');

      // Face whichever axis dominates.
      if (Math.abs(dx) > Math.abs(dy)) this._facing = dx < 0 ? 'left' : 'right';
      else this._facing = dy < 0 ? 'up' : 'down';

      this._advanceFrame(delta);

      // Keep the shadow, label and prompt with her, and depth-sort by feet.
      shadow.setPosition(sprite.x, sprite.y);
      label.setPosition(sprite.x, sprite.y + 12);
      const chipAt = placeCompanionPrompt(sprite, prompt, scene._worldSignRects);
      prompt.setPosition(chipAt.x, chipAt.y);
      sprite.setDepth(groundDepth(sprite.y));
      shadow.setDepth(groundDepth(sprite.y) - 0.5);
    },

    _setState(next) {
      if (this._state === next) return;
      this._state = next;
      this._frameIndex = 0;
      this._frameTime = 0;
    },

    _advanceFrame(delta) {
      if (this._state === 'walk') {
        this._frameTime += delta;
        const frameMs = 1000 / WALK_FPS;
        if (this._frameTime >= frameMs) {
          this._frameTime -= frameMs;
          this._frameIndex = (this._frameIndex + 1) % walk.cols;
        }
        const row = WALK_ROWS[this._facing] ?? 0;
        sprite.setTexture(walk.key, row * walk.cols + this._frameIndex);
      } else {
        const row = IDLE_ROWS[this._facing] ?? 0;
        sprite.setTexture(idle.key, row * idle.cols);
      }
    },

    destroy() {
      sprite.destroy();
      shadow.destroy();
      label.destroy();
      prompt.destroy();
    },
  };

  return companion;
}

