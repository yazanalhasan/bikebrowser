/**
 * Board #261: the cargo rack repair with wool cord.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { REPAIR } from '../src/renderer/game/data/andes.js';
import { openStation, applyAction } from '../src/renderer/game/systems/altiplanoFlow.js';
import {
  ropeStrength, ropeNeed, testRope, tieRack, ropeVariablesTested, isAndesQuestDone, withAndes,
} from '../src/renderer/game/systems/andesQuests.js';
import { getRegionRecord } from '../src/renderer/game/systems/regionSystem.js';
import { verifiedRoute } from '../src/renderer/game/systems/altiplanoQuest.js';
import { rideAltiplano } from '../src/renderer/game/systems/altiplanoRoute.js';
import { readyState, riddenState } from './helpers/andesState.mjs';

const pull = (s, strands, lay) => applyAction(s, { t: 'andes_pull', strands, lay }).state;
const tie = (s, strands, lay) => applyAction(s, { t: 'andes_tie', strands, lay }).state;

test('strands and twisting each add strength, and only the best cord passes', () => {
  assert.ok(ropeStrength(4, 'side') > ropeStrength(2, 'side'));
  assert.ok(ropeStrength(4, 'twisted') > ropeStrength(4, 'side'));
  const passing = REPAIR.strands.flatMap((n) => REPAIR.lays.filter((l) => ropeStrength(n, l.id) >= ropeNeed()).map((l) => `${n} ${l.id}`));
  assert.deepEqual(passing, ['8 twisted']);
});

test('the repair is reached from the road zone', () => {
  assert.ok(openStation(readyState(), 'qhapaq_nan').choices.some((c) => c.action.t === 'andes_rope'));
});

test('the rack cannot be tied until both variables were tested separately', () => {
  let s = pull(readyState(), 8, 'twisted');
  assert.equal(tieRack(s, 8, 'twisted').ok, false);
  s = pull(s, 4, 'side'); // two things changed at once: proves neither
  assert.deepEqual(ropeVariablesTested(s), { strands: false, lay: false });
  s = pull(s, 4, 'twisted');
  assert.deepEqual(ropeVariablesTested(s), { strands: true, lay: true });
  assert.equal(isAndesQuestDone(tie(s, 8, 'twisted'), 'andes_repair'), true);
});

test('a weak cord frays and records nothing', () => {
  let s = pull(pull(pull(readyState(), 2, 'side'), 4, 'side'), 4, 'twisted');
  const res = tieRack(s, 4, 'twisted');
  assert.deepEqual([res.ok, res.holds, res.state === s], [true, false, true]);
});

test('a saved "done" flag without the tests does not finish the job', () => {
  assert.equal(isAndesQuestDone(withAndes(readyState(), { repair: { done: true, tests: [] } }), 'andes_repair'), false);
});

test('the finished repair is recorded once, survives a save, and the load costs range', () => {
  let s = riddenState();
  for (const [n, lay] of [[4, 'side'], [8, 'side'], [8, 'twisted']]) s = pull(s, n, lay);
  s = tie(s, 8, 'twisted');
  assert.deepEqual(getRegionRecord(s, 'andes').quests.map((q) => q.id), ['andes_repair']);
  assert.equal(isAndesQuestDone(JSON.parse(JSON.stringify(s)), 'andes_repair'), true);
  const ride = verifiedRoute(s);
  assert.ok(rideAltiplano(ride.design, ride.plan, ride.hasSleeve, REPAIR.crateKg).reserve < ride.reserve);
});
