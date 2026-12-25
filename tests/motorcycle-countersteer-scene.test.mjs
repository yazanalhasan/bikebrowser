/** Source checks for the countersteering challenge (#584). */
import assert from 'node:assert/strict';
import test from 'node:test';

import { MOTO_COUNTERSTEER_TEXT as T, MOTORCYCLE_SYSTEM_TEXT, MOTO_BENCH_TEXT } from '../src/renderer/game/data/motorcycleText.js';
import { getMotorcycleSystem } from '../src/renderer/game/systems/motorcycleBench.js';
import { checkScene, checkWords, strings } from './motoSceneChecks.mjs';

const words = MOTORCYCLE_SYSTEM_TEXT.countersteer;

checkScene({
  name: 'MotoCountersteerScene',
  layoutFile: 'moto-countersteer.layout.json',
  files: ['src/renderer/game/scenes/MotoBenchScene.js', 'src/renderer/game/scenes/MotoCountersteerScene.js'],
  layoutFiles: ['src/renderer/game/scenes/MotoCountersteerScene.js'],
  entries: ['panel', 'title', 'status', 'close', 'step', 'choices', 'message', 'next'],
});
checkWords('MotoCountersteerScene', [T, words, MOTO_BENCH_TEXT]);

test('every countersteering choice has words and a reply', () => {
  const system = getMotorcycleSystem('countersteer');
  assert.deepEqual(Object.keys(words.predictions).sort(), [...system.predictions].sort());
  assert.deepEqual(Object.keys(T.replies).sort(), [...system.predictions].sort());
  assert.deepEqual(Object.keys(words.names).sort(), [...system.names].sort());
});

test('the lean is taught by the tires moving, and only in the game', () => {
  assert.match(T.steps[1], /tires roll out/);
  assert.match(T.safety, /in the game only/);
  assert.doesNotMatch(strings([T, words]).join(' '), /precession|spinning/i);
});
