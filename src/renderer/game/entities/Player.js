/**
 * Player entity — Zuzu character with procedural walk animation.
 *
 * Body parts are separate Graphics objects so limbs can move independently.
 * A simple state machine drives idle/walk states with velocity-synced
 * stride frequency, arm swing, body bob, and foot-contact dust particles.
 *
 * Desktop: arrow keys / WASD.  Mobile: virtual joystick.
 */

import Phaser from 'phaser';
import { createZuzu } from '../../../game/characters/createZuzu.js';
import { CHARACTER_PIXEL_SCALE, INTEGER_ZOOM } from '../../../game/art/artConfig.js';
import {
  feetOffset, nameTagOffset, PLAYER_LABEL_DEPTH,
} from '../systems/labelLayout.js';

const SPEED = 300;

// ── Walk animation constants ────────────────────────────────────────────────
const BASE_WALK_SPEED = 300;   // reference speed for 1× animation playback
const STRIDE_FREQ = 0.012;     // base stride frequency (radians per ms)
const LEG_AMPLITUDE = 4;       // max leg Y offset in pixels
const ARM_AMPLITUDE = 3;       // max arm Y offset
const BOB_AMPLITUDE = 1.5;     // torso vertical bob
const ANIM_SPEED_MIN = 0.5;    // slowest animation multiplier
const ANIM_SPEED_MAX = 2.0;    // fastest animation multiplier
const IDLE_LERP = 0.15;        // how fast limbs return to rest (0–1)
const DUST_INTERVAL = 260;     // ms between dust puffs



/** Milliseconds between footstep sounds while walking. */
const FOOTSTEP_MS = 330;

export default class Player {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x - spawn x
   * @param {number} y - spawn y
   */
  constructor(scene, x, y) {
    this.scene = scene;
    this.facing = 'down';

    // Animation state
    this._state = 'idle';        // 'idle' | 'walk'
    this._stridePhase = 0;       // current walk cycle phase (radians)
    this._limbOffsets = { leftLeg: 0, rightLeg: 0, leftArm: 0, rightArm: 0, bob: 0 };
    this._lastDustTime = 0;
    this._lastFootDown = false;  // tracks foot-contact edge for dust trigger
    this._currentSpeed = 0;      // smoothed speed for animation

    // Container holds all body parts
    this.container = scene.add.container(x, y);
    this._buildCharacter();
    // Pixel-art Zuzu is drawn at the shared character scale; the vector
    // fallback keeps its own 1.65 tuning.
    this._bodyScale = this._usesAtlasAvatar ? CHARACTER_PIXEL_SCALE : 1.65;
    this.container.setScale(this._bodyScale);
    this.container.setDepth(6);

    // The art is anchored on its feet baseline, the hitbox is not; see
    // systems/labelLayout.js.
    this._feetOffset = feetOffset(this._usesAtlasAvatar);
    this._labelOffset = nameTagOffset(this._usesAtlasAvatar);

    // Shadow under character for grounding
    this._shadow = scene.add.ellipse(x, y + this._feetOffset, 28, 8, 0x000000, 0.18);
    this._shadow.setDepth(5);

    // Invisible physics hitbox
    this.sprite = scene.add.rectangle(x, y, 36, 50, 0x000000, 0);
    scene.physics.add.existing(this.sprite);
    this.sprite.body.setCollideWorldBounds(true);
    this.sprite.setDepth(6);

    // Name label, just under the feet — the same relationship `Npc.js`
    // uses (FEET_OFFSET + 10). At +42 it floated clear of the sprite and
    // landed on other labels, Jamilla's among them.
    this.label = scene.add.text(x, y + this._labelOffset, 'Zuzu', {
      fontSize: '13px',
      fontFamily: 'sans-serif',
      fontStyle: 'bold',
      color: '#1e3a5f',
      align: 'center',
      stroke: '#ffffff',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(7);

    // --- Input ----------------------------------------------------------------
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    this.joystick = { x: 0, y: 0 };
  }

  // ── Build character from separate limb Graphics ───────────────────────────

  _buildCharacter() {
    const avatar = createZuzu(this.scene, 0, 0, {
      outfit: 'default_adventure',
      helmet: true,
      scale: 1,
      useAtlas: true,
      shadow: false,
    });
    this._avatar = avatar;
    this.container.add(avatar.container);
    this._usesAtlasAvatar = !avatar.parts;
    if (avatar.parts) {
      this._leftLeg = avatar.parts.leftLeg;
      this._rightLeg = avatar.parts.rightLeg;
      this._torso = avatar.parts.torso;
      this._leftArm = avatar.parts.leftArm;
      this._rightArm = avatar.parts.rightArm;
      this._head = avatar.parts.head;
    } else {
      this._leftLeg = this._rightLeg = this._torso = this._leftArm = this._rightArm = this._head = avatar.container;
    }

    // Store rest positions so animation offsets are relative
    this._restY = {
      leftLeg: this._leftLeg.y,
      rightLeg: this._rightLeg.y,
      leftArm: this._leftArm.y,
      rightArm: this._rightArm.y,
      torso: this._torso.y,
      head: this._head.y,
    };
  }

  _createLeftLeg() {
    const g = this.scene.add.graphics();
    // Patterned blue shorts, simplified so they read at map scale.
    g.fillStyle(0x0b4f8f);
    g.fillRoundedRect(-8, 7, 7, 13, 2);
    g.fillStyle(0x22d3ee, 0.9);
    g.fillTriangle(-7, 10, -2, 12, -7, 15);
    g.fillStyle(0xf97316, 0.85);
    g.fillRect(-7, 16, 4, 2);
    // Bright sneaker
    g.fillStyle(0x1e3a5f);
    g.fillRoundedRect(-10, 19, 11, 6, 3);
    g.fillStyle(0x22d3ee);
    g.fillRoundedRect(-9, 19, 7, 3, 2);
    g.lineStyle(1, 0xffffff, 0.75);
    g.lineBetween(-8, 22, 0, 22);
    this.container.add(g);
    return g;
  }

  _createRightLeg() {
    const g = this.scene.add.graphics();
    g.fillStyle(0x0b4f8f);
    g.fillRoundedRect(1, 7, 7, 13, 2);
    g.fillStyle(0x22d3ee, 0.9);
    g.fillTriangle(2, 10, 7, 9, 5, 15);
    g.fillStyle(0xf97316, 0.85);
    g.fillRect(3, 16, 4, 2);
    g.fillStyle(0x1e3a5f);
    g.fillRoundedRect(0, 19, 11, 6, 3);
    g.fillStyle(0x22d3ee);
    g.fillRoundedRect(3, 19, 7, 3, 2);
    g.lineStyle(1, 0xffffff, 0.75);
    g.lineBetween(1, 22, 9, 22);
    this.container.add(g);
    return g;
  }

  _createTorso() {
    const g = this.scene.add.graphics();
    // Yellow tie-dye shirt. Broad shapes beat noisy detail at this scale.
    g.fillStyle(0xfff2bd);
    g.fillRoundedRect(-10, -10, 20, 20, 4);
    g.fillStyle(0xf6b425, 0.82);
    g.fillEllipse(-4, -4, 10, 5);
    g.fillEllipse(5, 2, 11, 5);
    g.fillStyle(0xf59e0b, 0.55);
    g.fillCircle(-1, 6, 3);
    g.lineStyle(1.4, 0xd97706, 0.75);
    g.strokeRoundedRect(-10, -10, 20, 20, 4);
    g.fillStyle(0xffdf7a);
    g.fillRoundedRect(-4, -11, 8, 3, 1);
    g.fillStyle(0x0b4f8f);
    g.fillRoundedRect(-9, 10, 18, 5, 2);
    this.container.add(g);
    return g;
  }

  _createLeftArm() {
    const g = this.scene.add.graphics();
    // Skin
    g.fillStyle(0xf0a77b);
    g.fillRoundedRect(-15, -5, 5, 13, 3);
    // Wristbands from the reference, without the sci-fi prop.
    g.fillStyle(0xfacc15);
    g.fillRoundedRect(-15, 3, 5, 3, 1);
    g.fillStyle(0xf0abfc);
    g.fillRoundedRect(-15, 6, 5, 2, 1);
    g.fillStyle(0xf0a77b);
    g.fillCircle(-12.5, 9, 2.5);
    this.container.add(g);
    return g;
  }

  _createRightArm() {
    const g = this.scene.add.graphics();
    // Skin
    g.fillStyle(0xf0a77b);
    g.fillRoundedRect(10, -5, 5, 13, 3);
    g.fillStyle(0x22d3ee);
    g.fillRoundedRect(10, 3, 5, 3, 1);
    g.fillStyle(0xf0abfc);
    g.fillRoundedRect(10, 6, 5, 2, 1);
    g.fillStyle(0xf0a77b);
    g.fillCircle(12.5, 9, 2.5);
    this.container.add(g);
    return g;
  }

  _createHead() {
    const g = this.scene.add.graphics();

    // Face
    g.fillStyle(0xf0a77b);
    g.fillCircle(0, -18, 9.2);

    // Hair peeking under the helmet.
    g.fillStyle(0x5b2c18);
    g.fillRoundedRect(-8, -23, 16, 7, 4);
    g.fillTriangle(-6, -22, -9, -16, -2, -18);
    g.fillTriangle(0, -23, -3, -16, 4, -18);
    g.fillTriangle(6, -22, 2, -17, 8, -17);

    // Red bike helmet with dark vents.
    g.fillStyle(0x111827);
    g.fillRoundedRect(-12, -24, 24, 5, 3);
    g.fillStyle(0xef2f2f);
    g.beginPath();
    g.arc(0, -23, 12, Math.PI, 0, false);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xff5252);
    g.beginPath();
    g.arc(-2, -25, 9, Math.PI, Math.PI * 1.92, false);
    g.lineTo(-2, -23);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x1f2937);
    g.fillRoundedRect(-8, -29, 3, 7, 2);
    g.fillRoundedRect(-1.5, -31, 3, 8, 2);
    g.fillRoundedRect(5, -29, 3, 7, 2);
    g.fillStyle(0xb91c1c);
    g.fillRoundedRect(-12, -23, 24, 4, 2);

    // Eyes
    g.fillStyle(0x2b160c);
    g.fillCircle(-3.6, -18, 2.3);
    g.fillCircle(3.6, -18, 2.3);
    g.fillStyle(0xffffff);
    g.fillCircle(-2.8, -18.7, 0.65);
    g.fillCircle(4.4, -18.7, 0.65);

    // Smile
    g.lineStyle(1.6, 0x7c2d12);
    g.beginPath();
    g.arc(0, -15, 4, 0.2, Math.PI - 0.2, false);
    g.strokePath();

    // Chin strap
    g.lineStyle(1.4, 0x111827);
    g.beginPath();
    g.moveTo(-10, -20);
    g.lineTo(-7, -12);
    g.strokePath();
    g.beginPath();
    g.moveTo(10, -20);
    g.lineTo(7, -12);
    g.strokePath();
    g.fillStyle(0x111827);
    g.fillRoundedRect(-4, -12, 8, 3, 1);

    this.container.add(g);
    return g;
  }

  // ── Animation state machine ───────────────────────────────────────────────

  /**
   * Transition animation state. Only switches when state actually changes.
   * @param {'idle'|'walk'} newState
   */
  _setState(newState) {
    if (this._state === newState) return;
    this._state = newState;
    if (newState === 'idle') {
      // Reset phase so next walk starts cleanly
      this._stridePhase = 0;
    }
  }

  // ── Procedural walk cycle ─────────────────────────────────────────────────

  /**
   * Advance the walk cycle and apply offsets to limbs.
   * @param {number} dt - delta time in ms
   * @param {number} speed - current movement speed (px/s)
   */
  _animateWalk(dt, speed) {
    if (this._state === 'walk') {
      // Sync animation speed to movement velocity
      const animSpeed = Phaser.Math.Clamp(speed / BASE_WALK_SPEED, ANIM_SPEED_MIN, ANIM_SPEED_MAX);
      this._stridePhase += STRIDE_FREQ * dt * animSpeed;

      const phase = this._stridePhase;

      // Legs alternate: one forward, one back (in top-down, this is Y offset)
      this._limbOffsets.leftLeg = Math.sin(phase) * LEG_AMPLITUDE;
      this._limbOffsets.rightLeg = Math.sin(phase + Math.PI) * LEG_AMPLITUDE; // opposite

      // Arms swing opposite to legs
      this._limbOffsets.leftArm = Math.sin(phase + Math.PI) * ARM_AMPLITUDE;
      this._limbOffsets.rightArm = Math.sin(phase) * ARM_AMPLITUDE;

      // Body bobs at double frequency (once per footstep)
      this._limbOffsets.bob = -Math.abs(Math.sin(phase)) * BOB_AMPLITUDE;

      // Smooth speed tracking for consistent feel
      this._currentSpeed = Phaser.Math.Linear(this._currentSpeed, speed, 0.2);

    } else {
      // Idle: lerp limbs back to rest positions smoothly
      this._limbOffsets.leftLeg = Phaser.Math.Linear(this._limbOffsets.leftLeg, 0, IDLE_LERP);
      this._limbOffsets.rightLeg = Phaser.Math.Linear(this._limbOffsets.rightLeg, 0, IDLE_LERP);
      this._limbOffsets.leftArm = Phaser.Math.Linear(this._limbOffsets.leftArm, 0, IDLE_LERP);
      this._limbOffsets.rightArm = Phaser.Math.Linear(this._limbOffsets.rightArm, 0, IDLE_LERP);
      this._limbOffsets.bob = Phaser.Math.Linear(this._limbOffsets.bob, 0, IDLE_LERP);
      this._currentSpeed = Phaser.Math.Linear(this._currentSpeed, 0, 0.15);
    }

    // Apply offsets to each limb Graphics
    if (this._usesAtlasAvatar) {
      if (this._state === 'walk') {
        this._avatar.playWalk?.(this.facing);
      } else {
        // Stop first. A playing animation writes its own frame every
        // tick, so setting the idle frame underneath it did nothing and
        // Zuzu kept walking on the spot after the key was released
        // (plan 0.10 follow-up).
        this._avatar.stop?.();
        this._avatar.setFacing?.(this.facing);
      }
      return;
    }

    this._leftLeg.y = this._restY.leftLeg + this._limbOffsets.leftLeg;
    this._rightLeg.y = this._restY.rightLeg + this._limbOffsets.rightLeg;
    this._leftArm.y = this._restY.leftArm + this._limbOffsets.leftArm;
    this._rightArm.y = this._restY.rightArm + this._limbOffsets.rightArm;
    this._torso.y = this._restY.torso + this._limbOffsets.bob;
    this._head.y = this._restY.head + this._limbOffsets.bob;
  }

  // ── Foot-contact dust particles ───────────────────────────────────────────

  _emitDust() {
    const now = this.scene.time.now;
    if (now - this._lastDustTime < DUST_INTERVAL) return;

    // Emit on foot-down edge (stride phase crossing zero downward)
    const footDown = Math.sin(this._stridePhase) < -0.7;
    if (footDown && !this._lastFootDown) {
      this._lastDustTime = now;
      this._spawnDustPuff(this.sprite.x, this.sprite.y + 20);
    }
    this._lastFootDown = footDown;
  }

  _spawnDustPuff(wx, wy) {
    // 2–3 small tan circles that fade and rise
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const dx = (Math.random() - 0.5) * 12;
      const puff = this.scene.add.circle(wx + dx, wy, 2 + Math.random() * 2, 0xc9b896, 0.5);
      puff.setDepth(5);
      this.scene.tweens.add({
        targets: puff,
        y: wy - 6 - Math.random() * 4,
        alpha: 0,
        scaleX: 1.5,
        scaleY: 1.5,
        duration: 300 + Math.random() * 150,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  // ── Main update (called from scene) ───────────────────────────────────────

  /**
   * Take the player off the screen and out of the physics world.
   *
   * For a scene that is an instrument rather than a room: a lab rig
   * has no d-pad and nothing to walk to, but the player still spawned
   * on the bench and a keyboard walked him over the controls (review
   * MUST 9). The object stays — the save system, the quest system and
   * the exit zones all reach for scene.player.
   *
   * @param {boolean} hidden
   */
  setHidden(hidden) {
    this.hidden = Boolean(hidden);
    this.container?.setVisible(!hidden);
    this.label?.setVisible(!hidden);
    this._shadow?.setVisible(!hidden);
    this.sprite?.setVisible(!hidden);
    if (this.sprite?.body) this.sprite.body.enable = !hidden;
    return this;
  }

  /** Call from scene update(). Returns { x, y } of current position. */
  update() {
    // Hidden means hidden: no walk animation, no dust, no footsteps,
    // and no answering the keyboard.
    if (this.hidden) return { x: this.sprite?.x ?? 0, y: this.sprite?.y ?? 0 };
    // Guard against the React-unmount race: Phaser can tear down the
    // sprite's physics body mid-frame while an in-flight requestAnimationFrame
    // callback still calls update(). When the user pauses/leaves and re-enters
    // /play, this can fire one or two frames where sprite is technically alive
    // but its body has already been freed. Return a safe stale position.
    if (!this.sprite || !this.sprite.body || !this.sprite.active) {
      return { x: this.sprite?.x ?? 0, y: this.sprite?.y ?? 0 };
    }
    const body = this.sprite.body;
    let vx = 0;
    let vy = 0;

    // Keyboard
    if (this.cursors.left.isDown || this.wasd.left.isDown) vx = -1;
    else if (this.cursors.right.isDown || this.wasd.right.isDown) vx = 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) vy = -1;
    else if (this.cursors.down.isDown || this.wasd.down.isDown) vy = 1;

    // Virtual joystick overrides when active
    if (this.joystick.x !== 0 || this.joystick.y !== 0) {
      vx = this.joystick.x;
      vy = this.joystick.y;
    }

    // Track facing and flip character visually
    if (vx < 0) this.facing = 'left';
    else if (vx > 0) this.facing = 'right';
    if (vy < 0) this.facing = 'up';
    else if (vy > 0) this.facing = 'down';

    // Horizontal flip. The atlas sheets carry their own left/right rows, so
    // only the vector avatar is mirrored (and at its own walking scale).
    if (!this._usesAtlasAvatar) {
      if (vx < 0) this.container.setScale(-1.8, 1.8);
      else if (vx > 0) this.container.setScale(1.8, 1.8);
    }

    // Normalize diagonal speed
    const len = Math.sqrt(vx * vx + vy * vy) || 1;
    body.setVelocity((vx / len) * SPEED, (vy / len) * SPEED);

    // Current movement speed for animation sync
    const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);
    const isMoving = speed > 10;

    // ── Animation state machine ──
    this._setState(isMoving ? 'walk' : 'idle');

    // ── Advance walk cycle ──
    // Use ~16ms as fallback dt if scene doesn't provide delta
    const dt = this.scene.game.loop.delta || 16;
    this._animateWalk(dt, speed);

    // ── Foot-contact dust ──
    if (isMoving) this._emitDust();

    // ── Footsteps ──
    // One soft step about three times a second while he walks, each a
    // little different. The first lands as he sets off, not a beat late.
    if (isMoving) {
      this._stepClock = (this._stepClock ?? FOOTSTEP_MS) + dt;
      if (this._stepClock >= FOOTSTEP_MS) {
        this._stepClock = 0;
        this.scene.registry?.get?.('audioManager')?.playSfx?.('footstep', { vary: true });
      }
    } else {
      this._stepClock = FOOTSTEP_MS;
    }

    // ── Position sync ──
    // Container (visual) follows physics sprite, with walk bob applied.
    //
    // On whole pixels. Zuzu is drawn at 1.1, so which art pixels land on
    // which screen pixels depends on where he stands: at x = 400.25 and
    // x = 400.5 he is two different drawings (448 and 983 pixels of him
    // changed, measured 2026-11-29), and walking flickers between them.
    // On whole positions he is the same drawing every frame. Phaser 4's
    // `vertexRoundMode: 'full'` was tried first and still changed him at
    // every half pixel. The hitbox keeps its exact position.
    const drawX = INTEGER_ZOOM ? Math.round(this.sprite.x) : this.sprite.x;
    const drawY = this.sprite.y + this._limbOffsets.bob;
    this.container.setPosition(drawX, INTEGER_ZOOM ? Math.round(drawY) : drawY);
    this.label.setPosition(this.sprite.x, this.sprite.y + this._labelOffset);

    // Shadow stays flat on ground under character
    this._shadow.setPosition(this.sprite.x, this.sprite.y + this._feetOffset);
    // Y-sort the player into the same band the props and NPCs use
    // (systems/depthSort.js), so he walks in front of what is above him and
    // behind what is below. A fixed depth left him under every prop.
    const depth = 10 + Math.min(39, this.container.y / 26);
    this.container.setDepth(depth);
    this.sprite.setDepth(depth);
    this._shadow.setDepth(depth - 0.5);
    // The name tag is on the shared label layer, not just above Zuzu: at
    // `depth + 0.1` an NPC standing below him drew over it.
    this.label.setDepth(PLAYER_LABEL_DEPTH);

    // Shadow scales subtly with bob to reinforce grounding
    const shadowScale = 1.0 + this._limbOffsets.bob * 0.03;
    this._shadow.setScale(shadowScale, 1);

    return { x: this.sprite.x, y: this.sprite.y };
  }

  setPosition(x, y) {
    this.sprite.setPosition(x, y);
    this.container.setPosition(x, y);
    this.label.setPosition(x, y + this._labelOffset);
    this._shadow.setPosition(x, y + this._feetOffset);
  }

  destroy() {
    this.sprite.destroy();
    this.container.destroy();
    this.label.destroy();
    this._shadow.destroy();
  }
}
