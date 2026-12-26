/**
 * Card #435: ChatGPT's FIX findings on PR #107, pinned on the shipped bovid sprites.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';

test('provenance does not credit a generator whose pixels are not in the sprites', () => {
  // scripts/art/paint_bovids.py paints the Blender poses procedurally; it never reads the ComfyUI output.
  const rows = JSON.parse(fs.readFileSync(new URL('../docs/husbandry-bovids-art.provenance.json', import.meta.url), 'utf8'));
  assert.deepEqual(rows.filter((r) => r.origin !== 'authored' || r.prompt || r.seed).map((r) => r.key), []);
});

const read = (key) => PNG.sync.read(fs.readFileSync(new URL(`../public/game/husbandry/bovids/${key}.png`, import.meta.url)));

/** Opaque pixels matching `match(r, g, b)`, as [x, y]. */
function pixels(png, match) {
  const out = [];
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const [r, g, b, a] = png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 4);
      if (a && match(r, g, b)) out.push([x, y]);
    }
  }
  return out;
}

test('the grazing cow has no baked-in ground: the scene terrain supplies it', () => {
  assert.deepEqual(pixels(read('hus_cattle_act'), (r, g, b) => g > r * 1.12 && g > b), []);
});

/** Number of 8-connected groups in a list of [x, y]. */
function groups(points) {
  const left = new Set(points.map(([x, y]) => `${x},${y}`));
  let n = 0;
  for (const start of left) {
    n += 1;
    const stack = [start];
    left.delete(start);
    while (stack.length) {
      const [x, y] = stack.pop().split(',').map(Number);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const k = `${x + dx},${y + dy}`;
          if (left.delete(k)) stack.push(k);
        }
      }
    }
  }
  return n;
}

for (const key of ['hus_buffalo_idle', 'hus_buffalo_act']) {
  test(`${key}: halter and lead are one unbroken red rope, not beads`, () => {
    const rope = pixels(read(key), (r, g, b) => r > 150 && g < 80 && b < 70);
    assert.equal(groups(rope), 1);
    const ys = rope.map(([, y]) => y);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) assert.ok(ys.includes(y), `rope broken at row ${y}`);
    assert.ok(Math.max(...ys) - Math.min(...ys) >= 20, 'lead rope hangs below the muzzle');
  });
}

test('no leftover tuft outline under the grazing muzzle: the bottom rows are only muzzle and hooves outline', () => {
  const png = read('hus_cattle_act');
  const ink = new Set(pixels(png, (r, g, b) => r === 42 && g === 26 && b === 20).map(([x, y]) => `${x},${y}`));
  const body = new Set(pixels(png, (r, g, b) => !(r === 42 && g === 26 && b === 20)).map(([x, y]) => `${x},${y}`));
  // Every outline pixel on the muzzle side of the lower body must sit beside paint.
  const stray = [...ink].map((k) => k.split(',').map(Number))
    .filter(([x, y]) => x > png.width / 2 && y > png.height / 2)
    .filter(([x, y]) => ![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => (dx === 0 || dy === 0) && body.has(`${x + dx},${y + dy}`))));
  assert.deepEqual(stray, []);
});

// The grazing cow is left out: its pose frame carries a grass tuft that the paint pass removes.
for (const key of ['hus_buffalo_idle', 'hus_buffalo_act', 'hus_cattle_idle', 'hus_zebu_idle', 'hus_zebu_act']) {
  test(`${key}: painting keeps every pixel of the posed silhouette (no holes in the head)`, () => {
    const pose = PNG.sync.read(fs.readFileSync(new URL(`../scripts/art/poses_bovids/frames/${key}.png`, import.meta.url)));
    const png = read(key);
    assert.deepEqual([png.width, png.height], [pose.width, pose.height]);
    const lost = [];
    for (let i = 3; i < pose.data.length; i += 4) {
      if (pose.data[i] && !png.data[i]) lost.push([(i >> 2) % pose.width, Math.floor((i >> 2) / pose.width)]);
    }
    assert.deepEqual(lost, []);
  });
}

for (const key of ['hus_buffalo_idle', 'hus_buffalo_act']) {
  test(`${key}: the coat keeps volume shading and is not a flat near-black blob`, () => {
    const png = read(key);
    const lum = pixels(png, (r, g, b) => !(r > 150 && g < 80 && b < 70) && !(r === 42 && g === 26 && b === 20))
      .map(([x, y]) => png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3))
      .map(([r, g, b]) => 0.3 * r + 0.55 * g + 0.15 * b)
      .sort((a, b) => a - b);
    const at = (q) => lum[Math.floor(q * (lum.length - 1))];
    assert.ok(at(0.9) - at(0.1) >= 60, `tonal range ${at(0.9) - at(0.1)}`);
    assert.ok(at(0.5) >= 70, `median ${at(0.5)}`);
  });
}
