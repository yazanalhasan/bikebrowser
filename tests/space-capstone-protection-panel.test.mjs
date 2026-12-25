/**
 * CAP-B2 (#379): the clean-room check panel's choices and rules.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  CHECK_FIELDS, createBench, reduceBench, protectionOptions, roomCheck, benchScore,
} from '../src/renderer/game/systems/capstone/benchModel.js';
import { releaseAllowed } from '../src/renderer/game/systems/capstone/capstoneScore.js';
import { listTargetWorlds, getTargetWorld } from '../src/renderer/game/data/targetWorlds.js';
import { TEXT } from '../src/renderer/game/data/capstoneBenchText.js';

const go = (state, ...actions) => actions.reduce(reduceBench, state);
const atPanel = (worldId) => go(
  createBench(),
  { type: 'world', value: worldId },
  { type: 'guess', value: 'cold' },
  { type: 'module', value: 'slow_burner' },
  { type: 'run' },
  { type: 'protect' },
);
const answer = (field, value) => ({ type: 'answer', field, value });
const goodAnswers = (world) => [
  answer('nativeLifeAnswer', world.nativeLife),
  answer('release', 'sealed'),
  answer('containment', 'physical_seal'),
  answer('containment', 'dependency'),
  answer('landingZone', 'dry_flat'),
  answer('shutdownPlan', 'sealed_return'),
  answer('returnHandling', 'sealed_quarantine'),
  answer('releasePlan', 'stay_sealed'),
];
const failed = (state) => roomCheck(state).items.filter((i) => !i.ok).map((i) => i.id);

test('the panel lists the seven checks, each with a question and words for every choice', () => {
  for (const world of listTargetWorlds()) {
    const state = atPanel(world.id);
    assert.deepEqual(roomCheck(state).items.map((i) => i.id), Object.keys(CHECK_FIELDS), world.id);
    for (const release of ['sealed', 'release']) {
      for (const [field, values] of Object.entries(protectionOptions(world, { release }))) {
        for (const v of values) assert.ok(TEXT.answers[field][v], `${world.id} ${field}.${v}`);
      }
    }
  }
  for (const id of Object.keys(CHECK_FIELDS)) assert.ok(TEXT.questions[id], id);
});

test('a sealed-only world never offers a release and cannot be talked into one', () => {
  const sealed = listTargetWorlds().filter((w) => !releaseAllowed(w));
  assert.ok(sealed.length > 0);
  for (const world of sealed) {
    assert.deepEqual(protectionOptions(world).release, ['sealed']);
    const state = atPanel(world.id);
    assert.equal(reduceBench(state, answer('release', 'release')), state);
  }
  assert.deepEqual(protectionOptions(getTargetWorld('ember_basin')).release, ['sealed', 'release']);
});

test('every world has a passing set of answers, and passing scores full care', () => {
  for (const world of listTargetWorlds()) {
    const state = go(atPanel(world.id), ...goodAnswers(world), { type: 'check' });
    assert.deepEqual(failed(state), [], world.id);
    assert.equal(benchScore(state, state.protection).parts.stewardship, 20, world.id);
  }
});

test('a release can pass on an open world only with test first, then ask', () => {
  const world = getTargetWorld('ember_basin');
  let s = go(atPanel(world.id), ...goodAnswers(world), answer('release', 'release'));
  assert.equal(s.protection.releasePlan, null, 'the sealed plan does not carry over');
  s = reduceBench(s, answer('releasePlan', 'release_now'));
  assert.deepEqual(failed(s), ['ask_before_release']);
  assert.deepEqual(failed(reduceBench(s, answer('releasePlan', 'test_then_ask'))), []);
});

test('each wrong answer fails its own check with a reason, and the fix clears it', () => {
  const world = getTargetWorld('ember_basin');
  const good = go(atPanel(world.id), ...goodAnswers(world));
  const wrong = [
    ['know_target', [answer('nativeLifeAnswer', 'unknown')], [answer('nativeLifeAnswer', 'none-known')]],
    ['two_layers', [answer('containment', 'physical_seal')], [answer('containment', 'physical_seal')]],
    ['landing_zone', [answer('landingZone', 'wet_patch_a')], [answer('landingZone', 'rocky_rim')]],
    ['reversible', [answer('shutdownPlan', 'none')], [answer('shutdownPlan', 'dependency_removal')]],
    ['back_contamination', [answer('returnHandling', 'open_it')], [answer('returnHandling', 'nothing_returns')]],
  ];
  for (const [id, breakIt, fix] of wrong) {
    const broken = go(good, ...breakIt);
    assert.deepEqual(failed(broken), [id]);
    assert.ok(roomCheck(broken).items.find((i) => i.id === id).hint, id);
    assert.deepEqual(failed(go(broken, ...fix)), [], id);
  }
});

test('changing an answer asks for a new check; a new world forgets the answers', () => {
  const checked = go(atPanel('saltglass'), { type: 'check' });
  assert.equal(checked.checked, true);
  assert.equal(reduceBench(checked, answer('release', 'sealed')).checked, false);
  const back = reduceBench(go(checked, answer('release', 'sealed'), { type: 'back' }), { type: 'newWorld' });
  assert.deepEqual(back.protection, createBench().protection);
});

test('unknown answers are ignored, and answers only land on the panel', () => {
  const s = atPanel('tidewarm');
  assert.equal(reduceBench(s, answer('toString', 'x')), s);
  assert.equal(reduceBench(s, answer('landingZone', 'wet_patch_a')), s, 'not a zone on this world');
  const result = reduceBench(s, { type: 'back' });
  assert.equal(reduceBench(result, answer('release', 'sealed')), result);
});

test('the panel saves nothing, makes no sound and prints no figure', () => {
  for (const file of ['ProtectionPanel.jsx', 'benchUi.jsx', 'RealLine.jsx']) {
    const code = readFileSync(new URL(`../src/renderer/game/components/${file}`, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(code, /localStorage|sessionStorage|saveSystem|saveGame\(/, file);
    assert.doesNotMatch(code, /speechSynthesis|npcSpeech|speechEngine|new Audio|<audio/, file);
  }
});
