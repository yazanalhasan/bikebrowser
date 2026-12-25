/** Source checks for the chain and swingarm bench (#583). */
import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTO_CHAIN_TEXT, MOTORCYCLE_SYSTEM_TEXT } from '../src/renderer/game/data/motorcycleText.js';
import { checkSliderBench } from './motoSceneChecks.mjs';

checkSliderBench({ name: 'MotoChainScene', systemId: 'swingarm', text: MOTO_CHAIN_TEXT });

test('the chain helps hold the back up, and neither end is best', () => {
  assert.match(MOTO_CHAIN_TEXT.intro.join(' '), /help hold the back up/);
  assert.equal(MOTORCYCLE_SYSTEM_TEXT.swingarm.names.best_between, 'The best grip is between too low and too high');
});
