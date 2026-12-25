/**
 * Source checks for the steering bench scene (MOTO-3): the layout rule, the
 * one text file, preview-only wiring, and the words the child reads.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { MOTORCYCLE_SYSTEMS } from '../src/renderer/game/systems/motorcycleBench.js';
import { MOTORCYCLE_SYSTEM_TEXT, MOTO_STEERING_TEXT } from '../src/renderer/game/data/motorcycleText.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const scene = read('src/renderer/game/scenes/MotoSteeringScene.js');
const layout = JSON.parse(read('public/layouts/moto-steering.layout.json'));

const strings = (value) => (typeof value === 'string' ? [value]
  : typeof value === 'function' ? [value(1, 5)]
    : Object.values(value).flatMap(strings));

test('every layout entry the scene uses exists, on all three screen shapes', () => {
  const used = [...scene.matchAll(/\bL\.([a-z_]+)|this\.layout\.([a-z_]+)/g)].map((m) => m[1] || m[2]);
  used.push('meter_stability', 'meter_agility');
  for (const name of new Set(used)) assert.ok(layout.objects[name], name);
  for (const block of [layout.portrait, layout.landscapeCompact]) {
    assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
  }
});

test('the scene holds no words of its own and uses no browser speech', () => {
  const code = scene.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  // A quoted string with a space between two words is a sentence.
  assert.doesNotMatch(code, /['"`][A-Z][a-z]+ [a-z]+[^'"`\n]*['"`]/);
  assert.doesNotMatch(scene, /speechSynthesis|SpeechSynthesis|npcSpeech/);
});

test('every choice in the model has words, and each name is shown once', () => {
  for (const system of MOTORCYCLE_SYSTEMS) {
    const words = MOTORCYCLE_SYSTEM_TEXT[system.id];
    assert.deepEqual(Object.keys(words.predictions).sort(), [...system.predictions].sort(), system.id);
    assert.deepEqual(Object.keys(words.names).sort(), [...system.names].sort(), system.id);
  }
});

test('no angle or wheelbase figures, no gyroscopes, no "only one"', () => {
  const all = [...strings(MOTORCYCLE_SYSTEM_TEXT), ...strings({ ...MOTO_STEERING_TEXT, partsDone: '' })].join('\n');
  assert.doesNotMatch(all, /\d|degree|inch|wheelbase|gyro|only pick one|zero-sum/i);
  assert.equal(MOTORCYCLE_SYSTEM_TEXT.steering.names.stable_slower, 'More stable means slower to turn');
});

test('preview only: not registered in the game, and it never saves', () => {
  assert.doesNotMatch(read('src/renderer/game/config.js'), /MotoSteering/);
  assert.doesNotMatch(scene, /saveSystem|saveGame\(|localStorage/);
});

test('the three setup lines from the script come first', () => {
  assert.deepEqual([...MOTO_STEERING_TEXT.intro], [
    'Zuzu: This bike wobbles on the long road.',
    'Zuzu: And it has to make the tight bends too.',
    'Jamilla: Look at the fork. It can lean back more or less.',
  ]);
  assert.match(scene, /data\?\.message \?\? T\.intro/);
});

test('the guess uses the words in the script', () => {
  const { question, predictions } = MOTORCYCLE_SYSTEM_TEXT.steering;
  assert.equal(question, 'Zuzu (thinking): I lean the fork back more. What happens?');
  assert.deepEqual({ ...predictions }, {
    turns_slower: 'It holds straight better, but turns slower',
    turns_quicker: 'It holds straight better and turns faster',
    turns_same: 'Nothing changes',
  });
});

test('the guesses and the names are shuffled, and keep their order on rotation', () => {
  assert.equal(scene.match(/Phaser\.Utils\.Array\.Shuffle/g)?.length, 2);
  assert.doesNotMatch(scene, /nameOrder|Object\.entries\(words\.predictions\)/);
  assert.match(scene, /order: this\._order/);
});
