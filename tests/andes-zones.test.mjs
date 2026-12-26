/**
 * Board #257: the three landmark zones in the Altiplano scene.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { getRegion } from '../src/renderer/game/data/regions.js';
import { openStation, applyAction, actionForChoice } from '../src/renderer/game/systems/altiplanoFlow.js';
import { getRegionRecord } from '../src/renderer/game/systems/regionSystem.js';

const LAYOUT = JSON.parse(readFileSync(new URL('../public/layouts/altiplano.layout.json', import.meta.url), 'utf8')).objects;
const QUESTS_DONE = ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'food_chain_tracker', 'medicine_balance'];
const open = () => ({ completedQuests: QUESTS_DONE, act1: { complete: true, systemsUpgrade: 'regional_travel', stampedAt: '2026-12-24T00:00:00.000Z' }, ebike: { proven: true }, journal: [], reputation: 80, materialLog: [{ id: 'steel' }], observations: ['bridge_built'] });
const quests = (n) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, arm: 'engineering' }));
const press = (state, id) => applyAction(state, actionForChoice(openStation(state, id), 0));

test('the layout has one zone per landmark, inside the world, west of the pond rope', () => {
  assert.deepEqual(Object.keys(LAYOUT.zones).sort(), getRegion('andes').landmarks.map((l) => l.id).sort());
  for (const [id, z] of Object.entries(LAYOUT.zones)) {
    assert.ok(z.x > 0 && z.x < LAYOUT.pond_rope.x - LAYOUT.pond_rope.w, id);
    assert.ok(z.y > 800 && z.y < 1080, id);
  }
  // The rope still reaches the south wall, or the ponds could be walked round.
  assert.ok(LAYOUT.pond_rope.y + LAYOUT.pond_rope.h / 2 >= LAYOUT.boundary_bottom_right.y - LAYOUT.boundary_bottom_right.h / 2);
});

test('zone text comes from the region data, each fact with a source', () => {
  for (const mark of getRegion('andes').landmarks) {
    assert.match(mark.source, /^https:\/\//);
    if (mark.role === 'final_challenge') continue;
    assert.ok(openStation(open(), mark.id).text.startsWith(mark.about));
  }
});

test('a visit is recorded once and survives a save round trip', () => {
  const once = press(open(), 'lake_titicaca').state;
  assert.deepEqual(getRegionRecord(once, 'andes').landmarks, ['lake_titicaca']);
  assert.equal(once.journal.length, 1);
  assert.equal(openStation(once, 'lake_titicaca').choices, null);
  assert.deepEqual(getRegionRecord(JSON.parse(JSON.stringify(once)), 'andes').landmarks, ['lake_titicaca']);
});

test('Machu Picchu is closed until three jobs with both arms are done', () => {
  const shut = openStation(open(), 'machu_picchu');
  assert.match(shut.text, /0 of 3/);
  assert.equal(shut.choices, null);
  assert.equal(applyAction(open(), { t: 'andes_visit', landmark: 'machu_picchu' }).state.regionProgress, undefined);
  // Three engineering jobs are not enough: one has to be Jamilla's (#304).
  const half = { ...open(), regionProgress: { regions: { andes: { quests: quests(3) } } } };
  assert.match(openStation(half, 'machu_picchu').text, /herd job is still waiting/);
  assert.equal(openStation(half, 'machu_picchu').choices, null);
  const both = [...quests(2), { id: 'husbandry_andes_llama', arm: 'husbandry' }];
  const ready = { ...open(), regionProgress: { regions: { andes: { quests: both } } } };
  assert.deepEqual(getRegionRecord(press(ready, 'machu_picchu').state, 'andes').landmarks, ['machu_picchu']);
});

test('nothing is recorded while the e-bike is not proven (the region gate holds)', () => {
  const locked = { ...open(), ebike: { proven: false } };
  assert.equal(press(locked, 'qhapaq_nan').state, locked);
});
