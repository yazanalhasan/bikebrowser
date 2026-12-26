import test from 'node:test';
import assert from 'node:assert/strict';

import { hullResult, sailResult, cargoResult, navigateResult, BOAT_QUEST_IDS } from '../src/renderer/game/systems/boatModel.js';
import {
  questProgress, recordPrediction, recordTest, recordName, isBoatComplete, migrateBoatFields,
} from '../src/renderer/game/systems/boatProgress.js';

function finish(state, id, prediction, settings, name) {
  let next = recordPrediction(state, id, prediction).state;
  for (const setting of settings) next = recordTest(next, id, setting).state;
  return recordName(next, id, name).state;
}

test('each boat lesson has a middle that works and ends that do not', () => {
  assert.equal(hullResult(1).outcome, 'tips');
  assert.equal(hullResult(5).outcome, 'steady');
  assert.equal(hullResult(9).outcome, 'slow');
  assert.equal(sailResult(1).outcome, 'slow');
  assert.equal(sailResult(5).outcome, 'good_pull');
  assert.equal(sailResult(9).outcome, 'gust_tip');
  assert.equal(cargoResult(1).outcome, 'light');
  assert.equal(cargoResult(5).outcome, 'useful');
  assert.equal(cargoResult(9).outcome, 'too_low');
  assert.equal(navigateResult(1).outcome, 'downstream');
  assert.equal(navigateResult(6).outcome, 'lands');
  assert.equal(navigateResult(10).outcome, 'upstream');
});

test('a boat quest needs a guess, the needed runs, then the right name', () => {
  let state = {};
  assert.equal(questProgress(state, 'hull').step, 'predict');
  assert.equal(recordTest(state, 'hull', 5).ok, false);
  state = recordPrediction(state, 'hull', 'wider_steadier').state;
  assert.equal(questProgress(state, 'hull').step, 'test');
  state = recordTest(state, 'hull', 1).state;
  state = recordTest(state, 'hull', 5).state;
  assert.equal(questProgress(state, 'hull').step, 'test');
  state = recordTest(state, 'hull', 9).state;
  assert.equal(questProgress(state, 'hull').step, 'name');
  assert.equal(recordName(state, 'hull', 'always_faster').ok, false);
  state = recordName(state, 'hull', 'steady_slower').state;
  assert.equal(questProgress(state, 'hull').done, true);
});

test('the boat is complete only when all four lessons are named', () => {
  let state = {};
  state = finish(state, 'hull', 'wider_steadier', [1, 5, 9], 'steady_slower');
  state = finish(state, 'sail', 'bigger_until_gust', [1, 5, 9], 'tradeoff');
  state = finish(state, 'cargo', 'enough_then_low', [1, 5, 9], 'load_tradeoff');
  assert.equal(isBoatComplete(state), false);
  state = finish(state, 'navigate', 'aim_upstream', [1, 6, 10], 'lead_the_current');
  assert.equal(isBoatComplete(state), true);
  assert.equal(BOAT_QUEST_IDS.length, 4);
  assert.deepEqual(migrateBoatFields({}).boatBuild.quests, {});
});
