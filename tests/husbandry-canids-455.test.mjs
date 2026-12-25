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
