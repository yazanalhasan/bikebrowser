/**
 * The desert plants stand on the ground instead of ending in a saw cut.
 *
 * Review of 51c6d36, item 4: "cut-flat plants (agave, lavender,
 * ephedra, jojoba, yucca, barrel cactus)". Each 128x128 sprite ran
 * down to row 123 and stopped in a straight line with nothing under
 * it - measured before the fix: 102 px (agave), 96 (barrel cactus), 60
 * (ephedra), 98 (jojoba), 58 (mesquite), 86 (yucca) - and the agave
 * was cut down 54 px of its right side as well.
 *
 * What is measured is the fault itself: the longest straight run of
 * the plant's under-edge that has AIR directly beneath it.
 *
 * The lavender is not here. It is being redrawn (item 6).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const DIR = 'public/assets/ecology/plants/';
const PLANTS = ['agave', 'barrel_cactus', 'ephedra', 'jojoba', 'mesquite', 'yucca'];
const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');

function measure(name) {
  const bytes = readFileSync(new URL(`${DIR}${name}.png`, root));
  const img = PNG.sync.read(bytes);
  const { width: w, height: h } = img;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h
    && img.data[(y * w + x) * 4 + 3] > 20;
  let x0 = w; let x1 = 0; let y0 = h; let y1 = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!solid(x, y)) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  // Longest run of pixels, in the lower 40% of the plant, that are
  // plant with nothing under them: a flat underside.
  let under = 0;
  for (let y = Math.floor(y0 + (y1 - y0) * 0.6); y <= y1; y += 1) {
    let run = 0;
    for (let x = x0; x <= x1; x += 1) {
      run = (solid(x, y) && !solid(x, y + 1)) ? run + 1 : 0;
      under = Math.max(under, run);
    }
  }
  // Longest straight vertical run on the right-hand edge.
  let side = 0; let run = 0;
  for (let y = y0; y <= y1; y += 1) {
    run = solid(x1, y) ? run + 1 : 0;
    side = Math.max(side, run);
  }
  return {
    w, h, width: x1 - x0 + 1, under, side,
    sha: createHash('sha256').update(bytes).digest('hex').slice(0, 16),
    edgeBottom: (() => { let n = 0; for (let x = 0; x < w; x += 1) if (solid(x, h - 1)) n += 1; return n; })(),
  };
}

for (const name of PLANTS) {
  test(`${name} does not end in a straight cut`, () => {
    const m = measure(name);
    assert.ok(m.under <= 40 && m.under < m.width * 0.35,
      `${name}: ${m.under} px of its underside is one straight line with air below it `
      + `(the plant is ${m.width} wide)`);
    assert.equal(m.edgeBottom, 0, `${name} runs into the bottom edge of its image`);
  });
}

test('the agave is not cut down its side either', () => {
  const m = measure('agave');
  assert.ok(m.side <= 12, `the agave's right edge is a straight line ${m.side} px tall`);
});

test('the sprites are 128 wide and no taller than the verifier allows', () => {
  for (const name of PLANTS) {
    const m = measure(name);
    assert.equal(m.w, 128, `${name} is ${m.w} wide`);
    assert.ok(m.h >= 128 && m.h <= 150, `${name} is ${m.h} tall`);
  }
});

test('each one is the file the manifest records, with how it was made', () => {
  for (const name of PLANTS) {
    const m = measure(name);
    const at = manifest.indexOf(`"target_repo_path": "${DIR}${name}.png"`);
    assert.ok(at > 0, `${name} has no manifest entry`);
    const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
    assert.ok(entry.includes(`"sha256_16": "${m.sha}"`),
      `${name}.png hashes to ${m.sha}, which the manifest does not record`);
    assert.match(entry, /outpaint_plant\.py/);
    assert.match(entry, /own shipped art only/);
  }
});
