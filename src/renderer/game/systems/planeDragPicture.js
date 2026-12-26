/**
 * Where the pieces of the boxy-or-sleek picture sit inside its field rect:
 * the plane with its wing and wheels, the three meters and the rain cloud.
 *
 * Pure. No Phaser, so the tests can check that nothing covers anything.
 */

export const METER_BOXES = Object.freeze({ top: 26, step: 16, h: 10, left: 0.3, w: 0.3 });

/** The cloud's reach around its centre. */
export const CLOUD_REACH = Object.freeze({ left: 34, right: 31, up: 18, down: 20 });

/** The grass line. */
export const groundY = (f) => f.y + f.h * 0.86;

/** Highest point of the plane: the tail fin. */
export const TAIL = 8;

/**
 * Where the plane's middle is, `t` of the way through a flight at `speed`
 * (null: still waiting). A plane too slow to beat the rain stays on its wheels.
 */
export function planeAt(f, shape, speed, t) {
  const flying = speed !== null;
  const climb = flying && speed >= 3 ? f.h * 0.03 * t : 0;
  return { x: f.x + f.w * 0.12 + (flying ? f.w * 0.11 * speed * t : 0), y: groundY(f) - dragPlane(shape).ride - climb };
}

export function meterBox(f, i) {
  const m = METER_BOXES;
  return { x: f.x + f.w * m.left, y: f.y + m.top + i * m.step, w: f.w * m.w, h: m.h };
}

/** Under the meters, drifting left toward a plane that is too slow. */
export function cloudAt(f, late, t) {
  const meters = meterBox(f, 2);
  const x = f.x + Math.min(f.w * 0.92, f.w - CLOUD_REACH.right - 3);
  return { x: x - (late ? f.w * 0.3 * t : 0), y: meters.y + meters.h + CLOUD_REACH.up + 4 };
}

/**
 * The plane around its own middle (0, 0), nose to the right. Boxy is tall
 * and square; sleek is long and thin. The wing hangs below the crates.
 */
export function dragPlane(shape) {
  const h = 34 - shape * 5;
  const w = 50 + shape * 7;
  const top = Math.min(9, h / 2 - 1);
  return {
    w,
    h,
    wing: [[-2, top], [16, top], [-10, top + 16], [-24, top + 16]],
    wheels: { xs: [-w / 2 + 8, w / 2 - 8], y: 22, r: 4 },
    /** How far the plane's middle rides above the ground. */
    ride: 26,
  };
}
