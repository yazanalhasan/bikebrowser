import test from 'node:test';
import assert from 'node:assert/strict';

import * as registry from '../src/game/assets/act1ArtRegistry.js';
import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';
import { approvedTextureKeys } from '../src/game/assets/preloadGameAssets.js';
import {
  SHOWCASE_SLOTS,
  STAND,
  mountShowcase,
} from '../src/renderer/game/systems/driveTrainRig.js';

test('single-frame showcase art slots are registered in ART, ACT1_ART, and ASSET_MANIFEST.images', () => {
  const expectedImages = [
    { slot: 'showcase_stand', key: 'showcase.stand', path: 'assets/game/act1/showcase/stand.png' },
    { slot: 'showcase_bike_on_stand', key: 'showcase.bike_on_stand', path: 'assets/game/act1/showcase/bike_on_stand.png' },
  ];
  for (const exp of expectedImages) {
    assert.equal(registry.ART[exp.slot], exp.key, `ART.${exp.slot} should map to ${exp.key}`);
    const rec = registry.ACT1_ART[exp.key];
    assert.ok(rec, `ACT1_ART[${exp.key}] should exist`);
    assert.equal(rec.path, exp.path);
    assert.equal(rec.width, 128);
    assert.equal(rec.height, 112);
    assert.equal(rec.anchor, 'ground');
    const manifestImg = ASSET_MANIFEST.images.find((i) => i.key === exp.key);
    assert.ok(manifestImg, `ASSET_MANIFEST.images should include ${exp.key}`);
    assert.equal(manifestImg.path, `/${exp.path}`);
  }
});

test('multi-frame showcase strips are registered as 128x112 spritesheets in ACT1_SHOWCASE_SHEETS and ASSET_MANIFEST.spritesheets', () => {
  const sheets = registry.ACT1_SHOWCASE_SHEETS;
  assert.ok(sheets, 'ACT1_SHOWCASE_SHEETS should be exported from act1ArtRegistry.js');
  const expectedSheets = [
    { slot: 'showcase_rear_wheel_spin', key: 'showcase.rear_wheel_spin', path: 'assets/game/act1/showcase/rear_wheel_spin.png', frames: 8 },
    { slot: 'showcase_crank_turn', key: 'showcase.crank_turn', path: 'assets/game/act1/showcase/crank_turn.png', frames: 8 },
    { slot: 'showcase_chain_run', key: 'showcase.chain_run', path: 'assets/game/act1/showcase/chain_run.png', frames: 4 },
  ];
  for (const exp of expectedSheets) {
    const rec = sheets[exp.slot];
    assert.ok(rec, `ACT1_SHOWCASE_SHEETS.${exp.slot} should exist`);
    assert.equal(rec.key, exp.key);
    assert.equal(rec.path, exp.path);
    assert.equal(rec.frameWidth, 128);
    assert.equal(rec.frameHeight, 112);
    assert.equal(rec.frames, exp.frames);
    const manifestSheet = ASSET_MANIFEST.spritesheets.find((s) => s.key === exp.key);
    assert.ok(manifestSheet, `ASSET_MANIFEST.spritesheets should include ${exp.key}`);
    assert.equal(manifestSheet.path, `/${exp.path}`);
    assert.equal(manifestSheet.frameWidth, 128);
    assert.equal(manifestSheet.frameHeight, 112);
  }
});

test('all 5 showcase keys are approved textures and wired into SHOWCASE_SLOTS', () => {
  const approved = new Set(approvedTextureKeys());
  for (const slot of Object.values(SHOWCASE_SLOTS)) {
    assert.ok(approved.has(slot.key), `${slot.key} must be in approvedTextureKeys()`);
  }
  assert.equal(SHOWCASE_SLOTS.stand.key, registry.ART.showcase_stand);
  assert.equal(SHOWCASE_SLOTS.bike.key, registry.ART.showcase_bike_on_stand);
  assert.equal(SHOWCASE_SLOTS.wheel.key, registry.ACT1_SHOWCASE_SHEETS?.showcase_rear_wheel_spin?.key);
  assert.equal(SHOWCASE_SLOTS.crank.key, registry.ACT1_SHOWCASE_SHEETS?.showcase_crank_turn?.key);
  assert.equal(SHOWCASE_SLOTS.chain.key, registry.ACT1_SHOWCASE_SHEETS?.showcase_chain_run?.key);
});

test('mountShowcase aligns all 5 layers on the shared floor line with no double 6px rear lift', () => {
  assert.equal(STAND.rearGapPx, 6, 'model keeps rearGapPx = 6');
  const obj = (kind, x, y, key) => {
    const o = { kind, x, y, key, ox: null, oy: null, depth: null, frame: 0 };
    o.setOrigin = (ox, oy) => { o.ox = ox; o.oy = oy; return o; };
    o.setDepth = (d) => { o.depth = d; return o; };
    o.setFrame = (f) => { o.frame = f; return o; };
    o.destroy = () => {};
    return o;
  };
  const scene = {
    textures: { exists: () => true },
    add: {
      image: (x, y, k) => obj('image', x, y, k),
      sprite: (x, y, k) => obj('sprite', x, y, k),
    },
    events: { on() {}, once() {}, off() {} },
  };
  const rig = mountShowcase(scene, { x: 140, floorY: 220, enabled: true });
  assert.ok(rig);
  for (const [name, layer] of [
    ['stand', rig.stand],
    ['bike', rig.bike],
    ['wheel', rig.parts.wheel],
    ['chain', rig.parts.chain],
    ['crank', rig.parts.crank],
  ]) {
    assert.equal(layer.x, 140, `${name}.x should be 140`);
    assert.equal(layer.y, 220, `${name}.y should sit on floorY (220) without double 6px lift`);
    assert.equal(layer.ox, 0.5, `${name} origin x should be 0.5`);
    assert.equal(layer.oy, 1, `${name} origin y should be 1`);
  }
  rig.destroy();
});
