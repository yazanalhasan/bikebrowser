// Card #398 (umbrella #394): the local-name records in data/localNames.js.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LOCAL_NAMES,
  LOCAL_NAME_SOURCES,
  getLocalName,
  listLocalNames,
  listLocalNamesByRegion,
  listLocalNamesByKind,
} from '../src/renderer/game/data/localNames.js';
import REGIONS from '../src/renderer/game/data/regions.js';

const KINDS = ['place', 'plant', 'animal', 'food', 'tool'];
// The record shape decided on #394, in order: localName comes before alsoKnownAs.
const FIELDS = [
  'id', 'kind', 'regionId', 'localName', 'romanized', 'language', 'meaning',
  'pronunciation', 'ipa', 'scientificName', 'alsoKnownAs', 'sourceIds',
  'verified', 'nativeCheck', 'audioKey', 'artLabelKey',
];
const records = Object.values(LOCAL_NAMES);
const regionIds = REGIONS.map((r) => r.id);
const filled = (v) => typeof v === 'string' && v.trim() !== '';

test('every record has all the fields, in order, keyed by its own id', () => {
  assert.ok(records.length > 0);
  for (const [key, r] of Object.entries(LOCAL_NAMES)) {
    assert.deepEqual(Object.keys(r), FIELDS, key);
    assert.equal(r.id, key);
    assert.ok(KINDS.includes(r.kind), `${key}: kind`);
    assert.ok(regionIds.includes(r.regionId), `${key}: regionId`);
    for (const f of ['localName', 'romanized']) assert.ok(filled(r[f]), `${key}: ${f}`);
    assert.match(r.language, /^[a-z]{2,3}(-[a-z]{2,4})?$/i, `${key}: language`);
    for (const f of ['meaning', 'pronunciation', 'ipa', 'scientificName']) {
      assert.ok(r[f] === null || filled(r[f]), `${key}: ${f}`);
    }
    assert.ok(['source', 'unverified'].includes(r.verified), `${key}: verified`);
    assert.ok(['pending', 'done'].includes(r.nativeCheck), `${key}: nativeCheck`);
    assert.equal(r.audioKey, null, `${key}: no audio exists yet`);
    assert.equal(r.artLabelKey, null, `${key}: no art exists yet`);
    if (r.scientificName !== null) assert.ok(['plant', 'animal'].includes(r.kind), `${key}: scientificName`);
  }
});

test('every region and every kind has at least one record', () => {
  for (const id of regionIds) assert.ok(listLocalNamesByRegion(id).length > 0, id);
  for (const kind of KINDS) assert.ok(listLocalNamesByKind(kind).length > 0, kind);
});

test('the local name leads; other names come second and never repeat it', () => {
  for (const r of records) {
    assert.ok(Array.isArray(r.alsoKnownAs), r.id);
    for (const other of r.alsoKnownAs) {
      assert.ok(filled(other.name) && filled(other.language) && filled(other.note), r.id);
      const name = other.name.toLowerCase();
      assert.notEqual(name, r.localName.toLowerCase(), r.id);
      assert.notEqual(name, r.romanized.toLowerCase(), r.id);
    }
  }
});

test('sourced records cite listed sources; unverified ones claim no meaning or sound', () => {
  for (const r of records) {
    for (const id of r.sourceIds) assert.ok(LOCAL_NAME_SOURCES[id], `${r.id}: unknown source ${id}`);
    if (r.verified === 'source') assert.ok(r.sourceIds.length > 0, `${r.id}: no source`);
    else {
      for (const f of ['meaning', 'pronunciation', 'ipa']) assert.equal(r[f], null, `${r.id}: ${f}`);
      assert.deepEqual(r.alsoKnownAs, [], r.id);
    }
    if (r.scientificName !== null) assert.ok(r.sourceIds.length > 0, `${r.id}: unsourced scientificName`);
  }
  for (const [id, s] of Object.entries(LOCAL_NAME_SOURCES)) {
    assert.match(s.url, /^https:\/\//, id);
    assert.ok(filled(s.title) && filled(s.pack), id);
  }
});

test('no Hebrew script in any name or meaning (ruling #393)', () => {
  assert.doesNotMatch(JSON.stringify(LOCAL_NAMES), /[\u0590-\u05FF]/);
});

test('lookups return the matching records and nothing for unknown ids', () => {
  assert.equal(getLocalName('andes-qhapaq-nan').localName, 'Qhapaq Ñan');
  assert.equal(getLocalName('nope'), null);
  assert.equal(getLocalName('toString'), null);
  assert.deepEqual(listLocalNames(), records);
  assert.deepEqual(listLocalNamesByRegion('andes'), records.filter((r) => r.regionId === 'andes'));
  assert.deepEqual(listLocalNamesByKind('tool'), records.filter((r) => r.kind === 'tool'));
  assert.deepEqual(listLocalNamesByRegion('nope'), []);
  assert.deepEqual(listLocalNamesByKind('nope'), []);
});

test('a caller cannot change the shared records', () => {
  const r = getLocalName('andes-quina');
  assert.throws(() => { r.localName = 'x'; }, TypeError);
  assert.throws(() => { r.alsoKnownAs.push({}); }, TypeError);
  assert.throws(() => { r.alsoKnownAs[0].name = 'x'; }, TypeError);
  assert.throws(() => { r.sourceIds.push('x'); }, TypeError);
});
