/**
 * The Phaser Editor v5 training levels (overnight plan step 6, 2026-11-29).
 *
 * Six editor scenes, one per scene archetype, that the editor's AI tools
 * learn layout from. What has to stay true:
 *   - the editor's asset pack is the game's asset manifest, key for key;
 *   - each level is one layer per object type, labelled, and made of
 *     production art only (no shapes, no text, no unknown textures);
 *   - they are dev only: nothing reaches them in a build.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';
import { buildEditorAssetPack, packText, PACK_PATH } from '../scripts/generate-editor-asset-pack.mjs';
import { requestedTrainingLevel } from '../src/renderer/game/systems/trainingLevelRequest.js';
import { TRAINING_LEVELS, TRAINING_LEVEL_KEYS } from '../src/renderer/game/editor-scenes/training/index.js';

const root = (rel) => new URL(`../${rel}`, import.meta.url);
const read = (rel) => readFileSync(root(rel), 'utf8').replace(/\r/g, '');
const DIR = 'src/renderer/game/editor-scenes/training';
const LEVELS = ['TrainingGarage', 'TrainingDryWash', 'TrainingStreet', 'TrainingLabBench', 'TrainingRideTrack', 'TrainingMine'];

const scene = (name) => JSON.parse(read(`${DIR}/${name}.scene`));
/** Every object in a scene, with the label of the layer it is in. */
function objectsOf(data) {
  const out = [];
  const walk = (list, layer) => (list || []).forEach((o) => {
    out.push({ ...o, layer });
    walk(o.list, o.type === 'Layer' ? o.label : layer);
  });
  walk(data.displayList, null);
  return out;
}

// ── The asset pack ──────────────────────────────────────────────────────────

test('the editor asset pack on disk is what the generator writes from the manifest', () => {
  assert.equal(read(PACK_PATH), packText(),
    'stale: run node scripts/generate-editor-asset-pack.mjs');
});

test('the pack has every texture the game loads, under the same key', () => {
  const pack = buildEditorAssetPack();
  const keys = new Set(pack.act1.files.map((f) => f.key));
  const wanted = [
    ...ASSET_MANIFEST.atlases, ...ASSET_MANIFEST.images,
    ...(ASSET_MANIFEST.tilesets || []), ...(ASSET_MANIFEST.spritesheets || []),
  ].map((a) => a.key);
  assert.ok(wanted.length > 150, 'the manifest is not empty');
  assert.deepEqual(wanted.filter((k) => !keys.has(k)), []);
  assert.equal(keys.size, wanted.length, 'and nothing else');
});

test('every pack URL is a file under public/, written the way the editor resolves it', () => {
  const pack = buildEditorAssetPack();
  for (const f of pack.act1.files) {
    for (const url of [f.url, f.textureURL, f.atlasURL].filter(Boolean)) {
      assert.ok(url.startsWith('public/'), `${f.key}: ${url} starts at the project root`);
      assert.ok(existsSync(root(url)), `${f.key}: ${url} exists`);
    }
  }
});

test('the pack is not under public/, so it is never copied into a build', () => {
  assert.ok(!PACK_PATH.startsWith('public/'));
  assert.ok(!existsSync(root('public/publicroot')), 'no editor marker file in public/');
});

// ── The levels ──────────────────────────────────────────────────────────────

test('there are six levels, one per archetype, and the index lists exactly those', () => {
  assert.deepEqual([...TRAINING_LEVEL_KEYS].sort(), [...LEVELS].sort());
  for (const name of LEVELS) {
    assert.ok(existsSync(root(`${DIR}/${name}.scene`)), `${name}.scene`);
    assert.ok(existsSync(root(`${DIR}/${name}.js`)), `${name}.js (compiled by the editor)`);
    assert.ok(TRAINING_LEVELS[name].archetype.length > 10);
    assert.equal(scene(name).settings.sceneKey, name);
  }
});

for (const name of LEVELS) {
  test(`${name}: one layer per object type, everything labelled, production art only`, () => {
    const data = scene(name);
    const packKeys = new Set(buildEditorAssetPack().act1.files.map((f) => f.key));

    // The top of the scene is layers and nothing else.
    for (const o of data.displayList) {
      if (o.type === 'EditableTilemapLayer') continue; // a tilemap layer is its own layer
      assert.equal(o.type, 'Layer', `"${o.label}" sits loose at the top of the scene`);
      assert.ok((o.list || []).length > 0, `layer "${o.label}" is empty`);
    }

    const objects = objectsOf(data);
    const labels = objects.map((o) => o.label);
    assert.ok(labels.every((l) => typeof l === 'string' && l.length > 2), 'every object has a label');
    assert.equal(new Set(labels).size, labels.length, 'labels are unique');

    for (const o of objects) {
      // No stand-ins: no shapes and no text. A slot is an empty container.
      assert.ok(['Layer', 'Image', 'TileSprite', 'Container', 'EditableTilemapLayer'].includes(o.type),
        `${o.label} is a ${o.type}`);
      if (o.texture) assert.ok(packKeys.has(o.texture.key), `${o.label}: "${o.texture.key}" is not production art`);
      if (o.type === 'Container') {
        assert.match(o.label, /_slot(_|$)/, `container "${o.label}" is a slot`);
        assert.equal((o.list || []).length, 0, 'a slot draws nothing');
        assert.equal(o['hitArea.shape'], 'RECTANGLE', 'a slot has a size');
      }
      // One type per layer: every object in a layer is the same kind of thing.
      if (o.type === 'Image' && o.layer) {
        const mates = objects.filter((m) => m.layer === o.layer && m.type !== 'Layer');
        assert.ok(mates.every((m) => m.type === mates[0].type), `layer "${o.layer}" mixes object types`);
      }
    }
  });
}

test('the garage has a workbench, lamps and an empty repair-stand slot', () => {
  const objects = objectsOf(scene('TrainingGarage'));
  const layers = new Set(objects.filter((o) => o.type === 'Layer').map((o) => o.label));
  for (const l of ['ground_floor', 'walls', 'workbench', 'lamps_string_lights', 'zuzu_bike', 'slot_repair_stand']) {
    assert.ok(layers.has(l), `layer "${l}"`);
  }
  assert.equal(objects.filter((o) => o.layer === 'lamps_string_lights').length, 7);
});

test('the street keeps both parked bikes, as the bikes the game shows', () => {
  const bikes = objectsOf(scene('TrainingStreet')).filter((o) => o.layer === 'parked_bikes');
  assert.deepEqual(bikes.map((b) => b.texture.frame).sort(), ['prop_flat_tire_bike', 'prop_mr_chen_bike']);
  assert.ok(bikes.every((b) => b.texture.key === 'neighborhood_atlas'));
});

test('every lab bench slot is a tap target of 44 px or more', () => {
  const slots = objectsOf(scene('TrainingLabBench')).filter((o) => o.type === 'Container');
  assert.ok(slots.length >= 7, 'sample cards, start, readout, chart, leave');
  for (const s of slots) {
    const [w, h] = [s['hitArea.width'], s['hitArea.height']];
    assert.ok(w >= 44 && h >= 44, `${s.label} is ${w}x${h}`);
  }
});

test('the Dry Wash has its four backdrop layers, baked-ground tiles, scatter, plants and rocks', () => {
  const objects = objectsOf(scene('TrainingDryWash'));
  const count = (layer) => objects.filter((o) => o.layer === layer).length;
  for (const l of ['backdrop_sky', 'backdrop_peaks', 'backdrop_foothills', 'backdrop_flat']) assert.equal(count(l), 1, l);
  assert.ok(count('ground_baked_tiles') > 80);
  assert.ok(count('rocks') >= 4);
  assert.ok(objects.some((o) => o.type === 'Layer' && o.label.startsWith('plants_')));
  assert.ok(objects.some((o) => o.type === 'Layer' && o.label.startsWith('scatter_')));
});

test('the ride track is an editable tilemap from the Sonoran tileset, with ramp and berm slots', () => {
  const data = scene('TrainingRideTrack');
  const map = (data.plainObjects || []).find((p) => p.label === 'ride_track_map');
  assert.ok(map, 'the tilemap');
  assert.equal((data.plainObjects || []).length, 1, 'one tilemap, not leftovers from earlier builds');
  const text = JSON.stringify(data);
  assert.match(text, /sonoran_tiles/);
  const objects = objectsOf(data);
  assert.equal(objects.filter((o) => o.layer === 'slot_ramps').length, 2);
  assert.equal(objects.filter((o) => o.layer === 'slot_berms').length, 4);
});

test('the mine has lanterns and a light slot at each one', () => {
  const objects = objectsOf(scene('TrainingMine'));
  assert.equal(objects.filter((o) => o.layer === 'lamps_lanterns').length, 5);
  assert.equal(objects.filter((o) => o.layer === 'slot_light_sources').length, 5);
});

// ── Dev only ────────────────────────────────────────────────────────────────

test('a level is only ever asked for on the dev server, and only by a known name', () => {
  assert.equal(requestedTrainingLevel('?training=TrainingGarage', LEVELS, true), 'TrainingGarage');
  assert.equal(requestedTrainingLevel('?training=TrainingGarage', LEVELS, false), null, 'never in a build');
  assert.equal(requestedTrainingLevel('?training=ZuzuGarageScene', LEVELS, true), null);
  assert.equal(requestedTrainingLevel('?training=', LEVELS, true), null);
  assert.equal(requestedTrainingLevel('', LEVELS, true), null);
});

test('the way in is behind import.meta.env.DEV, written out, with dynamic imports only', () => {
  const config = read('src/renderer/game/config.js');
  const body = config.slice(config.indexOf('export async function attachTrainingLevels'));
  assert.match(body.slice(0, 200), /if \(!import\.meta\.env\.DEV\) return null;/);
  assert.match(body, /await import\('\.\/editor-scenes\/training\/index\.js'\)/);
  // Nothing imports the levels statically, anywhere.
  for (const file of ['src/renderer/game/config.js', 'src/renderer/game/GameContainer.jsx']) {
    assert.doesNotMatch(read(file), /^import .*editor-scenes\/training/m, file);
  }
  assert.match(read('src/renderer/game/GameContainer.jsx'),
    /if \(import\.meta\.env\.DEV\) attachTrainingLevels\(game\)/);
});

test('the compiled scenes import Phaser (Phaser 4 has no global) and load art with the game\'s loader', () => {
  for (const name of LEVELS) {
    const src = read(`${DIR}/${name}.js`);
    assert.match(src, /\/\* START-USER-IMPORTS \*\/\nimport Phaser from 'phaser';/);
    assert.match(src, /preloadTrainingLevel\(this\);/);
    assert.match(src, /this\.editorCreate\(\);\n\s+frameTrainingLevel\(this, \d+, \d+\);/);
  }
  assert.match(read(`${DIR}/trainingLevelRuntime.js`), /preloadGameAssets\(scene\)/);
});
