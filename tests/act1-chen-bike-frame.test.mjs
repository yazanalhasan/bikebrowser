/**
 * Mr. Chen's parked bike stands on the ground, not on a slab of the
 * background it was generated against.
 *
 * Review of 838f1fe and 51c6d36, item 3: "the grey dithered slab
 * under both wheels is still in the frame (946 grey px; byte-identical
 * atlas since 838f1fe)". The bike was generated on a plain grey floor
 * and keyed by flooding in from the edges; the flood stopped at the
 * tyres and left the floor inside and between the wheels.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const sheet = PNG.sync.read(readFileSync(
  new URL('public/assets/game/atlases/neighborhood.png', root)));
const meta = JSON.parse(readFileSync(
  new URL('public/assets/game/atlases/neighborhood.json', root), 'utf8'));
const frames = Array.isArray(meta.frames)
  ? Object.fromEntries(meta.frames.map((f) => [f.filename, f])) : meta.frames;

function frame(name) {
  const { x, y, w, h } = frames[name].frame;
  const px = (fx, fy) => {
    const i = ((y + fy) * sheet.width + x + fx) * 4;
    return [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2], sheet.data[i + 3]];
  };
  return { w, h, px };
}

const bike = frame('prop_mr_chen_bike');
const each = (fn) => {
  for (let y = 0; y < bike.h; y += 1) {
    for (let x = 0; x < bike.w; x += 1) fn(x, y, bike.px(x, y));
  }
};

/** Opaque pixels in the green bike's frame, which the recut must not touch. */
const GREEN_BIKE_OPAQUE = 4512;

test('the generated floor is gone from the frame', () => {
  // The two colours the slab was made of. Nothing on the bike is
  // either, so the count that is left is the count that is wrong.
  let floor = 0;
  each((x, y, [r, g, b, a]) => {
    if (a === 0) return;
    if ((r === 109 && g === 103 && b === 99) || (r === 114 && g === 128 && b === 114)) floor += 1;
  });
  assert.equal(floor, 0, `${floor} pixels of the grey floor are still in the frame`);
});

test('nothing pale and grey lies between or under the wheels', () => {
  // Not by exact colour this time: any light, unsaturated pixel in the
  // bottom band, which is where a slab would be whatever it was
  // quantised to. The tyres are dark and the spokes are thin.
  //
  // A plain count was my first version, and it failed the clean frame:
  // 47 pale grey pixels are still there, and they are the lit edge of
  // the tyres and the kickstand - the bike. What tells a slab from a
  // highlight is that a slab is FILLED. So: pale pixels with four or
  // more pale neighbours. The old frame has hundreds; a highlight one
  // pixel wide has none.
  const isPale = (x, y) => {
    if (x < 0 || y < 0 || x >= bike.w || y >= bike.h) return false;
    const [r, g, b, a] = bike.px(x, y);
    if (a === 0) return false;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max > 95 && max < 200 && (max - min) / max < 0.16;
  };
  let filled = 0;
  for (let y = 100; y < bike.h; y += 1) {
    for (let x = 0; x < bike.w; x += 1) {
      if (!isPale(x, y)) continue;
      let around = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if ((dx || dy) && isPale(x + dx, y + dy)) around += 1;
        }
      }
      if (around >= 4) filled += 1;
    }
  }
  // Measured: 566 in the frame with the slab, 6 in this one (two
  // spots where a tyre's highlight is two pixels thick).
  assert.ok(filled <= 12, `${filled} pale grey pixels sit in a filled patch under the bike`);
});

test('the wheels are open: the ground shows through the lower half too', () => {
  // With the slab in, the lower half of each wheel was filled solid
  // while the upper half was see-through.
  let solid = 0;
  let total = 0;
  each((x, y, p) => {
    if (y < 96 || y > 112) return;
    total += 1;
    if (p[3] > 0) solid += 1;
  });
  assert.ok(solid / total < 0.3,
    `${(solid / total * 100).toFixed(0)}% of the band through the lower wheels is solid`);
});

test('each wheel sits on a small shadow, whole inside the frame', () => {
  const dark = (p) => p[3] === 255 && p[0] === 43 && p[1] === 36 && p[2] === 33;
  const cols = [];
  for (let x = 0; x < bike.w; x += 1) {
    let n = 0;
    for (let y = bike.h - 8; y < bike.h; y += 1) if (dark(bike.px(x, y))) n += 1;
    if (n) cols.push(x);
  }
  // Two runs of columns, one per wheel.
  const runs = [];
  for (const x of cols) {
    const last = runs[runs.length - 1];
    if (last && x - last[1] <= 2) last[1] = x; else runs.push([x, x]);
  }
  assert.equal(runs.length, 2, `shadow under ${runs.length} wheel(s)`);
  for (const [a, b] of runs) {
    assert.ok(b - a + 1 >= 20 && b - a + 1 <= 36, `a shadow ${b - a + 1} px wide`);
  }
  // Not sliced by the frame: the very last row holds no shadow.
  let onEdge = 0;
  for (let x = 0; x < bike.w; x += 1) if (dark(bike.px(x, bike.h - 1))) onEdge += 1;
  assert.equal(onEdge, 0, 'the shadow runs into the bottom edge of the frame');
});

test('the frame is the one the manifest records, with the GPU that made it', () => {
  const bytes = Buffer.alloc(bike.w * bike.h * 4);
  each((x, y, p) => bytes.set(p, (y * bike.w + x) * 4));
  const sha = createHash('sha256').update(bytes).digest('hex');
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  const at = manifest.indexOf('"slot": "prop_mr_chen_bike"');
  const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
  assert.ok(entry.includes(`"sha256": "${sha}"`),
    `the atlas frame hashes to ${sha}, which is not what the manifest records`);
  assert.match(entry, /"gpu_used": 0/);
});

test('the green bike beside it was not touched', () => {
  // The recut removes two exact colours from ONE frame. This is the
  // neighbour that proves it stayed in its own rectangle.
  const other = frame('prop_flat_tire_bike');
  let n = 0;
  for (let y = 0; y < other.h; y += 1) {
    for (let x = 0; x < other.w; x += 1) if (other.px(x, y)[3] > 0) n += 1;
  }
  assert.equal(n, GREEN_BIKE_OPAQUE, 'prop_flat_tire_bike changed');
});
