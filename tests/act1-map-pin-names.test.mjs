/**
 * The rule that ties a map name to its pin (card #1061). Positions are the
 * ones the card measured at 1280x720: Desert Trail's pin drawn at
 * (1450,582) on screen with its name pulled back to (1186,612).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { pinOnScreen, nameOnPin } from '../src/renderer/game/systems/mapPinNames.js';

const CAM = { width: 1280, height: 720, zoom: 1, scrollX: 0, scrollY: 0 };

test('a pin past the edge of the screen is off screen', () => {
  assert.equal(pinOnScreen({ x: 1450, y: 582 }, CAM), false);
  assert.equal(pinOnScreen({ x: 1450, y: 582 }, { ...CAM, scrollX: 256 }), true);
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
