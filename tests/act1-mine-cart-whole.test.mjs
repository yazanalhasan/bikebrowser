/**
 * The mine cart is a whole cart.
 *
 * Review of 51c6d36, item 4: "THE MINE CART IS STILL CUT at its right
 * frame edge (coupling, 49 px in the last column) and bottom row:
 * repaint it whole." The source art had been cut from its sheet a few
 * pixels short: the cart ran into the edge of its own image and
 * stopped in a straight line.
 *
 * It is the same painting, finished: set into a larger canvas and
 * outpainted, with every original pixel put back
 * (scripts/art/outpaint_mine_cart.py, finish_mine_cart.py).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const FILE = 'public/assets/game/act1/props/mine_cart.png';
const bytes = readFileSync(new URL(FILE, root));
const img = PNG.sync.read(bytes);
const solid = (x, y) => img.data[(y * img.width + x) * 4 + 3] > 20;

test('nothing of the cart touches the edge of its image', () => {
  // The cut was 49 opaque pixels in the last column and 36 along the
  // bottom row. A sprite with air all round it has none on any edge.
  const edges = { top: 0, bottom: 0, left: 0, right: 0 };
  for (let x = 0; x < img.width; x += 1) {
    if (solid(x, 0)) edges.top += 1;
    if (solid(x, img.height - 1)) edges.bottom += 1;
  }
  for (let y = 0; y < img.height; y += 1) {
    if (solid(0, y)) edges.left += 1;
    if (solid(img.width - 1, y)) edges.right += 1;
  }
  assert.deepEqual(edges, { top: 0, bottom: 0, left: 0, right: 0 },
    'the cart runs into the edge of its image');
});

test('no side of the cart ends in a straight cut', () => {
  // Even one pixel in from the edge: the longest straight vertical run
  // on the outermost occupied column, and horizontal run on the lowest
  // occupied row. A coupling or a wheel is a few pixels; a cut is the
  // height of the cart.
  let lastCol = 0;
  for (let x = img.width - 1; x >= 0 && !lastCol; x -= 1) {
    for (let y = 0; y < img.height; y += 1) if (solid(x, y)) { lastCol = x; break; }
  }
  let run = 0; let longest = 0;
  for (let y = 0; y < img.height; y += 1) {
    run = solid(lastCol, y) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  assert.ok(longest <= 16, `the right-hand end is a straight edge ${longest} px tall`);

  let lastRow = 0;
  for (let y = img.height - 1; y >= 0 && !lastRow; y -= 1) {
    for (let x = 0; x < img.width; x += 1) if (solid(x, y)) { lastRow = y; break; }
  }
  run = 0; longest = 0;
  for (let x = 0; x < img.width; x += 1) {
    run = solid(x, lastRow) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  assert.ok(longest <= 20, `the bottom is a straight edge ${longest} px long`);
});

test('the file is the one the manifest records, with how it was made', () => {
  const sha = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  const at = manifest.indexOf('"slot": "mine_cart"');
  const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
  assert.ok(entry.includes(`"sha256_16": "${sha}"`),
    `mine_cart.png hashes to ${sha}, which the manifest does not record`);
  assert.match(entry, /outpaint_mine_cart\.py/);
  assert.match(entry, /own shipped art only/);
  assert.match(entry, new RegExp(`"size": \\[\\s*${img.width},\\s*${img.height}\\s*\\]`));
});
