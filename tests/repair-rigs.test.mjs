/**
 * The repair rigs: the data for all eight builds, and the step rules.
 * Nothing here needs a browser, a save or a quest.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { REPAIR_BUILDS, REPAIR_BUILD_IDS, GAME_NOTE, REAL_NOTE } from '../src/renderer/game/data/repairRigs.js';
import {
  createRun, nextStep, attemptStep, tileOrder, isRigUnlocked,
} from '../src/renderer/game/systems/repairRigEngine.js';
import QUESTS from '../src/renderer/game/data/quests.js';

/** The builds whose demo scene is in the game. */
const DEMO_BUILDS = ['bicycle', 'ebike', 'car', 'motorcycle', 'dhow', 'motorboat', 'airplane', 'spaceship'];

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

test('every rig is complete: tools, steps, concept, unlock, card', () => {
  for (const { build, rig } of ALL) {
    const where = `${build}.${rig.id}`;
    assert.ok(rig.title && rig.concept && rig.placeholder, where);
    assert.ok(rig.tools.length >= 1, `${where} tools`);
    assert.ok(rig.steps.length >= 5 && rig.steps.length <= 12, `${where} has ${rig.steps.length} steps`);
    const ids = rig.steps.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${where} step ids are unique`);
    for (const s of rig.steps) {
      assert.ok(s.label && s.hint && s.tool, `${where}.${s.id}`);
      assert.ok(s.tool === 'hands' || rig.tools.includes(s.tool), `${where}.${s.id} tool is listed`);
      assert.ok(['tap', 'drag', 'hold'].includes(s.action), `${where}.${s.id} action`);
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

test('a step tried early shows the hint of the first missing step', () => {
  const rig = rigOf('bicycle', 'flat_tire');
  assert.equal(play(rig, ['find_hole']).last.hint, rig.steps[0].hint);
  assert.equal(play(rig, ['remove_wheel', 'inflate']).last.hint, rig.steps[1].hint);
});

/** docs/demo-rigs/TEXT.md, one entry per rig, in the document's order. */
function textDoc() {
  const md = fs.readFileSync(new URL('../docs/demo-rigs/TEXT.md', import.meta.url), 'utf8').replace(/\r/g, '');
  return md.split(/^### /m).slice(1).map((sec) => ({
    name: sec.match(/\(`([a-z]+\.[a-z]+)`\)/)[1],
    title: sec.match(/^\d+\. (.+?) \(`/)[1],
    goal: sec.match(/^\*\*Goal:\*\* (.+)$/m)[1],
    steps: [...sec.matchAll(/^\| \d+ \| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], m[2]]),
    concept: sec.match(/^\*\*Concept:\*\* (.+)$/m)[1],
    cardTitle: sec.match(/^> \*\*Jamilla's notebook: (.+?)\*\*$/m)[1],
    cardText: `${sec.match(/^> \*\*Jamilla's notebook:.*\n>\n> (.+)$/m)[1]} Same idea: ${sec.match(/^> \*Same idea:\* (.+)$/m)[1]}`,
    cardNumber: sec.match(/^\*\*Card number:\*\* (\d+) \(game number\)$/m)?.[1],
    makeBelieve: sec.includes('**Show:** Make-believe parts'),
  }));
}

test('every word a child reads is the fact-checked text in TEXT.md', () => {
  const doc = textDoc();
  assert.equal(doc.length, ALL.length);
  ALL.forEach(({ rig }, i) => {
    const want = doc[i];
    assert.deepEqual({
      title: rig.title,
      goal: rig.goal,
      steps: rig.steps.map((s) => [s.label, s.hint]),
      concept: rig.concept,
      cardTitle: rig.card.title,
      cardText: rig.card.text,
      note: rig.note,
      cardNumber: rig.cardNumber?.toString(),
    }, {
      title: want.title,
      goal: want.goal,
      steps: want.steps,
      concept: want.concept,
      cardTitle: want.cardTitle,
      cardText: want.cardText,
      cardNumber: want.cardNumber,
      note: want.makeBelieve ? GAME_NOTE : REAL_NOTE,
    }, want.name);
  });
});

test('a step that names the card\'s number has one to show', () => {
  for (const { build, rig } of ALL) {
    const asks = rig.steps.some((s) => /card's number/.test(s.label));
    if (!DEMO_BUILDS.includes(build)) continue;
    assert.equal(Number.isInteger(rig.cardNumber), asks, `${build}.${rig.id}`);
  }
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
  assert.match(rigOf('car', 'coolant').steps[0].label, /until the engine is cool/i);
  const battery = rigOf('ebike', 'battery_swap');
  assert.deepEqual(battery.steps.slice(0, 2).map((s) => s.id), ['switch_off', 'unplug']);
  assert.ok(battery.steps.some((s) => /plus to plus, minus to minus/i.test(s.label)));
  for (const [b, id] of [['motorboat', 'fuel_service'], ['motorboat', 'outboard']]) {
    assert.match(rigOf(b, id).steps[0].label, /Engine off.*no flames/i, id);
  }
  assert.match(rigOf('airplane', 'tire_brake').steps[0].label, /chocks, around the other wheels/);
});

test('the lead notes: the spaceship rigs are marked make-believe', () => {
  for (const rig of REPAIR_BUILDS.spaceship.rigs) assert.equal(rig.note, GAME_NOTE, rig.id);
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

test('every demo scene is registered, has a way in and a way back', () => {
  const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const G = 'src/renderer/game';
  const garage = JSON.parse(read('public/layouts/zuzu-garage.layout.json')).objects;
  const stands = [];
  for (const build of DEMO_BUILDS) {
    const key = `${build[0].toUpperCase()}${build.slice(1)}DemoScene`;
    assert.match(read(`${G}/scenes/${key}.js`), new RegExp(`super\\('${key}', '${build}'`), key);
    for (const file of ['config', 'systems/sceneRegistry', 'ui/zoneLabel', 'systems/sceneAmbience',
      'systems/backNavigation', 'scenes/ZuzuGarageScene']) {
      assert.ok(read(`${G}/${file}.js`).includes(key), `${key} is missing from ${file}.js`);
    }
    const spot = garage[build === 'bicycle' ? 'interact_practice' : `interact_${build}_stand`];
    assert.ok(spot, `${build} has no stand in the garage`);
    // Far enough from every other stand that a child opens the one they face.
    for (const other of stands) assert.ok(Math.hypot(spot.x - other.x, spot.y - other.y) >= 110, build);
    stands.push(spot);
  }
});
