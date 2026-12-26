import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACT1_ART, ART } from '../src/game/assets/act1ArtRegistry.js';
import { faceTravel } from '../src/game/assets/act1Art.js';
import { SLOTS } from '../src/renderer/game/data/husbandryArt/canidsArt.js';

test('all painted canid poses turn toward travel, including the right-facing fox', () => {
  assert.equal(SLOTS.length, 10);
  for (const { key, animal } of SLOTS) {
    const texture = ART[key];
    const right = animal === 'fox_silver';
    assert.equal(ACT1_ART[texture].facing, right ? 'right' : 'left', key);
    const sprite = { setFlipX(value) { this.flipX = value; } };
    faceTravel(sprite, texture, -1);
    assert.equal(sprite.flipX, right, key);
    faceTravel(sprite, texture, 1);
    assert.equal(sprite.flipX, !right, key);
  }
});
