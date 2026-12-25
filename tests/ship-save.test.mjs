import test from 'node:test';
import assert from 'node:assert/strict';

import {
  emptyShipBuild, migrateShipFields, questProgress, recordName, recordPrediction, recordTest, shipInputs,
} from '../src/renderer/game/systems/shipProgress.js';
import { DEFAULT_INPUTS } from '../src/renderer/game/systems/shipModel.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { loadGame, saveGame } = await import('../src/renderer/game/systems/saveSystem.js');
const KEY = 'bikebrowser_game_save';

test('a new save has the ship fields, empty', () => {
  store.clear();
  const s = loadGame();
  assert.deepEqual(s.shipBuild, emptyShipBuild());
  assert.equal(s.jamilla_microbiome, null);
  assert.equal(s.spaceship_thrust, null);
});

test('saves of any version gain the fields and keep everything else', () => {
  // 9 is the car branch's version; it may land first.
  for (const version of [1, 4, 7, 8, 9]) {
    store.clear();
    store.set(KEY, JSON.stringify({
      version, player: { x: 12, y: 34, scene: 'ZuzuGarageScene' }, inventory: ['wrench'],
      completedQuests: ['flat_tire_repair'], saveId: 'keep-me',
    }));
    const s = loadGame();
    assert.deepEqual(s.shipBuild, emptyShipBuild(), `v${version}`);
    assert.equal(s.jamilla_microbiome, null);
    assert.equal(s.spaceship_thrust, null);
    assert.equal(s.saveId, 'keep-me');
    assert.deepEqual(s.completedQuests, ['flat_tire_repair']);
    assert.equal(s.player.x, 12);
  }
});

test('other vehicles\' fields and the capstone slice are not rewritten', () => {
  store.clear();
  const others = {
    spaceship_thrust: { source: 'airplane', complete: true, lessons: {} },
    spaceship_power: { volts: 800, heatKw: 1, predictedQuarter: true },
    capstone: { unlockedModules: ['slow_burner'] },
  };
  store.set(KEY, JSON.stringify({ version: 8, ...others }));
  const s = loadGame();
  for (const [key, value] of Object.entries(others)) assert.deepEqual(s[key], value, key);
});

test('the migration is safe to run twice and repairs a broken field', () => {
  const once = migrateShipFields({ a: 1, shipBuild: 'junk', jamilla_microbiome: 3 });
  assert.deepEqual(once, { a: 1, shipBuild: emptyShipBuild(), jamilla_microbiome: null, spaceship_thrust: null });
  assert.deepEqual(migrateShipFields(once), once);
});

test('what was earned elsewhere becomes inputs; nothing earned is the default', () => {
  assert.deepEqual(shipInputs({}), { ...DEFAULT_INPUTS });
  assert.deepEqual(shipInputs({ spaceship_thrust: { complete: false } }), { ...DEFAULT_INPUTS });
  assert.deepEqual(shipInputs({
    spaceship_power: { volts: 650 },
    spaceship_thrust: { complete: true },
    jamilla_microbiome: { stages: { andes: true, anatolia: true, zagros: false } },
  }), { carVolts: 650, planeThrust: 1.1, jamillaStages: 2 });
});

test('quest 1: guess, test three outcomes, name it, and it survives a save', () => {
  store.clear();
  let s = loadGame();
  assert.equal(recordTest(s, 'propellant', 5).ok, false, 'no test before a guess');
  s = recordPrediction(s, 'propellant', 'both_up').state;
  assert.equal(recordPrediction(s, 'propellant', 'start_down_end_up').ok, false, 'first guess stands');
  s = recordTest(s, 'propellant', 2).state;
  s = recordTest(s, 'propellant', 5).state;
  assert.equal(recordName(s, 'propellant', 'tradeoff').ok, false, 'the limit not seen yet');
  s = recordTest(s, 'propellant', 10).state;
  assert.equal(questProgress(s, 'propellant').step, 'name');
  assert.equal(recordName(s, 'propellant', 'only_slower').ok, false);
  s = recordName(s, 'propellant', 'tradeoff').state;
  saveGame(s);
  const back = questProgress(loadGame(), 'propellant');
  assert.equal(back.step, 'done');
  assert.equal(back.predictedRight, false);
});
