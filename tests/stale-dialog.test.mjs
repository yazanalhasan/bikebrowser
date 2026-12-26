import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isStaleInformationalDialog } from '../src/renderer/game/systems/staleDialog.js';

const GARAGE = { speaker: 'Zuzu', text: 'Welcome to my garage! Head outside through the door at the bottom to explore!', choices: null, step: null };

test('the garage welcome (no choices, no step) does not follow the child into another scene', () => {
  assert.equal(isStaleInformationalDialog(GARAGE), true);
  assert.equal(isStaleInformationalDialog({ text: 'x', choices: [] }), true);
});

test('offers, quest steps and an empty box are not touched', () => {
  assert.equal(isStaleInformationalDialog({ text: 'x', choices: ['Yes'] }), false);
  assert.equal(isStaleInformationalDialog({ text: 'x', choices: null, step: { type: 'altiplano' } }), false);
  assert.equal(isStaleInformationalDialog(null), false);
  assert.equal(isStaleInformationalDialog(undefined), false);
});

test('once-only news survives a scene start: the end-of-Act-1 line is marked and kept', () => {
  assert.equal(isStaleInformationalDialog({ text: 'I did it!', choices: null, step: null, keepAcrossScenes: true }), false);
  const src = fs.readFileSync(new URL('../src/renderer/game/GameContainer.jsx', import.meta.url), 'utf8');
  assert.match(src, /Bike GPS map\.',\s+choices: null,\s+step: null,[^}]*keepAcrossScenes: true/);
});

test('every local scene runs the check when it starts (LocalSceneBase.create)', () => {
  const src = fs.readFileSync(new URL('../src/renderer/game/scenes/LocalSceneBase.js', import.meta.url), 'utf8');
  assert.match(src, /isStaleInformationalDialog\(this\.registry\.get\('dialogEvent'\)\)\) this\.registry\.set\('dialogEvent', null\)/);
});

test('the Altiplano arrival text is the region\'s own and never mentions the garage', async () => {
  const { GUIDE_LINES } = await import('../src/renderer/game/data/altiplano.js');
  assert.ok(!/garage/i.test(JSON.stringify(GUIDE_LINES)));
  const scene = fs.readFileSync(new URL('../src/renderer/game/scenes/AltiplanoScene.js', import.meta.url), 'utf8');
  assert.ok(!/garage/i.test(scene));
});
