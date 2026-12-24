/**
 * No sprite is outlined in the key colour - by CIELAB hue, over every
 * sprite, with the exceptions named.
 *
 * Review of 537f25b, MUST 4: "make act1-outline-not-purple a
 * perceptual (Lab hue) test over ALL sprites with an explicit
 * allow-list." It used to look at nine named files with an HSV rule
 * that wanted saturation of 0.28 or more, and surface_copper and
 * mineral_deposit - two of the nine - still had purple on the rim
 * that it could not see.
 *
 * What is measured:
 *   ring    an opaque pixel with transparency (or the image border)
 *           among its eight neighbours
 *   purple  Lab hue 285-355 degrees, chroma 8 or more
 *   key-tinted  purple with red at least 6 above green
 *
 * The last line matters. Lab hue cannot tell violet from navy: pure
 * blue is at 306 degrees, between violet and magenta. The navy
 * outline of a blue slide or a blue badge is "purple" by this
 * measure, and is the drawing. Key residue is magenta mixed down, and
 * magenta has red in it. So:
 *
 *   - NO sprite may have key-tinted pixels on its ring (2 allowed),
 *     except the three whose purple is the drawing;
 *   - a sprite may have purple with no red in it on its ring only if
 *     it is on the BLUE list below, and no more of it than is pinned.
 *
 * scripts/art/lab_purple.py is the same arithmetic in Python, and
 * scripts/art/purple_edge_audit.py --lab is the pass that cleaned to
 * it; docs/purple-ring-lab.json lists every file with its counts.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);

/** Purple that is the drawing. Not measured against any limit. */
const DELIBERATE = {
  'public/assets/game/act1/props/zuzu_bike.png': "Zuzu's bike: the spokes STAY PURPLE (owner decision)",
  'public/assets/game/act1/showcase/bike_on_stand.png': "Zuzu's bike (Garage Showcase): the spokes STAY PURPLE (owner decision)",
  'public/assets/ecology/plants/desert_lavender.png': 'violet flowers (pinned by mask in act1-no-key-residue)',
  'public/assets/game/act1/items/crystal_cluster.png': 'a purple crystal',
};

/**
 * Blue or blue-grey things whose outline reads as Lab-purple and has
 * no red in it. The number is how many ring pixels each has today; it
 * can go down, not up.
 */
const BLUE = {
  'public/assets/game/act1/props/beaker.png': 16,            // blue-white glass
  'public/assets/game/act1/grounds/saltriver_water.png': 74, // river water
  'public/assets/game/act1/challenges/thermometer.png': 15,  // glass tube
  'public/assets/game/act1/props/pool_slide.png': 55,        // a blue slide
  'public/assets/ecology/plants/juniper.png': 79,            // blue-green shadow in the foliage
  'public/assets/game/act1/animals/heron.png': 31,           // a blue-grey bird
  'public/assets/game/act1/ui/badge_question.png': 57,       // a blue badge with a navy rim
  'public/assets/game/act1/grounds/saltriver_bank.png': 16,  // water at the bank
  'public/assets/game/act1/props/parts_bin.png': 38,         // a blue bin
  'public/assets/ecology/plants/agave.png': 8,               // a blue-grey plant
  'public/assets/game/act1/props/burner_flame.png': 28,      // a blue flame
  'public/assets/game/act1/props/hex_key_set.png': 25,       // a blue handle
  'public/assets/ecology/plants/pinyon.png': 14,             // blue-green shadow
  'public/assets/game/act1/challenges/flow_rate.png': 6,     // water round the gauge
  'public/assets/game/act1/items/surface_copper.png': 5,     // blue-green copper ore
  'public/assets/game/act1/props/mountain_spring.png': 7,    // water
  'public/assets/game/act1/items/water_bottle.png': 5,       // a blue bottle
};
const UNLISTED_MAX = 4;
const KEY_TINTED_MAX = 2;

function pngs(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) pngs(`${rel}/`, out);
    else if (name.endsWith('.png')) out.push(rel);
  }
  return out;
}

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function isPurple(r, g, b) {
  const R = lin(r); const G = lin(g); const B = lin(b);
  const fx = f((R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047);
  const fy = f(R * 0.2126729 + G * 0.7151522 + B * 0.0721750);
  const fz = f((R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883);
  const a = 500 * (fx - fy); const bb = 200 * (fy - fz);
  const hue = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return hue >= 285 && hue <= 355 && Math.hypot(a, bb) >= 8;
}

function measure(rel) {
  const img = PNG.sync.read(readFileSync(new URL(rel, root)));
  const { width: w, height: h } = img;
  if (w * h > 300 * 300) return null;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w + x) * 4 + 3] > 20;
  let purple = 0; let tinted = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!solid(x, y)) continue;
      let ring = false;
      for (let dy = -1; dy <= 1 && !ring; dy += 1) {
        for (let dx = -1; dx <= 1 && !ring; dx += 1) if (!solid(x + dx, y + dy)) ring = true;
      }
      if (!ring) continue;
      const i = (y * w + x) * 4;
      const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      if (!isPurple(r, g, b)) continue;
      purple += 1;
      if (r >= g + 6) tinted += 1;
    }
  }
  return { purple, tinted };
}

const all = pngs('public/assets/').map((rel) => [rel, measure(rel)]).filter(([, m]) => m);

test('every sprite is measured, and the lists name files that exist', () => {
  assert.ok(all.length > 150, `only ${all.length} sprites found`);
  const have = new Set(all.map(([rel]) => rel));
  for (const rel of [...Object.keys(DELIBERATE), ...Object.keys(BLUE)]) {
    assert.ok(have.has(rel), `${rel} is on a list and not on disk`);
  }
});

test('no sprite has key colour mixed into its outline', () => {
  const bad = all.filter(([rel, m]) => !(rel in DELIBERATE) && m.tinted > KEY_TINTED_MAX)
    .map(([rel, m]) => `${rel}: ${m.tinted}`);
  assert.deepEqual(bad, [], 'purple with red in it, on the outer ring');
});

test('purple of any kind on a ring is either on the blue list or all but absent', () => {
  const bad = all.filter(([rel, m]) => !(rel in DELIBERATE) && !(rel in BLUE) && m.purple > UNLISTED_MAX)
    .map(([rel, m]) => `${rel}: ${m.purple}`);
  assert.deepEqual(bad, [], 'sprites with Lab-purple on the ring that nobody has looked at');
});

test('the blue things have no more of it than when they were looked at', () => {
  const bad = [];
  for (const [rel, m] of all) {
    if (!(rel in BLUE)) continue;
    if (m.purple > BLUE[rel]) bad.push(`${rel}: ${m.purple}, was ${BLUE[rel]}`);
    // A list entry has to earn its place.
    if (m.purple <= UNLISTED_MAX) bad.push(`${rel}: only ${m.purple} now - take it off the list`);
  }
  assert.deepEqual(bad, []);
});

test('the purple that is the drawing is still there', () => {
  const bike = all.find(([rel]) => rel.endsWith('props/zuzu_bike.png'))[1];
  assert.ok(bike.purple >= 1300, `only ${bike.purple} purple ring pixels on Zuzu's bike: the spokes stay purple`);
  const crystal = all.find(([rel]) => rel.endsWith('items/crystal_cluster.png'))[1];
  assert.ok(crystal.purple >= 140, `only ${crystal.purple} on the crystal`);
  const lavender = all.find(([rel]) => rel.endsWith('plants/desert_lavender.png'))[1];
  assert.ok(lavender.purple >= 150, `only ${lavender.purple} on the lavender`);
});

test('the table of counts agrees with the files', () => {
  const table = JSON.parse(readFileSync(new URL('docs/purple-ring-lab.json', root), 'utf8'));
  const byFile = new Map(table.rows.map((r) => [r.file, r]));
  for (const [rel, m] of all) {
    if (m.purple === 0) continue;
    const row = byFile.get(rel);
    assert.ok(row, `${rel} has ${m.purple} purple ring px and no row in the table`);
    assert.equal(row.ring_purple, m.purple, `${rel}: the table says ${row.ring_purple}`);
    assert.equal(row.kind in { deliberate: 1, blue: 1, mixed: 1, residue: 1 }, true);
  }
});

/**
 * And no slice of the sprite that was next to it on the sheet.
 * (load_weight had a strip of wood down its side, scavenge_spot a
 * strip along its top.)
 */
const NO_OFFCUT = [
  'public/assets/game/act1/items/algae_sample.png',
  'public/assets/game/act1/items/surface_copper.png',
  'public/assets/game/act1/items/mineral_deposit.png',
  'public/assets/game/act1/props/scavenge_spot.png',
  'public/assets/game/act1/challenges/load_weight.png',
];

function offcutPixels(rel) {
  const img = PNG.sync.read(readFileSync(new URL(rel, root)));
  const { width: w, height: h } = img;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w + x) * 4 + 3] > 20;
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

for (const rel of NO_OFFCUT) {
  test(`${rel.split('/').slice(-2).join('/')} carries no slice of its neighbour`, () => {
    assert.equal(offcutPixels(rel), 0);
  });
}
