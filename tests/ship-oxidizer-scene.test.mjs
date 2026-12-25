import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { SHIP_OXIDIZER_TEXT } from '../src/renderer/game/data/shipText.js';
import { checkShipBench } from './helpers/shipBenchChecks.mjs';

checkShipBench({
  quest: 'oxidizer',
  sceneName: 'ShipOxidizerScene',
  slug: 'oxidizer',
  text: SHIP_OXIDIZER_TEXT,
  dialogue: [
    "We're in space. I'm hitting go. Why is nothing happening?",
    'A plane takes oxygen from the air. There is no air here.',
    'Zero push. Fuel alone just sits there.',
    'A weak push. It wants more.',
    "More was worse? Okay. There's a best mix.",
    'Strong push. Lock it in!',
    'A plane borrows air. A rocket brings its own. And the mix has to be right.',
    'Mix saved. The ship can push in space.',
  ],
});

test('oxidizer is explained before the guess', () => {
  assert.equal(SHIP_OXIDIZER_TEXT.explain, 'Oxidizer is the oxygen the rocket carries.');
  assert.match(
    readFileSync(new URL('../src/renderer/game/scenes/ShipBenchScene.js', import.meta.url), 'utf8'),
    /\[\.\.\.lines, text\.explain\]/,
  );
});

test('both tanks are drawn and named, so blue is not mistaken for fuel', () => {
  assert.equal(SHIP_OXIDIZER_TEXT.fuelTank, 'Fuel');
  assert.equal(SHIP_OXIDIZER_TEXT.oxidizerTank, 'Oxidizer (oxygen)');
  const source = readFileSync(new URL('../src/renderer/game/scenes/ShipOxidizerScene.js', import.meta.url), 'utf8');
  assert.match(source, /T\.fuelTank/);
  assert.match(source, /T\.oxidizerTank/);
});
