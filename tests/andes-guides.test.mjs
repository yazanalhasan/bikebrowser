/**
 * Board #258: the three guide voices and the first-visit legend.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { ANDES_GUIDES } from '../src/renderer/game/data/andesNpcs.js';
import { openStation, applyAction, actionForChoice } from '../src/renderer/game/systems/altiplanoFlow.js';
import { arrivalDialog } from '../src/renderer/game/systems/andesFlow.js';
import { getPhrase, getGreeting } from '../src/renderer/game/systems/languageSystem.js';

const LAYOUT = JSON.parse(readFileSync(new URL('../public/layouts/altiplano.layout.json', import.meta.url), 'utf8')).objects;

test('phrases come from the region data', () => {
  assert.equal(getGreeting('mexico_andes').text, 'allillanchu');
  assert.equal(getPhrase('andes', 'thanks_spanish').text, 'gracias');
  assert.equal(getPhrase('andes', 'nothing'), null);
});

test('each guide greets, thanks and answers for help in region phrases', () => {
  assert.deepEqual(Object.keys(LAYOUT.guides), ANDES_GUIDES.map((g) => g.role));
  for (const g of ANDES_GUIDES) {
    const d = openStation({}, g.role);
    assert.equal(d.speaker, g.name);
    assert.ok(d.text.includes(getPhrase('andes', g.lines.greeting).text), g.role);
    for (const kind of ['thanks', 'help']) {
      const i = d.choices.findIndex((c) => c.action.line === kind);
      const said = applyAction({}, actionForChoice(d, i)).dialog.text;
      assert.ok(said.includes(getPhrase('andes', g.lines[kind]).text), `${g.role} ${kind}`);
    }
  }
});

test('the legend is told once and the save remembers it', () => {
  const first = arrivalDialog({});
  assert.match(first.dialog.text, /Lake Titicaca/);
  assert.equal(arrivalDialog(JSON.parse(JSON.stringify(first.state))), null);
});

test('no scene file holds a region phrase', () => {
  const words = ANDES_GUIDES.flatMap((g) => Object.values(g.lines)).map((k) => getPhrase('andes', k).text);
  const dir = new URL('../src/renderer/game/scenes/', import.meta.url);
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const text = readFileSync(new URL(name, dir), 'utf8').toLowerCase();
    for (const w of words) assert.ok(!new RegExp(`\\b${w}\\b`).test(text), `${name} has ${w}`);
  }
});
