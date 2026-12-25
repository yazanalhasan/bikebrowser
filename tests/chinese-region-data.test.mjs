/**
 * Yunnan / Xishuangbanna spine data (board #251): spec card 7 as data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRegionData } from './region-data-checks.mjs';
import { REGION_MAP } from '../src/renderer/game/data/regions.js';

const chinese = checkRegionData('chinese', {
  sceneName: /chinese|yunnan|xishuangbanna/i,
  geography: {
    biome: 'rainforest_highland',
    features: ['terraced_rice_fields', 'rainforest', 'tea_mountains', 'river_gorges', 'dai_villages'],
    hazards: ['monsoon_rain', 'mudslides', 'dense_jungle', 'high_humidity'],
    materials: ['puer_tea', 'bamboo', 'tin', 'rubber'],
  },
  vehicle: {
    type: 'plane',
    base: 'highland_plane',
    upgrades: ['monsoon_radar', 'bamboo_frame_repair', 'cargo_bay', 'short_runway_gear'],
    unlocks: ['space_program'],
  },
  phrases: {
    greeting_mandarin: '你好',
    thanks_mandarin: '谢谢',
    help_mandarin: '请帮助我',
    bike_mandarin: '自行车',
    plane_mandarin: '飞机',
  },
  landmarks: [
    ['Manyuan Village', 'stilt_village_backdrop'],
    ['Terraced Rice Fields', 'flight_backdrop'],
    ['Tea Mountains', 'material_collection'],
  ],
  guides: [{ role: 'weaving_and_pottery_guide' }, { role: 'tea_guide' }, { role: 'returning_farmer_guide' }],
});

test('jade is a trade item, never mined here (#239)', () => {
  assert.deepEqual(chinese.geography.tradeOnly, ['jade']);
  assert.ok(!REGION_MAP.chinese.materials.some((m) => m.id === 'jade'));
  assert.doesNotMatch(REGION_MAP.chinese.description, /jade/i);
});

test('no brand is named', () => {
  assert.doesNotMatch(JSON.stringify(chinese), /heartopia/i);
});
