import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONDITION_IDS, TARGET_WORLDS, getTargetWorld, listTargetWorlds,
} from '../src/renderer/game/data/targetWorlds.js';

const FIELDS = ['id', 'name', 'invented', 'difficulty', 'realAnchor', 'conditions', 'swing', 'hazards',
  'nativeLife', 'protectionClass', 'avoidZones', 'dayNightMinutes', 'kidText'];
const ALLOWED_SOURCES = [
  'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
  'https://science.nasa.gov/mission/europa-clipper/',
];

test('there are four worlds with unique ids and every s9.1 field', () => {
  assert.deepEqual(TARGET_WORLDS.map((w) => w.id), ['ember_basin', 'saltglass', 'tidewarm', 'glass_moon']);
  assert.equal(new Set(TARGET_WORLDS.map((w) => w.id)).size, TARGET_WORLDS.length);
  for (const w of TARGET_WORLDS) {
    for (const f of FIELDS) assert.ok(f in w, `${w.id} lacks ${f}`);
    assert.equal(w.invented, true);
    assert.ok([1, 2, 3].includes(w.difficulty));
    assert.ok(['none-known', 'unknown'].includes(w.nativeLife));
    assert.ok(['open-with-checks', 'sealed-only'].includes(w.protectionClass));
    assert.match(w.kidText, /^Imagine /);
  }
});

test('every world has all eight conditions, each 0-100', () => {
  assert.equal(CONDITION_IDS.length, 8);
  for (const w of TARGET_WORLDS) {
    assert.deepEqual(Object.keys(w.conditions).sort(), [...CONDITION_IDS].sort(), w.id);
    for (const v of Object.values(w.conditions)) assert.ok(Number.isFinite(v) && v >= 0 && v <= 100);
  }
});

test('a world where native life is unknown is sealed-only', () => {
  for (const w of TARGET_WORLDS) {
    if (w.nativeLife === 'unknown') assert.equal(w.protectionClass, 'sealed-only', w.id);
  }
});

test('real anchor facts carry an allowed, opened source', () => {
  const facts = TARGET_WORLDS.flatMap((w) => w.realAnchor?.facts ?? []);
  assert.ok(facts.length >= 5);
  for (const f of facts) {
    assert.ok(f.key && f.unit && f.value !== undefined);
    assert.equal(f.opened, true);
    assert.ok(ALLOWED_SOURCES.includes(f.source), f.source);
  }
});

test('lookups are null-safe and the data cannot be changed', () => {
  assert.equal(getTargetWorld('saltglass').name, 'Saltglass');
  assert.equal(getTargetWorld('nowhere'), null);
  assert.equal(getTargetWorld(undefined), null);
  const list = listTargetWorlds();
  list.pop();
  assert.equal(listTargetWorlds().length, 4);
  assert.throws(() => { TARGET_WORLDS[0].conditions.cold = 0; }, TypeError);
});
