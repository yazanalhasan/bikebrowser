/**
 * The parts of one slider inside its layout box: a square "-" at the left end,
 * a square "+" at the right end, and the track between them. The knob's travel
 * stops half a square short of each button so it never covers one.
 */

export function sliderTrack(r) {
  return { from: r.x + r.h * 1.5, length: r.w - r.h * 3 };
}

/** What a press at x means: `{ step: -1 | 1 }`, or `{ value }` on the track. */
export function sliderPress(r, x) {
  if (x < r.x + r.h) return { step: -1 };
  if (x > r.x + r.w - r.h) return { step: 1 };
  const { from, length } = sliderTrack(r);
  return { value: Math.max(0, Math.min(100, ((x - from) / length) * 100)) };
}
