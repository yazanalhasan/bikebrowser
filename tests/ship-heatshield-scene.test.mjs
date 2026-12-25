import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { SHIP_HEAT_SHIELD_TEXT } from '../src/renderer/game/data/shipText.js';
import { readHeatShield } from '../src/renderer/game/systems/shipModel.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'heatShield',
  sceneName: 'ShipHeatShieldScene',
  slug: 'heatshield',
  text: SHIP_HEAT_SHIELD_TEXT,
  dialogue: [
    'Heading home! Wait. Why is the front glowing?',
    'The ship hits the air very fast. Choose a heat shield.',
    'Too thin! It wore right through. Run it again.',
    'Super safe. And super heavy. We can barely lift off.',
    'A bit of shield left over, and still light enough. Nice.',
    "This shield wears away so the ship doesn't.",
    "Not all shields do this. The Space Shuttle's tiles were made to be used again.",
    'Shield saved.',
  ],
});

test('heat inside is high only when the shield wears through', () => {
  for (let n = 0; n <= 10; n += 1) {
    const r = readHeatShield(n);
    assert.equal(r.heat > 40, r.status === 'burns_through', `thickness ${n}`);
  }
});

test('the shield is named on the picture', () => {
  assert.equal(SHIP_HEAT_SHIELD_TEXT.shieldLabel, 'Heat shield');
  const source = readFileSync(new URL('../src/renderer/game/scenes/ShipHeatShieldScene.js', import.meta.url), 'utf8');
  assert.match(source, /T\.shieldLabel/);
});
