import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { planeStore, PREVIEW_STORE, PREVIEW_SAVE_KEY, PLANE_STORE_KEY } = await import('../src/renderer/game/systems/planeStore.js');

const PLAYER_KEY = 'bikebrowser_game_save';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the preview store never reads or writes the player save', () => {
  store.clear();
  store.set(PLAYER_KEY, 'PLAYER');
  assert.deepEqual(PREVIEW_STORE.load(), {});
  PREVIEW_STORE.save({ plane: { quests: {} } });
  assert.equal(store.get(PLAYER_KEY), 'PLAYER');
  assert.deepEqual(JSON.parse(store.get(PREVIEW_SAVE_KEY)), { plane: { quests: {} } });
  const registry = new Map([[PLANE_STORE_KEY, PREVIEW_STORE]]);
  assert.equal(planeStore(registry), PREVIEW_STORE);
});

test('the preview page installs it, and no plane scene goes around it', () => {
  assert.match(read('src/renderer/pages/PlanePreviewPage.jsx'), /set\(PLANE_STORE_KEY, PREVIEW_STORE\)/);
  assert.doesNotMatch(read('src/renderer/game/scenes/PlaneRunwayScene.js'), /saveSystem|loadGame|saveGame/);
});
