/**
 * driveTrainRig.js: a bike on the orange rear-wheel lift stand.
 *
 * The lesson this carries: the chain is what makes the wheel go. Turn
 * the pedals and the chain moves and the raised rear wheel spins; stop
 * and the wheel coasts on; pedal backwards and the chain runs back but
 * the wheel does not follow; take the chain off and the pedals turn
 * nothing at all.
 *
 * This file is the model and the hookup. It has NO art in it and draws
 * nothing by itself. The stand, the bike and the spin frames are art
 * the owner has not picked yet (SHOWCASE_SLOTS below), and until every
 * one of them is a loaded texture `mountShowcase` returns null and the
 * garage stays exactly as it is. There is no stand-in.
 *
 * Why frames and not a turning picture: on this game's settings a
 * rotated Image does not draw whole (see systems/atmosphere.js, "No
 * plant sway"). So the wheel, the crank and the chain are each a strip
 * of painted frames, and the model below says which frame to show.
 */

import { ACT1_ART, ACT1_SHOWCASE_SHEETS, ART, addArt, hasArt } from '../../../game/assets/act1Art.js';

const TAU = Math.PI * 2;

/** A kid's single-speed: one turn of the pedals is two of the wheel. */
export const DRIVETRAIN = Object.freeze({
  chainringTeeth: 32,
  cogTeeth: 16,
  /** How long the raised wheel takes to lose most of its spin, ms. */
  coastMs: 2600,
  /** Below this the wheel is treated as stopped, radians per ms. */
  restSpeed: 0.00005,
});

/**
 * The stand, in art pixels at 1x. The arms hold the chainstays; the
 * front tyre is on the floor and the rear tyre is clear of it.
 */
export const STAND = Object.freeze({
  /** Air under the rear tyre. Must be seen, so never under 4. */
  rearGapPx: 6,
  frontGapPx: 0,
  /** Axle to axle on the kid's bike sheet. */
  wheelbasePx: 96,
});

/**
 * Art the showcase needs, by texture key. All of it is pending.
 * `frames` is the strip length; `symmetry` is how many times the
 * picture repeats in one turn (a 12-spoke wheel looks the same every
 * 30 degrees, so 8 frames cover 30 degrees, not 360).
 */
export const SHOWCASE_SLOTS = Object.freeze({
  stand: Object.freeze({ key: ART.showcase_stand, frames: 1 }),
  bike: Object.freeze({ key: ART.showcase_bike_on_stand, frames: 1 }),
  wheel: Object.freeze({ key: ACT1_SHOWCASE_SHEETS.showcase_rear_wheel_spin.key, frames: ACT1_SHOWCASE_SHEETS.showcase_rear_wheel_spin.frames, symmetry: 12 }),
  crank: Object.freeze({ key: ACT1_SHOWCASE_SHEETS.showcase_crank_turn.key, frames: ACT1_SHOWCASE_SHEETS.showcase_crank_turn.frames, symmetry: 1 }),
  chain: Object.freeze({ key: ACT1_SHOWCASE_SHEETS.showcase_chain_run.key, frames: ACT1_SHOWCASE_SHEETS.showcase_chain_run.frames }),
});

/** A drivetrain at rest. `seated: false` is a chain that has come off. */
export function createDriveTrain({ seated = true } = {}) {
  return {
    crank: 0, wheel: 0, wheelSpeed: 0, chainLinks: 0, seated, driving: false,
  };
}

/** Wheel turns per pedal turn. */
export function gearRatio(drive = DRIVETRAIN) {
  return drive.chainringTeeth / drive.cogTeeth;
}

/**
 * Move the drivetrain on by one frame.
 *
 * @param state       from createDriveTrain or the last step
 * @param crankDelta  how far the pedals turned this frame, radians
 *                    (positive is forwards)
 * @param dtMs        frame time
 * @returns a new state; the old one is not changed
 */
export function stepDriveTrain(state, crankDelta, dtMs, drive = DRIVETRAIN) {
  const dt = Math.max(dtMs, 0.0001);
  const next = { ...state, crank: state.crank + crankDelta, driving: false };

  // The chain runs with the chainring in both directions, when it is on.
  if (state.seated) {
    next.chainLinks = state.chainLinks + (crankDelta / TAU) * drive.chainringTeeth;
  }

  // The freewheel: the chain can only push the wheel forwards, and
  // only when it is asking for more speed than the wheel already has.
  const asked = state.seated && crankDelta > 0 ? (crankDelta * gearRatio(drive)) / dt : 0;
  // (A hair of tolerance, so the last sliver of a pedal stroke still counts as driving.)
  if (asked > 0 && asked >= state.wheelSpeed * (1 - 1e-6)) {
    next.wheelSpeed = asked;
    next.driving = true;
  } else {
    const kept = state.wheelSpeed * Math.exp(-dt / drive.coastMs);
    next.wheelSpeed = kept < drive.restSpeed ? 0 : kept;
  }
  next.wheel = state.wheel + next.wheelSpeed * dt;
  return next;
}

/**
 * Which frame of a strip shows this angle. With `symmetry` n the strip
 * covers one n-th of a turn and repeats.
 */
export function frameFor(angle, frames, symmetry = 1) {
  if (!(frames > 1)) return 0;
  const span = TAU / Math.max(1, symmetry);
  const within = ((angle % span) + span) % span;
  return Math.min(frames - 1, Math.floor((within / span) * frames));
}

/** Which frame of the chain strip: one frame per fraction of a link. */
export function chainFrame(chainLinks, frames) {
  if (!(frames > 1)) return 0;
  const within = ((chainLinks % 1) + 1) % 1;
  return Math.min(frames - 1, Math.floor(within * frames));
}

/**
 * Where the two tyres sit over the floor, and how far the bike leans
 * forward because its back end is lifted.
 */
export function standPose(stand = STAND) {
  const rise = stand.rearGapPx - stand.frontGapPx;
  return {
    rearGapPx: stand.rearGapPx,
    frontGapPx: stand.frontGapPx,
    pitchRad: Math.asin(Math.max(-1, Math.min(1, rise / stand.wheelbasePx))),
  };
}

/** True when every showcase picture is a loaded texture. */
export function showcaseArtReady(scene, slots = SHOWCASE_SLOTS) {
  const textures = scene?.textures;
  if (!textures || typeof textures.exists !== 'function') return false;
  return Object.values(slots).every((slot) => textures.exists(slot.key));
}

/** Is the showcase asked for? `?showcase` in the address; off otherwise. */
export function showcaseEnabled() {
  try {
    const search = globalThis.location?.search;
    return Boolean(search && new URLSearchParams(search).has('showcase'));
  } catch {
    return false;
  }
}

/**
 * Put the frames for a drivetrain state onto its three pictures.
 * `parts` are objects with `setFrame` (Phaser sprites).
 */
export function poseDriveTrain(parts, state, slots = SHOWCASE_SLOTS) {
  parts.wheel?.setFrame(frameFor(state.wheel, slots.wheel.frames, slots.wheel.symmetry));
  parts.crank?.setFrame(frameFor(state.crank, slots.crank.frames, slots.crank.symmetry));
  parts.chain?.setFrame(chainFrame(state.chainLinks, slots.chain.frames));
  return parts;
}

/**
 * Stand the bike on its stand at (x, floorY) and return a rig the scene
 * can pedal. Returns null, and adds nothing, unless the showcase is
 * asked for AND all of its art is loaded.
 *
 * rig.pedal(turns, ms)  turn the pedals this many times over this long
 * rig.setSeated(bool)   put the chain on or take it off
 * rig.state             the drivetrain right now
 */
export function mountShowcase(scene, { x, floorY, depth = 3, enabled = showcaseEnabled(), slots = SHOWCASE_SLOTS } = {}) {
  if (!enabled || !showcaseArtReady(scene, slots)) return null;
  const pose = standPose();
  // All 5 showcase layers share the 128x112 canvas with bottom-center (0.5, 1)
  // on the floor line (y = 111) and the 6 px rear lift painted into the art.
  const placeImage = (key, layerDepth) => (
    ACT1_ART[key]
      ? addArt(scene, key, x, floorY, { anchor: 'ground', depth: layerDepth })
      : scene.add.image(x, floorY, key).setOrigin(0.5, 1).setDepth(layerDepth)
  );
  const stand = placeImage(slots.stand.key, depth);
  const bike = placeImage(slots.bike.key, depth + 1);
  const parts = {
    wheel: scene.add.sprite(x, floorY, slots.wheel.key, 0).setOrigin(0.5, 1).setDepth(depth + 1),
    chain: scene.add.sprite(x, floorY, slots.chain.key, 0).setOrigin(0.5, 1).setDepth(depth + 2),
    crank: scene.add.sprite(x, floorY, slots.crank.key, 0).setOrigin(0.5, 1).setDepth(depth + 3),
  };
  const rig = {
    stand, bike, parts, pose, state: createDriveTrain(), pending: 0, rate: 0,
    pedal(turns = 1, ms = 900) {
      rig.pending += turns * TAU;
      rig.rate = (turns * TAU) / Math.max(1, ms);
    },
    setSeated(seated) {
      rig.state = { ...rig.state, seated: Boolean(seated) };
    },
    update(_time, dtMs) {
      const want = Math.sign(rig.pending) * Math.min(Math.abs(rig.pending), Math.abs(rig.rate) * dtMs);
      rig.pending -= want;
      rig.state = stepDriveTrain(rig.state, want, dtMs);
      poseDriveTrain(parts, rig.state, slots);
    },
    destroy() {
      scene.events.off('update', rig.update);
      [stand, bike, parts.wheel, parts.chain, parts.crank].forEach((o) => o.destroy());
    },
  };
  scene.events.on('update', rig.update);
  scene.events.once('shutdown', () => scene.events.off('update', rig.update));
  return rig;
}
