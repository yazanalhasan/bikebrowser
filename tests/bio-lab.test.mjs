/**
 * Jamilla's biology lab (card LAB-0): module data, lock rules, the stage 0
 * predict-test-name loop and its layout. Needs no quest or save state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LAB_MODULES } from '../src/renderer/game/data/labModules.js';
import {
  isLabModuleUnlocked, startBench, reading, makeGuess, setSlider, toggleSwitch, RIG_MODELS,
} from '../src/renderer/game/systems/lab/labBench.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const layout = JSON.parse(read('public/layouts/bio-lab.layout.json'));
const [life] = LAB_MODULES;

test('eight stages, each with a concept and both cards', () => {
  assert.deepEqual(LAB_MODULES.map((m) => m.stage), [0, 1, 2, 3, 4, 5, 6, 7]);
  for (const m of LAB_MODULES) {
    for (const key of ['title', 'concept', 'notebook', 'garage']) assert.ok(m[key], `${m.id}.${key}`);
    if (m.stage > 0) assert.match(m.hint, /unlock this module/, m.id);
    if (m.rig) assert.ok(RIG_MODELS[m.rig], `${m.id} rig model`);
  }
});

test('lead notes: no percentages, thin air, channels level off, salt not heat', () => {
  assert.doesNotMatch(JSON.stringify(LAB_MODULES), /%|percent|kPa/i);
  assert.match(LAB_MODULES[6].concept, /thin air/i);
  assert.doesNotMatch(LAB_MODULES[6].concept, /pressure/i);
  assert.match(LAB_MODULES[4].secondLook, /speed stops going up/);
  assert.match(LAB_MODULES[3].notebook, /Salt is the problem here, not heat/);
  assert.match(LAB_MODULES[3].notebook, /hump holds fat, not water/);
});

test('only stage 0 is open with no state; quests open the rest; 7 needs them all', () => {
  const open = (state) => LAB_MODULES.filter((m) => isLabModuleUnlocked(m, state, LAB_MODULES)).map((m) => m.stage);
  assert.deepEqual(open(undefined), [0]);
  assert.deepEqual(open({ completedQuests: ['zagros_biology'] }), [0, 3]);
  assert.deepEqual(open({ completedQuests: ['spaceship_engineering'] }), [0]);
  const all = LAB_MODULES.map((m) => m.unlock.questId).filter(Boolean);
  assert.deepEqual(open({ completedQuests: all }), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('plant health rises, peaks, then falls as water goes up', () => {
  const at = (water) => RIG_MODELS['life-needs']({ water, light: 55, nutrient: 55 });
  assert.equal(at(0), 0);
  assert.ok(at(20) > at(0) && at(55) === 100 && at(80) < 100 && at(100) === 0);
});

test('predict, test, name', () => {
  let bench = startBench(life);
  assert.equal(setSlider(life, bench, 'water', 80), bench, 'no sliding before a guess');
  bench = makeGuess(life, bench, 1);
  assert.equal(bench.step, 'test');
  assert.equal(setSlider(life, bench, 'light', 80), bench, 'only water in the test');

  const jumped = setSlider(life, bench, 'water', 100);
  assert.equal(jumped.step, 'test');
  assert.equal(jumped.missedBest, true);

  bench = setSlider(life, jumped, 'water', 55);
  assert.equal(reading(life, bench), 100);
  bench = setSlider(life, bench, 'water', 100);
  assert.equal(bench.step, 'name');
});

test('after naming, only one thing changes at a time', () => {
  let bench = makeGuess(life, startBench(life), 0);
  bench = setSlider(life, bench, 'water', 55);
  bench = setSlider(life, bench, 'water', 100);
  bench = setSlider(life, bench, 'light', 0);
  assert.deepEqual(bench.values, { water: 55, light: 0, nutrient: 55 });
});

test('stage 0 and the locked stages say what TEXT.md says', () => {
  const [zero, , , , arabia, reef, air] = LAB_MODULES;
  assert.equal(zero.predict.question, 'You give the plant way too much water. What happens?');
  assert.equal(zero.concept, 'Too little hurts. Too much hurts too. Life needs balance.');
  assert.match(zero.notebook, /^A plant needs water, light, air and plant food\./);
  assert.match(zero.garage, /^Bike tires need balance too\./);
  assert.match(arabia.concept, /^A difference in crowding drives diffusion\./);
  assert.match(arabia.garage, /^Wind is air moving too\./);
  // Review 2026-12-25: a child needs "drives" explained.
  assert.match(arabia.concept, /"Drives" means "makes it happen\."$/);
  assert.match(reef.notebook, /^Algae live inside coral/);
  assert.match(air.garage, /^A plane feels thin air too\./);
  for (const m of [zero]) {
    assert.equal(m.predict.answer, 0, m.id);
    assert.equal(m.predict.feedback.length, m.predict.choices.length, m.id);
  }
});

// Stages 1-3 share one walk: guess, move the one slider to its end, name.
function walk(module, end) {
  let bench = startBench(module);
  assert.equal(setSlider(module, bench, module.test.slider, end), bench, 'no sliding before a guess');
  bench = makeGuess(module, bench, module.predict.answer);
  for (const s of module.sliders.filter((x) => x.id !== module.test.slider)) {
    assert.equal(setSlider(module, bench, s.id, 0), bench, `${s.id} is locked in the test`);
  }
  const before = reading(module, bench);
  bench = setSlider(module, bench, module.test.slider, end);
  assert.equal(bench.step, 'name');
  assert.ok(reading(module, bench) < before, 'the indicator falls');
  assert.equal(module.predict.feedback.length, module.predict.choices.length);
  assert.match(module.predict.feedback[module.predict.answer], /^Yes!/);
  module.predict.feedback.forEach((line, i) => {
    if (i !== module.predict.answer) assert.match(line, /^(Not quite|Good guess)/);
  });
  return bench;
}

test('stage 1: half the oxygen, fewer microbes; one change at a time', () => {
  const m = LAB_MODULES[1];
  let bench = walk(m, 50);
  assert.equal(reading(m, bench), 50);
  bench = setSlider(m, bench, 'uv', 100);
  assert.deepEqual(bench.values, { temperature: 55, oxygen: 100, uv: 100 });
  assert.ok(reading(m, bench) < 100);
  bench = setSlider(m, bench, 'temperature', 0);
  assert.deepEqual(bench.values, { temperature: 0, oxygen: 100, uv: 55 });
  assert.equal(reading(m, bench), 0);
});

test('stage 2: more heat unfolds the chain; cooling lets it fold again', () => {
  const m = LAB_MODULES[2];
  let bench = walk(m, 100);
  assert.equal(reading(m, bench), 0);
  bench = setSlider(m, bench, 'temperature', 30);
  assert.equal(reading(m, bench), 100);
});

test('stage 3: more salt outside, less water in the cell', () => {
  const m = LAB_MODULES[3];
  let bench = walk(m, 100);
  assert.equal(reading(m, bench), 10);
  bench = setSlider(m, bench, 'salt', 20);
  assert.equal(reading(m, bench), 100);
});

test('stage 4: twice the difference, twice the speed; busy doors level off', () => {
  const m = LAB_MODULES[4];
  let bench = startBench(m);
  assert.equal(toggleSwitch(m, bench), bench, 'no doors before the naming line');
  bench = makeGuess(m, bench, m.predict.answer);
  assert.equal(toggleSwitch(m, bench), bench);
  const before = reading(m, bench);
  bench = setSlider(m, bench, 'difference', 100);
  assert.equal(bench.step, 'name');
  assert.equal(reading(m, bench), before * 2);
  assert.match(m.predict.feedback[m.predict.answer], /^Yes!/);

  bench = toggleSwitch(m, bench);
  const at = (d) => reading(m, setSlider(m, bench, 'difference', d));
  assert.ok(at(30) > RIG_MODELS.membrane({ difference: 30 }), 'doors are faster');
  assert.ok(at(30) > at(20), 'still speeding up');
  assert.equal(at(60), at(100), 'all doors busy');
  assert.equal(reading(m, toggleSwitch(m, bench)), 50);
});

test('stage 5: warm water bleaches, cooling brings colour back', () => {
  const m = LAB_MODULES[5];
  let bench = walk(m, 100);
  assert.equal(reading(m, bench), 5);
  bench = setSlider(m, bench, 'temperature', 45);
  assert.equal(reading(m, bench), 100);
  for (const [id, to] of [['light', 100], ['pollution', 100]]) {
    bench = setSlider(m, bench, id, to);
    assert.ok(reading(m, bench) < 70, `${id} stresses the coral`);
    assert.equal(bench.values.temperature, 45, 'one change at a time');
  }
  assert.deepEqual(bench.values, { temperature: 45, light: 55, pollution: 100 });
});

test('stage 6: thin air, smaller leaves and more red', () => {
  const m = LAB_MODULES[6];
  const red = RIG_MODELS[m.secondIndicator.model];
  const before = red(startBench(m).values);
  const bench = walk(m, 100);
  assert.equal(reading(m, bench), 45);
  assert.ok(red(bench.values) > before);
  const { id, ...shown } = m;
  assert.doesNotMatch(JSON.stringify(shown), /pressure(?! toward)/i, 'lead note 1: say thin air');
});

test('each station names its own picture slot and every shape places it', () => {
  assert.deepEqual(LAB_MODULES.map((m) => m.art), [
    'lab_life_needs', 'lab_alpine', 'lab_folding', 'lab_cell',
    'lab_membrane', 'lab_reef', 'lab_thin_air', 'lab_capstone_link',
  ]);
  for (const shape of [layout, layout.portrait, layout.landscapeCompact]) {
    assert.ok(shape.objects.bench_art);
    for (let i = 0; i < 8; i += 1) {
      const art = shape.objects[`station_art_${i}`];
      const card = shape.objects[`station_${i}`];
      assert.ok(Math.abs(art.x - card.x) + art.w / 2 <= card.w / 2, `station_art_${i} inside its card`);
      assert.ok(Math.abs(art.y - card.y) + art.h / 2 <= card.h / 2, `station_art_${i} inside its card`);
    }
  }
  const scene = read('src/renderer/game/scenes/BioLabScene.js');
  assert.match(scene, /hasArt\(this, key\)/);
  assert.match(scene, /if \(lifeNeedsPictures\(scene, o, health, values\)\) return;/);
});

test('every layout shape places everything the scene asks for', () => {
  const names = Object.keys(layout.objects);
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) assert.ok(names.includes(`station_${i}`));
  for (const shape of ['portrait', 'landscapeCompact']) {
    assert.deepEqual(Object.keys(layout[shape].objects).sort(), [...names].sort(), shape);
  }
});

test('station cards never overlap, in any shape', () => {
  for (const shape of [layout, layout.portrait, layout.landscapeCompact]) {
    const boxes = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => shape.objects[`station_${i}`]);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => assert.ok(
      Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2,
      `${JSON.stringify(a)} overlaps ${JSON.stringify(b)}`,
    )));
  }
});

test('the lab is wired to the garage and speaks nothing', () => {
  const garage = read('src/renderer/game/scenes/ZuzuGarageScene.js');
  assert.match(garage, /transitionTo\(this, 'BioLabScene', 'fromGarage'\)/);
  assert.match(garage, /import \{ transitionTo \}/);
  const scene = read('src/renderer/game/scenes/BioLabScene.js');
  assert.doesNotMatch(scene, /speechSynthesis|npcSpeech|dialogEvent'|saveGame/);
});
