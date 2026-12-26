// ComfyUI leaves its grey studio floor behind the paws unless the finish pass keys it out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';

test('hus_cat_act has no grey floor slab', () => {
  const png = PNG.sync.read(fs.readFileSync(new URL('../public/game/husbandry/small-animals/hus_cat_act.png', import.meta.url)));
  let floor = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const [r, g, b, a] = png.data.subarray(i, i + 4);
    if (a && r === 128 && g === 115 && b === 114) floor += 1;
  }
  assert.equal(floor, 0, `${floor} floor-grey pixels`);
});

test('hus_cat_idle has no grey floor under the tail or paws', () => {
  const png = PNG.sync.read(fs.readFileSync(new URL('../public/game/husbandry/small-animals/hus_cat_idle.png', import.meta.url)));
  let floor = 0;
  // Only the base rows: the same grey-brown also shades the eye higher up.
  for (let y = png.height - 9; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const i = (y * png.width + x) * 4;
      const [r, g, b, a] = png.data.subarray(i, i + 4);
      if (a && r === 109 && g === 83 && b === 79) floor += 1;
    }
  }
  assert.equal(floor, 0, `${floor} floor-grey pixels`);
});
