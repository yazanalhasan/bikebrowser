/**
 * Carry a ground rectangle on past the edges of the room it touches.
 *
 * At a whole-number zoom (overnight brief P2) the window is usually wider
 * than the room: a 1280px window shows the 800px garage at zoom 1 with
 * 240px to spare on each side. The standing owner rule (2026-11-26) is
 * that this space is never a dark or brown band. So every ground
 * rectangle that reaches an edge of the room keeps going past it, in its
 * own texture: the street's road runs on, the grass runs on.
 *
 * Only the sides that touch grow. A path that stops short of the wall
 * stays where it is. A rectangle that touches two edges grows on both,
 * which fills the corner between them.
 *
 * Pure, so the rule is testable without a browser.
 *
 * @param {{x: number, y: number, w: number, h: number}} rect top-left anchored
 * @param {{width: number, height: number}} world
 * @param {number} apron how far to carry on, in world px
 * @returns {{x: number, y: number, w: number, h: number,
 *            padLeft: number, padTop: number, padRight: number, padBottom: number}}
 */
export function groundApron(rect, world, apron) {
  const EPS = 0.5;
  const pad = Math.max(0, apron || 0);
  const left = rect.x <= EPS ? pad : 0;
  const top = rect.y <= EPS ? pad : 0;
  const right = rect.x + rect.w >= world.width - EPS ? pad : 0;
  const bottom = rect.y + rect.h >= world.height - EPS ? pad : 0;
  return {
    x: rect.x - left,
    y: rect.y - top,
    w: rect.w + left + right,
    h: rect.h + top + bottom,
    padLeft: left,
    padTop: top,
    padRight: right,
    padBottom: bottom,
  };
}

/**
 * Where a mirrored copy of a painted rectangle goes.
 *
 * `dx` / `dy` are -1, 0 or 1: which side of the original the copy sits
 * on. It is flipped on each axis it moves along, so the edge it shares
 * with the original shows the same row or column of pixels and the join
 * has no seam.
 *
 * @param {{x: number, y: number, w: number, h: number}} shown what the
 *   original shows, in world space, top-left anchored
 * @returns {{x: number, y: number, flipX: boolean, flipY: boolean}}
 */
export function mirrorPlacement(shown, dx, dy) {
  return {
    x: shown.x + dx * shown.w,
    y: shown.y + dy * shown.h,
    flipX: dx !== 0,
    flipY: dy !== 0,
  };
}
