/**
 * Board #259: the altitude and battery questions on top of the cold-pack ride.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ALTITUDE_QUESTIONS } from '../src/renderer/game/data/andes.js';
import { openStation, applyAction } from '../src/renderer/game/systems/altiplanoFlow.js';
import { isAndesQuestDone } from '../src/renderer/game/systems/andesQuests.js';
import { getRegionRecord } from '../src/renderer/game/systems/regionSystem.js';
import { riddenState, readyState } from './helpers/andesState.mjs';

const answerAll = (state) => ALTITUDE_QUESTIONS.reduce(
  (s, q, index) => applyAction(s, { t: 'andes_answer', index, choice: q.answer }).state, state);

test('offered by the guide and, once planning is open, by the route board', () => {
  for (const d of [openStation(readyState(), 'altitude_guide'), openStation(readyState(), 'routeboard')]) {
    assert.ok(d.choices.some((c) => c.action.t === 'andes_quiz'), d.speaker);
  }
});

test('a wrong or skipped answer records nothing and costs nothing', () => {
  const s = readyState();
  assert.equal(applyAction(s, { t: 'andes_answer', index: 0, choice: 0 }).state, s);
  assert.equal(applyAction(s, { t: 'andes_answer', index: 2, choice: 2 }).state, s);
});

test('questions alone do not finish the job: the ride must be proven', () => {
  const s = answerAll(readyState());
  assert.equal(isAndesQuestDone(s, 'andes_altitude'), false);
  assert.deepEqual(getRegionRecord(s, 'andes').quests, []);
});

test('questions plus the proven ride record the job once, and it survives a save', () => {
  const s = answerAll(riddenState());
  assert.deepEqual(getRegionRecord(s, 'andes').quests, [{ id: 'andes_altitude', arm: 'engineering' }]);
  const reloaded = JSON.parse(JSON.stringify(s));
  assert.equal(isAndesQuestDone(reloaded, 'andes_altitude'), true);
  assert.equal(reloaded.journal.filter((l) => l.startsWith('Andes:')).length, 1);
});
