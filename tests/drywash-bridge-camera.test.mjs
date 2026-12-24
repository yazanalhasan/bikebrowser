/**
 * The camera keeps the bridge work on screen (carried e2e: drywash-bridge
 * at 390x844, "3 of 4 beams by touch").
 *
 * On a portrait phone the build used to zoom out to 0.65 to fit the span,
 * and the pan that should have centred the bridge was undone every frame
 * by the base scene's follow framing, so the fourth slot stayed off the
 * right-hand edge. The arithmetic is in systems/construction/bridgeCamera.js;
 * the scene must hold the camera and must not zoom out.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { bridgeCameraTarget } from '../src/renderer/game/systems/construction/bridgeCamera.js';
import { MIN_PORTRAIT_ZOOM } from '../src/renderer/game/utils/localCameraFit.js';

// The mesquite blueprint's row, as the scene has it.
const slots = [
  { id: 'beam_a', x: 220, w: 130 },
  { id: 'beam_b', x: 350, w: 130 },
  { id: 'beam_c', x: 480, w: 130 },
  { id: 'beam_d', x: 610, w: 130 },
];
const WORLD = 900;
const onScreen = (target, viewWidth, slot) => slot.x - slot.w / 2 >= target.x - viewWidth / 2
  && slot.x + slot.w / 2 <= target.x + viewWidth / 2;

test('where the whole bridge fits, the camera looks at its middle', () => {
  const t = bridgeCameraTarget({ slots, viewWidth: 900, worldWidth: WORLD });
  assert.equal(t.fits, true);
  assert.equal(t.x, 415);
  assert.equal(t.slotId, null);
});

test('on a 390-wide phone at zoom 1, each next empty slot is wholly on screen', () => {
  const viewWidth = 390 / MIN_PORTRAIT_ZOOM;
  const placed = [];
  for (const slot of slots) {
    const t = bridgeCameraTarget({ slots, placedIds: placed, viewWidth, worldWidth: WORLD });
    assert.equal(t.fits, false);
    assert.equal(t.slotId, slot.id, `looking at ${slot.id}`);
    assert.ok(onScreen(t, viewWidth, slot), `${slot.id} is on screen`);
    placed.push(slot.id);
  }
});

test('the fourth slot, the one that was off the edge, is on screen when its turn comes', () => {
  const viewWidth = 390;
  const t = bridgeCameraTarget({ slots, placedIds: ['beam_a', 'beam_b', 'beam_c'], viewWidth, worldWidth: WORLD });
  assert.ok(onScreen(t, viewWidth, slots[3]));
  // And it was NOT on screen from where the camera used to sit (on Zuzu, far left).
  assert.ok(!onScreen({ x: viewWidth / 2 }, viewWidth, slots[3]));
});

test('planks placed out of order: the camera goes to the leftmost empty slot', () => {
  const t = bridgeCameraTarget({ slots, placedIds: ['beam_a', 'beam_c'], viewWidth: 390, worldWidth: WORLD });
  assert.equal(t.slotId, 'beam_b');
});

test('the camera never shows past the edge of the world', () => {
  const edge = [{ id: 'x', x: 60, w: 130 }, { id: 'y', x: 860, w: 130 }];
  const first = bridgeCameraTarget({ slots: edge, viewWidth: 390, worldWidth: WORLD });
  assert.equal(first.x, 195);
  const last = bridgeCameraTarget({ slots: edge, placedIds: ['x'], viewWidth: 390, worldWidth: WORLD });
  assert.equal(last.x, WORLD - 195);
});

test('with every plank down, it looks at the middle for the load test', () => {
  const t = bridgeCameraTarget({ slots, placedIds: slots.map((s) => s.id), viewWidth: 390, worldWidth: WORLD });
  assert.equal(t.x, 415);
});

test('the scene holds the camera for the build and does not zoom out', () => {
  const source = readFileSync(
    new URL('../src/renderer/game/scenes/DryWashScene.js', import.meta.url), 'utf8',
  ).replace(/\r/g, '');
  const start = source.indexOf('_frameBridgeForBuild() {');
  const end = source.indexOf('_releaseBridgeCamera() {');
  assert.ok(start !== -1 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /this\._cameraMode = 'held'/, 'the base scene must stop re-framing on Zuzu');
  assert.match(block, /bridgeCameraTarget\(/);
  assert.doesNotMatch(block, /zoomTo\(|setZoom\(/, 'the build does not change the zoom');
});
