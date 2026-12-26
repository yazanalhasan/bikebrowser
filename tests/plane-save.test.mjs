import test from 'node:test';
import assert from 'node:assert/strict';

import { PLANE_QUEST_IDS } from '../src/renderer/game/systems/planeFlight.js';
import {
  emptyPlaneState, migratePlaneFields, planeComplete, questsDone, recordPlaneQuest,
} from '../src/renderer/game/systems/planeProgress.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { loadGame, saveGame } = await import('../src/renderer/game/systems/saveSystem.js');
const KEY = 'bikebrowser_game_save';

test('a new save has the airplane fields, empty', () => {
  store.clear();
  const s = loadGame();
  assert.deepEqual(s.plane, emptyPlaneState());
  assert.equal(s.spaceship_thrust, null);
});

test('older saves gain the fields and keep everything else', () => {
  for (const version of [1, 4, 7, 8]) {
    store.clear();
    store.set(KEY, JSON.stringify({
      version, player: { x: 12, y: 34, scene: 'ZuzuGarageScene' }, inventory: ['wrench'],
      completedQuests: ['flat_tire_repair'], zuzubucks: 9, saveId: 'keep-me',
    }));
    const s = loadGame();
    assert.deepEqual(s.plane, emptyPlaneState(), `v${version}`);
    assert.equal(s.spaceship_thrust, null);
    assert.equal(s.saveId, 'keep-me');
    assert.deepEqual(s.completedQuests, ['flat_tire_repair']);
    assert.equal(s.player.x, 12);
  }
});

test('the migration does not depend on the version number', () => {
  // Another vehicle's branch may move the version on before this one lands.
  store.clear();
  store.set(KEY, JSON.stringify({ version: 9, player: { x: 1, y: 2, scene: 'ZuzuGarageScene' } }));
  assert.equal(loadGame().spaceship_thrust, null);
  assert.deepEqual(loadGame().plane, emptyPlaneState());
});

test('the migration is safe to run twice and repairs a broken field', () => {
  const once = migratePlaneFields({ a: 1, plane: 'junk', spaceship_thrust: 3 });
  assert.deepEqual(once, { a: 1, plane: emptyPlaneState(), spaceship_thrust: null });
  assert.deepEqual(migratePlaneFields(once), once);
});

test('progress and the thrust record survive a save and load', () => {
  store.clear();
  const s = recordPlaneQuest(loadGame(), 'runway', { predictedRight: true });
  saveGame(s);
  const back = loadGame();
  assert.deepEqual(back.plane.quests.runway, { done: true, predictedRight: true });
  assert.deepEqual(back.spaceship_thrust, {
    source: 'airplane', complete: false, lessons: { runway: { done: true, predictedRight: true } },
  });
});

test('the plane is complete only when all six quests are done', () => {
  let s = migratePlaneFields({});
  PLANE_QUEST_IDS.forEach((id, i) => {
    assert.equal(planeComplete(s), false, `after ${i} quests`);
    s = recordPlaneQuest(s, id);
  });
  assert.equal(planeComplete(s), true);
  assert.equal(s.spaceship_thrust.complete, true);
  assert.equal(questsDone(s).length, 6);
});

test('a replay keeps the first prediction; an unknown quest is refused', () => {
  const first = recordPlaneQuest({}, 'stall', { predictedRight: false });
  assert.equal(recordPlaneQuest(first, 'stall', { predictedRight: true }).plane.quests.stall.predictedRight, false);
  assert.throws(() => recordPlaneQuest({}, 'warp'), RangeError);
});
