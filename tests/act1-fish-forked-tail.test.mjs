/**
 * The river fish is a whole fish with a forked tail.
 *
 * Owner, 2026-11-28: "Fish: redraw it with a properly forked tail
 * rather than outpainting it further." The first fish was cut off at
 * the tail by the edge of its image - 13 opaque pixels in the last
 * column of 16, a straight line. Outpainting only closed the fin with
 * an outline.
 *
 * A forked tail is measured as what it is: at the tail end of the
 * fish there are TWO lobes with open water between them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const FILE = 'public/assets/game/act1/animals/fish.png';
const bytes = readFileSync(new URL(FILE, root));
const img = PNG.sync.read(bytes);
const { width: w, height: h } = img;
const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w + x) * 4 + 3] > 20;

/** The separate vertical runs of fish in one column. */
function runs(x) {
  const out = [];
  let start = -1;
  for (let y = 0; y <= h; y += 1) {
    if (solid(x, y) && start < 0) start = y;
    if (!solid(x, y) && start >= 0) { out.push([start, y - 1]); start = -1; }
  }
  return out;
}

test('the tail is forked: two lobes with a notch between them', () => {
  // The fish faces left, so its tail is the right-hand end.
  let last = w - 1;
  while (last > 0 && runs(last).length === 0) last -= 1;
  // Columns, counted in from the tip, where the tail is in two pieces.
  let notch = 0;
  for (let x = last; x > last - 12; x -= 1) {
    const r = runs(x);
    if (r.length >= 2 && r[r.length - 1][0] - r[0][1] >= 3) notch += 1;
  }
  assert.ok(notch >= 3, `the tail is in two lobes for ${notch} columns; a fork is at least 3 deep`);
  // And it spreads: the tail end is taller than the stalk it grows from.
  const span = (x) => { const r = runs(x); return r.length ? r[r.length - 1][1] - r[0][0] + 1 : 0; };
  let stalk = h;
  for (let x = last - 30; x < last - 8; x += 1) stalk = Math.min(stalk, span(x));
  assert.ok(span(last - 1) >= stalk * 1.5,
    `the tail tip is ${span(last - 1)} px tall and the stalk ${stalk}: it does not flare`);
});

test('the fish faces left, the way the scene expects', () => {
  // SaltRiverScene swims it head first and flips it for the way back;
  // the art must face left. The head end is blunt and the tail end
  // forked, so the left-hand end is in one piece.
  let first = 0;
  while (first < w && runs(first).length === 0) first += 1;
  for (let x = first; x < first + 6; x += 1) {
    assert.equal(runs(x).length, 1, `column ${x} at the head end is in ${runs(x).length} pieces`);
  }
});

test('nothing of the fish touches the edge of its image', () => {
  let n = 0;
  for (let x = 0; x < w; x += 1) { if (solid(x, 0)) n += 1; if (solid(x, h - 1)) n += 1; }
  for (let y = 0; y < h; y += 1) { if (solid(0, y)) n += 1; if (solid(w - 1, y)) n += 1; }
  assert.equal(n, 0);
});

test('it is the file the manifest records, made from prompts only', () => {
  const sha = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const manifest = readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8');
  const at = manifest.indexOf(`"target_repo_path": "${FILE}"`);
  const entry = manifest.slice(at, manifest.indexOf('"slot":', at + 10));
  assert.ok(entry.includes(`"sha256_16": "${sha}"`), `fish.png hashes to ${sha}, not what the manifest records`);
  assert.match(entry, /comfy_fish\.py/);
  assert.match(entry, /none: prompts only/);
  assert.ok(!entry.includes('outpaint_sprite.py'), 'the entry still describes the outpainted fish');
  assert.match(entry, new RegExp(`"size": \\[\\s*${w},\\s*${h}\\s*\\]`));
});
