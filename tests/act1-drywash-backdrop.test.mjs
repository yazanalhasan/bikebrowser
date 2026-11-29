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
import { createHash } from 'node:crypto';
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

// Magenta proper. It was 262-345 until the owner asked for a little
// violet back (2026-11-28, decision b): violet now has its own test
// below, and the cast this guards against is the pink-magenta arc.
const magenta = (h, s) => h >= 295 && h <= 345 && s >= 0.25;
const violet = (h, s) => h >= 245 && h < 295 && s >= 0.2;

for (const name of LAYERS) {
  test(`the ${name} layer has no magenta cast`, () => {
    const got = share(images[name], magenta);
    // It was 0.60 (sky), 0.70 (peaks), 0.62 (foothills) and 0.73 (flat).
    assert.ok(got <= 0.05,
      `${(got * 100).toFixed(0)}% of the ${name} layer is violet-to-magenta`);
  });
}

test('the sky has a little violet, in one band near the horizon', () => {
  // Owner decision b: "ADD a little violet back (a subtle band near
  // the top or horizon); keep the red-orange as the base."
  const sky = images.sky;
  const rows = new Array(sky.height).fill(0);
  let total = 0;
  for (let y = 0; y < sky.height; y += 1) {
    for (let x = 0; x < sky.width; x += 1) {
      const i = (y * sky.width + x) * 4;
      if (violet(...hsv(sky.data[i], sky.data[i + 1], sky.data[i + 2]))) { rows[y] += 1; total += 1; }
    }
  }
  const of = total / (sky.width * sky.height);
  // A little: it was 0% after the last regrade and 60% before it.
  assert.ok(of >= 0.01, `${(of * 100).toFixed(1)}% of the sky is violet — there is no band`);
  assert.ok(of <= 0.06, `${(of * 100).toFixed(1)}% of the sky is violet — that is not "a little"`);
  // One band, just above the summits: rows 358 to 414 of the 720.
  const inBand = rows.slice(358, 415).reduce((a, b) => a + b, 0);
  assert.ok(inBand >= total * 0.97, `only ${inBand} of ${total} violet pixels are in the band`);
  // Where both screens can see it. The scene draws the sky from world
  // y -260; a phone shows it from about row 140, but a 1280x720 camera
  // is zoomed and sits low, and its top edge is about row 353. A band
  // above that is invisible on a desktop (two were tried: see
  // backdrop_v2_finish.py, and tests/e2e-prod/drywash-violet.spec.js,
  // which measures the screen itself).
  const desktop = rows.slice(353, 415).reduce((a, b) => a + b, 0);
  assert.ok(desktop >= total * 0.9, `only ${desktop} of ${total} violet pixels are low enough for a desktop to show`);
});

test('the far layers are drawn at the pixel size of the near flat', () => {
  // Owner decision a: redo the sky, peaks and hills in the v2 style
  // "so the whole backdrop matches the ground and flat". The near flat
  // is drawn with pixels two wide; the old peaks and foothills had been
  // fitted to their width by a fraction and their pixels were five and
  // six wide. Measured as the share of same-colour runs along a row
  // that are exactly two long: 32% on the flat, 11% on each of the old
  // layers.
  const twos = (img) => {
    let runs = 0; let two = 0;
    for (let y = 0; y < img.height; y += 1) {
      let run = 0; let last = null;
      for (let x = 0; x <= img.width; x += 1) {
        const i = (y * img.width + x) * 4;
        const key = x < img.width && img.data[i + 3]
          ? (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2] : null;
        if (key === last) { run += 1; continue; }
        if (last !== null) { runs += 1; if (run === 2) two += 1; }
        last = key; run = 1;
      }
    }
    return two / runs;
  };
  for (const name of ['peaks', 'foothills', 'flat']) {
    const got = twos(images[name]);
    assert.ok(got >= 0.25, `only ${(got * 100).toFixed(0)}% of the ${name} layer's runs are two pixels long`);
  }
});

test('sky, peaks and foothills are the v2 files the manifest records', () => {
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  for (const name of ['sky', 'peaks', 'foothills']) {
    const at = manifest.indexOf(`"slot": "drywash_${name}"`);
    assert.ok(at > 0, `no manifest entry for the ${name}`);
    const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
    assert.ok(entry.includes('bbact1style_v2.safetensors'), `the ${name} is not recorded as v2`);
    assert.ok(!entry.includes('bbact1style_v1'), `the ${name} entry still names the v1 style`);
    const sha = createHash('sha256')
      .update(readFileSync(new URL(`${DIR}drywash_${name}.png`, root))).digest('hex').slice(0, 16);
    assert.ok(entry.includes(`"sha256_16": "${sha}"`),
      `drywash_${name}.png hashes to ${sha}, which the manifest does not record`);
    assert.match(entry, /backdrop_v2_finish\.py/);
    assert.match(entry, /none: prompts only/);
    assert.match(entry, new RegExp(`"size": \\[\\s*${images[name].width},\\s*${images[name].height}\\s*\\]`));
  }
});

test('nothing stands in the saddle between the snowy massifs, or on the horizon of the foothills', () => {
  // Owner, 2026-11-28: "remove the pale crag in the saddle". It was a
  // wisp 16 rows tall, columns 638-650, left over from a smudge the
  // model painted in the sky. The foothills had a puff of haze on
  // their horizon at the first join (columns 188-232). Both are taken
  // off by name in backdrop_v2_finish.py (ERASE); this is where the
  // skyline has to be once they are gone.
  const top = (img, x) => {
    for (let y = 0; y < img.height; y += 1) if (img.data[(y * img.width + x) * 4 + 3]) return y;
    return img.height;
  };
  for (let x = 636; x <= 654; x += 1) {
    assert.ok(top(images.peaks, x) >= 92, `something stands ${92 - top(images.peaks, x)} px above the saddle at column ${x}`);
  }
  for (let x = 186; x <= 236; x += 1) {
    assert.ok(top(images.foothills, x) >= 71, `something stands on the foothills' horizon at column ${x}`);
  }
});

test('the joins between panels were healed, and the manifest says how', () => {
  // "Fix the tone change across the foothills' plain where the two
  // panels meet." Checked by eye: no measure tried here told the old
  // join from a ridge (the longest vertical edge in the old layer was
  // 46 rows, in the healed one 31, and neither was the join). What can
  // be pinned is that the heal pass is what made the file that ships.
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  for (const [name, seeds] of [['foothills', [71380, 71381, 71382]], ['peaks', [71280, 71281, 71282]]]) {
    const at = manifest.indexOf(`"slot": "drywash_${name}"`);
    const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
    assert.match(entry, /backdrop_v2_pano\.py --heal/);
    const heal = entry.slice(entry.indexOf('"heal_seeds"'));
    for (const seed of seeds) assert.ok(heal.includes(String(seed)), `${name}: heal seed ${seed} is not recorded`);
  }
});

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
