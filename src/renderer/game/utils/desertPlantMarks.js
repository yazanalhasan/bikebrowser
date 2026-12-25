/**
 * Tiny procedural desert plants for the world map.
 *
 * The first marks were a straight trunk with two flat square arms, which at
 * 16 px read as a cross on a grave. Every shape here is rounded, and nothing
 * has a straight horizontal bar across a straight upright: saguaro arms turn
 * UP, prickly pear is a stack of pads, agave is a fan of blades.
 *
 * No Phaser import: the caller passes a Graphics-like `g` and `rp(dx, dy)`,
 * which applies its own rotation and scale around the mark's centre.
 */

export const DESERT_PLANTS = ['saguaro', 'prickly_pear', 'agave'];

const OUTLINE = 0x3a2315;
const GREEN = 0x4f8a3c;
const GREEN_LIGHT = 0x76ab4e;
const BLOOM = 0xf0a030;

/** @param {number} roll 0..1 deterministic random */
export function desertPlantFor(roll) {
  const i = Math.floor(roll * DESERT_PLANTS.length);
  return DESERT_PLANTS[Math.min(DESERT_PLANTS.length - 1, Math.max(0, i))];
}

/** A round-ended limb through `points`, as filled circles and quads. */
function limb(g, rp, sc, points, radius) {
  for (let i = 0; i < points.length; i++) {
    const p = rp(points[i][0], points[i][1]);
    g.fillCircle(p.x, p.y, radius * sc);
    if (i === 0) continue;
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / len) * radius;
    const ny = ((bx - ax) / len) * radius;
    g.fillPoints([
      rp(ax + nx, ay + ny), rp(bx + nx, by + ny),
      rp(bx - nx, by - ny), rp(ax - nx, ay - ny),
    ], true);
  }
}

function saguaro(g, rp, sc) {
  const limbs = [
    { points: [[0, 8], [0, -9]], radius: 2.6 },
    { points: [[0, 2], [-6, 1], [-6, -5]], radius: 1.8 },
    { points: [[0, -1], [6, -2], [6, -7]], radius: 1.8 },
  ];
  g.fillStyle(OUTLINE, 1);
  for (const l of limbs) limb(g, rp, sc, l.points, l.radius + 1);
  g.fillStyle(GREEN, 1);
  for (const l of limbs) limb(g, rp, sc, l.points, l.radius);
  g.fillStyle(GREEN_LIGHT, 1);
  limb(g, rp, sc, [[-0.8, 6], [-0.8, -8]], 0.7);
}

/** An oval pad, `rx` by `ry`, leaning `lean` radians, as polygon points. */
function pad(rp, dx, dy, rx, ry, lean) {
  const points = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    points.push(rp(
      dx + x * Math.cos(lean) - y * Math.sin(lean),
      dy + x * Math.sin(lean) + y * Math.cos(lean),
    ));
  }
  return points;
}

function pricklyPear(g, rp, sc) {
  // Tall pads stacked off-centre, so it never reads as a face with two eyes.
  // [dx, dy, rx, ry, lean]
  const pads = [
    [0, 3.5, 3.8, 5, 0],
    [-3.8, -3, 2.9, 4.4, -0.55],
    [3.4, -3.5, 2.6, 3.8, 0.55],
  ];
  for (const [dx, dy, rx, ry, lean] of pads) {
    g.fillStyle(OUTLINE, 1);
    g.fillPoints(pad(rp, dx, dy, rx + 1, ry + 1, lean), true);
    g.fillStyle(GREEN, 1);
    g.fillPoints(pad(rp, dx, dy, rx, ry, lean), true);
    g.fillStyle(GREEN_LIGHT, 1);
    g.fillPoints(pad(rp, dx - rx * 0.3, dy - ry * 0.2, rx * 0.3, ry * 0.5, lean), true);
  }
  g.fillStyle(BLOOM, 1);
  const bloom = rp(-5.4, -7);
  g.fillCircle(bloom.x, bloom.y, 1.7 * sc);
}

function agave(g, rp, sc) {
  // Blade tips, fanned from a shared base.
  const tips = [[-9, 1], [9, 1], [-6.5, -5], [6.5, -5], [0, -9]];
  tips.forEach(([tx, ty], i) => {
    const a = rp(-2.8, 6);
    const tip = rp(tx, ty);
    const b = rp(2.8, 6);
    g.fillStyle(i % 2 ? GREEN : GREEN_LIGHT, 1);
    g.fillTriangle(a.x, a.y, tip.x, tip.y, b.x, b.y);
    g.lineStyle(1, OUTLINE, 0.9);
    g.lineBetween(a.x, a.y, tip.x, tip.y);
    g.lineBetween(tip.x, tip.y, b.x, b.y);
  });
  const base = rp(0, 6);
  g.fillStyle(GREEN, 1);
  g.fillCircle(base.x, base.y, 2.8 * sc);
}

const PAINTERS = { saguaro, prickly_pear: pricklyPear, agave };

export function drawDesertPlant(g, rp, sc, kind) {
  (PAINTERS[kind] || saguaro)(g, rp, sc);
}

/**
 * True when a scatter mark at (x, y) would sit on a map node: its circle,
 * the name under it, or the difficulty stars.
 */
export function coversMapNode(x, y, nodes) {
  return nodes.some((n) => Math.abs(x - n.x) < 60 && y - n.y > -34 && y - n.y < 72);
}
