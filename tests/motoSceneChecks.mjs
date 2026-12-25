/**
 * What every motorcycle bench scene has to keep to: the layout rule, one text
 * file, preview-only wiring, and the words a child reads.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { getMotorcycleSystem, SETTING_MAX } from '../src/renderer/game/systems/motorcycleBench.js';
import { MOTORCYCLE_SYSTEM_TEXT, MOTO_BENCH_TEXT } from '../src/renderer/game/data/motorcycleText.js';

const root = new URL('../', import.meta.url);
export const read = (p) => readFileSync(new URL(p, root), 'utf8');

export const strings = (value) => (typeof value === 'string' ? [value]
  : typeof value === 'function' ? [String(value('', ''))]
    : Object.values(value).flatMap(strings));

/** `entries` are layout names used through the shared shell, when only part of it is drawn. */
export function checkScene({ name, layoutFile, files, layoutFiles = files, entries = [] }) {
  const code = files.map((f) => read(f)).join('\n');
  const layout = JSON.parse(read(`public/layouts/${layoutFile}`));

  test(`${name}: every layout entry used exists, on all three screen shapes`, () => {
    const drawing = layoutFiles.map((f) => read(f)).join('\n');
    const used = [...drawing.matchAll(/\bL\.([a-z_]+)|this\.layout\.([a-z_]+)/g)].map((m) => m[1] || m[2]).concat(entries);
    for (const entry of new Set(used)) assert.ok(layout.objects[entry], entry);
    for (const block of [layout.portrait, layout.landscapeCompact]) {
      assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
    }
  });

  test(`${name}: no sentences of its own, no browser speech, no saving, not in the game`, () => {
    const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // A quoted string with a space between two words is a sentence.
    assert.doesNotMatch(bare, /['"`][A-Z][a-z]+ [a-z]+[^'"`\n]*['"`]/);
    assert.doesNotMatch(code, /speechSynthesis|SpeechSynthesis|npcSpeech/);
    assert.doesNotMatch(code, /saveSystem|saveGame\(|localStorage/);
    assert.doesNotMatch(read('src/renderer/game/config.js'), new RegExp(name));
  });
}

export function checkWords(name, text) {
  test(`${name}: no figures, degrees, wheelbases or gyroscopes`, () => {
    const all = strings(text).join('\n');
    assert.doesNotMatch(all, /\d|degree|inch|wheelbase|gyro/i);
  });
}

export function checkSliderBench({ name, systemId, text }) {
  checkScene({
    name,
    layoutFile: 'moto-bench.layout.json',
    files: ['src/renderer/game/scenes/MotoBenchScene.js', `src/renderer/game/scenes/${name}.js`],
  });
  checkWords(name, [text, MOTORCYCLE_SYSTEM_TEXT[systemId], MOTO_BENCH_TEXT]);

  test(`${name}: every choice and every outcome has words`, () => {
    const system = getMotorcycleSystem(systemId);
    const words = MOTORCYCLE_SYSTEM_TEXT[systemId];
    assert.deepEqual(Object.keys(words.predictions).sort(), [...system.predictions].sort());
    assert.deepEqual(Object.keys(text.replies).sort(), [...system.predictions].sort());
    assert.deepEqual(Object.keys(words.names).sort(), [...system.names].sort());
    const outcomes = new Set(Array.from({ length: SETTING_MAX + 1 }, (_, s) => system.run(s).outcome));
    assert.deepEqual(Object.keys(text.outcome).sort(), [...outcomes].sort());
    assert.deepEqual(Object.keys(text.tried).sort(), [...system.needs].sort());
  });
}
