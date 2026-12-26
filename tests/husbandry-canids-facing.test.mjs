/** Card #455 audit B1: every canid sprite records which way it is drawn, so faceTravel() does not walk it backwards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { artFacing, faceTravel } from '../src/game/assets/act1Art.js';
import { HUSBANDRY_CANIDS_SLOTS } from '../src/renderer/game/data/husbandryArt/canidsArt.js';

// The head is the broad mass in the top 40% of the picture; tails up there are thin, or sit low (fox).
function headSide(file) {
  const png = PNG.sync.read(fs.readFileSync(new URL(`../public/game/husbandry/canids/${file}`, import.meta.url)));
  let left = 0;
  let right = 0;
  for (let y = 0; y < Math.floor(png.height * 0.4); y++) {
    for (let x = 0; x < png.width; x++) {
      if (png.data[(y * png.width + x) * 4 + 3] < 128) continue;
      if (x < png.width / 2) left++; else right++;
    }
  }
  return left > right ? 'left' : 'right';
}

test('each canid sprite records the facing its pixels are drawn with', () => {
  for (const { key, file } of HUSBANDRY_CANIDS_SLOTS) {
    assert.equal(artFacing(`husbandry.${key}`), headSide(file), key);
  }
});

test('faceTravel points every canid sprite the way it moves', () => {
  for (const { key, file, animal } of HUSBANDRY_CANIDS_SLOTS) {
    const drawn = animal === 'fox_silver' ? 'right' : 'left';
    assert.equal(headSide(file), drawn, `${key} drawing`);
    for (const [dx, heading] of [[-1, 'left'], [1, 'right']]) {
      let flipX = null;
      faceTravel({ setFlipX: (v) => { flipX = v; } }, `husbandry.${key}`, dx);
      assert.equal(flipX, heading !== drawn, `${key} moving ${heading}`);
    }
  }
});

test('the canids contract comment does not claim one facing for the whole group', () => {
  const source = fs.readFileSync(new URL('../src/renderer/game/data/husbandryArt/canidsArt.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /Sprites face LEFT/);
  assert.match(source, /silver fox facing RIGHT/);
});
