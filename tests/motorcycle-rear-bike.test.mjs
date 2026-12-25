/** The view from behind is a bike with a rider, and it leans as one piece. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { rearBikeParts } from '../src/renderer/game/systems/motoRearBike.js';

const upright = rearBikeParts({ x: 100, y: 200 }, { x: 100, y: 100 });

test('it has a tire, handlebar, mirrors, arms, legs and a helmet', () => {
  const span = ([a, b]) => Math.abs(b.x - a.x);
  assert.ok(span(upright.handlebar) > upright.tire.width * 3);
  assert.equal(upright.arms.length, 2);
  assert.equal(upright.legs.length, 2);
  assert.equal(upright.mirrors.length, 2);
  assert.ok(upright.helmet.at.y < upright.handlebar[0].y);
});

test('upright is left and right alike', () => {
  for (const [a, b] of [upright.handlebar, upright.grips, upright.mirrors]) {
    assert.ok(Math.abs((a.x + b.x) / 2 - 100) < 1e-9);
    assert.ok(Math.abs(a.y - b.y) < 1e-9);
  }
});

test('leaning tilts the handlebar with the rider', () => {
  const left = rearBikeParts({ x: 130, y: 200 }, { x: 70, y: 120 });
  assert.ok(left.helmet.at.x < left.tire.from.x);
  const [l, r] = left.handlebar;
  assert.ok(l.x < r.x);
  assert.ok(l.y > r.y, 'the left end drops in a left lean');
});

test('the countersteering scene draws it', () => {
  const code = readFileSync(new URL('../src/renderer/game/scenes/MotoCountersteerScene.js', import.meta.url), 'utf8');
  assert.match(code, /rearBikeParts\(foot, top\)/);
});
