/**
 * Where the camera should look while a row of slots is being filled.
 *
 * Plain arithmetic, no scene: the Dry Wash bridge uses it, and so can any
 * later build whose slots lie in a row (the raft, a longer bridge).
 *
 * - If the whole row fits the view, look at its middle.
 * - If it does not, look at the next empty slot (the leftmost one not yet
 *   placed), so the piece a child has to place next is always on screen.
 * - Never show past the edge of the world when the view is narrower than
 *   the world.
 *
 * @param {object} args
 * @param {{id: string, x: number, w?: number}[]} args.slots
 * @param {string[]} [args.placedIds]
 * @param {number} args.viewWidth  - world units the camera shows across
 * @param {number} args.worldWidth
 * @param {number} [args.margin]   - breathing room either side of the row
 * @returns {{ x: number, fits: boolean, slotId: string|null }}
 */
export function bridgeCameraTarget({ slots, placedIds = [], viewWidth, worldWidth, margin = 40 }) {
  const widthOf = (s) => s.w || 130;
  const left = Math.min(...slots.map((s) => s.x - widthOf(s) / 2));
  const right = Math.max(...slots.map((s) => s.x + widthOf(s) / 2));
  const fits = viewWidth >= (right - left) + margin * 2;

  let x = (left + right) / 2;
  let slotId = null;
  if (!fits) {
    const placed = new Set(placedIds);
    const empty = [...slots].sort((p, q) => p.x - q.x).filter((s) => !placed.has(s.id));
    // Everything placed: look at the middle, where the load test starts.
    if (empty.length) {
      x = empty[0].x;
      slotId = empty[0].id;
    }
  }

  if (viewWidth < worldWidth) {
    const half = viewWidth / 2;
    x = Math.min(Math.max(x, half), worldWidth - half);
  }
  return { x, fits, slotId };
}
