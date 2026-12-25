import test from 'node:test';
import assert from 'node:assert/strict';
import { clampToWorld } from '../src/renderer/game/data/neighborhoodLayout.js';
import { loadGame } from '../src/renderer/game/systems/saveSystem.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
};
const load = (version, scene, x, y) => {
  store.set('bikebrowser_game_save', JSON.stringify({ version, player: { scene, x, y } }));
  return loadGame().player;
};

test('a current position in the top left of the map stays where it is (#160)', () => {
  // Lake Edge exit, street exit, a save beside the Community Pool.
  for (const p of [{ x: 770, y: 220 }, { x: 280, y: 280 }, { x: 640, y: 500 }]) {
    assert.deepEqual(clampToWorld(p), p);
    for (const [version, scene] of [[8, 'OverworldScene'], [7, 'NeighborhoodScene'], [4, 'OverworldScene']]) {
      assert.deepEqual(load(version, scene, p.x, p.y), { scene: 'OverworldScene', ...p }, `v${version} ${scene}`);
    }
  }
});

test('a screen-sized position from before version 3 is still scaled to the map', () => {
  for (const version of [1, 2]) {
    assert.deepEqual(load(version, 'NeighborhoodScene', 400, 300), { scene: 'OverworldScene', x: 768, y: 512 });
  }
  // A garage position is not an outdoor one.
  assert.deepEqual(load(2, 'GarageScene', 400, 300), { scene: 'ZuzuGarageScene', x: 400, y: 300 });
});
