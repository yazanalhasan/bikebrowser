// Card #204: the camera reaches above Desert Edge's north edge on upright
// screens so the gate is not under the HUD.
import test from 'node:test';
import assert from 'node:assert/strict';
import { northGateCenterY, keepInViewX } from '../src/renderer/game/utils/localCameraFit.js';

const PHONE = {
  holdY: 160, viewHeight: 844, worldHeight: 700, hudBottom: 254, topY: -82, gap: 16,
};

test('at the gate the highest thing to see is below the HUD', () => {
  const centerY = northGateCenterY({ ...PHONE, playerY: 60 });
  const screenTop = PHONE.topY - (centerY - PHONE.viewHeight / 2);
  assert.equal(screenTop, PHONE.hudBottom + PHONE.gap);
});

test('walking south follows one for one and stops at the south edge', () => {
  const at = (playerY) => northGateCenterY({ ...PHONE, playerY });
  assert.equal(at(110), at(60));
  assert.equal(at(200) - at(160), 40);
  assert.equal(at(690), PHONE.worldHeight - PHONE.viewHeight / 2);
});

test('a view taller than the room holds the gate view', () => {
  const tall = { ...PHONE, viewHeight: 1400 };
  assert.equal(northGateCenterY({ ...tall, playerY: 690 }),
    northGateCenterY({ ...tall, playerY: 60 }));
});

test('the sign slides just far enough to stay whole in the view', () => {
  const at = (centerX) => keepInViewX({
    x: 530, width: 184, centerX, viewWidth: 390, margin: 4,
  });
  assert.equal(at(530), 530);
  assert.equal(at(690), 591); // view starts at 495
  assert.equal(at(195), 294); // view ends at 390
});
