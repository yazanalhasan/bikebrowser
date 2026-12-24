/**
 * How far a tween target moves an object along one axis.
 *
 * Phaser accepts a tween target as a number (x: 480), a relative
 * string ('+=80', '-=40', '*=2') or a function of the current value.
 * `tweenFacing` needs the SIGN of that movement to point a sprite the
 * way it is going, and subtracting a string from a number gives NaN:
 * a '+=80' hop pointed the sprite nowhere, which looked right for the
 * animals drawn facing right and was wrong for every other one
 * (review item 4).
 *
 * Returns 0 when there is nothing to read, which leaves a sprite
 * facing the way it already was.
 *
 * @param {number|string|Function|undefined|null} target
 * @param {number} current
 * @returns {number}
 */
export function relativeDelta(target, current) {
  if (target == null) return 0;
  if (typeof target === 'number') {
    return Number.isFinite(target) ? target - current : 0;
  }
  if (typeof target === 'function') {
    const v = Number(target(null, 'x', current, 0, 1));
    return Number.isFinite(v) ? v - current : 0;
  }
  if (typeof target !== 'string') return 0;

  const m = target.trim().match(/^([+\-*/]?=)?\s*(-?[\d.]+)$/);
  if (!m) return 0;
  const n = Number(m[2]);
  if (!Number.isFinite(n)) return 0;
  switch (m[1]) {
    case '+=': return n;
    case '-=': return -n;
    case '*=': return current * n - current;
    case '/=': return n === 0 ? 0 : current / n - current;
    default: return n - current;
  }
}
