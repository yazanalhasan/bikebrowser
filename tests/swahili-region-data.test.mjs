/**
 * East Africa / Swahili Coast spine data (board #250): spec card 6 as data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRegionData } from './region-data-checks.mjs';
import { getVocabItem, getLocalTerm } from '../src/renderer/game/data/languages.js';

const swahili = checkRegionData('swahili', {
  sceneName: /swahili/i,
  geography: {
    biome: 'savanna_coast',
    features: ['grasslands', 'acacia_trees', 'coral_reefs', 'dhow_ports', 'baobabs', 'mangroves'],
    hazards: ['wildlife', 'monsoon_winds', 'reefs', 'long_distances'],
    materials: ['coral', 'mangrove_wood', 'cotton', 'spices'],
  },
  vehicle: {
    type: 'boat',
    base: 'reef_boat',
    upgrades: ['lateen_sail', 'hull_caulking', 'reef_keel', 'spice_cargo'],
    unlocks: ['chinese'],
  },
  phrases: {
    greeting_swahili: 'hujambo',
    reply_swahili: 'sijambo',
    thanks_swahili: 'asante',
    help_swahili: 'nisaidie',
    bike_swahili: 'baiskeli',
    boat_swahili: 'boti',
  },
  landmarks: [
    ['Saadani National Park', 'core_scene'],
    ['Wami River', 'boat_navigation'],
    ['Zanzibar', 'trading_ports'],
  ],
  guides: [{ role: 'monsoon_guide' }, { role: 'story_guide' }, { role: 'port_guardian' }],
});

test('the greeting is hujambo under its old id, and jambo is gone (#239)', () => {
  assert.equal(getVocabItem('sw_hello').script, 'hujambo');
  assert.equal(getLocalTerm('swahili_coast', 'hello').id, 'sw_hello');
});

test('coral is looked at only, and the boat is not the dhow', () => {
  assert.deepEqual(swahili.geography.observeOnly, ['coral']);
  assert.notEqual(swahili.vehicle.base, 'coastal_dhow');
});
