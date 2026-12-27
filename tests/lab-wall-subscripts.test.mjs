/**
 * Card #951: the re-lettered chalkboard set H2O, 6CO2 and C6H12O6 with the
 * small digits sitting on the baseline, so none of them read as subscripts.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const wall = PNG.sync.read(readFileSync(new URL(
  '../public/assets/game/act1/grounds/materiallab_wall_backdrop.png', import.meta.url)));

const chalk = (x, y) => wall.data[(y * wall.width + x) * 4 + 1] > 90;

/** Ink extent of each glyph in a band of the board, left to right. */
function glyphs(x0, y0, x1, y1) {
  const out = [];
  let open = null;
  for (let x = x0; x <= x1; x += 1) {
    const rows = [];
    for (let y = y0; x < x1 && y < y1; y += 1) if (chalk(x, y)) rows.push(y);
    if (rows.length) {
      open ??= { top: rows[0], bottom: rows[0] };
      open.top = Math.min(open.top, rows[0]);
      open.bottom = Math.max(open.bottom, rows.at(-1));
    } else if (open) {
      out.push(open);
      open = null;
    }
  }
  return out;
}

const LINES = [
  { text: 'H2O', band: [480, 150, 660, 235], subs: [1] },
  { text: '6CO2+6H2O', band: [628, 228, 1145, 312], subs: [3, 7] },
  { text: 'C6H12O6+6O2', band: [658, 325, 1236, 412], subs: [1, 3, 4, 6, 10] },
];

for (const { text, band, subs } of LINES) {
  test(`${text} on the lab chalkboard has true subscripts`, () => {
    const found = glyphs(...band);
    assert.equal(found.length, text.length);
    // The line's full-size letters and digits; '+' floats mid-line.
    const full = found.filter((_, i) => !subs.includes(i) && text[i] !== '+');
    const top = Math.max(...full.map((g) => g.top));
    const bottom = Math.max(...full.map((g) => g.bottom));
    const capHeight = bottom - top;
    for (const i of subs) {
      const g = found[i];
      assert.ok(g.bottom - bottom >= capHeight * 0.12,
        `${text}[${i}] ends ${g.bottom - bottom}px below the line`);
      assert.ok(g.top - top >= capHeight * 0.3,
        `${text}[${i}] starts only ${g.top - top}px below the capitals`);
    }
  });
}
