/** Card #455 review findings on the husbandry dog sprites, pinned at the pixel level. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';

const load = (key) => PNG.sync.read(fs.readFileSync(new URL(`../public/game/husbandry/canids/${key}.png`, import.meta.url)));
const rgba = (png, x, y) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 4)];

test('sled dog action: no leftover block under the belly', () => {
  const png = load('dog_sled_action');
  for (let y = 46; y <= 49; y++) for (let x = 29; x <= 32; x++) assert.equal(rgba(png, x, y)[3], 0, `opaque at ${x},${y}`);
});

test('action forelegs carry coat texture, not a flat post or bar', () => {
  // distinct fill tones inside each leg box; a flat fill has only a handful
  const tones = (key, x0, x1, y0, y1) => {
    const png = load(key);
    const seen = new Set();
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const [r, g, b, a] = rgba(png, x, y);
        if (a >= 128 && !(r === 42 && g === 26 && b === 20)) seen.add(`${r},${g},${b}`);
      }
    }
    return seen.size;
  };
  for (const [name, box] of Object.entries({
    'sled planted': ['dog_sled_action', 19, 23, 50, 58],
    'sled raised': ['dog_sled_action', 3, 17, 50, 58],
    'mastiff planted': ['dog_mastiff_action', 29, 35, 54, 61],
  })) {
    const n = tones(...box);
    assert.ok(n >= 10, `${name} leg: only ${n} tones`);
  }
});
