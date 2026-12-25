// The companion called Lina was renamed Jamilla on 2026-11-29 (owner
// decision), ids included. A save written before that holds
// `companions.lina.met`; it has to load with her still following Zuzu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
const SAVE_KEY = 'bikebrowser_game_save';
const { loadGame, migrateV7toV8 } = await import(new URL('src/renderer/game/systems/saveSystem.js', root));
const { COMPANIONS, getCompanionsForScene } = await import(new URL('src/renderer/game/data/companions.js', root));

function loadFixture(fixture) {
  store.clear();
  if (fixture) store.set(SAVE_KEY, JSON.stringify(fixture));
  return loadGame();
}

const V7 = {
  version: 7,
  questDataVersion: 99,
  player: { x: 500, y: 300, scene: 'StreetBlockScene' },
  inventory: ['wrench'],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  zuzubucks: 40,
  languagePractice: { ar_hello: { seen: 1, practiced: 1, languageSlot: 'ar' } },
};

test('a v7 save from a child who met Lina loads at the current version with Jamilla met, and she still follows', () => {
  const loaded = loadFixture({ ...V7, companions: { lina: { met: true } } });
  assert.equal(loaded.version, 9);
  assert.equal(loaded.companions.jamilla.met, true);
  assert.equal('lina' in loaded.companions, false, 'no leftover lina key');
  const following = getCompanionsForScene('DesertEdgeScene', loaded).map((c) => c.id);
  assert.deepEqual(following, ['jamilla']);
  // Nothing else in the save moved.
  assert.deepEqual(loaded.inventory, ['wrench']);
  assert.deepEqual(loaded.completedQuests, ['flat_tire_repair']);
  assert.equal(loaded.zuzubucks, 40);
  assert.equal(loaded.languagePractice.ar_hello.practiced, 1);
});

test('a v7 save from a child who has not met her loads without inventing a meeting', () => {
  const loaded = loadFixture({ ...V7 });
  assert.equal(loaded.version, 9);
  assert.equal(loaded.companions?.jamilla?.met, undefined);
  assert.deepEqual(getCompanionsForScene('DesertEdgeScene', loaded), []);
});

test('a fresh game starts at the current version and she is on the street to be met', () => {
  const fresh = loadFixture(null);
  assert.equal(fresh.version, 9);
  assert.deepEqual(getCompanionsForScene('StreetBlockScene', fresh).map((c) => c.id), ['jamilla']);
  assert.deepEqual(getCompanionsForScene('DesertEdgeScene', fresh), []);
});

test('a save that already has jamilla keeps it; the step is safe to run twice', () => {
  const both = migrateV7toV8({ version: 7, companions: { lina: { met: false }, jamilla: { met: true }, other: { met: true } } });
  assert.deepEqual(both.companions, { jamilla: { met: true }, other: { met: true } });
  const once = migrateV7toV8({ version: 7, companions: { lina: { met: true } } });
  const twice = migrateV7toV8(once);
  assert.deepEqual(twice, once);
  assert.deepEqual(migrateV7toV8({ version: 7 }), { version: 8 });
  const loaded = loadFixture({ ...V7, version: 8, companions: { jamilla: { met: true } } });
  assert.equal(loaded.companions.jamilla.met, true);
});

test('the ids, the name and the two sheets are all renamed; nothing is half-done', () => {
  assert.deepEqual(Object.keys(COMPANIONS), ['jamilla']);
  assert.equal(COMPANIONS.jamilla.id, 'jamilla');
  assert.equal(COMPANIONS.jamilla.name, 'Jamilla');
  assert.deepEqual(COMPANIONS.jamilla.lines.map((l) => l.id),
    ['jamilla_greet', 'jamilla_hello', 'jamilla_water', 'jamilla_repair']);
  for (const sheet of ['jamilla_idle', 'jamilla_walk']) {
    assert.ok(existsSync(new URL(`public/assets/game/act1/characters/${sheet}.png`, root)), sheet);
  }
  for (const old of ['lina_idle', 'lina_walk']) {
    assert.equal(existsSync(new URL(`public/assets/game/act1/characters/${old}.png`, root)), false, old);
  }
  // No file the game loads still says Lina. (The migration names the old
  // key on purpose, and the manifest keeps the raw files' old names.)
  for (const f of [
    'src/renderer/game/data/companions.js', 'src/renderer/game/data/npcProfiles.js',
    'src/renderer/game/data/npcAppearances.js', 'src/renderer/game/systems/companionSystem.js',
    'src/game/assets/act1ArtRegistry.js', 'src/game/assets/assetManifest.js',
  ]) {
    assert.doesNotMatch(read(f), /\bLina\b|\blina(_|\b)/, f);
  }
});
