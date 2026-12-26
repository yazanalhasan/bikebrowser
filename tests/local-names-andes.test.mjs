// Card #405: the sourced Quechua and Aymara names for the Andes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ANDES_NAMES, ANDES_NAME_SOURCES } from '../src/renderer/game/data/localNamesAndes.js';

const DOC = fs.readFileSync(new URL('../docs/regions/andes-local-names.md', import.meta.url), 'utf8');
const records = Object.values(ANDES_NAMES);
// The record shape of card #398, in order.
const FIELDS = [
  'id', 'kind', 'regionId', 'localName', 'romanized', 'language', 'meaning',
  'pronunciation', 'ipa', 'scientificName', 'alsoKnownAs', 'sourceIds',
  'verified', 'nativeCheck', 'audioKey', 'artLabelKey',
];
const filled = (v) => typeof v === 'string' && v.trim() !== '';

test('every record has the #398 shape and covers all five kinds', () => {
  for (const [key, r] of Object.entries(ANDES_NAMES)) {
    assert.deepEqual(Object.keys(r), FIELDS, key);
    assert.equal(r.id, key);
    assert.equal(r.regionId, 'andes', key);
    assert.ok(filled(r.localName) && filled(r.romanized), key);
    assert.ok(['qu', 'ay', 'und'].includes(r.language), `${key}: language`);
    assert.ok(r.meaning === null || filled(r.meaning), `${key}: meaning`);
  }
  assert.deepEqual([...new Set(records.map((r) => r.kind))].sort(), ['animal', 'food', 'place', 'plant', 'tool']);
});

test('every record is sourced, awaits a native speaker and claims no pronunciation', () => {
  for (const r of records) {
    assert.equal(r.verified, 'source', r.id);
    assert.ok(r.sourceIds.length > 0, `${r.id}: no source`);
    for (const id of r.sourceIds) assert.ok(ANDES_NAME_SOURCES[id], `${r.id}: unknown source ${id}`);
    assert.equal(r.nativeCheck, 'pending', r.id);
    assert.equal(r.pronunciation, null, r.id);
    assert.equal(r.ipa, null, r.id);
  }
});

test('the source list marks each cited source opened and publishes every name', () => {
  for (const [id, s] of Object.entries(ANDES_NAME_SOURCES)) {
    assert.match(s.url, /^https:\/\//, id);
    assert.match(s.opened, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(records.some((r) => r.sourceIds.includes(id)), `${id}: supports nothing`);
    const row = DOC.split('\n').find((l) => l.startsWith(`| \`${id}\` |`));
    assert.ok(row?.includes(s.url) && row.includes(`opened ${s.opened}`), `${id}: row`);
    for (const r of records.filter((x) => x.sourceIds.includes(id))) assert.ok(row.includes(r.localName), `${id}: ${r.localName}`);
  }
  assert.match(DOC, /## Unverified list/);
});

test('names on the unverified list have no record', () => {
  const names = records.flatMap((r) => [r.localName, ...r.alsoKnownAs.map((a) => a.name)]).map((n) => n.toLowerCase());
  for (const wanted of ['kinwa', 'papa', 'quina', 'titicaca', 'titiqaqa', 'huatia']) assert.ok(!names.includes(wanted), wanted);
});

test('the local name leads and records cannot be changed (#392)', () => {
  for (const r of records) {
    assert.ok(Object.isFrozen(r) && Object.isFrozen(r.alsoKnownAs) && Object.isFrozen(r.sourceIds), r.id);
    for (const other of r.alsoKnownAs) {
      assert.ok(filled(other.name) && filled(other.language) && filled(other.note), r.id);
      assert.notEqual(other.name.toLowerCase(), r.localName.toLowerCase(), r.id);
    }
  }
});

// Lines copied from the opened sources, by source id and record id. `spelledAs`
// is set where the source writes the name another way. A key like
// 'andes-jupha/jiwra' is the line behind another name of that record.
const QUOTES = JSON.parse(fs.readFileSync(new URL('./fixtures/local-names-andes-quotes.json', import.meta.url), 'utf8'));
const plain = (s) => s.normalize('NFC').replace(/[’‘]/g, "'").toLowerCase();

test('every cited source has a line that writes the name', () => {
  for (const r of records) {
    for (const id of r.sourceIds) {
      const e = QUOTES[id]?.[r.id];
      assert.ok(e, `${r.id}: no line from ${id}`);
      assert.ok(plain(e.quote).includes(plain(e.spelledAs ?? r.localName)), `${r.id}: ${id} does not write the name`);
    }
  }
  for (const [id, lines] of Object.entries(QUOTES)) {
    for (const [key, e] of Object.entries(lines)) {
      const [rid, other] = key.split('/');
      if (other) {
        assert.ok(ANDES_NAMES[rid].alsoKnownAs.some((a) => a.name === other), key);
        assert.ok(plain(e.quote).includes(plain(other)), key);
      } else assert.ok(ANDES_NAMES[rid]?.sourceIds.includes(id), `${key}: ${id} is quoted but not cited`);
    }
  }
});

test('a language is claimed only where a cited source states it', () => {
  const states = {
    qu: ['andes:ddc-glosario', 'andes:bcp-yachaykuna', 'andes:bcp-kirkinchu', 'andes:qhapaq-nan', 'andes:hms-huayrachina'],
    ay: ['andes:cea-glosario', 'andes:minam-acora'],
  };
  for (const r of records.filter((x) => x.language !== 'und')) {
    assert.ok(r.sourceIds.some((id) => states[r.language].includes(id)), `${r.id}: ${r.language}`);
  }
});
