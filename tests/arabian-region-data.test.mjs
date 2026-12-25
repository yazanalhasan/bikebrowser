/**
 * Arabian Region spine data (board #249): spec card 5 as data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRegionData } from './region-data-checks.mjs';

const arabian = checkRegionData('arabian', {
  sceneName: /arabian|arabia|levant/i,
  geography: {
    biome: 'desert_coast',
    features: ['dunes', 'pearl_coast', 'oasis', 'trading_ports', 'old_forts'],
    hazards: ['sandstorms', 'tides', 'heat', 'deep_water_channels'],
    materials: ['pearls', 'salt', 'frankincense', 'copper', 'dates'],
  },
  vehicle: {
    type: 'boat',
    base: 'coastal_dhow',
    upgrades: ['sail_rigging', 'hull_reinforcement', 'navigation_light', 'cargo_hold'],
    unlocks: ['swahili'],
  },
  phrases: {
    greeting_arabic: 'مرحبا',
    thanks_arabic: 'شكرا',
    help_arabic: 'ساعدني',
    bike_arabic: 'دراجة',
  },
  landmarks: [
    ['Hegra, AlUla', 'main_scene'],
    ['Elephant Rock (Jabal AlFil)', 'rock_landmark'],
    ['Jabal Ikmah', 'inscription_reading'],
    ['Hejaz Railway', 'boat_to_land'],
  ],
  guides: [{ role: 'caravan_guide' }, { role: 'pearl_diving_guide' }],
});

// Which Arabic variety to show beside Modern Standard is still open (#218).
test('no undecided Arabic variety is claimed', () => {
  assert.equal(arabian.languages.primary, 'arabic');
  assert.ok(!('secondary' in arabian.languages));
  assert.doesNotMatch(JSON.stringify(arabian.languages), /levantine|classical|gulf/i);
});
