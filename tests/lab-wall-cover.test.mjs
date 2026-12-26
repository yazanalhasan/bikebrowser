/**
 * Card #951: the Materials and Thermal Lab wall was drawn at 1920x1080 world
 * pixels in an 800x600 room, so the screen showed a magnified, soft corner.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { coverRect } from '../src/renderer/game/utils/coverRect.js';

const ART = { artWidth: 1920, artHeight: 1080 };
const ROOM = { worldWidth: 800, worldHeight: 600 };

test('at 1280x720 the whole painting is on screen, scaled down', () => {
  const r = coverRect({ viewWidth: 1280, viewHeight: 720, ...ROOM, ...ART });
  assert.deepEqual(r, { x: -240, y: -60, w: 1280, h: 720 });
});

test('a taller view is covered without stretching or gaps', () => {
  for (const [viewWidth, viewHeight] of [[1024, 768], [400, 865], [800, 600]]) {
    const r = coverRect({ viewWidth, viewHeight, ...ROOM, ...ART });
    assert.ok(Math.abs(r.w / r.h - 16 / 9) < 1e-9);
    assert.ok(r.w >= Math.max(viewWidth, 800) - 1e-9 && r.h >= Math.max(viewHeight, 600) - 1e-9);
    assert.ok(r.w < 1920, 'never magnified past its own pixels');
  }
});

test('the rigs draw the wall as a fitted painting, never a 1:1 tile', () => {
  const rig = readFileSync(new URL('../src/renderer/game/scenes/LabRigBase.js', import.meta.url), 'utf8');
  assert.doesNotMatch(rig, /addGround(Texture)?\(\s*(this,\s*)?ART\.materiallab_wall_backdrop/);
  assert.match(rig, /coverRect\(\{/);
});
