import assert from 'node:assert/strict';
import test from 'node:test';

import { SHIP_LAUNCH_WINDOW_TEXT } from '../src/renderer/game/data/shipText.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'launchWindow',
  sceneName: 'ShipLaunchWindowScene',
  slug: 'launchwindow',
  text: SHIP_LAUNCH_WINDOW_TEXT,
  dialogue: [
    "Ship's ready. I'm ready. Go!",
    'Mars is moving. So is Earth. Pick your launch day.',
    "Too soon. We get there and Mars isn't there.",
    'Too late. Mars has moved on.',
    'The paths meet! Go, go, go!',
    'You aim where Mars will be. Miss the day, and you wait.',
    'Launch day saved.',
  ],
});

test('the ship, its path and the chosen day are named', () => {
  assert.equal(SHIP_LAUNCH_WINDOW_TEXT.shipKey, 'Our ship');
  assert.equal(SHIP_LAUNCH_WINDOW_TEXT.pathKey, 'Our path');
  assert.equal(SHIP_LAUNCH_WINDOW_TEXT.status(0), 'Launch day: 1');
  assert.equal(SHIP_LAUNCH_WINDOW_TEXT.status(10), 'Launch day: 11');
});
