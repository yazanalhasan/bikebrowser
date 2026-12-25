/** True when (dx, dy), measured from a ring's centre, falls on its band. */
export function inRing(dx, dy, rInner, rOuter) {
  const d = Math.hypot(dx, dy);
  return d >= rInner && d <= rOuter;
}
