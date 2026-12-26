/**
 * Goat identity features (review of PR #106, MUST 1): the slot contract says "small horns, beard", so both goat
 * frames must show them in the outline, not only in the model. Shape only: no colours or exact pixels.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';

function load(name) {
  const png = PNG.sync.read(fs.readFileSync(new URL(`../public/game/husbandry/sheep-goats/${name}.png`, import.meta.url)));
  const on = (x, y) => y >= 0 && y < png.height && png.data[(y * png.width + x) * 4 + 3] > 0;
  return { w: png.width, h: png.height, on };
}

for (const name of ['hus_goat_idle', 'hus_goat_act']) {
  // The grazing frame's muzzle is down, so this upright-head beard shape applies to the idle frame only.
  if (name === 'hus_goat_idle') test(`${name}: a beard hangs below the chin, clear of the neck`, () => {
    const { w, on } = load(name);
    let top = 0;
    while (!on(w - 2, top)) top += 1; // muzzle row: the goat faces right
    // Lower edge of the head, column by column, from the muzzle back towards the neck.
    const edge = [];
    for (let x = w - 2; x >= w - 14; x -= 1) {
      let y = top + 1;
      while (on(x, y)) y += 1;
      edge.push(y);
    }
    const hangs = edge.some((y, i) => y - edge[0] >= 5 && edge.slice(i + 1).some((behind) => y - behind >= 2));
    assert.ok(hangs, `no hanging beard; lower edge from the muzzle: ${edge.join(' ')}`);
  });

  test(`${name}: two separate horn tips`, () => {
    const { w, h, on } = load(name);
    const runs = (y) => [...Array(w).keys()].filter((x) => x >= w / 2 && on(x, y) && !(x > w / 2 && on(x - 1, y))).length;
    const rows = [...Array(Math.floor(h / 5)).keys()];
    assert.ok(rows.some((y) => runs(y) >= 2), `horns merge into one shape; runs per top row: ${rows.map(runs).join(' ')}`);
  });
}
