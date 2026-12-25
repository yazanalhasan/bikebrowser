/**
 * Zagros & Iranian Plateau spine data (board #248): spec card 4 as data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { REGION_MAP, getRegion } from '../src/renderer/game/data/regions.js';
import { getVocabItem, getLocalTerm } from '../src/renderer/game/data/languages.js';

const zagros = getRegion('zagros_iranian');

test('geography matches spec card 4', () => {
  assert.equal(zagros.id, 'persian');
  assert.equal(zagros.geography.biome, 'mountain_desert');
  assert.deepEqual(zagros.geography.features, ['salt_lakes', 'oasis_towns', 'stone_villages', 'mountain_passes', 'salt_domes']);
  assert.deepEqual(zagros.geography.hazards, ['extreme_heat', 'rough_terrain', 'water_scarcity']);
  assert.deepEqual(zagros.geography.materials, ['turquoise', 'copper', 'pistachio_wood', 'saffron', 'clay', 'salt']);
});

test('every spec material is a mine node or marked craft-only', () => {
  const mined = REGION_MAP.persian.materials.map((m) => m.id);
  for (const name of zagros.geography.materials) {
    const isMined = mined.some((id) => id.startsWith(name));
    assert.equal(isMined, !zagros.geography.craftOnly.includes(name), name);
  }
});

test('vehicle matches spec card 4', () => {
  assert.deepEqual(zagros.vehicle, {
    type: 'car',
    base: 'desert_car',
    upgrades: ['cooling_system', 'sand_tires', 'water_tank', 'roof_rack'],
    unlocks: ['arabian'],
  });
});

test('phrases resolve through languages.js and stay flagged for native review', () => {
  const expected = {
    greeting_kurdish: ['silav', 'ku'],
    thanks_kurdish: ['spas', 'ku'],
    greeting_persian: ['salaam', 'fa'],
    thanks_persian: ['mersi', 'fa'],
    bike_kurdish: ['bisiklet', 'ku'],
  };
  assert.deepEqual(Object.keys(zagros.languages.phrases), Object.keys(expected));
  for (const [key, [text, code]] of Object.entries(expected)) {
    const row = getVocabItem(zagros.languages.phrases[key]);
    assert.equal(row?.transliteration, text, key);
    assert.equal(row.languageCode, code, key);
    assert.equal(row.regionId, 'zagros', key);
    assert.equal(row.needsNativeReview, true, key);
  }
  // The Kurdish rows stay first for by-meaning lookups (primary language).
  assert.equal(getLocalTerm('zagros', 'hello').id, 'ku_hello');
  assert.equal(getLocalTerm('zagros', 'thank you').id, 'ku_thanks');
});

test('three landmarks with their roles', () => {
  assert.deepEqual(zagros.landmarks.map((l) => [l.id, l.role]), [
    ['jashak_salt_dome', 'salt_geology'],
    ['bishapur', 'cooling_repair'],
    ['zagros_folds', 'geology_lookout'],
  ]);
});

test('two guides are role keys only, with no real person named', () => {
  assert.deepEqual(zagros.guides, [
    { role: 'dream_guide', real: false },
    { role: 'migration_guide', real: false },
  ]);
  assert.ok(!JSON.stringify(zagros).toLowerCase().includes('beiranvand'));
});
