import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  getRunwayQuest, runwayPhase, predictRunway, setRunwayPlace, setRunwayLength,
  testRunway, canName, finishRunway,
} from '../src/renderer/game/systems/planeRunwayQuest.js';
import { planeComplete } from '../src/renderer/game/systems/planeProgress.js';
import { PLANE_RUNWAY_TEXT } from '../src/renderer/game/data/planeText.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function run(state, place, length) {
  return testRunway(setRunwayLength(setRunwayPlace(state, place), length));
}

test('nothing can be tested before predicting, and a prediction is locked', () => {
  assert.equal(runwayPhase({}), 'predict');
  assert.equal(testRunway({}).result, null);
  const s = predictRunway({}, 'shorter');
  assert.equal(runwayPhase(s), 'test');
  assert.equal(getRunwayQuest(predictRunway(s, 'longer')).prediction, 'shorter');
});

test('the name step needs all three things seen', () => {
  let s = predictRunway({}, 'longer');
  s = run(s, 'high', 5).state;                 // the right answer first try
  assert.equal(canName(s), false);
  assert.equal(finishRunway(s), s, 'cannot finish early');
  s = run(s, 'low', 3).state;
  assert.equal(canName(s), false);
  s = run(s, 'high', 3).state;
  assert.equal(canName(s), true);
  s = finishRunway(s);
  assert.equal(runwayPhase(s), 'done');
  assert.equal(s.plane.quests.runway.predictedRight, true);
  assert.equal(planeComplete(s), false, 'one quest of six is not a plane');
  assert.equal(s.spaceship_thrust.complete, false);
});

test('the longest runway does not count as the good answer', () => {
  const { state, result } = run(predictRunway({}, 'longer'), 'high', 8);
  assert.equal(result.outcome, 'too_costly');
  assert.equal(getRunwayQuest(state).seen.highGood, false);
});

test('text: short sentences, no formulas or figures, no speech', () => {
  const strings = [];
  const walk = (v) => {
    if (typeof v === 'string') strings.push(v);
    else if (typeof v === 'function') strings.push(v('N', 'N', 'N'));
    else if (v) Object.values(v).forEach(walk);
  };
  walk(PLANE_RUNWAY_TEXT);
  for (const s of strings) {
    assert.doesNotMatch(s, /[%=]|\d/, s);
    for (const sentence of s.split(/[.!?]+/)) {
      assert.ok(sentence.trim().split(/\s+/).length <= 18, `too long: ${sentence}`);
    }
  }
  for (const file of ['scenes/PlaneRunwayScene.js', 'data/planeText.js', 'systems/planeRunwayQuest.js']) {
    assert.doesNotMatch(read(`src/renderer/game/${file}`), /speechSynthesis|SpeechSynthesisUtterance|npcSpeech/);
  }
});

test('every layout key the scene reads exists, and the other shapes only move known keys', () => {
  const layout = JSON.parse(read('public/layouts/plane-runway.layout.json'));
  const scene = read('src/renderer/game/scenes/PlaneRunwayScene.js');
  const used = [...scene.matchAll(/\bL\.(\w+)|this\.layout\.(\w+)/g)].map((m) => m[1] || m[2]);
  assert.ok(used.length > 8);
  for (const key of used) assert.ok(key in layout.objects, `missing ${key}`);
  for (const block of [layout.portrait, layout.landscapeCompact]) {
    assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
  }
});

test('the preview route is off in a shipped build', () => {
  const app = read('src/renderer/App.jsx');
  assert.match(app, /import\.meta\.env\.DEV \|\| import\.meta\.env\.VITE_PLANE_PREVIEW === 'true'/);
  assert.doesNotMatch(read('src/renderer/game/config.js'), /PlaneRunway/);
});

test('a finished runway quest is left on the runway that works', () => {
  let s = predictRunway({}, 'longer');
  s = run(s, 'low', 3).state;
  s = run(s, 'high', 5).state;
  s = run(s, 'high', 1).state;                 // the last thing tried ran off
  const q = getRunwayQuest(finishRunway(s));
  assert.equal(testRunway(finishRunway(s)).result.outcome, 'good');
  assert.deepEqual([q.place, q.length], ['high', 5]);
});
