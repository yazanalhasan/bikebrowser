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

test('the preview gives every plane scene a way home', () => {
  assert.match(read('src/renderer/pages/PlanePreviewPage.jsx'), /set\(PLANE_EXIT_KEY, \(\) => goHome\.current\('\/'\)\)/);
  for (const scene of ['PlaneRunwayScene', 'PlaneQuestScene']) {
    assert.match(read(`src/renderer/game/scenes/${scene}.js`), /get\(PLANE_EXIT_KEY\)\?\.\(\)/);
  }
});

test('the preview X button is at least 44px on a phone held either way', () => {
  for (const file of ['plane-quest', 'plane-runway']) {
    const data = JSON.parse(read(`public/layouts/${file}.layout.json`));
    for (const [block, [w, h]] of [['portrait', [390, 844]], ['landscapeCompact', [844, 390]]]) {
      const { designWidth, designHeight, objects } = data[block];
      const zoom = Math.min(w / designWidth, h / designHeight);
      const { r } = objects.close || data.objects.close;
      assert.ok(2 * r * zoom >= 44, `${file} ${block}: ${2 * r * zoom}px`);
    }
  }
});

