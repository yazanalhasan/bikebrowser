/**
 * The car build rules (board #474): no setting wins by being maxed, the car
 * needs all five quests, Zagros also needs husbandry, and saves carry over.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const car = await import('../src/renderer/game/systems/carModel.js');
const { CAR_QUEST_TEXT, COOLING_TEXT, CAMEL_TEXT } = await import('../src/renderer/game/data/carText.js');
const { canCompleteRegion, completeRegion, completeRegionQuest, unlockRegion, getRegionRecord } = await import('../src/renderer/game/systems/regionSystem.js');
const { loadGame, saveGame, migrateV8toV9 } = await import('../src/renderer/game/systems/saveSystem.js');

const range = Array.from({ length: 101 }, (_, i) => i);
const okValues = (read, values = range) => values.filter((v) => read(v).ok);

/** A setting that works for each quest. */
const GOOD = { cooling: 58, braking: 40, suspension: 45, stiffness: { crumple: 40, cabin: 70 }, voltage: 600 };

const finish = (state, id, setting = GOOD[id]) => {
  const predicted = car.predictCar(state, id, car.PREDICTION_ANSWERS[id]);
  return car.nameCar(car.testCar(predicted, id, setting), id, 'right');
};
const finishAll = (state) => car.CAR_QUESTS.reduce((s, id) => finish(s, id), state);

test('every single slider has a window inside the range: neither end wins', () => {
  const sliders = {
    cooling: car.readCooling, braking: car.readBrakes, suspension: car.readSuspension,
    shape: car.readAero, camel: car.readCamel,
  };
  for (const [name, read] of Object.entries(sliders)) {
    const ok = okValues(read);
    assert.ok(ok.length >= 8, `${name} window is too narrow to find: ${ok.length}`);
    assert.equal(read(0).ok, false, `${name} at 0`);
    assert.equal(read(100).ok, false, `${name} at 100`);
    assert.equal(ok.at(-1) - ok[0] + 1, ok.length, `${name} window is one piece`);
  }
});

test('cooling: too weak boils, too strong runs cold', () => {
  assert.equal(car.readCooling(10).status, 'too_hot');
  assert.equal(car.readCooling(95).status, 'too_cold');
  for (const s of okValues(car.readCooling)) {
    const { tempC } = car.readCooling(s);
    assert.ok(tempC >= car.ENGINE_WINDOW_C.min && tempC <= car.ENGINE_WINDOW_C.max);
  }
});

test('brakes: either end can lock first, and the best stop is in between', () => {
  assert.equal(car.readBrakes(0).status, 'front_locks');
  assert.equal(car.readBrakes(100).status, 'rear_locks');
  assert.ok(car.readBrakes(40).stopM < car.readBrakes(0).stopM);
  assert.ok(car.readBrakes(40).stopM < car.readBrakes(100).stopM);
});

test('suspension: harder costs comfort, and too hard costs grip as well', () => {
  assert.ok(car.readSuspension(60).comfort < car.readSuspension(30).comfort);
  assert.ok(car.readSuspension(100).grip < car.readSuspension(70).grip);
});

test('body needs two different settings; the same value at either end fails', () => {
  assert.equal(car.readBody({ crumple: 40, cabin: 70 }).ok, true);
  assert.equal(car.readBody({ crumple: 100, cabin: 100 }).status, 'crumple_too_hard');
  assert.equal(car.readBody({ crumple: 0, cabin: 0 }).status, 'crumple_too_soft');
  assert.equal(car.readBody({ crumple: 40, cabin: 20 }).status, 'cabin_too_soft');
  assert.equal(car.readBody({ crumple: 40, cabin: 100 }).status, 'too_heavy');
  assert.equal(car.readBody({ crumple: 100, cabin: 75 }).intrusionCm, 0, 'a stiff front does not bend a strong cabin');
  for (const x of range) assert.equal(car.readBody({ crumple: x, cabin: x }).ok, false, `same setting ${x} for both zones`);
});

test('voltage: a quarter of the heat at double the volts, and 800 V costs too much', () => {
  assert.equal(car.readVoltage(400).heatKw, 4);
  assert.equal(car.readVoltage(800).heatKw, 1);
  assert.ok(car.readVoltage(800).price > car.readVoltage(400).price);
  assert.equal(car.readVoltage(400).status, 'too_much_heat');
  assert.equal(car.readVoltage(800).status, 'too_costly');
  assert.deepEqual(okValues(car.readVoltage, [400, 450, 500, 550, 600, 650, 700, 750, 800]), [600, 650]);
});

test('the ideal frame cannot be built here; the buildable one costs weight', () => {
  assert.equal(car.readBuild('ideal').status, 'cannot_build');
  assert.deepEqual(car.readBuild('ideal').missing, ['giant_oven']);
  assert.equal(car.readBuild('buildable').ok, true);
  assert.ok(car.readBuild('buildable').kg > car.readBuild('ideal').kg);
  assert.equal(car.readBuild('toString').status, 'not_chosen');
  const state = {};
  assert.equal(car.chooseFrame(state, 'ideal'), state);
  assert.equal(car.chooseFrame(state, 'buildable').carBuild.frame, 'buildable');
});

test('a quest goes predict, test, name, and cannot skip a step', () => {
  const start = Object.freeze({});
  assert.equal(car.testCar(start, 'cooling', 58), start);
  const guessed = car.predictCar(start, 'cooling', 'true');
  assert.equal(car.predictCar(guessed, 'cooling', 'false'), guessed, 'the first guess is kept');
  assert.equal(car.testCar(guessed, 'cooling', 5), guessed, 'a failed test saves nothing');
  assert.equal(car.nameCar(guessed, 'cooling', 'right'), guessed);
  const tested = car.testCar(guessed, 'cooling', 58);
  assert.equal(car.nameCar(tested, 'cooling', 'wrong'), tested);
  const done = car.nameCar(tested, 'cooling', 'right');
  assert.equal(car.isCarQuestDone(done, 'cooling'), true, 'a wrong guess costs nothing');
  assert.equal('spaceship_power' in done, false);
});

test('the car is complete only with all five quests', () => {
  for (const missing of car.CAR_QUESTS) {
    const state = car.CAR_QUESTS.filter((id) => id !== missing).reduce((s, id) => finish(s, id), {});
    assert.equal(car.isCarComplete(state), false, `without ${missing}`);
  }
  assert.equal(car.isCarComplete(finishAll({})), true);
});

test('Zagros needs the five car quests and a husbandry quest', () => {
  const open = unlockRegion({}, 'persian');
  const husbandry = completeRegionQuest(open, 'persian', 'camel_walk', 'husbandry');
  assert.equal(canCompleteRegion(husbandry, 'persian'), false, 'husbandry alone');
  assert.equal(canCompleteRegion(finishAll(open), 'persian'), false, 'car alone');
  const both = finishAll(husbandry);
  assert.equal(canCompleteRegion(both, 'zagros_iranian'), true);
  assert.equal(getRegionRecord(completeRegion(both, 'persian'), 'persian').completed, true);
});

test('the voltage lesson fills spaceship_power', () => {
  const state = finish({}, 'voltage');
  assert.deepEqual(state.spaceship_power, { volts: 600, heatKw: 1.8, predictedQuarter: true });
});

test('a v8 save gains the car fields and keeps everything else', () => {
  const v8 = { version: 8, saveId: 'save-x', zuzubucks: 40, inventory: ['wrench'], completedQuests: ['flat_tire_repair'] };
  store.set('bikebrowser_game_save', JSON.stringify(v8));
  const loaded = loadGame();
  assert.equal(loaded.version, 9);
  assert.deepEqual(loaded.carBuild, car.emptyCarBuild());
  assert.equal(loaded.spaceship_power, null);
  assert.equal(loaded.zuzubucks, 40);
  assert.deepEqual(loaded.inventory, ['wrench']);
  assert.deepEqual(loaded.completedQuests, ['flat_tire_repair']);
  const kept = migrateV8toV9({ version: 8, carBuild: { quests: { cooling: { named: true } } }, spaceship_power: { volts: 600 } });
  assert.equal(kept.carBuild.quests.cooling.named, true);
  assert.deepEqual(kept.spaceship_power, { volts: 600 });
});

test('car progress survives save and load; a very old save loads too', () => {
  store.clear();
  saveGame(finishAll(loadGame()));
  const back = loadGame();
  assert.equal(car.isCarComplete(back), true);
  assert.equal(back.spaceship_power.volts, 600);
  store.set('bikebrowser_game_save', JSON.stringify({ version: 1, player: { scene: 'GarageScene' } }));
  assert.deepEqual(loadGame().carBuild, car.emptyCarBuild());
});

test('every quest has text whose answers match the rules', () => {
  for (const [id, text] of Object.entries(CAR_QUEST_TEXT)) {
    assert.ok(car.CAR_QUESTS.includes(id), id);
    assert.ok(text.predict.options.some((o) => o.id === car.PREDICTION_ANSWERS[id]), id);
    for (const o of text.predict.options) assert.ok(text.predict.feedback[o.id]?.text, `${id} ${o.id}`);
    assert.equal(text.name.options.filter((o) => o.id === 'right').length, 1, id);
  }
  for (const s of range) {
    assert.ok(COOLING_TEXT.status[car.readCooling(s).status]);
    assert.ok(CAMEL_TEXT.status[car.readCamel(s).status]);
  }
});
