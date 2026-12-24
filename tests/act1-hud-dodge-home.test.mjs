/**
 * A dodged label goes home to where its OWNER put it.
 *
 * Regression from ba882ad5. The dodge remembered the first x it ever
 * saw for a label and put the label back there every frame before
 * looking for the HUD. That is right for a sign, which never moves,
 * and wrong for a name tag, which its character re-places every frame:
 * once the dodge ran LAST in the tick, "Zuzu" stayed over his spawn
 * point while he walked away from it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { dodgeHud } from '../src/renderer/game/systems/hudDodge.js';
import { hudReservedRects } from '../src/renderer/game/ui/safeZones.js';
import { PLAYER_LABEL_DEPTH } from '../src/renderer/game/systems/labelLayout.js';

const CAM = { width: 844, height: 390, zoom: 1, scrollX: 0, scrollY: 0 };
const W = 46;
const H = 18;

/** The least a Phaser Text has to be for the dodge to move it. */
function label(x, y) {
  const data = {};
  return {
    type: 'Text', depth: PLAYER_LABEL_DEPTH, visible: true,
    displayWidth: W, x, y, scrollFactorX: 1, scrollFactorY: 1,
    getData: (k) => data[k],
    setData: (k, v) => { data[k] = v; },
    getBounds() { return { x: this.x - W / 2, y: this.y - H / 2, width: W, height: H }; },
  };
}

function sceneWith(text, cam = { ...CAM }) {
  return { cameras: { main: cam }, children: { list: [text] }, game: {} };
}

function underHud(text, cam) {
  const b = text.getBounds();
  const sx = b.x - cam.scrollX;
  const sy = b.y - cam.scrollY;
  return hudReservedRects(cam.width, cam.height, null).some((r) => (
    sx < r.x + r.w && sx + b.width > r.x && sy < r.y + r.h && sy + b.height > r.y));
}

/** A spot the fallback HUD table leaves clear, and one it does not. */
const rects = hudReservedRects(CAM.width, CAM.height, null);
const action = rects.find((r) => r.name === 'action');
const CLEAR_Y = 200;

test('the fixture is honest: open ground is clear and the action button is not', () => {
  assert.ok(action, 'the HUD table still has an action button');
  assert.equal(underHud(label(300, CLEAR_Y), CAM), false);
  assert.equal(underHud(label(action.x + action.w / 2, action.y + action.h / 2), CAM), true);
});

test('a name tag follows its character across open ground', () => {
  const tag = label(300, CLEAR_Y);
  const scene = sceneWith(tag);
  dodgeHud(scene);
  assert.equal(tag.x, 300);

  // The character walks; its own update re-places the tag each frame,
  // and the dodge runs after it.
  for (let x = 302; x <= 420; x += 2) {
    tag.x = x;
    tag.y = CLEAR_Y - (x % 4);
    dodgeHud(scene);
    assert.equal(tag.x, x, `tag left behind at ${tag.x} while its owner is at ${x}`);
    assert.equal(tag.y, CLEAR_Y - (x % 4));
  }
});

test('a tag held under the HUD is dodged, stays put, and goes back to its owner', () => {
  const ownerX = action.x + action.w / 2;
  const ownerY = action.y + action.h / 2;
  const tag = label(ownerX, ownerY);
  const scene = sceneWith(tag);

  const seen = new Set();
  for (let i = 0; i < 5; i += 1) {
    tag.x = ownerX;            // the owner puts it back under the button
    tag.y = ownerY;
    dodgeHud(scene);
    assert.equal(underHud(tag, CAM), false, 'the dodge moved it clear');
    seen.add(`${tag.x},${tag.y}`);
  }
  assert.equal(seen.size, 1, `the dodged tag wandered: ${[...seen].join(' | ')}`);

  // The same holds when the owner stands still and writes nothing.
  for (let i = 0; i < 5; i += 1) dodgeHud(scene);
  assert.equal(underHud(tag, CAM), false);
  assert.equal(seen.has(`${tag.x},${tag.y}`), true, 'it drifted with nobody moving it');

  // The character walks out into the open.
  tag.x = 300;
  tag.y = CLEAR_Y;
  dodgeHud(scene);
  assert.equal(tag.x, 300);
  assert.equal(tag.y, CLEAR_Y);
});

test('a sign pushed down by the heading returns when the camera scrolls away', () => {
  const heading = rects.find((r) => r.name === 'heading');
  const signX = heading.x + heading.w / 2;
  // Full width of the gap is the heading, so sideways has no room and
  // the sign has to go down.
  const wide = label(signX, 20);
  wide.displayWidth = heading.w;
  wide.getBounds = function getBounds() {
    return { x: this.x - heading.w / 2, y: this.y - H / 2, width: heading.w, height: H };
  };
  const cam = { ...CAM };
  const scene = sceneWith(wide, cam);

  dodgeHud(scene);
  assert.notEqual(wide.y, 20, 'the sign should have stepped out from under the heading');

  cam.scrollY = -150;          // the sign is now well down the screen
  dodgeHud(scene);
  assert.equal(wide.y, 20, 'the sign kept its dodged y after the HUD was out of the way');
  assert.equal(wide.x, signX);
});
