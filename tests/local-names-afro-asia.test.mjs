// Card #406: sourced local names for Anatolia, Zagros, Arabia, the Swahili Coast and Yunnan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { AFRO_ASIA_NAMES, AFRO_ASIA_NAME_SOURCES } from '../src/renderer/game/data/localNamesAfroAsia.js';
import REGIONS from '../src/renderer/game/data/regions.js';

const REGION_IDS = ['turkish', 'persian', 'arabian', 'swahili', 'chinese'];
const DOCS = Object.fromEntries(REGION_IDS.map((id) => [
  id, fs.readFileSync(new URL(`../docs/regions/${id}-local-names.md`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'),
]));
const records = Object.values(AFRO_ASIA_NAMES);
// The record shape of card #398, in order.
const FIELDS = [
  'id', 'kind', 'regionId', 'localName', 'romanized', 'language', 'meaning',
  'pronunciation', 'ipa', 'scientificName', 'alsoKnownAs', 'sourceIds',
  'verified', 'nativeCheck', 'audioKey', 'artLabelKey',
];
const filled = (v) => typeof v === 'string' && v.trim() !== '';

test('every record has the #398 shape and belongs to one of the five regions', () => {
  const known = REGIONS.map((r) => r.id);
  for (const [key, r] of Object.entries(AFRO_ASIA_NAMES)) {
    assert.deepEqual(Object.keys(r), FIELDS, key);
    assert.equal(r.id, key);
    assert.ok(known.includes(r.regionId) && key.startsWith(`${r.regionId}-`), key);
    assert.ok(['place', 'plant', 'animal', 'food', 'tool'].includes(r.kind), `${key}: kind`);
    assert.ok(filled(r.localName) && filled(r.romanized), key);
    assert.match(r.language, /^[a-z]{2,3}(-[a-z]{2,4})?$/i, `${key}: language`);
    assert.ok(r.meaning === null || filled(r.meaning), `${key}: meaning`);
  }
  assert.deepEqual([...new Set(records.map((r) => r.regionId))].sort(), [...REGION_IDS].sort());
});

test('every record is sourced from its own region and awaits a native speaker', () => {
  for (const r of records) {
    assert.equal(r.verified, 'source', r.id);
    assert.ok(r.sourceIds.length > 0, `${r.id}: no source`);
    for (const id of r.sourceIds) {
      assert.ok(AFRO_ASIA_NAME_SOURCES[id], `${r.id}: unknown source ${id}`);
      assert.ok(id.startsWith(`${r.regionId}:`), `${r.id}: ${id}`);
    }
    assert.equal(r.nativeCheck, 'pending', r.id);
  }
});

test('each region file marks every cited source opened and lists the names it supports', () => {
  for (const [id, s] of Object.entries(AFRO_ASIA_NAME_SOURCES)) {
    assert.match(s.url, /^https:\/\//, id);
    assert.match(s.opened, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(records.some((r) => r.sourceIds.includes(id)), `${id}: supports nothing`);
    const row = DOCS[s.pack].split('\n').find((l) => l.startsWith(`| \`${id}\` |`));
    assert.ok(row?.includes(s.url) && row.includes(`opened ${s.opened}`), `${id}: row`);
    // Only the names column: a name can also appear inside the id or the URL.
    // A note in brackets says how the page itself writes the name.
    const listed = row.split('|').at(-2).replace(/ \([^)]*\)/g, '').trim().split(', ');
    assert.deepEqual(listed, records.filter((r) => r.sourceIds.includes(id)).map((r) => r.localName), id);
  }
});

test('romanized names are in Latin letters', () => {
  for (const r of records) assert.match(r.romanized, /^[\p{Script=Latin}\p{M} '’-]+$/u, r.id);
});

test('each region file publishes the same meaning, language and sources as the record', () => {
  for (const r of records) {
    const sources = r.sourceIds.map((id) => id.split(':')[1]).join(', ');
    const row = `| ${r.localName} | ${r.language} | ${r.kind} | ${r.meaning ?? ''} | ${sources} | ${r.nativeCheck} |`;
    assert.ok(DOCS[r.regionId].split('\n').includes(row), `${r.id}: ${row}`);
  }
});

test('each region publishes an unverified list, and no name on it has a record', () => {
  for (const id of REGION_IDS) assert.match(DOCS[id], /## Unverified list\n[\s\S]*\|---\|---\|\n\| /, id);
  const names = records.flatMap((r) => [r.localName, r.romanized, ...r.alsoKnownAs.map((a) => a.name)]).map((n) => n.toLowerCase());
  for (const wanted of ['siyez', 'firuze', 'maha', 'qurm', 'kaskazi', 'kusi', 'pemba', '欧鲁']) assert.ok(!names.includes(wanted), wanted);
});

test('the local name leads, no Hebrew script, and records cannot be changed (#392, #393)', () => {
  assert.doesNotMatch(JSON.stringify(AFRO_ASIA_NAMES), /[\u0590-\u05FF]/);
  for (const r of records) {
    assert.ok(Object.isFrozen(r) && Object.isFrozen(r.alsoKnownAs) && Object.isFrozen(r.sourceIds), r.id);
    for (const other of r.alsoKnownAs) {
      assert.ok(filled(other.name) && filled(other.language) && filled(other.note), r.id);
      assert.notEqual(other.name.toLowerCase(), r.localName.toLowerCase(), r.id);
    }
  }
});
