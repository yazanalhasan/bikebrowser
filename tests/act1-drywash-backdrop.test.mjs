/**
 * The Dry Wash backdrop: a warm Sonoran evening, not a magenta one,
 * with saguaros that are plants.
 *
 * Review of 838f1fe and 51c6d36, brief §3: "the magenta cast" and
 * "the blocky saguaro". Measured on the four layers as they shipped
 * before this: 60-73% of every layer's pixels sat in the violet-to-
 * magenta arc of the colour wheel, and the near flat was one image
 * stretched to 1186 px with a single cactus 70 px wide built from
 * 6-px blocks, a square of orange sun-glow trapped behind it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const DIR = 'public/assets/game/act1/backdrop/';
const LAYERS = ['sky', 'peaks', 'foothills', 'flat'];
const load = (name) => PNG.sync.read(readFileSync(new URL(`${DIR}drywash_${name}.png`, root)));
const images = Object.fromEntries(LAYERS.map((n) => [n, load(n)]));

function hsv(r, g, b) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  let h = 0;
  if (max !== min) {
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
  }
  return [((h * 60) + 360) % 360, max === 0 ? 0 : (max - min) / max, max / 255];
}

/** Share of a layer's opaque pixels for which `test(h, s, v)` holds. */
function share(img, pick) {
  let n = 0; let hit = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] === 0) continue;
    n += 1;
    if (pick(...hsv(img.data[i], img.data[i + 1], img.data[i + 2]))) hit += 1;
  }
  return hit / n;
}

const magenta = (h, s) => h >= 262 && h <= 345 && s >= 0.25;

for (const name of LAYERS) {
  test(`the ${name} layer has no magenta cast`, () => {
    const got = share(images[name], magenta);
    // It was 0.60 (sky), 0.70 (peaks), 0.62 (foothills) and 0.73 (flat).
    assert.ok(got <= 0.05,
      `${(got * 100).toFixed(0)}% of the ${name} layer is violet-to-magenta`);
  });
}

test('the sky is a sunset: mostly red, orange and gold', () => {
  const warm = share(images.sky, (h, s) => (h <= 55 || h >= 345) && s >= 0.2);
  assert.ok(warm >= 0.8, `only ${(warm * 100).toFixed(0)}% of the sky is warm`);
});

test('one shared palette of 48 or fewer, with no pure black or white', () => {
  const colours = new Set();
  for (const img of Object.values(images)) {
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] === 0) continue;
      const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      colours.add(`${r},${g},${b}`);
      assert.ok(Math.max(r, g, b) >= 18, `near-black ${r},${g},${b}`);
      assert.ok(Math.min(r, g, b) <= 242, `near-white ${r},${g},${b}`);
    }
  }
  assert.ok(colours.size <= 48, `${colours.size} colours across the four layers`);
});

test('no layer has a half-transparent fringe', () => {
  for (const [name, img] of Object.entries(images)) {
    for (let i = 3; i < img.data.length; i += 4) {
      const a = img.data[i];
      assert.ok(a === 0 || a === 255, `${name} has a pixel with alpha ${a}`);
    }
  }
});

test('the near flat is sand with green plants on it', () => {
  const flat = images.flat;
  assert.deepEqual([flat.width, flat.height], [1088, 106]);
  const sand = share(flat, (h, s) => h >= 20 && h <= 50 && s >= 0.3);
  const green = share(flat, (h, s) => h >= 52 && h <= 125 && s >= 0.25);
  assert.ok(sand >= 0.35, `${(sand * 100).toFixed(0)}% of the flat is sand-coloured`);
  assert.ok(green >= 0.05, `${(green * 100).toFixed(0)}% of the flat is green`);
});

test('the saguaros are many and slender, not one tower of blocks', () => {
  const flat = images.flat;
  const solid = (x, y) => flat.data[(y * flat.width + x) * 4 + 3] === 255;
  // The horizon: the first row that is opaque nearly all the way across.
  let horizon = 0;
  for (let y = 0; y < flat.height; y += 1) {
    let n = 0;
    for (let x = 0; x < flat.width; x += 1) if (solid(x, y)) n += 1;
    if (n > flat.width * 0.8) { horizon = y; break; }
  }
  assert.ok(horizon > 20, 'things stand up above the horizon');

  // Each thing standing above it, as a run of occupied columns.
  const tall = [];
  for (let x = 0; x < flat.width; x += 1) {
    let top = horizon;
    for (let y = 0; y < horizon; y += 1) if (solid(x, y)) { top = y; break; }
    tall.push(horizon - top);
  }
  const plants = [];
  let start = -1;
  for (let x = 0; x <= flat.width; x += 1) {
    const up = x < flat.width && tall[x] > 0;
    if (up && start === -1) start = x;
    if (!up && start !== -1) {
      plants.push({ width: x - start, height: Math.max(...tall.slice(start, x)) });
      start = -1;
    }
  }
  const upright = plants.filter((p) => p.height >= 8);
  assert.ok(upright.length >= 8, `only ${upright.length} plants stand above the horizon`);
  // Slender: the typical one is a few pixels across. The old layer's
  // single cactus was 70 px wide and nothing else stood up at all.
  const widths = upright.map((p) => p.width).sort((a, b) => a - b);
  const median = widths[Math.floor(widths.length / 2)];
  assert.ok(median <= 20, `the typical plant is ${median} px wide`);
  const widest = widths[widths.length - 1];
  assert.ok(widest < 70, `something ${widest} px wide stands on the flat`);
  // And none is cut off flat at the top of the image: there is air.
  let roof = 0;
  for (let x = 0; x < flat.width; x += 1) if (solid(x, 0)) roof += 1;
  assert.equal(roof, 0, `${roof} pixels touch the top edge of the flat — a plant is cut off`);
});

test('the flat names its three panels, and its hash, in the manifest', () => {
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  const at = manifest.indexOf('"slot": "drywash_flat"');
  const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
  for (const seed of [70205, 70203, 70204]) {
    assert.ok(entry.includes(String(seed)), `seed ${seed} is not recorded for the flat`);
  }
  assert.match(entry, /backdrop_flat_stitch\.py/);
  assert.match(entry, /"sha256_16": "[0-9a-f]{16}"/);
  assert.match(entry, /none: prompts only/);
});
