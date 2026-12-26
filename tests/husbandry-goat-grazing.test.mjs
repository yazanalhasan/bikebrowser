/**
 * Goat action frame (ChatGPT review of #434): it must be the idle goat in a readably different pose.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';

function load(name) {
  const png = PNG.sync.read(fs.readFileSync(new URL(`../public/game/husbandry/sheep-goats/${name}.png`, import.meta.url)));
  // Rows are counted up from the ground so that frames of different heights line up.
  const at = (x, up) => {
    const y = png.height - 1 - up;
    if (x < 0 || x >= png.width || y < 0 || y >= png.height) return null;
    const i = (y * png.width + x) * 4;
    return png.data[i + 3] ? png.data.subarray(i, i + 3).join(',') : null;
  };
  return { w: png.width, h: png.height, at };
}

test('grazing goat keeps the idle goat body and legs', () => {
  const idle = load('hus_goat_idle');
  const act = load('hus_goat_act');
  for (let up = 0; up < idle.h; up += 1) {
    for (let x = 0; x < 29; x += 1) assert.equal(act.at(x, up), idle.at(x, up), `pixel ${x}, ${up} above ground`);
  }
});

test('grazing goat has its head down, below the line of its back', () => {
  const { w, at } = load('hus_goat_act');
  const top = (x) => [...Array(60).keys()].reverse().find((up) => at(x, up) !== null);
  for (const x of [w - 1, w - 2, w - 3]) assert.ok(top(x) < 30, `column ${x} reaches ${top(x)} px above ground`);
});

test('grazing sheep fleece uses the idle sheep colours (no flat off-colour patch)', () => {
  const colours = (name) => {
    const { w, h, at } = load(name);
    const out = [];
    for (let up = 0; up < h; up += 1) for (let x = 0; x < w; x += 1) if (at(x, up)) out.push(at(x, up));
    return out;
  };
  const idle = new Set(colours('hus_sheep_idle'));
  const act = colours('hus_sheep_act');
  const foreign = act.filter((c) => !idle.has(c)).length;
  assert.ok(foreign / act.length < 0.02, `${foreign} of ${act.length} pixels are not idle-sheep colours`);
});
