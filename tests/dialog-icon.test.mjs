import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { startInteraction } from '../src/renderer/game/systems/interactionManager.js';

// A text dialog prints its icon as words, so an art slot there reaches the
// child as "act1.animals.dog_brown".
test('no scene hands an art slot to a text dialog (#161)', () => {
  const dir = new URL('../src/renderer/game/scenes/', import.meta.url);
  const bad = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const calls = readFileSync(new URL(file, dir), 'utf8').match(/startInteraction\(this, \{[\s\S]*?\}\);/g) || [];
    for (const call of calls) if (/\bicon:\s*ART\./.test(call)) bad.push(file);
  }
  assert.deepEqual(bad, []);
});

test('an inspect dialog without an icon keeps its title', () => {
  const said = new Map();
  startInteraction({ registry: { get: () => null, set: (k, v) => said.set(k, v) } }, { type: 'inspect', title: 'Lost collar', text: 'Words.' });
  assert.equal(said.get('dialogEvent').text, 'Lost collar\n\nWords.');
});
