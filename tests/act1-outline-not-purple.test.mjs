/**
 * These sprites are outlined in dark brown, not dark purple, and carry
 * no slice of the sprite that was next to them on the sheet.
 *
 * Review of 51c6d36, item 4: "fringe/specks on algae_sample,
 * surface_copper, mineral_deposit, yucca_fiber, hawk, scavenge_spot,
 * fire_hydrant, load_weight". The earlier halo pass removed key
 * residue with green at 12 or less, and its pin (13 px across the art)
 * counted only that. What was left was the same residue a shade
 * lighter: on the hawk, 357 purple pixels - the whole outline.
 *
 * Measured here as a person sees it: purple pixels within three of the
 * sprite's edge.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const FILES = [
  'public/assets/game/act1/items/algae_sample.png',
  'public/assets/game/act1/items/surface_copper.png',
  'public/assets/game/act1/items/mineral_deposit.png',
  'public/assets/game/act1/items/yucca_fiber.png',
  'public/assets/game/act1/animals/hawk.png',
  'public/assets/ecology/animals/hawk.png',
  'public/assets/game/act1/props/scavenge_spot.png',
  'public/assets/game/act1/props/fire_hydrant.png',
  'public/assets/game/act1/challenges/load_weight.png',
];
const REACH = 3;

function read(rel) {
  const img = PNG.sync.read(readFileSync(new URL(rel, root)));
  const { width: w, height: h } = img;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w + x) * 4 + 3] > 20;
  return { img, w, h, solid };
}

function isPurple(r, g, b) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  if (max === min) return false;
  let hue;
  if (max === r) hue = ((g - b) / (max - min)) % 6;
  else if (max === g) hue = (b - r) / (max - min) + 2;
  else hue = (r - g) / (max - min) + 4;
  hue = ((hue * 60) + 360) % 360;
  return hue >= 262 && hue <= 345 && (max - min) / max >= 0.28;
}

function purpleEdge(rel, reach = REACH) {
  const { img, w, h, solid } = read(rel);
  let n = 0;
  const REACH = reach;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!solid(x, y)) continue;
      const i = (y * w + x) * 4;
      if (!isPurple(img.data[i], img.data[i + 1], img.data[i + 2])) continue;
      let edge = false;
      for (let dy = -REACH; dy <= REACH && !edge; dy += 1) {
        for (let dx = -REACH; dx <= REACH && !edge; dx += 1) {
          if (!solid(x + dx, y + dy)) edge = true;
        }
      }
      if (edge) n += 1;
    }
  }
  return n;
}

/** Pixels in separate pieces that touch the border of the image. */
function offcutPixels(rel) {
  const { w, h, solid } = read(rel);
  const label = new Int32Array(w * h);
  const sizes = [0];
  const touches = [false];
  for (let sy = 0; sy < h; sy += 1) {
    for (let sx = 0; sx < w; sx += 1) {
      if (!solid(sx, sy) || label[sy * w + sx]) continue;
      const id = sizes.length;
      let size = 0; let edge = false;
      const stack = [[sx, sy]];
      label[sy * w + sx] = id;
      while (stack.length) {
        const [x, y] = stack.pop();
        size += 1;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = x + dx; const ny = y + dy;
            if (solid(nx, ny) && !label[ny * w + nx]) { label[ny * w + nx] = id; stack.push([nx, ny]); }
          }
        }
      }
      sizes.push(size); touches.push(edge);
    }
  }
  const main = sizes.indexOf(Math.max(...sizes));
  let n = 0;
  for (let id = 1; id < sizes.length; id += 1) if (id !== main && touches[id]) n += sizes[id];
  return n;
}

for (const rel of FILES) {
  const name = rel.split('/').slice(-2).join('/');
  test(`${name} has no purple outline`, () => {
    const n = purpleEdge(rel);
    assert.ok(n <= 2, `${n} purple pixels along the edge of ${name}`);
  });
  test(`${name} has no key colour showing through it anywhere`, () => {
    // Not only at the edge: the copper had bright magenta in the gap
    // between its rocks, six pixels in. None of these nine sprites has
    // anything purple in it by design.
    const n = purpleEdge(rel, 200);
    assert.ok(n <= 2, `${n} purple pixels in ${name}`);
  });
  test(`${name} carries no slice of its neighbour`, () => {
    assert.equal(offcutPixels(rel), 0, `a separate piece touches the border of ${name}`);
  });
}
