/** Source checks for the clutch bench (#581). */
import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTO_CLUTCH_TEXT } from '../src/renderer/game/data/motorcycleText.js';
import { checkSliderBench } from './motoSceneChecks.mjs';

checkSliderBench({ name: 'MotoClutchScene', systemId: 'clutch', text: MOTO_CLUTCH_TEXT });

test('the clutch is taught as a little at a time, never only on or off', () => {
  assert.match(MOTO_CLUTCH_TEXT.done[0], /a little at a time/);
  assert.match(MOTO_CLUTCH_TEXT.replies.let_go_fast, /too much, too soon/);
});
