/**
 * The Dry Wash ground: no repetition, no seams, warm, and the same
 * every visit.
 *
 * Bridge-test brief §4. What was there: one 82x92 trimmed tile
 * repeated as a tileSprite with a puddle and a grass tuft painted
 * into it, a sawtooth border drawn with `Math.random`, and a cool
 * brown palette. The owner could see the same puddle eleven times
 * across one screen.
 *
 * These tests hold the four things that cannot be eyeballed: the
 * placement rules, the palette numbers, the wrap, and the absence of
 * `Math.random` in the scene.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PNG } from 'pngjs';

import { planGround, GROUND_VARIANTS, TILE } from
  '../src/renderer/game/systems/groundBake.js';

const root = new URL('../', import.meta.url);
const GROUND = 'public/assets/game/act1/ground/';

function tile(slot) {
  return PNG.sync.read(readFileSync(new URL(`${GROUND}${slot}.png`, root)));
}

test('all eight variants ship', () => {
  assert.equal(GROUND_VARIANTS.length, 8);
  for (const v of GROUND_VARIANTS) {
    assert.ok(existsSync(new URL(`${GROUND}${v.slot}.png`, root)),
      `${v.slot}.png is missing`);
    const img = tile(v.slot);
    assert.equal(img.width, TILE, `${v.slot} is not ${TILE} wide`);
    assert.equal(img.height, TILE, `${v.slot} is not ${TILE} tall`);
  }
});

test('every pixel is opaque — no ragged edge', () => {
  for (const v of GROUND_VARIANTS) {
    const img = tile(v.slot);
    for (let i = 3; i < img.data.length; i += 4) {
      if (img.data[i] !== 255) {
        assert.fail(`${v.slot} has a pixel with alpha ${img.data[i]}`);
      }
    }
  }
});

test('the outer three pixels are identical across all eight', () => {
  // This is what lets any variant sit beside any other. The first
  // version of the art painted the ring at its own brightness and it
  // drew a lighter GRID across the whole ground instead of hiding
  // the joins; it is blended into each interior now, but it still
  // has to match exactly at the edge.
  const first = tile(GROUND_VARIANTS[0].slot);
  const at = (img, x, y) => {
    const i = (y * img.width + x) * 4;
    return [img.data[i], img.data[i + 1], img.data[i + 2]].join(',');
  };
  for (const v of GROUND_VARIANTS.slice(1)) {
    const img = tile(v.slot);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) {
        const d = Math.min(x, y, TILE - 1 - x, TILE - 1 - y);
        if (d >= 3) continue;
        assert.equal(at(img, x, y), at(first, x, y),
          `${v.slot} differs from the shared ring at ${x},${y}`);
      }
    }
  }
});

test('each tile wraps: the seam is no worse than the grain', () => {
  // A tiling tile is CONTINUOUS across its edge, not identical to
  // itself — the last column is one step before the repeat. The
  // first version of this check compared them for equality and
  // failed its own art.
  const step = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
    + Math.abs(a[2] - b[2]);
  for (const v of GROUND_VARIANTS) {
    const img = tile(v.slot);
    const px = (x, y) => {
      const i = (y * img.width + x) * 4;
      return [img.data[i], img.data[i + 1], img.data[i + 2]];
    };
    let seam = 0;
    let inside = 0;
    for (let y = 0; y < TILE; y += 1) seam += step(px(TILE - 1, y), px(0, y));
    for (let x = 0; x < TILE; x += 1) seam += step(px(x, TILE - 1), px(x, 0));
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE - 1; x += 1) inside += step(px(x, y), px(x + 1, y));
    }
    const seamAvg = seam / (TILE * 2);
    const insideAvg = inside / (TILE * (TILE - 1));
    assert.ok(seamAvg <= insideAvg * 1.6 + 2,
      `${v.slot}: the seam jumps ${seamAvg.toFixed(1)} where the grain is `
      + `${insideAvg.toFixed(1)}`);
  }
});

test('the palette is warm, light and low contrast', () => {
  // The brief's numbers, measured over all eight tiles. The old tile
  // was luma 76 with a standard deviation of 29 and a hue skewed by
  // a puddle and a grass tuft.
  const vals = [];
  const hues = [];
  const sats = [];
  for (const v of GROUND_VARIANTS) {
    const img = tile(v.slot);
    for (let i = 0; i < img.data.length; i += 4) {
      const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      vals.push(0.299 * r + 0.587 * g + 0.114 * b);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      sats.push(max === 0 ? 0 : (max - min) / max);
      let h = 0;
      if (max !== min) {
        if (max === r) h = ((g - b) / (max - min)) % 6;
        else if (max === g) h = (b - r) / (max - min) + 2;
        else h = (r - g) / (max - min) + 4;
      }
      hues.push(((h * 60) + 360) % 360);
    }
  }
  vals.sort((a, b) => a - b);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const std = Math.sqrt(
    vals.reduce((a, v) => a + ((v - mean) ** 2), 0) / vals.length,
  );
  const p5 = vals[Math.floor(vals.length * 0.05)];
  const p95 = vals[Math.floor(vals.length * 0.95)];
  const hue = hues.reduce((a, b) => a + b, 0) / hues.length;
  const sat = sats.reduce((a, b) => a + b, 0) / sats.length;

  assert.ok(mean >= 125 && mean <= 165, `mean luma ${mean.toFixed(1)}`);
  assert.ok(std <= 22, `luma standard deviation ${std.toFixed(1)}`);
  assert.ok(p5 >= 70, `p5 luma ${p5.toFixed(1)} — no near-black cracks`);
  assert.ok(p95 <= 205, `p95 luma ${p95.toFixed(1)}`);
  assert.ok(hue >= 18 && hue <= 38, `mean hue ${hue.toFixed(1)} degrees`);
  assert.ok(sat >= 0.25 && sat <= 0.50, `mean saturation ${sat.toFixed(2)}`);
});

test('the layout is seeded: the same ground every visit', () => {
  const a = planGround(12, 6);
  const b = planGround(12, 6);
  assert.deepEqual(a, b);
  const other = planGround(12, 6, 'a different seed');
  assert.notDeepEqual(a, other);
});

test('no neighbour repeats, and cracks are never flipped', () => {
  const grid = planGround(20, 12);
  const byKind = new Map(GROUND_VARIANTS.map((v) => [v.slot, v]));
  let sameAsLeft = 0;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      const cell = grid[y][x];
      const v = byKind.get(cell.slot);
      assert.ok(v, `unknown variant ${cell.slot}`);
      if (!v.flipXOk) {
        assert.equal(cell.flipX, false,
          `${cell.slot} must not be flipped: the light comes from the left`);
      }
      if (x > 0 && grid[y][x - 1].slot === cell.slot) sameAsLeft += 1;
      if (x > 1) {
        assert.notEqual(grid[y][x - 2].slot, cell.slot,
          `${cell.slot} repeats within two cells at ${x},${y}`);
      }
      if (y > 0) {
        const up = grid[y - 1][x];
        assert.ok(!(up.slot === cell.slot && up.flipX === cell.flipX),
          `${cell.slot} repeats below itself at ${x},${y}`);
      }
    }
  }
  assert.equal(sameAsLeft, 0, 'a tile sits next to a copy of itself');
});

test('the weights come out roughly as the brief asks', () => {
  const grid = planGround(40, 24);
  const counts = { plain: 0, pebbles: 0, cracks: 0 };
  const kindOf = new Map(GROUND_VARIANTS.map((v) => [v.slot, v.kind]));
  for (const row of grid) for (const c of row) counts[kindOf.get(c.slot)] += 1;
  const total = 40 * 24;
  // 70 / 20 / 10, with room for the neighbour constraints to push
  // the draw around.
  assert.ok(counts.plain / total > 0.55, `plain ${counts.plain}/${total}`);
  assert.ok(counts.pebbles / total > 0.10, `pebbles ${counts.pebbles}/${total}`);
  assert.ok(counts.cracks / total > 0.03, `cracks ${counts.cracks}/${total}`);
});

test('the scene no longer rolls dice while it draws', () => {
  const src = readFileSync(
    new URL('src/renderer/game/scenes/DryWashScene.js', root), 'utf8',
  );
  const lines = src.split(String.fromCharCode(10));
  const offenders = [];
  lines.forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    if (/Math\.random\s*\(/.test(line)) offenders.push(`${i + 1}: ${t}`);
  });
  assert.deepEqual(offenders, [],
    'a scene that rolls dice looks different every visit and cannot be tested');
});
