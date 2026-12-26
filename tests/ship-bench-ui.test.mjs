/**
 * What a child sees on the spaceship benches, from the 2026-12-25 preview
 * review. The browser specs check the same things on screen.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { placeBench } from '../src/renderer/game/systems/shipBenchLayout.js';
import { SHIP_PROPELLANT_TEXT } from '../src/renderer/game/data/shipText.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SCENES = ['ShipBenchScene', 'ShipPropellantScene']
  .map((name) => [name, read(`src/renderer/game/scenes/${name}.js`)]);

test('no answer looks chosen: the focus ring waits for a key', () => {
  for (const [name, source] of SCENES) {
    assert.match(source, /if \(!c \|\| !this\._keyNav\) return;/, name);
    assert.match(source, /this\._keyNav = data\?\.keyNav \?\? false;/, name);
  }
});

test('the story sits above the question, and everything still fits in the panel', () => {
  for (const slug of ['propellant', 'oxidizer', 'staging', 'heatshield', 'launchwindow']) {
    const file = JSON.parse(read(`public/layouts/ship-${slug}.layout.json`));
    for (const shape of [file, file.portrait, file.landscapeCompact]) {
      const L = placeBench(shape.objects, 'predict');
      assert.ok(L.story.y + L.story.h <= L.step.y, `${slug}: story then question`);
      assert.ok(L.step.y < L.choices.y, `${slug}: question then choices`);
      const c = L.choices;
      const rows = c.stacked ? 3 : 1;
      const bottom = c.y + c.headH + rows * c.btnH + (rows - 1) * c.gap;
      assert.ok(bottom <= L.panel.y + L.panel.h, `${slug}: choices end at ${bottom}`);
      assert.equal(placeBench(shape.objects, 'test'), shape.objects);
    }
  }
});

test('the fuel bench has its story too, in the script\'s words', () => {
  assert.equal(SHIP_PROPELLANT_TEXT.open, 'A real ship on a real pad. Can we launch it now?');
  assert.equal(SHIP_PROPELLANT_TEXT.task, 'Not yet. Pick how much fuel to load.');
});

test('sideways phone: the ring stays clear of the heading, buttons stay 44px', () => {
  for (const slug of ['propellant', 'oxidizer', 'staging', 'heatshield', 'launchwindow']) {
    const { objects: L } = JSON.parse(read(`public/layouts/ship-${slug}.layout.json`)).landscapeCompact;
    // The ring reaches 4px above the button; the heading is about 16px tall.
    assert.ok(L.choices.headH - 4 >= 16, slug);
    assert.ok(L.choices.btnH >= 44, slug);
    assert.ok(L.choices.y + L.choices.headH + L.choices.btnH <= L.message.y, slug);
  }
});

test('helper text is 13px or more, in a bright enough colour', () => {
  const launch = read('src/renderer/game/scenes/ShipLaunchWindowScene.js');
  for (const [name, source] of [...SCENES, ['ShipLaunchWindowScene', launch]]) {
    assert.doesNotMatch(source, /'(?:[0-9]|1[0-2])px'/, name);
  }
  for (const [name, source] of SCENES) assert.match(source, /dimText: '#e2d0aa'/, name);
});

test('sideways phone: a two-line message fits inside the panel', () => {
  for (const slug of ['propellant', 'oxidizer', 'staging', 'heatshield', 'launchwindow']) {
    const { objects: L } = JSON.parse(read(`public/layouts/ship-${slug}.layout.json`)).landscapeCompact;
    assert.ok(L.message.y + 34 <= L.panel.y + L.panel.h - 2, slug);
  }
});
