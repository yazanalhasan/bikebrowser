/**
 * Mexico & Andes spine data (board #246): spec card 2 as data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { REGION_MAP, getRegion } from '../src/renderer/game/data/regions.js';
import { REGIONS as LANGUAGE_REGIONS, getVocabItem, getLocalTerm } from '../src/renderer/game/data/languages.js';

const andes = getRegion('mexico_andes');

test('geography matches spec card 2', () => {
  assert.equal(andes.geography.biome, 'mountain');
  assert.deepEqual(andes.geography.features, ['volcanoes', 'terraced_hills', 'colonial_towns', 'high_passes']);
  assert.deepEqual(andes.geography.hazards, ['steep_climbs', 'altitude', 'loose_gravel']);
  assert.deepEqual(andes.geography.materials, ['copper', 'silver', 'obsidian', 'wool', 'pottery_clay']);
});

test('every spec material is a mine node or marked craft-only', () => {
  const mined = REGION_MAP.andes.materials.map((m) => m.id);
  for (const name of andes.geography.materials) {
    const isMined = mined.some((id) => id.startsWith(name));
    assert.equal(isMined, !andes.geography.craftOnly.includes(name), name);
  }
});

test('vehicle matches spec card 2', () => {
  assert.deepEqual(andes.vehicle, {
    type: 'ebike',
    base: 'mountain_ebike',
    upgrades: ['suspension', 'cargo_rack', 'altitude_battery', 'spoke_reinforcement'],
    unlocks: ['turkish'],
  });
});

test('phrases resolve through languages.js and stay flagged for native review', () => {
  const expected = {
    greeting_quechua: 'allillanchu',
    thanks_quechua: 'sulpayki',
    help_quechua: 'yanapaway',
    bike_quechua: 'bisikleta',
    greeting_spanish: 'hola',
    thanks_spanish: 'gracias',
  };
  assert.deepEqual(Object.keys(andes.languages.phrases), Object.keys(expected));
  for (const [key, text] of Object.entries(expected)) {
    const row = getVocabItem(andes.languages.phrases[key]);
    assert.equal(row?.script, text, key);
    assert.equal(row.regionId, 'andes', key);
    assert.equal(row.needsNativeReview, true, key);
    assert.ok(LANGUAGE_REGIONS.andes.languages.includes(key.split('_')[1]), key);
  }
  assert.equal(getVocabItem('qu_bike').loanFrom, 'es');
  // The Quechua rows stay first for by-meaning lookups.
  assert.equal(getLocalTerm('andes', 'hello').id, 'qu_hello');
  assert.equal(getLocalTerm('andes', 'thank you').id, 'qu_thanks');
});

test('three landmarks with their roles', () => {
  assert.deepEqual(andes.landmarks.map((l) => [l.name, l.role]), [
    ['Machu Picchu', 'final_challenge'],
    ['Qhapaq \u00d1an', 'road_framework'],
    ['Lake Titicaca', 'start_legend'],
  ]);
});

test('three guides are role keys only, all fictional', () => {
  assert.deepEqual(andes.guides, [
    { role: 'legend_guide', real: false },
    { role: 'altitude_guide', real: false },
    { role: 'counting_guide', real: false },
  ]);
});

test('no scene file carries the landmarks, guide roles or new phrases', () => {
  const tokens = [
    ...andes.landmarks.flatMap((l) => [l.id, l.name]),
    ...andes.guides.map((g) => g.role),
    'yanapaway', 'bisikleta',
  ].map((t) => t.toLowerCase());
  const dir = new URL('../src/renderer/game/scenes/', import.meta.url);
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!/\.jsx?$/.test(name)) continue;
    const text = readFileSync(new URL(name.replaceAll('\\', '/'), dir), 'utf8').toLowerCase();
    for (const token of tokens) assert.ok(!text.includes(token), `${name} has ${token}`);
  }
});
