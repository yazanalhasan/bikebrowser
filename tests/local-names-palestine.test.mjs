// Card #404: the sourced local names for Palestine.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { PALESTINE_NAMES, PALESTINE_NAME_SOURCES } from '../src/renderer/game/data/localNamesPalestine.js';

const DOC = fs.readFileSync(new URL('../docs/regions/palestine.md', import.meta.url), 'utf8');
const records = Object.values(PALESTINE_NAMES);
// The record shape of card #398, in order.
const FIELDS = [
  'id', 'kind', 'regionId', 'localName', 'romanized', 'language', 'meaning',
  'pronunciation', 'ipa', 'scientificName', 'alsoKnownAs', 'sourceIds',
  'verified', 'nativeCheck', 'audioKey', 'artLabelKey',
];
const filled = (v) => typeof v === 'string' && v.trim() !== '';

test('every record has the #398 shape and covers all five kinds', () => {
  for (const [key, r] of Object.entries(PALESTINE_NAMES)) {
    assert.deepEqual(Object.keys(r), FIELDS, key);
    assert.equal(r.id, key);
    assert.equal(r.regionId, 'palestine', key);
    for (const f of ['localName', 'romanized', 'language']) assert.ok(filled(r[f]), `${key}: ${f}`);
  }
  assert.deepEqual([...new Set(records.map((r) => r.kind))].sort(), ['animal', 'food', 'place', 'plant', 'tool']);
});

test('every record is sourced, awaits a native speaker and claims no pronunciation', () => {
  for (const r of records) {
    assert.equal(r.verified, 'source', r.id);
    assert.ok(r.sourceIds.length > 0, `${r.id}: no source`);
    for (const id of r.sourceIds) assert.ok(PALESTINE_NAME_SOURCES[id], `${r.id}: unknown source ${id}`);
    assert.equal(r.nativeCheck, 'pending', r.id);
    assert.equal(r.pronunciation, null, r.id);
    assert.equal(r.ipa, null, r.id);
  }
});

test('the source list marks each cited source opened and publishes every name', () => {
  for (const [id, s] of Object.entries(PALESTINE_NAME_SOURCES)) {
    assert.match(s.url, /^https:\/\//, id);
    assert.match(s.opened, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(records.some((r) => r.sourceIds.includes(id)), `${id}: supports nothing`);
    const row = DOC.split('\n').find((l) => l.startsWith(`| \`${id}\` |`));
    assert.ok(row?.includes(s.url) && row.includes(`opened ${s.opened}`), `${id}: row`);
    for (const r of records.filter((x) => x.sourceIds.includes(id))) assert.ok(row.includes(r.localName), `${id}: ${r.localName}`);
  }
  assert.match(DOC, /## Unverified list/);
});

test('the local name leads; no Hebrew script or colonial names (#392, #393)', () => {
  for (const r of records) {
    for (const other of r.alsoKnownAs) assert.notEqual(other.name, r.localName, r.id);
  }
  const text = JSON.stringify(records);
  assert.doesNotMatch(text, /[\u0590-\u05FF]/);
  assert.doesNotMatch(text, /\bIsrael|Holy Land|\bNegev\b|\bTel [A-Z]|Gilboa/);
});
