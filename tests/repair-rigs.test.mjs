/**
 * The repair rigs: the data for all eight builds, and the step rules.
 * Nothing here needs a browser, a save or a quest.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { REPAIR_BUILDS, REPAIR_BUILD_IDS } from '../src/renderer/game/data/repairRigs.js';
import {
  createRun, nextStep, attemptStep, tileOrder, isRigUnlocked,
} from '../src/renderer/game/systems/repairRigEngine.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const ALL = REPAIR_BUILD_IDS.flatMap((b) => REPAIR_BUILDS[b].rigs.map((rig) => ({ build: b, rig })));
const rigOf = (build, id) => REPAIR_BUILDS[build].rigs.find((r) => r.id === id);

/** Play steps in the given order; return the last answer. */
function play(rig, ids) {
  let run = createRun(rig);
  let last = null;
  for (const id of ids) {
    last = attemptStep(rig, run, id);
    run = last.run;
  }
  return { run, last };
}

/** Is step `a` before step `b` in the rig's right order? */
const before = (rig, a, b) => {
  const ids = rig.steps.map((s) => s.id);
  return ids.indexOf(a) !== -1 && ids.indexOf(a) < ids.indexOf(b);
};

test('eight builds, three rigs each, named as the spec names them', () => {
  assert.deepEqual(REPAIR_BUILD_IDS,
    ['bicycle', 'ebike', 'motorcycle', 'car', 'dhow', 'motorboat', 'airplane', 'spaceship']);
  for (const b of REPAIR_BUILD_IDS) assert.equal(REPAIR_BUILDS[b].rigs.length, 3, b);
  // Lead note 5.
  assert.deepEqual(REPAIR_BUILDS.bicycle.rigs.map((r) => r.id), ['flat_tire', 'brakes', 'true_wheel']);
});

test('every rig is complete: tools, steps, failures, concept, unlock, card', () => {
  for (const { build, rig } of ALL) {
    const where = `${build}.${rig.id}`;
    assert.ok(rig.title && rig.concept && rig.placeholder, where);
    assert.ok(rig.tools.length >= 1, `${where} tools`);
    assert.ok(rig.steps.length >= 5 && rig.steps.length <= 10, `${where} has ${rig.steps.length} steps`);
    const ids = rig.steps.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${where} step ids are unique`);
    for (const s of rig.steps) {
      assert.ok(s.label && s.hint && s.tool, `${where}.${s.id}`);
      assert.ok(s.tool === 'hands' || rig.tools.includes(s.tool), `${where}.${s.id} tool is listed`);
      assert.ok(['tap', 'drag', 'hold'].includes(s.action), `${where}.${s.id} action`);
    }
    assert.ok(rig.failures.length >= 1, `${where} failures`);
    for (const f of rig.failures) {
      assert.ok(before(rig, f.needs, f.attempt), `${where}: ${f.needs} must come before ${f.attempt}`);
      assert.ok(f.message, where);
    }
    assert.ok(rig.unlock?.kind, `${where} unlock`);
    assert.ok(rig.card.animal && rig.card.title && rig.card.text, `${where} card`);
  }
});

test('every rig finishes when its steps are done in order', () => {
  for (const { build, rig } of ALL) {
    const { run, last } = play(rig, rig.steps.map((s) => s.id));
    assert.equal(run.complete, true, `${build}.${rig.id}`);
    assert.equal(last.completed, true);
    assert.equal(run.mistakes, 0);
    assert.equal(nextStep(rig, run), null);
  }
});

test('a wrong step keeps the work done, counts a mistake and gives a hint', () => {
  for (const { build, rig } of ALL) {
    const first = attemptStep(rig, createRun(rig), rig.steps[0].id);
    const wrong = attemptStep(rig, first.run, rig.steps[rig.steps.length - 1].id);
    assert.equal(wrong.ok, false, `${build}.${rig.id}`);
    assert.ok(wrong.hint.length > 10);
    assert.deepEqual(wrong.run.done, [rig.steps[0].id]);
    assert.equal(wrong.run.mistakes, 1);
    assert.equal(wrong.run.complete, false);
  }
});

test('repeating a done step, or an unknown one, is not a mistake', () => {
  const rig = rigOf('bicycle', 'flat_tire');
  const { run } = play(rig, ['remove_wheel']);
  const again = attemptStep(rig, run, 'remove_wheel');
  assert.equal(again.run.mistakes, 0);
  assert.match(again.hint, /already/);
  assert.equal(attemptStep(rig, run, 'nope').run, run);
});

test('a plain wrong step points at the step that should come next', () => {
  const rig = rigOf('bicycle', 'flat_tire');
  const { last } = play(rig, ['find_hole']);
  assert.equal(last.hint, `Not yet. ${rig.steps[0].hint}`);
});

test('the lead notes: brake bleed order, and letting go early is explained', () => {
  const rig = rigOf('motorcycle', 'bleed_brakes');
  assert.ok(before(rig, 'hold_lever', 'open_bleeder'));
  assert.ok(before(rig, 'open_bleeder', 'close_bleeder'));
  assert.ok(before(rig, 'close_bleeder', 'release_lever'));
  const { last } = play(rig, ['prepare', 'fill', 'fit_tube', 'hold_lever', 'open_bleeder', 'release_lever']);
  assert.match(last.hint, /air back in/);
});

test('the lead notes: the safety steps are real steps', () => {
  assert.equal(rigOf('car', 'brake_pads').steps.at(-1).id, 'pump');
  const coolant = rigOf('car', 'coolant').steps[0];
  assert.match(coolant.label, /until the engine is cool/i);
  const battery = rigOf('ebike', 'battery_swap');
  assert.deepEqual(battery.steps.slice(0, 2).map((s) => s.id), ['switch_off', 'disconnect']);
  assert.ok(battery.steps.some((s) => /plus to plus, minus to minus/i.test(s.label)));
  for (const [b, id] of [['motorboat', 'fuel_service'], ['motorboat', 'outboard']]) {
    assert.match(rigOf(b, id).steps[0].label, /Engine off.*no flame/i, id);
  }
  assert.match(rigOf('airplane', 'tire_brake').steps[0].label, /Chock the other wheels/);
  // Where a grown-up is needed the rig says so.
  for (const [b, id] of [['ebike', 'battery_swap'], ['car', 'coolant'], ['car', 'brake_pads'],
    ['motorboat', 'fuel_service'], ['airplane', 'tire_brake']]) {
    assert.match(rigOf(b, id).grownUp, /grown-up/i, `${b}.${id}`);
  }
});

test('the lead notes: the spaceship line and tile are made-up game parts', () => {
  for (const id of ['heat_tile', 'propellant_line']) {
    assert.match(rigOf('spaceship', id).concept, /made-up game parts, not real handling instructions/);
  }
});

test('the tiles are mixed up, the same way every time', () => {
  for (const { build, rig } of ALL) {
    const order = tileOrder(rig).map((s) => s.id);
    assert.notDeepEqual(order, rig.steps.map((s) => s.id), `${build}.${rig.id}`);
    assert.deepEqual([...order].sort(), rig.steps.map((s) => s.id).sort());
    assert.deepEqual(tileOrder(rig).map((s) => s.id), order);
  }
});

test('rigs unlock one after another: the build, its first quest, its region', () => {
  const [one, two, three] = REPAIR_BUILDS.bicycle.rigs;
  const ctx = { alwaysOwned: true, isRegionComplete: () => false };
  assert.ok(QUESTS[two.unlock.questId], 'the bicycle quest exists');
  assert.deepEqual([one, two, three].map((r) => isRigUnlocked(r, {}, ctx)), [true, false, false]);
  const fixed = { completedQuests: ['flat_tire_repair'] };
  assert.deepEqual([one, two, three].map((r) => isRigUnlocked(r, fixed, ctx)), [true, true, false]);
  assert.equal(isRigUnlocked(three, fixed, { ...ctx, isRegionComplete: (r) => r === 'home' }), true);
  // A build the child does not have stays shut.
  for (const rig of REPAIR_BUILDS.car.rigs) assert.equal(isRigUnlocked(rig, {}, {}), false);
});
