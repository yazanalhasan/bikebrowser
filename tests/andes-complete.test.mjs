/**
 * Board #263: what three finished jobs open, and what they do not.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { COUNTING_ROUNDS, ANDES_DONE_LINE } from '../src/renderer/game/data/andes.js';
import { openStation, applyAction } from '../src/renderer/game/systems/altiplanoFlow.js';
import { nextRegionMarker, syncAndesQuests } from '../src/renderer/game/systems/andesQuests.js';
import {
  getRegionRecord, completeRegionQuest, completeRegion, isRegionUnlocked,
} from '../src/renderer/game/systems/regionSystem.js';
import { WORLD_LOCATIONS } from '../src/renderer/game/data/worldMapData.js';
import { riddenState } from './helpers/andesState.mjs';

const act = (state, action) => applyAction(state, action).state;

/** All three jobs through the same actions the buttons send. */
function allThree() {
  let s = riddenState();
  for (const [index, choice] of [[0, 1], [1, 0], [2, 2]]) s = act(s, { t: 'andes_answer', index, choice });
  for (const value of COUNTING_ROUNDS) s = act(s, { t: 'andes_number', value });
  for (const [strands, lay] of [[4, 'side'], [8, 'side'], [8, 'twisted']]) s = act(s, { t: 'andes_pull', strands, lay });
  return act(s, { t: 'andes_tie', strands: 8, lay: 'twisted' });
}

test('two jobs open nothing new', () => {
  let s = riddenState();
  for (const value of COUNTING_ROUNDS) s = act(s, { t: 'andes_number', value });
  assert.equal(nextRegionMarker(s), null);
  assert.match(openStation(s, 'machu_picchu').text, /1 of 3/);
});

test('three engineering jobs: Anatolia is visible and locked, Machu Picchu waits for Jamilla', () => {
  const s = JSON.parse(JSON.stringify(allThree()));
  assert.equal(getRegionRecord(s, 'andes').quests.length, 3);
  assert.equal(nextRegionMarker(s).name, 'Anatolia');
  assert.equal(isRegionUnlocked(s, 'turkish'), false);
  assert.equal(openStation(s, 'machu_picchu').choices, null);
  assert.equal(s.journal.includes(ANDES_DONE_LINE), false);
  assert.match(nextRegionMarker(s).hint, /Jamilla/);
  assert.equal(syncAndesQuests(s), s);
});

test('engineering alone never completes the region; a husbandry job would', () => {
  const s = allThree();
  assert.equal(getRegionRecord(s, 'andes').completed, false);
  const both = completeRegion(completeRegionQuest(s, 'andes', 'herd', 'husbandry'), 'andes');
  assert.equal(getRegionRecord(both, 'andes').completed, true);
});

test('no scene exists for the next region', () => {
  assert.ok(!Object.values(WORLD_LOCATIONS).some((l) => /anatolia|turkish/i.test(l.id + l.entryScene)));
});
