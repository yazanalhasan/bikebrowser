/** Airplane quests 2-6: rules, words and the shared layout. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { PLANE_QUEST_IDS } from '../src/renderer/game/systems/planeFlight.js';
import { PLANE_SCENE_KEYS, completesPlane } from '../src/renderer/game/systems/planeQuest.js';
import { recordPlaneQuest } from '../src/renderer/game/systems/planeProgress.js';
import * as text from '../src/renderer/game/data/planeText.js';
import stall from '../src/renderer/game/systems/planeStallQuest.js';
import balance from '../src/renderer/game/systems/planeBalanceQuest.js';
import drag from '../src/renderer/game/systems/planeDragQuest.js';
import engine from '../src/renderer/game/systems/planeEngineQuest.js';
import controls from '../src/renderer/game/systems/planeControlsQuest.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const QUESTS = [[stall, text.PLANE_STALL_TEXT], [balance, text.PLANE_BALANCE_TEXT], [drag, text.PLANE_DRAG_TEXT], [engine, text.PLANE_ENGINE_TEXT], [controls, text.PLANE_CONTROLS_TEXT]];

/** Intro read and a prediction made. */
const ready = (quest, choice = quest.rightChoice) => quest.predict(quest.seeIntro({}), choice);
const run = (quest, state, controls) => {
  let s = state;
  for (const [name, value] of Object.entries(controls)) s = quest.set(s, name, value).state;
  return quest.test(s);
};

test('each quest goes intro, predict, test; no test before predicting', () => {
  for (const [quest] of QUESTS) {
    assert.ok(PLANE_QUEST_IDS.includes(quest.id));
    assert.equal(quest.phase({}), 'intro');
    assert.equal(quest.phase(quest.seeIntro({})), 'predict');
    assert.equal(quest.test(quest.seeIntro({})).result, null);
    const s = ready(quest, quest.choices[0]);
    assert.equal(quest.phase(s), 'test');
    assert.equal(quest.get(quest.predict(s, quest.choices[1])).prediction, quest.choices[0], 'locked');
    assert.equal(quest.finish(s), s, 'cannot finish without the evidence');
  }
});

test('stall: climb, stall, then lower the nose to recover', () => {
  let s = ready(stall);
  s = run(stall, s, { angle: 1 }).state;
  s = run(stall, s, { angle: 3 }).state;
  const stalled = run(stall, s, { angle: 6 });
  assert.equal(stalled.result.outcome, 'stall');
  s = stalled.state;
  assert.equal(stall.canName(s), false, 'not until the nose comes down');
  assert.equal(stall.set(s, 'angle', 5).line, null, 'still too high');
  const down = stall.set(s, 'angle', 2);
  assert.equal(down.line, 'recovered');
  s = stall.finish(down.state);
  assert.equal(stall.phase(s), 'done');
  assert.equal(s.plane.quests.stall.predictedRight, true);
  assert.equal(s.spaceship_thrust.complete, false);
});

test('every outcome, choice and checklist item has its words', () => {
  for (const [quest, words] of QUESTS) {
    assert.deepEqual(Object.keys(words.choices).sort(), [...quest.choices].sort());
    assert.deepEqual(Object.keys(words.feedback).sort(), [...quest.choices].sort());
    assert.deepEqual(Object.keys(words.checklist).sort(), [...quest.evidence].sort());
    for (const id of quest.plan?.choices || []) {
      assert.ok(words.plan.choices[id] && words.lines[`plan_${id}`], id);
    }
    for (const [name, c] of Object.entries(quest.controls)) {
      if (c.values) c.values.forEach((v) => assert.ok(words.toggle[v], `${name} ${v}`));
      else assert.equal(words.slider.marks.length, c.max - c.min + 1);
    }
  }
});

test('words: short sentences, no formulas or figures, no speech', () => {
  const strings = [];
  const walk = (v) => {
    if (typeof v === 'string') strings.push(v);
    else if (v) Object.values(v).forEach(walk);
  };
  walk(text.PLANE_COMMON_TEXT);
  QUESTS.forEach(([, words]) => walk(words));
  for (const s of strings) {
    assert.doesNotMatch(s, /[%=]|\d/, s);
    for (const sentence of s.split(/[.!?]+/)) {
      assert.ok(sentence.trim().split(/\s+/).length <= 18, `too long: ${sentence}`);
    }
  }
  for (const file of ['scenes/PlaneQuestScene.js', 'data/planeText.js']) {
    assert.doesNotMatch(read(`src/renderer/game/${file}`), /speechSynthesis|SpeechSynthesisUtterance|npcSpeech/);
  }
});

test('the shared layout has every key the scene reads, in all three shapes', () => {
  const layout = JSON.parse(read('public/layouts/plane-quest.layout.json'));
  const scene = read('src/renderer/game/scenes/PlaneQuestScene.js');
  const used = [...scene.matchAll(/\bL\.(\w+)|this\.layout\.(\w+)/g)].map((m) => m[1] || m[2]);
  assert.ok(used.length > 8);
  for (const key of used) assert.ok(key in layout.objects, `missing ${key}`);
  for (const block of [layout.portrait, layout.landscapeCompact]) {
    assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
  }
});

test('each built quest scene is in the game and on the preview, and the scene keeps off localStorage', () => {
  const page = read('src/renderer/pages/PlanePreviewPage.jsx');
  const config = read('src/renderer/game/config.js');
  for (const [quest] of QUESTS) {
    const key = PLANE_SCENE_KEYS[quest.id];
    assert.match(page, new RegExp(`${quest.id}: ${key}`));
    assert.match(config, new RegExp(key));
    assert.doesNotMatch(read(`src/renderer/game/scenes/${key}.js`), /localStorage/);
  }
});

test('balance: only a middle load flies straight, and all three places are needed', () => {
  let s = ready(balance);
  assert.equal(run(balance, s, { position: 0 }).result.line, 'front');
  s = run(balance, s, { position: 0 }).state;
  s = run(balance, s, { position: 3 }).state;
  assert.equal(balance.canName(s), false);
  const back = run(balance, s, { position: 6 });
  assert.equal(back.result.outcome, 'pitch_up');
  s = balance.finish(back.state);
  assert.equal(s.plane.quests.balance.predictedRight, true);
});

test('drag: only a shape that carries all six in time does the job', () => {
  let s = ready(drag);
  s = run(drag, s, { shape: 0 }).state;
  s = run(drag, s, { shape: 4 }).state;
  assert.equal(drag.canName(s), false);
  const fits = run(drag, s, { shape: 1 });
  assert.equal(fits.result.line, 'fits');
  s = drag.finish(fits.state);
  assert.equal(s.plane.quests.drag.predictedRight, true);
});

test('engine: thin air is too weak at full throttle until the cargo is lighter', () => {
  let s = ready(engine);
  s = run(engine, s, { place: 'low', throttle: 4 }).state;
  s = run(engine, s, { place: 'high', throttle: 1 }).state;
  assert.equal(engine.plan.ready(engine.get(s)), false);
  const full = run(engine, s, { place: 'high', throttle: 4 });
  assert.equal(full.result.outcome, 'too_weak');
  s = full.state;
  for (const wrong of ['push', 'wait']) assert.equal(engine.choosePlan(s, wrong).state, s, 'costs nothing');
  assert.equal(engine.canName(s), false);
  s = engine.choosePlan(s, 'lighter').state;
  assert.equal(engine.test(s).result.line, 'cleared');
  s = engine.finish(s);
  assert.equal(s.plane.quests.engine.predictedRight, true);
});

test('turning: a large move is fine at speed and stalls only when slow', () => {
  let s = ready(controls);
  for (const deflection of [1, 2, 4]) s = run(controls, s, { airspeed: 'cruise', deflection }).state;
  assert.equal(controls.canName(s), false);
  assert.equal(run(controls, s, { airspeed: 'slow', deflection: 2 }).result.line, 'slowTurn');
  const stalled = run(controls, s, { airspeed: 'slow', deflection: 4 });
  assert.equal(stalled.result.outcome, 'stall');
  s = controls.finish(stalled.state);
  assert.equal(s.plane.quests.controls.predictedRight, true);
});

test('the sixth quest completes the plane for the spaceship', () => {
  let s = {};
  for (const id of PLANE_QUEST_IDS.filter((q) => q !== 'controls')) s = recordPlaneQuest(s, id);
  assert.equal(completesPlane(s, 'controls'), true);
  assert.equal(completesPlane(s, 'runway'), false, 'a replay does not complete it');
  s = recordPlaneQuest(s, 'controls');
  assert.equal(s.spaceship_thrust.complete, true);
});

test('a finished quest is left on a setting that works, whatever was tried last', () => {
  const tried = {
    stall: [{ angle: 1 }, { angle: 3 }, { angle: 6 }, { angle: 2 }, { angle: 6 }],
    balance: [{ position: 0 }, { position: 3 }, { position: 6 }],
    drag: [{ shape: 0 }, { shape: 1 }, { shape: 4 }],
    engine: [{ place: 'low', throttle: 4 }, { place: 'high', throttle: 1 }, { place: 'high', throttle: 4 }],
    controls: [{ airspeed: 'cruise', deflection: 1 }, { deflection: 2 }, { deflection: 4 }, { airspeed: 'slow' }],
  };
  for (const [quest] of QUESTS) {
    let s = ready(quest);
    for (const step of tried[quest.id]) s = run(quest, s, step).state;
    if (quest.plan) s = quest.choosePlan(s, quest.plan.rightChoice).state;
    s = quest.finish(s);
    assert.equal(quest.phase(s), 'done', quest.id);
    assert.equal(quest.failed(quest.run(quest.get(s))), false, quest.id);
  }
  assert.equal(controls.failed(controls.run({ airspeed: 'slow', deflection: 4 })), true);
});

test('the Gyalthang line says what Gyalthang is the name of', () => {
  for (const words of [text.PLANE_STALL_TEXT, text.PLANE_ENGINE_TEXT, text.PLANE_CONTROLS_TEXT]) {
    assert.match(words.intro[0][1], /Gyalthang is the Tibetan name for this place\./);
  }
});
