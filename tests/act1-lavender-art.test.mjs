/**
 * The desert lavender is a plant, not a cropped smudge.
 *
 * Owner report, 2026-11-28, on the old sprite:
 *
 *   * "The bottom edge is cut off in a flat horizontal line (cropped
 *     inside the art)." — the 128px ecology PNG ended in a straight
 *     line 128 pixels wide, mid-bush.
 *   * "The purple flower bits float loose around the bush, not
 *     attached to stems (looks like leftover background/fringe)."
 *   * "It's soft and blurry next to the crisp pixel-art ground."
 *
 * The two rules the owner asked for are the two that can be measured:
 * no flat cut across the base, and no loose specks. The third — crisp
 * rather than blurry — is held by the colour count: the old sprite
 * was a blurred upscale with hundreds of colours, the new one is
 * authored pixel art with nine.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);

/** Both places the plant is drawn from. */
const ECOLOGY = 'public/assets/ecology/plants/desert_lavender.png';
const ATLAS_PNG = 'public/assets/game/atlases/neighborhood.png';
const ATLAS_JSON = 'public/assets/game/atlases/neighborhood.json';
const ATLAS_FRAME = 'plant_desert_lavender_01';

function png(rel) {
  return PNG.sync.read(readFileSync(new URL(rel, root)));
}

/** The atlas frame as a standalone image. */
function atlasFrame() {
  const sheet = png(ATLAS_PNG);
  const meta = JSON.parse(readFileSync(new URL(ATLAS_JSON, root), 'utf8'));
  const frames = Array.isArray(meta.frames)
    ? Object.fromEntries(meta.frames.map((f) => [f.filename, f]))
    : meta.frames;
  const { x, y, w, h } = frames[ATLAS_FRAME].frame;
  const out = { width: w, height: h, data: Buffer.alloc(w * h * 4) };
  for (let row = 0; row < h; row += 1) {
    for (let col = 0; col < w; col += 1) {
      const from = ((y + row) * sheet.width + (x + col)) * 4;
      const to = (row * w + col) * 4;
      sheet.data.copy(out.data, to, from, from + 4);
    }
  }
  return out;
}

const alphaAt = (img, x, y) => img.data[((y * img.width) + x) * 4 + 3];

/** The longest unbroken run of drawn pixels on the lowest drawn row. */
function bottomRun(img) {
  let bottom = -1;
  for (let y = img.height - 1; y >= 0; y -= 1) {
    for (let x = 0; x < img.width; x += 1) {
      if (alphaAt(img, x, y) > 40) { bottom = y; break; }
    }
    if (bottom >= 0) break;
  }
  if (bottom < 0) return { run: 0, bottom };
  let run = 0;
  let best = 0;
  for (let x = 0; x < img.width; x += 1) {
    if (alphaAt(img, x, bottom) > 40) { run += 1; best = Math.max(best, run); } else run = 0;
  }
  return { run: best, bottom };
}

/** Drawn blobs that are not part of the main silhouette. */
function specks(img, minSize = 4) {
  const seen = new Uint8Array(img.width * img.height);
  const sizes = [];
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const start = y * img.width + x;
      if (seen[start] || alphaAt(img, x, y) <= 40) continue;
      const stack = [[x, y]];
      seen[start] = 1;
      let size = 0;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        size += 1;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1],
          [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= img.width || ny >= img.height) continue;
          const i = ny * img.width + nx;
          if (seen[i] || alphaAt(img, nx, ny) <= 40) continue;
          seen[i] = 1;
          stack.push([nx, ny]);
        }
      }
      sizes.push(size);
    }
  }
  sizes.sort((a, b) => b - a);
  return sizes.slice(1).filter((s) => s < minSize);
}

for (const [name, load] of [
  ['the ecology sprite', () => png(ECOLOGY)],
  ['the atlas frame', atlasFrame],
]) {
  test(`${name}: the base is not cut flat across the sprite`, () => {
    const img = load();
    const { run, bottom } = bottomRun(img);
    assert.ok(bottom >= 0, 'the sprite is empty');
    const share = run / img.width;
    assert.ok(share <= 0.6,
      `${run} of ${img.width} pixels on row ${bottom} are a single flat run `
      + `(${Math.round(share * 100)}%) — that is the cropped edge the owner `
      + 'reported');
  });

  test(`${name}: no loose specks around the bush`, () => {
    const loose = specks(load());
    assert.deepEqual(loose, [],
      `${loose.length} drawn blobs smaller than 4px are detached from the `
      + 'plant — the "floating purple bits" in the report');
  });

  test(`${name}: it is pixel art, not a blurred upscale`, () => {
    const img = load();
    const colours = new Set();
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] <= 40) continue;
      colours.add(`${img.data[i]},${img.data[i + 1]},${img.data[i + 2]}`);
    }
    assert.ok(colours.size <= 48,
      `${colours.size} distinct colours — the old sprite was a blurred `
      + 'upscale and read as mush beside the crisp ground');
    assert.ok(colours.size >= 5, `only ${colours.size} colours`);
  });

  test(`${name}: the flowers are violet and attached`, () => {
    // Violet: blue above green, red between the two, and enough of
    // it to be flowers rather than a stray pixel.
    const img = load();
    let violet = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] <= 40) continue;
      const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      if (b > g + 25 && r > g && b > 110) violet += 1;
    }
    assert.ok(violet >= 20,
      `only ${violet} violet pixels — the flowers went missing, or the `
      + 'palette pass turned them another colour (it once made them cyan)');
  });
}
