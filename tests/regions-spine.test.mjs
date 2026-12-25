/**
 * Region spine (board #245): order, aliases, lookups and data shape.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import REGIONS, {
  REGION_MAP, REGION_ORDER, CAPSTONE, getRegion, getNextRegion, validateRegion, getBiome,
} from '../src/renderer/game/data/regions.js';
import { getVocabItem } from '../src/renderer/game/data/languages.js';

test('REGION_ORDER is the six spine regions, each a real region row', () => {
  assert.deepEqual(REGION_ORDER, ['andes', 'turkish', 'persian', 'arabian', 'swahili', 'chinese']);
  for (const id of REGION_ORDER) assert.ok(REGION_MAP[id], id);
});

test('every spine region has complete geography, languages and vehicle', () => {
  for (const id of REGION_ORDER) assert.deepEqual(validateRegion(getRegion(id)), [], id);
  assert.deepEqual(REGION_ORDER.filter((id) => getRegion(id).template), ['andes']);
});

test('validateRegion names a dropped field', () => {
  const { vehicle, ...rest } = getRegion('andes');
  const { base, ...noBase } = vehicle;
  assert.deepEqual(validateRegion({ ...rest, vehicle: noBase }), ['vehicle.base']);
  assert.ok(validateRegion(null).length > 0);
});

test('phrases are ids of languages.js rows for that region\'s languages', () => {
  const codes = { quechua: 'qu', spanish: 'es', turkish: 'tr', kurdish: 'ku', persian: 'fa', arabic: 'ar', swahili: 'sw', mandarin: 'zh' };
  for (const id of REGION_ORDER) {
    const { languages } = getRegion(id);
    for (const [key, vocabId] of Object.entries(languages.phrases)) {
      const row = getVocabItem(vocabId);
      assert.ok(row, `${id}.${key} -> ${vocabId}`);
      assert.equal(row.languageCode, codes[key.split('_')[1]], `${id}.${key}`);
    }
  }
});

test('spec ids and languages.js ids resolve to the code ids', () => {
  const pairs = {
    mexico_andes: 'andes', anatolian_plateau: 'turkish', zagros_iranian: 'persian',
    east_africa_swahili: 'swahili', yunnan_xishuangbanna: 'chinese', levant: 'arabian',
    anatolia: 'turkish', zagros: 'persian', swahili_coast: 'swahili', yunnan: 'chinese',
  };
  for (const [alias, id] of Object.entries(pairs)) assert.equal(getRegion(alias)?.id, id, alias);
});

test('getNextRegion walks the spine and ends at the capstone', () => {
  assert.equal(getNextRegion('andes'), 'turkish');
  assert.equal(getNextRegion('mexico_andes'), 'turkish');
  assert.equal(getNextRegion('chinese'), CAPSTONE);
  assert.equal(CAPSTONE, 'capstone');
  assert.deepEqual(getRegion('chinese').vehicle.unlocks, ['space_program']);
  REGION_ORDER.slice(0, -1).forEach((id) => {
    assert.deepEqual(getRegion(id).vehicle.unlocks, [getNextRegion(id)], id);
  });
});

test('unknown ids are null-safe', () => {
  for (const id of [undefined, null, '', 'nowhere', 'constructor', CAPSTONE]) {
    assert.equal(getRegion(id), null, String(id));
    assert.equal(getNextRegion(id), null, String(id));
  }
  assert.equal(getNextRegion('arizona'), null);
});

test('existing regions.js consumers see unchanged rows', () => {
  assert.equal(REGIONS.length, 9);
  for (const row of REGIONS) {
    assert.ok(Array.isArray(row.materials) && Array.isArray(row.dependencies), row.id);
    for (const added of ['vehicle', 'languages', 'geography']) assert.ok(!(added in row), `${row.id}.${added}`);
  }
  assert.equal(getBiome('andes'), 'mountain');
});

test('no scene file or layout carries region spine data', () => {
  const tokens = [
    ...REGION_ORDER.map((id) => getRegion(id).vehicle.base),
    'mexico_andes', 'anatolian_plateau', 'zagros_iranian', 'east_africa_swahili', 'yunnan_xishuangbanna',
  ];
  for (const dir of ['src/renderer/game/scenes', 'public/layouts']) {
    for (const name of readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true })) {
      if (!/\.(js|jsx|json)$/.test(name)) continue;
      const text = readFileSync(new URL(`../${dir}/${name}`, import.meta.url), 'utf8');
      for (const token of tokens) assert.ok(!text.includes(token), `${dir}/${name} has ${token}`);
    }
  }
});
