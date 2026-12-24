/**
 * The two text rules the review found untestable through the game.
 *
 * Review item 3. Both mutations the reviewer tried were invisible:
 *
 *  - making enforceReadableText first-install-wins instead of
 *    strictest-wins passed 160 of 160 tests, because today the lab rig
 *    happens to install its stricter zoom first. The rule was right by
 *    accident of ordering, and nothing would have caught a reorder.
 *  - reverting the scene heading's floor to the design value failed
 *    one test at one viewport, because only one viewport's zoom
 *    happens to push 13px under 12 CSS px.
 *
 * So both rules are tested here directly, with a fake scene and at
 * every zoom the game uses, rather than hoping a viewport shows them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  enforceReadableText, floorFor, MIN_BODY_PX, MIN_LABEL_PX,
} from '../src/renderer/game/systems/readableText.js';
import { titleFloorPx } from '../src/renderer/game/ui/sceneTitle.js';

/** A scene with just enough of Phaser's factory to be patched. */
function fakeScene() {
  const made = [];
  return {
    made,
    add: {
      text: (x, y, text, style) => {
        made.push({ text, fontSize: style?.fontSize });
        return { text, style };
      },
    },
  };
}

const sizeOf = (scene, text, fontSize) => {
  scene.add.text(0, 0, text, { fontSize });
  return parseFloat(scene.made.at(-1).fontSize);
};

test('a label floor and a sentence floor are not the same', () => {
  assert.equal(floorFor('SCALE'), MIN_LABEL_PX);
  assert.equal(floorFor('Mesquite Wood'), MIN_LABEL_PX);
  assert.equal(floorFor('Slow replay: OFF'), MIN_BODY_PX);
  assert.equal(floorFor('how much does each metal stretch'), MIN_BODY_PX);
  // A readout created blank goes on to hold a sentence.
  assert.equal(floorFor(''), MIN_BODY_PX);
  assert.equal(floorFor(null), MIN_BODY_PX);
});

test('text is raised to the floor divided by the zoom', () => {
  const scene = fakeScene();
  enforceReadableText(scene, 0.5);
  assert.equal(sizeOf(scene, 'a whole sentence here', '8px'), 24);
  assert.equal(sizeOf(scene, 'SCALE', '8px'), 20);
  // Already big enough: left alone.
  assert.equal(sizeOf(scene, 'a whole sentence here', '40px'), 40);
});

test('the strictest zoom wins, whatever order it arrives in', () => {
  const lax = fakeScene();
  enforceReadableText(lax, 1);
  enforceReadableText(lax, 0.5);
  assert.equal(sizeOf(lax, 'a whole sentence here', '8px'), 24,
    'a stricter zoom installed second must still win');

  const strict = fakeScene();
  enforceReadableText(strict, 0.5);
  enforceReadableText(strict, 1);
  assert.equal(sizeOf(strict, 'a whole sentence here', '8px'), 24,
    'a laxer zoom installed second must not loosen the floor');
});

test('the factory is installed once, however many callers ask', () => {
  const scene = fakeScene();
  enforceReadableText(scene, 0.5);
  const patched = scene.add.text;
  enforceReadableText(scene, 0.9);
  assert.equal(scene.add.text, patched,
    're-wrapping the factory would apply the floor twice');
});

test('a scene with no zoom yet is left alone', () => {
  const scene = fakeScene();
  enforceReadableText(scene, 0);
  assert.equal(sizeOf(scene, 'a whole sentence here', '8px'), 8);
});

test('the heading floor rises as the camera zooms out', () => {
  // 13 design px is the design minimum; below a zoom of 12/13 it is
  // no longer 12 CSS px and has to grow.
  assert.equal(titleFloorPx(1), 13);
  assert.equal(titleFloorPx(0.975), 13);
  assert.equal(titleFloorPx(0.855), 15);   // 390x844 fits at this
  assert.equal(titleFloorPx(0.65), 19);
  assert.equal(titleFloorPx(0.4875), 25);
  assert.equal(titleFloorPx(2), 13);
  assert.equal(titleFloorPx(0), 13);
  assert.equal(titleFloorPx(NaN), 13);
});

test('every zoom the game uses keeps the heading at 12 CSS px', () => {
  for (const zoom of [1, 0.975, 0.9, 0.855, 0.8, 0.75, 0.7, 0.65, 0.5, 0.4875]) {
    const css = titleFloorPx(zoom) * zoom;
    assert.ok(css >= 12 - 1e-9,
      `at zoom ${zoom} the heading renders at ${css.toFixed(2)} CSS px`);
  }
});
