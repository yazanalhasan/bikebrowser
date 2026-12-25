/**
 * What a child sees on the spaceship benches, from the 2026-12-25 preview
 * review. The browser specs check the same things on screen.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SCENES = ['ShipBenchScene', 'ShipPropellantScene']
  .map((name) => [name, read(`src/renderer/game/scenes/${name}.js`)]);

test('no answer looks chosen: the focus ring waits for a key', () => {
  for (const [name, source] of SCENES) {
    assert.match(source, /if \(!c \|\| !this\._keyNav\) return;/, name);
    assert.match(source, /this\._keyNav = data\?\.keyNav \?\? false;/, name);
  }
});
