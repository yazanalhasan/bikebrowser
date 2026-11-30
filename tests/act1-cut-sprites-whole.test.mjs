/**
 * The food-chain tray and the old crate are whole.
 *
 * Review of 51c6d36, item 4: "fish tail, food_chain, old_crate". Each
 * ran into the edge of its own image and stopped in a straight line:
 * the fish's tail (13 opaque px in the last column of 16), the tray's
 * right-hand rim (35 of 54), and the crate's left side and bottom (46
 * of 57, and 58 of 64).
 *
 * Each is the same picture, finished: set into a larger canvas and
 * outpainted, with every original pixel put back
 * (scripts/art/outpaint_sprite.py). The mine cart and the plants have
 * their own tests.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
// The fish was finished this way too, and then redrawn whole at the
// owner's word (tests/act1-fish-forked-tail.test.mjs).
const SPRITES = {
  food_chain: 'public/assets/game/act1/challenges/food_chain.png',
  old_crate: 'public/assets/game/act1/props/old_crate.png',
};

function load(file) {
  const bytes = readFileSync(new URL(file, root));
  const img = PNG.sync.read(bytes);
  return { img, sha: createHash('sha256').update(bytes).digest('hex').slice(0, 16) };
}

for (const [name, file] of Object.entries(SPRITES)) {
  test(`nothing of the ${name} touches the edge of its image`, () => {
    const { img } = load(file);
    const solid = (x, y) => img.data[(y * img.width + x) * 4 + 3] > 20;
    const edges = { top: 0, bottom: 0, left: 0, right: 0 };
    for (let x = 0; x < img.width; x += 1) {
      if (solid(x, 0)) edges.top += 1;
      if (solid(x, img.height - 1)) edges.bottom += 1;
    }
    for (let y = 0; y < img.height; y += 1) {
      if (solid(0, y)) edges.left += 1;
      if (solid(img.width - 1, y)) edges.right += 1;
    }
    // A stray pixel or two on an edge is a whisker or a leaf tip. A cut
    // is a run: the three sprites had 13, 35 and 58.
    for (const [side, n] of Object.entries(edges)) {
      assert.ok(n <= 6, `${n} px of the ${name} lie on the ${side} edge of its image`);
    }
  });

  test(`the ${name} is the file the manifest records, with how it was made`, () => {
    const { img, sha } = load(file);
    const at = manifest.indexOf(`"target_repo_path": "${file}"`);
    assert.ok(at > 0, `${name} has no manifest entry`);
    const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
    assert.ok(entry.includes(`"sha256_16": "${sha}"`),
      `${file} hashes to ${sha}, which the manifest does not record`);
    assert.match(entry, /outpaint_sprite\.py/);
    assert.match(entry, /own shipped art only/);
    assert.match(entry, new RegExp(`"size": \\[\\s*${img.width},\\s*${img.height}\\s*\\]`));
  });
}

test('no key colour is left between the crate\'s slats', () => {
  const { img } = load(SPRITES.old_crate);
  let key = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] <= 20) continue;
    const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
    // Magenta-ish: red and blue both well above green. It was 66 px.
    if (r > g * 1.25 && b > g * 1.25 && Math.max(r, b) - g > 0.25 * Math.max(r, b)) key += 1;
  }
  assert.equal(key, 0, `${key} magenta-ish pixels inside the crate`);
});
