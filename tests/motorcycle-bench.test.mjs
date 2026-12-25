/**
 * Motorcycle bench rules (MOTO-2). Pins the lead-note corrections and the
 * completion gate: the bike is complete only when all five systems have been
 * predicted, tested across their range, and named.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MOTORCYCLE_SYSTEMS, SETTING_MAX,
  steeringResult, clutchResult, balancerResult, swingarmResult, countersteerResult,
  recordPrediction, recordTest, recordName, systemProgress,
  completedSystems, isMotorcycleComplete, getMotorcycleState,
} from '../src/renderer/game/systems/motorcycleBench.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
const { loadGame, saveGame } = await import('../src/renderer/game/systems/saveSystem.js');

const ALL = Array.from({ length: SETTING_MAX + 1 }, (_, i) => i);
const INPUTS = {
  steering: [1, 9],
  clutch: [0, 4, 10],
  balancer: [1, 5, 9],
  swingarm: [1, 5, 9],
  countersteer: [{ push: 'left', speed: 'road' }, { push: 'right', speed: 'road' }],
};

function finish(state, id) {
  const system = MOTORCYCLE_SYSTEMS.find((s) => s.id === id);
  let s = recordPrediction(state, id, system.predictions[0]).state;
  for (const input of INPUTS[id]) s = recordTest(s, id, input).state;
  return recordName(s, id, system.answer, 1000).state;
}

test('steering: a more stable setting is always slower to turn', () => {
  for (let i = 1; i < ALL.length; i += 1) {
    assert.ok(steeringResult(ALL[i]).stability > steeringResult(ALL[i - 1]).stability);
    assert.ok(steeringResult(ALL[i]).agility < steeringResult(ALL[i - 1]).agility);
  }
});

test('clutch: not only on or off; slipping it gently moves off without stalling', () => {
  assert.equal(clutchResult(0).outcome, 'still');
  assert.equal(clutchResult(0).power, 0);
  assert.equal(clutchResult(10).outcome, 'stall');
  const gentle = [3, 4, 5, 6].map((v) => clutchResult(v));
  assert.ok(gentle.every((r) => r.outcome === 'smooth' && r.power > 0 && r.power < 100));
  assert.ok(new Set(gentle.map((r) => r.power)).size > 1, 'power comes through a little at a time');
  assert.ok(clutchResult(10).stallRisk > clutchResult(4).stallRisk);
});

test('balancer: a middle weight shakes least, and weight only goes up', () => {
  const shakes = ALL.map((v) => balancerResult(v).vibration);
  const best = shakes.indexOf(Math.min(...shakes));
  assert.ok(best > 0 && best < SETTING_MAX);
  for (let i = 1; i < ALL.length; i += 1) {
    if (i <= best) assert.ok(shakes[i] < shakes[i - 1], 'shake falls up to the best weight');
    else assert.ok(shakes[i] > shakes[i - 1], 'too heavy shakes again');
    assert.ok(balancerResult(ALL[i]).weight > balancerResult(ALL[i - 1]).weight);
  }
  assert.equal(balancerResult(best).outcome, 'middle');
});

test('balancer: both ends and the best middle have to be tried before naming', () => {
  let s = recordPrediction({}, 'balancer', 'engine_lighter').state;
  for (const v of [1, 9]) s = recordTest(s, 'balancer', v).state;
  assert.deepEqual(systemProgress(s, 'balancer').missing, ['middle']);
  assert.equal(recordName(s, 'balancer', 'calm_but_heavy').reason, 'test_first');
});

test('chain and pivot: neither extreme gives the best grip', () => {
  const grips = ALL.map((v) => swingarmResult(v).grip);
  const best = grips.indexOf(Math.max(...grips));
  assert.ok(best > 0 && best < SETTING_MAX);
  assert.ok(grips[0] < grips[best] && grips[SETTING_MAX] < grips[best]);
  assert.ok(swingarmResult(0).attitude > 0, 'low pivot squats');
  assert.ok(swingarmResult(SETTING_MAX).attitude < 0, 'high pivot lifts');
});

test('countersteering: above walking pace, push left to go left', () => {
  assert.deepEqual(countersteerResult({ push: 'left', speed: 'road' }), {
    wheelFirst: 'right', lean: 'left', turn: 'left', outcome: 'road_left',
  });
  assert.equal(countersteerResult({ push: 'right', speed: 'road' }).turn, 'right');
  // Walking pace: the bike goes where the front wheel points.
  assert.equal(countersteerResult({ push: 'left', speed: 'walking' }).turn, 'right');
  assert.equal(countersteerResult({ push: 'up', speed: 'road' }), null);
});

test('the loop is predict, then test, then name', () => {
  assert.equal(recordTest({}, 'steering', 2).reason, 'predict_first');
  assert.equal(recordName({}, 'steering', 'stable_slower').reason, 'predict_first');
  let s = recordPrediction({}, 'steering', 'turns_quicker').state;
  s = recordTest(s, 'steering', 1).state;
  assert.equal(recordPrediction(s, 'steering', 'turns_slower').reason, 'already_tested');
  assert.equal(recordName(s, 'steering', 'stable_slower').reason, 'test_first');
  s = recordTest(s, 'steering', 9).state;
  assert.equal(systemProgress(s, 'steering').step, 'name');
  assert.equal(recordName(s, 'steering', 'stable_quicker').ok, false);
  s = recordName(s, 'steering', 'stable_slower').state;
  assert.equal(systemProgress(s, 'steering').done, true);
  // A wrong first guess does not stop the child finishing.
  assert.equal(systemProgress(s, 'steering').prediction, 'turns_quicker');
});

test('one end of the slider, or walking-pace runs, are not enough', () => {
  let s = recordPrediction({}, 'swingarm', 'no_difference').state;
  for (const v of [0, 1, 2, 9]) s = recordTest(s, 'swingarm', v).state;
  assert.deepEqual(systemProgress(s, 'swingarm').missing, ['sweet']);
  let c = recordPrediction({}, 'countersteer', 'push_left').state;
  for (const push of ['left', 'right']) c = recordTest(c, 'countersteer', { push, speed: 'walking' }).state;
  assert.equal(systemProgress(c, 'countersteer').step, 'test');
});

test('the motorcycle is complete only when all five systems are done', () => {
  let s = { builds: { ebike: { kept: true } } };
  MOTORCYCLE_SYSTEMS.forEach((system, i) => {
    assert.equal(isMotorcycleComplete(s), false);
    assert.equal(s.builds.motorcycle, undefined);
    s = finish(s, system.id);
    assert.equal(completedSystems(s).length, i + 1);
  });
  assert.equal(isMotorcycleComplete(s), true);
  assert.equal(s.builds.motorcycle.completedAt, 1000);
  assert.deepEqual(s.builds.ebike, { kept: true });
});

test('a tampered save cannot claim a finished system', () => {
  const fake = {
    motorcycleBench: {
      steering: { named: 'stable_slower', done: true },
      clutch: { prediction: 'ease_out', runs: ['x', null, 4], named: 'little_at_a_time', done: true },
      balancer: { runs: [1, 9], named: 'calm_but_heavy' },
    },
  };
  assert.deepEqual(completedSystems(fake), []);
  assert.deepEqual(getMotorcycleState(fake).clutch.runs, [4]);
});

test('unknown systems, choices and inputs change nothing', () => {
  const s = {};
  assert.equal(recordPrediction(s, 'toString', 'x').state, s);
  assert.equal(recordPrediction(s, 'clutch', 'x').state, s);
  assert.equal(recordTest(s, 'clutch', 'fast').state, s);
  assert.equal(recordTest(s, 'countersteer', { push: 'left' }).reason, 'bad_input');
});

test('progress and the finished bike survive a save and reload', () => {
  store.clear();
  let s = loadGame();
  for (const system of MOTORCYCLE_SYSTEMS) s = finish(s, system.id);
  assert.equal(saveGame(s), true);
  const loaded = loadGame();
  assert.equal(isMotorcycleComplete(loaded), true);
  assert.deepEqual(loaded.builds.motorcycle, s.builds.motorcycle);
});

test('an older save with no motorcycle data loads as not started', () => {
  store.clear();
  const loaded = loadGame();
  assert.equal(isMotorcycleComplete(loaded), false);
  assert.equal(systemProgress(loaded, 'steering').step, 'predict');
});
