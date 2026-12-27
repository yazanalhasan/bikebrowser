/**
 * The rule that ties a map name to its pin (card #1061). Positions are the
 * ones the card measured at 1280x720: Desert Trail's pin drawn at
 * (1450,582) on screen with its name pulled back to (1186,612).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { boxOnScreen, nameOnPin } from '../src/renderer/game/systems/mapPinNames.js';

const CAM = { width: 1280, height: 720, zoom: 1, scrollX: 0, scrollY: 0 };

test('a pin or name cut by the edge of the screen is not on screen', () => {
  const pin = { x: 1450, y: 582, width: 47, height: 47 };
  assert.equal(boxOnScreen(pin, CAM), false);
  assert.equal(boxOnScreen(pin, { ...CAM, scrollX: 256 }), true);
  // Centre on screen, edge not: "Community Pool" lost its first letters.
  const name = { x: -19, y: 300, width: 99, height: 17 };
  assert.equal(boxOnScreen(name, CAM), false);
  assert.equal(boxOnScreen({ ...name, x: 1 }, CAM), true);
  assert.equal(boxOnScreen({ ...name, x: 1, y: 715 }, CAM), false);
});

test('a name pulled away from its pin is not on it', () => {
  const pin = { x: 1450, y: 582 };
  assert.equal(nameOnPin({ x: 1186, y: 612, displayWidth: 74 }, pin, 30), false);
  assert.equal(nameOnPin({ x: 1450, y: 612, displayWidth: 74 }, pin, 30), true);
  // Slid aside but still under the pin, or moved above it.
  assert.equal(nameOnPin({ x: 1415, y: 612, displayWidth: 74 }, pin, 30), true);
  assert.equal(nameOnPin({ x: 1450, y: 555, displayWidth: 74 }, pin, 30), true);
  assert.equal(nameOnPin({ x: 1450, y: 660, displayWidth: 74 }, pin, 30), false);
});
