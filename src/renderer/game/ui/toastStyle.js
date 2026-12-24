/**
 * How a toast looks and how long it lives.
 *
 * The "Collected: ..." toast was white on `bg-blue-500/85` - see-through
 * blue over a busy scene - and dropped to 30% opacity after 4.5 seconds
 * while still on screen, so the second half of its life was spent
 * unreadable. A child reads slowly; the words have to be whole for as
 * long as they are there.
 *
 * So: solid grounds dark enough for white text (WCAG AA, 4.5:1 or
 * better - the test computes it from these values), full opacity for
 * the toast's whole life, and a short fade to nothing right at the end.
 *
 * No scene imports.
 */

/** A toast is on screen this long, start to gone. */
export const TOAST_LIFE_MS = 6000;

/** The fade-out at the very end. Everything before it is fully opaque. */
export const TOAST_FADE_MS = 300;

export const TOAST_TEXT = '#ffffff';

/** Solid grounds, by severity. */
const GROUNDS = {
  info: '#1e40af',      // blue-800
  warning: '#92400e',   // amber-800
  critical: '#b91c1c',  // red-700
};

/** @returns {string} an opaque #rrggbb ground for this severity. */
export function toastGround(severity) {
  return GROUNDS[severity] || GROUNDS.info;
}

/** The inline style a toast card carries. */
export function toastStyle(severity) {
  return {
    backgroundColor: toastGround(severity),
    color: TOAST_TEXT,
    transitionProperty: 'opacity',
    transitionTimingFunction: 'linear',
    transitionDuration: `${TOAST_FADE_MS}ms`,
  };
}

function channel(v) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255)
    + 0.7152 * channel((n >> 8) & 255)
    + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two #rrggbb colours. */
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
