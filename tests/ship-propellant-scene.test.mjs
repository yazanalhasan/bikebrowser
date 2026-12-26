/**
 * Source checks for the spaceship fuel bench (SHIP-3): the layout rule, the
 * one text file, preview-only wiring, and the words the child reads.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { QUEST_RULES } from '../src/renderer/game/systems/shipProgress.js';
import { SHIP_PROPELLANT_TEXT as T } from '../src/renderer/game/data/shipText.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const scene = read('src/renderer/game/scenes/ShipPropellantScene.js');
const layout = JSON.parse(read('public/layouts/ship-propellant.layout.json'));

const strings = (value) => (typeof value === 'string' ? [value]
  : typeof value === 'function' ? [value(3, 5)]
    : Object.values(value).flatMap(strings));

test('every layout entry the scene uses exists, on all three screen shapes', () => {
  const used = [...scene.matchAll(/\bL\.([a-z_]+)|this\.layout\.([a-z_]+)/g)].map((m) => m[1] || m[2]);
  used.push('meter_start', 'meter_speed');
  for (const name of new Set(used)) assert.ok(layout.objects[name], name);
  for (const block of [layout.portrait, layout.landscapeCompact]) {
    assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
  }
});

test('the scene holds no words of its own and uses no browser speech', () => {
  const code = scene.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /['"`][A-Z][a-z]+ [a-z]+[^'"`\n]*['"`]/);
  assert.doesNotMatch(scene, /speechSynthesis|SpeechSynthesis|npcSpeech/);
});

test('every choice and outcome in the model has words', () => {
  const rules = QUEST_RULES.propellant;
  assert.deepEqual(Object.keys(T.predictions).sort(), [...rules.predictions].sort());
  assert.deepEqual(Object.keys(T.names).sort(), [...rules.names].sort());
  for (const status of ['short', 'just_right', 'slow_start', 'too_heavy']) assert.ok(T.outcome[status], status);
  for (const status of rules.mustSee) assert.ok(T.checklist[status], status);
});

test('no formulas, units or real spaceflight figures; short sentences', () => {
  const all = strings({ ...T, fuel: '', lastLaunch: '' });
  assert.doesNotMatch(all.join('\n'), /[=×÷]|\bln\b|\d|km|mph|Isp|delta|months|Tsiolkovsky/i);
  for (const sentence of all.flatMap((s) => s.split(/[.!?]/))) {
    assert.ok(sentence.trim().split(/\s+/).length <= 14, sentence);
  }
});

test('preview only: not registered in the game, and it never saves', () => {
  assert.doesNotMatch(read('src/renderer/game/config.js'), /ShipPropellant|shipPreview/);
  assert.doesNotMatch(scene, /saveSystem|saveGame\(|localStorage/);
});

test("last launch's numbers are on a line of their own", () => {
  assert.match(scene, /this\._say\(words\.join\('\\n'\)/);
});
