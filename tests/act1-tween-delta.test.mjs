/**
 * A tween target's horizontal delta, in every form Phaser accepts.
 *
 * Review item 4: tweenFacing computed `(config.x ?? sprite.x) - sprite.x`,
 * which is NaN for a relative target like '+=80'. faceTravel then saw
 * neither a positive nor a negative dx and left the sprite drawn the
 * way it was — correct by luck for the animals drawn facing right,
 * wrong for the others, and invisible to a test that only used
 * absolute targets.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { relativeDelta } from '../src/renderer/game/systems/tweenDelta.js';

test('an absolute number is the difference from where it is now', () => {
  assert.equal(relativeDelta(480, 400), 80);
  assert.equal(relativeDelta(320, 400), -80);
  assert.equal(relativeDelta(400, 400), 0);
});

test('a relative string moves by that much, in that direction', () => {
  assert.equal(relativeDelta('+=80', 400), 80);
  assert.equal(relativeDelta('-=40', 400), -40);
  assert.equal(relativeDelta('+= 12.5', 400), 12.5);
  // A bare numeric string is an absolute target, as in Phaser.
  assert.equal(relativeDelta('320', 400), -80);
});

test('scaling targets keep their sign', () => {
  assert.equal(relativeDelta('*=2', 100), 100);
  assert.equal(relativeDelta('/=2', 100), -50);
  assert.equal(relativeDelta('/=0', 100), 0);
});

test('a function target is asked what it wants', () => {
  assert.equal(relativeDelta(() => 500, 400), 100);
  assert.equal(relativeDelta(() => 'nonsense', 400), 0);
});

test('nothing readable leaves the sprite facing the way it was', () => {
  assert.equal(relativeDelta(undefined, 400), 0);
  assert.equal(relativeDelta(null, 400), 0);
  assert.equal(relativeDelta('', 400), 0);
  assert.equal(relativeDelta('left a bit', 400), 0);
  assert.equal(relativeDelta(NaN, 400), 0);
  assert.equal(relativeDelta({}, 400), 0);
});
