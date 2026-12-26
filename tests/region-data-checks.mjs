/**
 * Shared checks for the data-only region tests (board #247, #249, #250, #251).
 * Each region test lists what its spec card says; this compares the data to it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { REGION_MAP, getRegion } from '../src/renderer/game/data/regions.js';
import { getVocabItem } from '../src/renderer/game/data/languages.js';

// Spec material name -> mine node id prefix in data/regions.js, where they differ.
const NODE_PREFIX = { salt: 'rock_salt' };

export function checkRegionData(id, expected) {
  const region = getRegion(id);

  test('geography matches the spec card', () => {
    const { biome, features, hazards, materials } = region.geography;
    assert.deepEqual({ biome, features, hazards, materials }, expected.geography);
  });

  test('every spec material is a mine node or marked craft-only', () => {
    const mined = REGION_MAP[id].materials.map((m) => m.id);
    for (const name of region.geography.materials) {
      const isMined = mined.some((node) => node.startsWith(NODE_PREFIX[name] || name));
      assert.equal(isMined, !region.geography.craftOnly.includes(name), name);
    }
  });

  test('vehicle matches the spec card', () => {
    assert.deepEqual(region.vehicle, expected.vehicle);
  });

  test('phrases resolve through languages.js and are flagged for native review', () => {
    assert.deepEqual(Object.keys(region.languages.phrases), Object.keys(expected.phrases));
    for (const [key, text] of Object.entries(expected.phrases)) {
      const row = getVocabItem(region.languages.phrases[key]);
      assert.equal(row?.script, text, key);
      assert.equal(row.needsNativeReview, true, key);
    }
  });

  test('landmarks carry ids, names and gameplay roles only', () => {
    assert.deepEqual(region.landmarks.map((l) => [l.name, l.role]), expected.landmarks);
    for (const landmark of region.landmarks) {
      assert.deepEqual(Object.keys(landmark), ['id', 'name', 'role']);
    }
  });

  test('guides are fictional role keys, with no names', () => {
    assert.deepEqual(region.guides, expected.guides.map((g) => ({ ...g, real: false })));
  });

  test('no scene or layout exists for this region', () => {
    const tokens = [
      ...region.landmarks.flatMap((l) => [l.id, l.name]),
      ...region.guides.map((g) => g.role),
    ].map((t) => t.toLowerCase());
    for (const dir of ['src/renderer/game/scenes', 'public/layouts']) {
      for (const name of readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true })) {
        if (!/\.(js|jsx|json)$/.test(name)) continue;
        const path = name.replaceAll('\\', '/');
        assert.ok(!expected.sceneName.test(path), `${dir}/${path}`);
        const text = readFileSync(new URL(`../${dir}/${path}`, import.meta.url), 'utf8').toLowerCase();
        for (const token of tokens) assert.ok(!text.includes(token), `${dir}/${path} has ${token}`);
      }
    }
  });

  return region;
}
