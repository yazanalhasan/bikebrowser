// HUS-D1 (#297): husbandryProgress.js is pure data, one record per species.
// These tests hold the record shape, the id and region rules, the reserved
// designLife field, and the kid-safe text rules (ruling #111, #286).
import test from 'node:test';
import assert from 'node:assert/strict';

import * as mod from '../src/renderer/game/data/husbandryProgress.js';
import { REGION_MAP } from '../src/renderer/game/data/regions.js';

const {
  HUSBANDRY_SPECIES, HUSBANDRY_LAYERS, SCIENCE_BENCH,
  getHusbandrySpecies, listHusbandryByLayer, listHusbandryByRegion, getDesignLife,
} = mod;

const REQUIRED = [
  'id', 'species', 'layer', 'regionId', 'culturalAnchor', 'lesson', 'slider', 'observable',
  'concept', 'zuzuParallel', 'meetingPoint', 'factKeys', 'designLife', 'kidSafeNote', 'verified',
];
// File stems of docs/husbandry/facts/<stem>.md, one per docs/husbandry-facts-*
// branch. The cards are not merged here yet, so the list is written out.
const FACT_CARD_STEMS = new Set([
  'andes-llama', 'camel', 'cat', 'cattle-zebu', 'dai-elephant', 'dogs',
  'horse', 'kulluoba', 'lab-strains', 'sheep-goat', 'silver-fox',
]);
const TEXT_FIELDS = ['species', 'culturalAnchor', 'lesson', 'observable', 'concept', 'zuzuParallel', 'kidSafeNote'];

test('21 species: 4 lab, 5 culture, 12 flagship', () => {
  assert.equal(HUSBANDRY_SPECIES.length, 21);
  assert.equal(listHusbandryByLayer('science_bench').length, 4);
  assert.equal(listHusbandryByLayer('culture').length, 5);
  assert.equal(listHusbandryByLayer('flagship').length, 12);
  assert.deepEqual([...HUSBANDRY_LAYERS], ['science_bench', 'culture', 'flagship']);
});

test('every record has every required field', () => {
  for (const r of HUSBANDRY_SPECIES) {
    for (const f of REQUIRED) assert.ok(Object.hasOwn(r, f), `${r.id} is missing "${f}"`);
  }
});

test('ids are unique, snake_case and found by getHusbandrySpecies', () => {
  const ids = HUSBANDRY_SPECIES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.match(id, /^[a-z][a-z0-9_]*$/);
    assert.equal(getHusbandrySpecies(id).id, id);
  }
  assert.equal(getHusbandrySpecies('nope'), null);
  assert.equal(getHusbandrySpecies(undefined), null);
});

test('regionId is in the repo region list or science_bench; lab species sit on the bench', () => {
  assert.equal(SCIENCE_BENCH, 'science_bench');
  for (const r of HUSBANDRY_SPECIES) {
    assert.ok(r.regionId === SCIENCE_BENCH || REGION_MAP[r.regionId], `${r.id}: bad regionId ${r.regionId}`);
    if (r.layer === 'science_bench') assert.equal(r.regionId, SCIENCE_BENCH);
    if (r.layer === 'flagship') assert.ok(REGION_MAP[r.regionId], `${r.id}: flagship needs a real region`);
  }
  for (const rid of ['andes', 'turkish', 'persian', 'arabian', 'swahili', 'chinese']) {
    assert.ok(listHusbandryByRegion(rid).length >= 1, `no species for ${rid}`);
  }
  assert.deepEqual(listHusbandryByRegion('mars'), []);
});

test('slider shape: ids, labels, numeric range, unit "game units"', () => {
  for (const r of HUSBANDRY_SPECIES) {
    const s = r.slider;
    for (const k of ['id', 'lowLabel', 'highLabel', 'unit']) assert.equal(typeof s[k], 'string', `${r.id}.slider.${k}`);
    assert.ok(s.id.length > 0);
    assert.ok(Number.isFinite(s.min) && Number.isFinite(s.max) && s.min < s.max, `${r.id}: slider range`);
    assert.equal(s.unit, 'game units');
  }
  const sliderIds = HUSBANDRY_SPECIES.map((r) => r.slider.id);
  assert.equal(new Set(sliderIds).size, sliderIds.length, 'slider ids unique');
});

test('meeting points: flagships have {zuzuSystem, curveId}; others are null', () => {
  for (const r of HUSBANDRY_SPECIES) {
    if (r.layer === 'flagship') {
      assert.equal(typeof r.meetingPoint?.zuzuSystem, 'string', `${r.id}.zuzuSystem`);
      assert.match(r.meetingPoint.curveId, /^[a-z]+_[a-z_]+$/);
      assert.ok(r.meetingPoint.curveId.startsWith(`${{ andes: 'andes', turkish: 'anatolia', persian: 'zagros', arabian: 'arabia', swahili: 'swahili', chinese: 'yunnan' }[r.regionId]}_`),
        `${r.id}: curve ${r.meetingPoint.curveId} not in its region family`);
    } else {
      assert.equal(r.meetingPoint, null, `${r.id}`);
    }
  }
  assert.equal(getHusbandrySpecies('llama').meetingPoint.curveId, 'andes_altitude_load');
});

test('factKeys: non-empty arrays naming real fact cards; verified stays false until the card clears it', () => {
  for (const r of HUSBANDRY_SPECIES) {
    assert.ok(Array.isArray(r.factKeys) && r.factKeys.length > 0, `${r.id}.factKeys`);
    for (const k of r.factKeys) assert.ok(FACT_CARD_STEMS.has(k), `${r.id}: no fact card "${k}"`);
    assert.equal(typeof r.verified, 'boolean');
    assert.equal(r.verified, false, `${r.id}: flip verified only with its fact card`);
  }
});

test('designLife is reserved: present, null by default, null-safe accessor', () => {
  for (const r of HUSBANDRY_SPECIES) assert.equal(r.designLife, null, r.id);
  assert.equal(getDesignLife('llama'), null);
  assert.equal(getDesignLife('nope'), null);
  assert.equal(getDesignLife(undefined), null);
  assert.equal(getDesignLife(null), null);
});

test('records are frozen and lists are fresh arrays', () => {
  const r = getHusbandrySpecies('llama');
  assert.throws(() => { 'use strict'; r.lesson = 'x'; }, TypeError);
  assert.throws(() => { 'use strict'; r.slider.min = 99; }, TypeError);
  const a = listHusbandryByLayer('culture'); a.pop();
  assert.equal(listHusbandryByLayer('culture').length, 5);
  assert.deepEqual(listHusbandryByLayer('bogus'), []);
});

test('kid-safe text: no harm words, no real numbers, short', () => {
  const banned = /\b(slaughter\w*|kill\w*|butcher\w*|blood\w*|dead|death|die[sd]?|wound\w*|injur\w*|cruel\w*|meat|pelt\w*|fur farm\w*|war|wars|battle\w*|army|soldier\w*|dose|dosage|mg|israel\w*|zionis\w*)\b/i;
  for (const r of HUSBANDRY_SPECIES) {
    for (const f of TEXT_FIELDS) {
      const v = r[f];
      if (v === null) { assert.equal(f, 'zuzuParallel'); continue; }
      assert.equal(typeof v, 'string', `${r.id}.${f}`);
      assert.ok(v.length > 0 && v.length <= 240, `${r.id}.${f} length`);
      assert.doesNotMatch(v, banned, `${r.id}.${f}: "${v}"`);
      assert.doesNotMatch(v, /\d/, `${r.id}.${f} must not state real numbers`);
    }
  }
});

test('no species record contains real people or drawn-NPC fields', () => {
  for (const r of HUSBANDRY_SPECIES) {
    assert.ok(!('npc' in r) && !('person' in r) && !('portrait' in r), r.id);
  }
});

test('display copy carries no production notes (kidSafeNote is the art/builder note)', () => {
  const internal = /proposal|builder|may change|fact[ -]?card|\bwaits?\b|left out|cleared?\b|\bclaims?\b|wording|framing|the game shows|told as|curve|\baxis\b|shared-/i;
  const fields = TEXT_FIELDS.filter((f) => f !== 'kidSafeNote');
  for (const r of HUSBANDRY_SPECIES) {
    const copy = [...fields.map((f) => [f, r[f]]),
      ['slider.lowLabel', r.slider.lowLabel], ['slider.highLabel', r.slider.highLabel]];
    for (const [f, v] of copy) {
      if (v !== null) assert.doesNotMatch(v, internal, `${r.id}.${f}: "${v}"`);
    }
  }
});
