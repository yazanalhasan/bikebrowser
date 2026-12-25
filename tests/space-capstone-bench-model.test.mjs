/**
 * CAP-B1 (#378): the capstone bench's steps, its words, and what it must not do
 * (save, speak, or show a figure as fact).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  CHASSIS, KNOB_CHOICES, createBench, reduceBench, slotsFor, simKnobs, guessVerdict, benchScore,
} from '../src/renderer/game/systems/capstone/benchModel.js';
import { checkKnobs } from '../src/renderer/game/systems/capstone/designLifeSim.js';
import { CONDITION_IDS, listTargetWorlds } from '../src/renderer/game/data/targetWorlds.js';
import { listGeneModules } from '../src/renderer/game/data/geneModules.js';
import { TEXT, REAL, MODULE_REAL, CONDITION_WORDS } from '../src/renderer/game/data/capstoneBenchText.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const go = (state, ...actions) => actions.reduce(reduceBench, state);
const built = (worldId, ...modules) => go(
  createBench(),
  { type: 'world', value: worldId },
  { type: 'guess', value: 'thin_air' },
  ...modules.map((value) => ({ type: 'module', value })),
);
const strings = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(strings));

test('read a world, guess, pick modules, run ten generations, see a score', () => {
  let s = built('ember_basin', 'slow_burner', 'thin_air_leaf', 'salt_shield');
  assert.equal(s.step, 'design');
  assert.equal(benchScore(s), null);
  s = reduceBench(s, { type: 'run' });
  assert.equal(s.step, 'result');
  assert.equal(s.run.endState.generation, 10);
  assert.ok(benchScore(s).total > 0);
});

test('the guess is checked against the first condition that got too hard', () => {
  const s = reduceBench(built('ember_basin', 'slow_burner', 'salt_shield'), { type: 'run' });
  const { hardest } = guessVerdict(s);
  assert.ok(CONDITION_IDS.includes(hardest));
  assert.equal(guessVerdict({ ...s, guess: hardest }).right, true);
  assert.equal(guessVerdict({ ...s, guess: CONDITION_IDS.find((c) => c !== hardest) }).right, false);
});

test('the same design gives the same run', () => {
  const run = () => reduceBench(built('saltglass', 'salt_shield'), { type: 'run' });
  assert.deepEqual(run().run.history, run().run.history);
});

test('steps cannot be skipped', () => {
  const start = createBench();
  for (const action of [{ type: 'guess', value: 'cold' }, { type: 'run' }, { type: 'module', value: 'slow_burner' }, { type: 'name', value: 'selection' }]) {
    assert.equal(reduceBench(start, action), start, action.type);
  }
  const predict = reduceBench(start, { type: 'world', value: 'tidewarm' });
  assert.equal(reduceBench(predict, { type: 'run' }), predict, 'no run before a guess');
  assert.equal(reduceBench(start, { type: 'world', value: 'nowhere' }), start);
});

test('slots cap the modules, and a smaller cell drops the extra ones', () => {
  let s = built('ember_basin');
  s = go(s, { type: 'chassis', value: 'yeast' });
  for (const m of listGeneModules()) s = reduceBench(s, { type: 'module', value: m.id });
  assert.equal(s.modules.length, slotsFor('yeast'));
  s = reduceBench(s, { type: 'chassis', value: 'bacteria' });
  assert.equal(s.modules.length, slotsFor('bacteria'));
  s = reduceBench(s, { type: 'module', value: s.modules[0] });
  assert.equal(s.modules.length, slotsFor('bacteria') - 1);
});

test('every knob choice is one the sim accepts; unknown ones are ignored', () => {
  for (const [knob, choices] of Object.entries(KNOB_CHOICES)) {
    for (const value of Object.keys(choices)) {
      checkKnobs(simKnobs({ ...createBench().knobs, [knob]: value }));
      assert.ok(TEXT.knobs[knob].options[value], `${knob}.${value}`);
    }
  }
  const s = built('ember_basin');
  assert.equal(reduceBench(s, { type: 'knob', knob: 'time', value: 'toString' }), s);
  assert.equal(reduceBench(s, { type: 'knob', knob: 'nope', value: 'short' }), s);
});

test('changing the design keeps the picks; a new world starts clean', () => {
  const done = reduceBench(built('ember_basin', 'slow_burner'), { type: 'run' });
  const again = reduceBench(done, { type: 'redesign' });
  assert.deepEqual([again.step, again.modules, again.run], ['design', ['slow_burner'], null]);
  assert.deepEqual(reduceBench(done, { type: 'newWorld' }), createBench());
});

test('a collapsed run still has a score and a hint', () => {
  const s = reduceBench(built('glass_moon'), { type: 'run' });
  assert.ok(s.run.endState.collapsed);
  assert.ok(benchScore(s).hints.length > 0);
});

test('no protection hint before there is a check to answer it', () => {
  const s = reduceBench(built('ember_basin', 'slow_burner'), { type: 'run' });
  assert.doesNotMatch(benchScore(s).hints.join(' '), /lives there/);
});

test('every id has words', () => {
  assert.deepEqual(Object.keys(CONDITION_WORDS), [...CONDITION_IDS]);
  assert.deepEqual(Object.keys(TEXT.chassis), [...CHASSIS]);
  for (const w of listTargetWorlds()) assert.ok(TEXT.life[w.nativeLife], w.id);
  for (const id of Object.values(MODULE_REAL)) assert.ok(REAL[id], id);
});

test('real lines are the allowed game text word for word, and no line states a real figure', () => {
  // docs/spaceship/FACTS.md s9, lines 13-17.
  assert.deepEqual(Object.values(REAL).sort(), [
    'Cells have helpers for heat, ways to hold water in salt, and tiny pumps.',
    'Coral and tiny algae share food.',
    'Scientists protect other worlds from Earth germs, and Earth from space stuff.',
    'Scientists watch bacteria change over many generations.',
    'Some tiny living things can fix their DNA very well.',
  ]);
  const digits = strings(TEXT).filter((s) => /\d/.test(s));
  assert.deepEqual(digits, ['10 generations', '30 generations', '60 generations'], 'only game run lengths');
  const worldAndModuleText = [...listTargetWorlds(), ...listGeneModules()].map((x) => x.kidText);
  assert.doesNotMatch(worldAndModuleText.join(' '), /\d/);
});

test('the bench saves nothing, makes no sound and shows no real anchor figure', () => {
  const files = [
    'src/renderer/game/components/DesignLifeBench.jsx',
    'src/renderer/game/systems/capstone/benchModel.js',
    'src/renderer/game/data/capstoneBenchText.js',
    'src/renderer/pages/CapstonePreviewPage.jsx',
  ];
  for (const file of files) {
    const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(code, /localStorage|sessionStorage|saveSystem|saveGame\(/, file);
    assert.doesNotMatch(code, /speechSynthesis|SpeechSynthesis|npcSpeech|speechEngine|new Audio|<audio/, file);
    assert.doesNotMatch(code, /realAnchor|realIdea/, file);
  }
});

test('the preview has a route and nothing in the app links to it', () => {
  assert.match(read('src/renderer/App.jsx'), /path="\/preview\/capstone"/);
  for (const file of ['src/renderer/pages/HomePage.jsx', 'src/renderer/components/AppLayout.jsx', 'src/renderer/game/config.js']) {
    assert.doesNotMatch(read(file), /preview\/capstone|DesignLifeBench/, file);
  }
});
