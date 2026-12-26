/**
 * Whole-number zoom and the ground apron (overnight brief P2, 2026-11-29).
 *
 * Filling the window width gave the garage zoom 1.6 and the Dry Wash 1.42
 * at 1280x720. At 1.6, nearest-neighbour scaling draws art pixels 1 and 2
 * screen pixels wide side by side. The rule now: the largest whole zoom
 * at which the room's whole width fits, never below 1; the window left
 * over is filled by the room's own ground carried on past its edge.
 *
 * `INTEGER_ZOOM` in artConfig is the one switch. With it off the camera
 * is the fill-the-width fit, pinned in tests/local-camera-fit.test.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  localCameraFit, localCameraCenter, wholeZoom, MAX_FIT_ZOOM, MIN_PORTRAIT_ZOOM,
} from '../src/renderer/game/utils/localCameraFit.js';
import { groundApron, mirrorPlacement } from '../src/renderer/game/utils/groundApron.js';
import { INTEGER_ZOOM, GROUND_APRON_PX } from '../src/game/art/artConfig.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r/g, '');

// Every walking room's size (getWorldSize in each scene).
const ROOMS = {
  garage: [800, 600], pool: [800, 600], dryWash: [900, 600], dogPark: [900, 700],
  lake: [900, 700], street: [1000, 700], desertEdge: [1000, 700], sports: [1000, 700],
  mine: [1000, 900], mountain: [1000, 900], river: [1100, 800], trail: [1200, 800],
  foraging: [1200, 800],
};
// The six sizes the brief asks for, plus the phones the e2e suite uses.
const SCREENS = [
  [1280, 720], [1920, 1080], [2560, 1440], [390, 844], [844, 390], [768, 1024],
  [360, 740], [375, 667], [412, 915], [740, 360], [667, 375], [915, 412], [1024, 486], [3440, 1440],
];

test('the switch is on', () => {
  assert.equal(INTEGER_ZOOM, true);
});

test('wholeZoom rounds down and never goes below 1', () => {
  assert.equal(wholeZoom(1.6), 1);
  assert.equal(wholeZoom(2.4), 2);
  assert.equal(wholeZoom(3), 3);
  assert.equal(wholeZoom(0.39), 1);
  assert.equal(wholeZoom(0.94), 1);
  // 1920 / 960 is exactly 2 and must not fall to 1 on a rounding error.
  assert.equal(wholeZoom(2 - 1e-12), 2);
});

for (const [room, [worldWidth, worldHeight]] of Object.entries(ROOMS)) {
  for (const [camWidth, camHeight] of SCREENS) {
    test(`${room} at ${camWidth}x${camHeight}: a whole zoom, and Zuzu always on screen`, () => {
      const fit = localCameraFit({ camWidth, camHeight, worldWidth, worldHeight });
      assert.ok(Number.isInteger(fit.zoom), `zoom ${fit.zoom} is a whole number`);
      assert.ok(fit.zoom >= 1 && fit.zoom <= MAX_FIT_ZOOM);
      assert.ok(fit.zoom >= MIN_PORTRAIT_ZOOM);
      // The largest that fits the width: one more would not.
      if (fit.zoom > 1) assert.ok(worldWidth * fit.zoom <= camWidth + 1e-6, 'the whole width fits');
      if (fit.zoom < MAX_FIT_ZOOM) {
        assert.ok(worldWidth * (fit.zoom + 1) > camWidth, 'the next whole zoom would not fit');
      }
      // The room overflows an axis -> the camera follows on it.
      assert.equal(fit.followX, camWidth / fit.zoom < worldWidth);
      assert.equal(fit.followY, camHeight / fit.zoom < worldHeight);
      // Wherever Zuzu stands he is inside the view.
      for (const [fx, fy] of [[0, 0], [worldWidth, worldHeight], [worldWidth / 2, worldHeight / 2]]) {
        const { centerX, centerY } = localCameraCenter({
          fit, worldWidth, worldHeight, focusX: fx, focusY: fy,
        });
        assert.ok(Math.abs(fx - centerX) <= fit.viewWidth / 2 + 1e-6);
        assert.ok(Math.abs(fy - centerY) <= fit.viewHeight / 2 + 1e-6);
      }
      // What the window shows beyond the room, the apron covers.
      assert.ok(fit.leftoverX <= GROUND_APRON_PX, `leftover ${fit.leftoverX} beside the room is covered`);
      assert.ok(fit.leftoverY <= GROUND_APRON_PX, `leftover ${fit.leftoverY} above the room is covered`);
    });
  }
}

test('the numbers the brief quotes: garage 1.6 -> 1 and Dry Wash 1.42 -> 1 at 1280x720', () => {
  const garage = localCameraFit({ camWidth: 1280, camHeight: 720, worldWidth: 800, worldHeight: 600 });
  assert.equal(garage.zoom, 1);
  assert.equal(garage.leftoverX, 240);
  assert.equal(garage.leftoverY, 60);
  const wash = localCameraFit({ camWidth: 1280, camHeight: 720, worldWidth: 900, worldHeight: 600 });
  assert.equal(wash.zoom, 1);
  assert.equal(wash.leftoverX, 190);
});

test('bigger screens get 2x and 3x', () => {
  const at = (w, h) => localCameraFit({ camWidth: w, camHeight: h, worldWidth: 800, worldHeight: 600 }).zoom;
  assert.equal(at(1920, 1080), 2);
  assert.equal(at(2560, 1440), 3);
  assert.equal(at(3440, 1440), 3, 'capped');
});

test('a portrait phone is at 1 and follows, as before', () => {
  const fit = localCameraFit({ camWidth: 390, camHeight: 844, worldWidth: 1000, worldHeight: 700 });
  assert.equal(fit.zoom, 1);
  assert.equal(fit.followX, true);
});

test('a phone held sideways no longer shrinks a wide room below its drawn size', () => {
  // 844 / 1000 was zoom 0.844: every art pixel 0.844 screen pixels, so
  // some were dropped. Now 1, and the camera follows across.
  const fit = localCameraFit({ camWidth: 844, camHeight: 390, worldWidth: 1000, worldHeight: 700 });
  assert.equal(fit.zoom, 1);
  assert.equal(fit.followX, true);
  assert.equal(fit.followY, true);
});

test('a rig keeps its exact fit below 1 (it must be all on screen) and snaps down from 1 up', () => {
  const rig = (w, h, ww, wh) => localCameraFit({
    camWidth: w, camHeight: h, worldWidth: ww, worldHeight: wh, mode: 'contain',
  });
  const phone = rig(375, 667, 400, 860);
  assert.ok(Math.abs(phone.zoom - 667 / 860) < 1e-9, 'phone: the whole bench, at 0.78');
  assert.equal(phone.followX, false);
  assert.equal(phone.followY, false);
  assert.equal(rig(1280, 720, 800, 600).zoom, 1, 'desktop: 1.2 -> 1');
  assert.equal(rig(1920, 1080, 800, 600).zoom, 1, '1.8 -> 1');
  assert.equal(rig(2560, 1440, 800, 600).zoom, 2, '2.4 -> 2');
  assert.equal(rig(844, 390, 800, 380).zoom, 1, 'sideways phone: 1.03 -> 1');
});

test('with the switch off the fit is the fill-the-width one', () => {
  const fit = localCameraFit({
    camWidth: 1280, camHeight: 720, worldWidth: 800, worldHeight: 600, integerZoom: false,
  });
  assert.ok(Math.abs(fit.zoom - 1.6) < 1e-9);
  assert.equal(fit.fillsWidth, true);
});

// ── The apron ───────────────────────────────────────────────────────────────

const WORLD = { width: 1000, height: 700 };

test('ground covering the whole room carries on past all four edges', () => {
  const g = groundApron({ x: 0, y: 0, w: 1000, h: 700 }, WORLD, 640);
  assert.deepEqual(g, {
    x: -640, y: -640, w: 2280, h: 1980, padLeft: 640, padTop: 640, padRight: 640, padBottom: 640,
  });
});

test('a road across the room carries on left and right only', () => {
  const g = groundApron({ x: 0, y: 300, w: 1000, h: 120 }, WORLD, 640);
  assert.deepEqual([g.x, g.y, g.w, g.h], [-640, 300, 2280, 120]);
});

test('a patch that stops short of the walls is left alone', () => {
  const g = groundApron({ x: 100, y: 100, w: 300, h: 200 }, WORLD, 640);
  assert.deepEqual([g.x, g.y, g.w, g.h], [100, 100, 300, 200]);
  assert.equal(g.padLeft + g.padTop + g.padRight + g.padBottom, 0);
});

test('a strip along the bottom-left grows left and down, which fills that corner', () => {
  const g = groundApron({ x: 0, y: 640, w: 400, h: 60 }, WORLD, 640);
  assert.deepEqual([g.x, g.y, g.w, g.h], [-640, 640, 1040, 700]);
});

test('a mirrored copy sits flush against the original and is flipped along the way it moved', () => {
  const shown = { x: 0, y: 344, w: 900, h: 256 };
  assert.deepEqual(mirrorPlacement(shown, -1, 0), { x: -900, y: 344, flipX: true, flipY: false });
  assert.deepEqual(mirrorPlacement(shown, 1, 0), { x: 900, y: 344, flipX: true, flipY: false });
  assert.deepEqual(mirrorPlacement(shown, 0, 1), { x: 0, y: 600, flipX: false, flipY: true });
  assert.deepEqual(mirrorPlacement(shown, -1, 1), { x: -900, y: 600, flipX: true, flipY: true });
});

test('the base scene grows ground through groundApron and keeps the tile pattern where it was', () => {
  const src = read('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(src, /groundApron\(\{ x, y, w, h \}, world, GROUND_APRON_PX\)/);
  assert.match(src, /tile\.tilePositionX -= grown\.padLeft;/);
  assert.match(src, /tile\.tilePositionY -= grown\.padTop;/);
  // No outline box round a room whose ground carries on.
  assert.match(src, /if \(this\._hasGroundApron\) return;/);
});

test('the rigs, the lake plate and the Dry Wash bake all carry on past the room', () => {
  const rig = read('src/renderer/game/scenes/LabRigBase.js');
  // The wall is a painting fitted over the view (tests/lab-wall-cover), not a tile.
  assert.match(rig, /this\._drawWall\(\);/);
  assert.match(rig, /this\.addGroundTexture\(ART\.materiallab_floor,/);
  assert.match(read('src/renderer/game/scenes/DryWashScene.js'), /if \(baked\) this\.addMirrorApron\(baked\);/);
  assert.match(read('src/renderer/game/scenes/LocalSceneBase.js'),
    /if \(img && opts\.apron !== false\) this\.addMirrorApron\(img\);/);
});

test('Zuzu is drawn on whole pixels (at scale 1.1 a fraction of a pixel redraws him)', () => {
  const src = read('src/renderer/game/entities/Player.js');
  assert.match(src, /const drawX = INTEGER_ZOOM \? Math\.round\(this\.sprite\.x\) : this\.sprite\.x;/);
  assert.match(src, /this\.container\.setPosition\(drawX, INTEGER_ZOOM \? Math\.round\(drawY\) : drawY\);/);
});

test('a rig sizes its tap targets from the camera\'s own fit, not from a copy of the arithmetic', () => {
  // 412x915 over the 400x860 bench is 1.03 by plain division and 1 after
  // the whole-zoom snap. Targets sized for 1.03 were 42.7 px at 1.
  const src = read('src/renderer/game/scenes/LabRigBase.js');
  const body = src.slice(src.indexOf('  _portraitZoom() {'), src.indexOf('  hudLeaveReserve() {'));
  assert.match(body, /return localCameraFit\(\{[\s\S]*mode: 'contain',[\s\S]*\}\)\.zoom;/);
  assert.doesNotMatch(body, /Math\.min\(cam\.width \/ g\.world\.w/);
  const fit = localCameraFit({ camWidth: 412, camHeight: 915, worldWidth: 400, worldHeight: 860, mode: 'contain' });
  assert.equal(fit.zoom, 1);
});
