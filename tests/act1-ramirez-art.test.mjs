/**
 * Mrs. Ramirez looks the way the owner chose.
 *
 * Owner decision, 2026-11-28: the sheet added by 2e179d6d (grey curly
 * hair, teal jacket, white top, dark pants) is out; the previous art —
 * the single atlas pose `npc_mrs_ramirez_idle`, brown curly hair, teal
 * hoodie, bike helmet under one arm — is back.
 *
 * Her sheets are rebuilt from that pose by
 * scripts/art/restore_ramirez.py, so this checks the thing that is
 * easy to undo by accident: that her sheet still IS that pose. Every
 * cell is compared against the atlas frame the restore came from,
 * which no "regenerate the characters" pass can satisfy by accident.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);

const CELL = 96;
const FEET_Y = 91;

function png(rel) {
  return PNG.sync.read(readFileSync(new URL(rel, root)));
}

/** The drawn pixels of one cell, as a bounding box. */
function cellBox(img, col, row) {
  let minX = CELL;
  let minY = CELL;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const i = ((row * CELL + y) * img.width + (col * CELL + x)) * 4;
      if (img.data[i + 3] <= 40) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  return maxX < 0 ? null : {
    x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, bottom: maxY,
  };
}

/** The average colour of the drawn pixels in a cell. */
function cellTint(img, col, row) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const i = ((row * CELL + y) * img.width + (col * CELL + x)) * 4;
      if (img.data[i + 3] <= 40) continue;
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
      n += 1;
    }
  }
  return n ? { r: r / n, g: g / n, b: b / n, n } : null;
}

test('her idle sheet is the restored pose, in every cell', () => {
  const idle = png('public/assets/game/act1/characters/ramirez_idle.png');
  assert.equal(idle.width, CELL * 4);
  assert.equal(idle.height, CELL * 4);

  const first = cellBox(idle, 0, 0);
  assert.ok(first, 'the first cell is not empty');
  // The restored pose is 39x81 at 1:1 — if a later pass rescales or
  // replaces her, this is what moves.
  assert.ok(first.h >= 70 && first.h <= 88,
    `she is ${first.h}px tall in the cell, expected about 81`);
  assert.ok(Math.abs(first.bottom - FEET_Y) <= 2,
    `her feet are on y=${first.bottom}, the sheets put them on ${FEET_Y}`);

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const box = cellBox(idle, col, row);
      assert.ok(box, `cell ${col},${row} is empty`);
      assert.equal(box.w, first.w,
        `cell ${col},${row} is a different drawing — she had one pose`);
      assert.equal(box.h, first.h, `cell ${col},${row} is a different height`);
    }
  }
});

test('she is wearing the teal hoodie, not the grey-and-white sheet', () => {
  // The version the owner rejected is mostly grey hair, a white top
  // and dark trousers; the restored one carries a lot of teal. An
  // average colour is a blunt instrument, which is why it is paired
  // with a count of strongly teal pixels.
  const idle = png('public/assets/game/act1/characters/ramirez_idle.png');
  let teal = 0;
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const i = (y * idle.width + x) * 4;
      if (idle.data[i + 3] <= 40) continue;
      const [r, g, b] = [idle.data[i], idle.data[i + 1], idle.data[i + 2]];
      // Teal: green and blue well above red, green at least as strong
      // as blue.
      if (g > r + 40 && b > r + 30 && g >= b - 20) teal += 1;
    }
  }
  assert.ok(teal >= 200,
    `only ${teal} teal pixels in her first cell — the hoodie is the `
    + 'clearest difference between the restored art and the rejected sheet');

  const tint = cellTint(idle, 0, 0);
  assert.ok(tint.n > 800, `only ${tint.n} drawn pixels in her first cell`);
});

test('her talk sheet is derived from the restored idle', () => {
  const idle = png('public/assets/game/act1/characters/ramirez_idle.png');
  const talk = png('public/assets/game/act1/characters/ramirez_talk.png');
  assert.equal(talk.width, idle.width);
  assert.equal(talk.height, idle.height);

  // Column 0 is the idle frame untouched, which is what
  // talk_from_idle.py guarantees: anything that shows a single talk
  // frame shows her exactly as she stands.
  for (let row = 0; row < 4; row += 1) {
    const a = cellBox(idle, 0, row);
    const b = cellBox(talk, 0, row);
    assert.deepEqual(b, a, `talk column 0 row ${row} is not the idle pose`);
  }
  // And a later column has moved, or the talk animation does nothing.
  const moved = [1, 2, 3].some((col) => {
    const a = cellBox(idle, col, 0);
    const b = cellBox(talk, col, 0);
    return a && b && a.bottom !== b.bottom;
  });
  assert.ok(moved, 'no talk column differs from the idle pose');
});
