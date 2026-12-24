/**
 * Seeded prop scatter with exclusion zones.
 *
 * Bridge-test brief §4.3: props go on their own layer, scattered by
 * Poisson-disk sampling from a seed - not baked into the ground tiles,
 * and not placed by `Math.random`, so the same bush is in the same
 * place on every visit and a test can ask where it is.
 *
 * A prop must never block a path, the bridge, a prompt or a label, so
 * every candidate is tested against a list of exclusion shapes before
 * it is kept. The shapes are data the scene hands in; this module
 * does not know what a bridge is.
 *
 * Pure: no Phaser, no scene imports, no globals. World-model
 * primitives (arc.md §8.1): consults none yet - `kinds` is where a
 * biome's plant list will come from - and updates no progression
 * state. Nothing act-specific.
 */
import { hashSeed, mulberry32 } from './groundBake.js';

/**
 * @typedef {{type:'rect', x:number, y:number, w:number, h:number, pad?:number}
 *   | {type:'circle', x:number, y:number, r:number}
 *   | {type:'path', points:Array<{x:number,y:number}>, half:number}} Zone
 */

function distToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len)) : 0;
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

/** True if (x, y), grown by `reach`, touches the zone. */
export function inZone(zone, x, y, reach = 0) {
  if (zone.type === 'rect') {
    const pad = (zone.pad || 0) + reach;
    return x >= zone.x - pad && x <= zone.x + zone.w + pad
      && y >= zone.y - pad && y <= zone.y + zone.h + pad;
  }
  if (zone.type === 'circle') {
    return Math.hypot(x - zone.x, y - zone.y) <= zone.r + reach;
  }
  if (zone.type === 'path') {
    for (let i = 0; i + 1 < zone.points.length; i += 1) {
      if (distToSegment(x, y, zone.points[i], zone.points[i + 1]) <= zone.half + reach) {
        return true;
      }
    }
    return false;
  }
  return false;
}

/**
 * Scatter props over `bounds`.
 *
 * @param {object} cfg
 * @param {string} cfg.seed
 * @param {Array<{x:number,y:number,w:number,h:number}>} cfg.bounds
 *   rectangles a prop's foot may land in
 * @param {Array<{id:string, weight:number, spacing:number,
 *   frames:string[], reach?:number, decal?:boolean}>} cfg.kinds
 *   `spacing` is the least distance to any other prop; a prop of a
 *   wider-spaced kind keeps its own distance from everything.
 *   `reach` is how far the art extends from its foot, for exclusions.
 * @param {Zone[]} cfg.exclude
 * @param {number} cfg.max
 * @param {boolean} [cfg.ensureEach] place one of every kind before
 *   falling back to the weights
 * @returns {Array<{id:string, frame:string, x:number, y:number,
 *   decal:boolean, spacing:number}>} sorted back to front
 */
export function scatterProps(cfg) {
  const {
    seed, bounds, kinds, exclude = [], max = 40, attempts = 4000,
  } = cfg;
  const rand = mulberry32(hashSeed(`scatter:${seed}`));
  const totalWeight = kinds.reduce((n, k) => n + k.weight, 0);
  const totalArea = bounds.reduce((n, b) => n + b.w * b.h, 0);
  const placed = [];
  const counts = new Map();

  const rollKind = () => {
    let roll = rand() * totalWeight;
    for (const k of kinds) {
      roll -= k.weight;
      if (roll <= 0) return k;
    }
    return kinds[kinds.length - 1];
  };
  const rollPoint = () => {
    let roll = rand() * totalArea;
    for (const b of bounds) {
      roll -= b.w * b.h;
      if (roll <= 0) {
        return { x: Math.round(b.x + rand() * b.w), y: Math.round(b.y + rand() * b.h) };
      }
    }
    const b = bounds[bounds.length - 1];
    return { x: b.x, y: b.y };
  };

  // One of each kind first, then by weight. With two dozen props and
  // seven kinds, weights alone can leave a kind out altogether - the
  // first Dry Wash scatter had no rock in it.
  const owed = cfg.ensureEach ? [...kinds] : [];

  for (let i = 0; i < attempts && placed.length < max; i += 1) {
    const kind = owed.length ? owed[0] : rollKind();
    // The weights are a MIX, not just odds. Small things need little
    // room and land on almost every throw; big things are refused for
    // spacing most of the time. Left alone, two thirds of the Dry Wash
    // scatter was gravel and twigs. So each kind stops at its share.
    if ((counts.get(kind.id) || 0) >= Math.ceil((kind.weight / totalWeight) * max)) continue;
    const { x, y } = rollPoint();
    const frame = kind.frames[Math.floor(rand() * kind.frames.length)];
    if (exclude.some((zone) => inZone(zone, x, y, kind.reach || 0))) continue;
    // Poisson-disk: far enough from everything already there, by
    // whichever of the two props wants more room.
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y)
      < Math.max(p.spacing, kind.spacing))) continue;
    placed.push({
      id: kind.id, frame, x, y, decal: Boolean(kind.decal), spacing: kind.spacing,
    });
    counts.set(kind.id, (counts.get(kind.id) || 0) + 1);
    if (owed.length) owed.shift();
  }
  return placed.sort((a, b) => a.y - b.y);
}
