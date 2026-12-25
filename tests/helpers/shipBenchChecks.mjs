/**
 * The source, words and save checks every spaceship bench after quest 1 gets.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  QUEST_RULES, questProgress, recordName, recordPrediction, recordTest,
} from '../../src/renderer/game/systems/shipProgress.js';
import { SETTING_RANGE, readShip } from '../../src/renderer/game/systems/shipModel.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const strings = (value) => (typeof value === 'string' ? [value]
  : typeof value === 'function' ? [value(3)]
    : Object.values(value).flatMap(strings));

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

export function checkShipBench({ quest, sceneName, slug, text, dialogue }) {
  const scene = read(`src/renderer/game/scenes/${sceneName}.js`);
  const base = read('src/renderer/game/scenes/ShipBenchScene.js');
  const layout = JSON.parse(read(`public/layouts/ship-${slug}.layout.json`));
  const rules = QUEST_RULES[quest];
  const { min, max } = SETTING_RANGE[quest];
  const statuses = [...new Set(Array.from({ length: max - min + 1 }, (_, i) => readShip(quest, min + i).status))];

  test(`${quest}: every layout entry the scene uses exists, on all three screen shapes`, () => {
    const used = [...`${base}\n${scene}`.matchAll(/\bL\.([a-z_0-9]+)|this\.layout\.([a-z_0-9]+)/g)]
      .map((m) => m[1] || m[2]);
    used.push(...[...scene.matchAll(/at: '([a-z_0-9]+)'/g)].map((m) => m[1]));
    for (const name of new Set(used)) assert.ok(layout.objects[name], name);
    for (const block of [layout.portrait, layout.landscapeCompact]) {
      assert.deepEqual(Object.keys(block.objects).sort(), Object.keys(layout.objects).sort());
    }
  });

  test(`${quest}: the scenes hold no words of their own, no speech and no save`, () => {
    for (const source of [scene, base]) {
      const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      assert.doesNotMatch(code, /['"`][A-Z][a-z]+ [a-z]+[^'"`\n]*['"`]/);
      assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesis|npcSpeech/);
      assert.doesNotMatch(code, /saveSystem|saveGame\(|localStorage/);
    }
    assert.doesNotMatch(read('src/renderer/game/config.js'), /ShipBench|shipPreview|Ship[A-Za-z]*Scene/);
  });

  test(`${quest}: every choice and outcome has words`, () => {
    for (const key of ['predictions', 'feedback']) {
      assert.deepEqual(Object.keys(text[key]).sort(), [...rules.predictions].sort(), key);
    }
    assert.deepEqual(Object.keys(text.names).sort(), [...rules.names].sort());
    for (const status of statuses) assert.ok(text.outcome[status], status);
    for (const status of rules.mustSee) {
      assert.ok(statuses.includes(status), `${status} can happen`);
      assert.ok(text.checklist[status], status);
    }
  });

  test(`${quest}: the slider and close buttons keep their short labels`, () => {
    assert.deepEqual([text.less, text.more, text.close], ['-', '+', 'X']);
  });

  test(`${quest}: the script's lines are on screen word for word`, () => {
    const all = strings(text);
    for (const line of dialogue) assert.ok(all.includes(line), line);
  });

  test(`${quest}: no formulas or real spaceflight figures; short sentences`, () => {
    const all = strings({ ...text, status: '' });
    assert.doesNotMatch(all.join('\n'), /[=×÷]|\bln\b|\d|km|mph|Isp|delta|months|Tsiolkovsky|Shuttle's \d/i);
    for (const sentence of all.flatMap((s) => s.split(/[.!?]/))) {
      assert.ok(sentence.trim().split(/\s+/).length <= 14, sentence);
    }
  });

  test(`${quest}: guess, test what must be seen, name it, and it survives a save`, async () => {
    const { loadGame, saveGame } = await import('../../src/renderer/game/systems/saveSystem.js');
    store.clear();
    const settingFor = (status) => {
      for (let n = min; n <= max; n += 1) if (readShip(quest, n).status === status) return n;
      throw new Error(status);
    };
    let s = loadGame();
    assert.equal(recordTest(s, quest, min).ok, false, 'no test before a guess');
    const wrong = rules.predictions.find((p) => p !== rules.answer);
    s = recordPrediction(s, quest, wrong).state;
    for (const status of rules.mustSee) {
      assert.equal(recordName(s, quest, rules.name).ok, false, `not before ${status}`);
      s = recordTest(s, quest, settingFor(status)).state;
    }
    for (const other of rules.names.filter((n) => n !== rules.name)) {
      assert.equal(recordName(s, quest, other).ok, false, other);
    }
    s = recordName(s, quest, rules.name).state;
    saveGame(s);
    const back = questProgress(loadGame(), quest);
    assert.equal(back.step, 'done');
    assert.equal(back.predictedRight, false);
  });
}
