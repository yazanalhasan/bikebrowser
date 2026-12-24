/**
 * The art manifest says where each piece of art is used, and it is right.
 *
 * Review of 51c6d36, item 7: the Copper Mine's boulders were fixed
 * with `rock_boulder`, and the manifest still listed that prop for
 * four other scenes and not the mine. One missing name is a small
 * thing; what it shows is that `scenes` was typed by hand and nothing
 * read it back. This reads it back: every `ART.<slot>` a scene file
 * uses must have that scene in the slot's `scenes` list.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('docs/act1-art-manifest.json', root), 'utf8'));

const entries = new Map();
(function walk(o) {
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (o && typeof o === 'object') {
    if (typeof o.slot === 'string') entries.set(o.slot, o);
    Object.values(o).forEach(walk);
  }
}(manifest));

/** "LakeEdgeScene/DogParkScene, worldMap" -> ['lakeedge', 'dogpark', 'worldmap'] */
const names = (text) => String(text).split(/[,/]/)
  .map((s) => s.trim().replace(/Scene$/i, '').toLowerCase()).filter(Boolean);

const SCENES = 'src/renderer/game/scenes/';
const uses = [];
for (const file of readdirSync(new URL(SCENES, root))) {
  if (!file.endsWith('Scene.js')) continue;
  const src = readFileSync(new URL(SCENES + file, root), 'utf8');
  const scene = file.replace(/Scene\.js$/, '');
  for (const slot of new Set([...src.matchAll(/\bART\.(\w+)/g)].map((m) => m[1]))) {
    uses.push({ scene, slot });
  }
}

test('the test can see the scenes and the manifest', () => {
  assert.ok(uses.length > 100, `only ${uses.length} ART uses found in the scene files`);
  assert.ok(entries.size > 150, `only ${entries.size} manifest entries found`);
});

test('the Copper Mine is listed for the boulders it now draws', () => {
  assert.ok(names(entries.get('rock_boulder').scenes).includes('coppermine'));
});

test('every slot a scene draws lists that scene', () => {
  const missing = [];
  for (const { scene, slot } of uses) {
    const entry = entries.get(slot);
    if (!entry || !entry.scenes) continue;      // no list to be wrong
    const listed = names(entry.scenes);
    if (listed.includes('all')) continue;
    if (!listed.includes(scene.toLowerCase())) {
      missing.push(`${slot}: used in ${scene}, manifest says "${entry.scenes}"`);
    }
  }
  assert.deepEqual(missing, [], `${missing.length} slots are drawn in scenes the manifest does not list`);
});
