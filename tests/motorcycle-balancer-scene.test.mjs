/** Source checks for the engine balance bench (#582). */
import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTO_BALANCER_TEXT } from '../src/renderer/game/data/motorcycleText.js';
import { balancerResult, SETTING_MAX } from '../src/renderer/game/systems/motorcycleBench.js';
import { checkSliderBench } from './motoSceneChecks.mjs';

checkSliderBench({ name: 'MotoBalancerScene', systemId: 'balancer', text: MOTO_BALANCER_TEXT });

test('a bigger weight is never taught as always smoother', () => {
  assert.ok(balancerResult(SETTING_MAX).vibration > balancerResult(SETTING_MAX / 2).vibration);
  assert.match(MOTO_BALANCER_TEXT.outcome.heavy, /shaking again/);
  assert.match(MOTO_BALANCER_TEXT.done[1], /Some shake is left/);
});
