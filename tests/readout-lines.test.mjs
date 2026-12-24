/**
 * The lab readout picks its rows so they fit in any monospace font
 * (review of 4e4fdf6, MUST 1).
 *
 * At 375x667 the readout font is 16px and the panel allows 356px. The
 * Thermal Rig's old split, "Temperature + Length / ΔL", is 39
 * characters wide: 344px in the Windows monospace font (0.55 em a
 * character), 376px in the Linux one (0.602 em). On Linux it fell to
 * three lines and the panel grew over the sample cards. The tests here
 * measure with the wider font.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { layoutReadout, readoutRowCount } from '../src/renderer/game/utils/readoutLines.js';

/** A monospace font: every character is the same width. */
const mono = (fontPx, emPerChar) => (text) => text.length * fontPx * emPerChar;
const WIDE = 0.602;      // DejaVu Sans Mono, the reviewer's box
const NARROW = 0.5513;   // measured on the i9 (Chromium on Windows)
const PORTRAIT_MAX_W = 372 - 16;

const THERMAL_IDLE = ['Temperature: 25.0 °C', 'Length: 100.00 mm', 'ΔL: +0.00 mm'];
const THERMAL_HOT = ['Temperature: 1085.0 °C', 'Length: 101.80 mm', 'ΔL: +1.80 mm'];
const UTM_IDLE = ['Force: 0 N', 'Strain: 0.0%', 'Stress: 0 MPa'];
const UTM_LIVE = ['Force: 28,328 N', 'Strain: 12.5%', 'Stress: 1,200 MPa'];

test('everything on one row when it fits', () => {
  const text = layoutReadout(UTM_IDLE, mono(12, WIDE), PORTRAIT_MAX_W);
  assert.equal(readoutRowCount(text), 1);
  assert.equal(text, UTM_IDLE.join('    '));
});

test('one row with narrower gaps before going to two rows', () => {
  const widthOf = mono(10, 1);
  const parts = ['aaaa', 'bbbb'];
  // 4 + 4 + 4 = 120 with wide gaps, 100 with narrow ones.
  assert.equal(layoutReadout(parts, widthOf, 100), 'aaaa  bbbb');
});

for (const [name, parts] of [['idle', THERMAL_IDLE], ['far hotter than the rig goes (it stops at 200)', THERMAL_HOT]]) {
  for (const [font, em] of [['the wide Linux font', WIDE], ['the i9 font', NARROW]]) {
    test(`Thermal Rig readout ${name} is two rows at 375x667 in ${font}`, () => {
      const widthOf = mono(16, em);
      const text = layoutReadout(parts, widthOf, PORTRAIT_MAX_W);
      assert.equal(readoutRowCount(text), 2, `two rows, not three: ${JSON.stringify(text)}`);
      for (const row of text.split('\n')) {
        assert.ok(widthOf(row) <= PORTRAIT_MAX_W, `"${row}" fits`);
      }
    });
  }
}

test('the old first-half split is the one that did not fit (so this test guards the bug)', () => {
  const widthOf = mono(16, WIDE);
  const oldRow = `${THERMAL_IDLE[0]}  ${THERMAL_IDLE[1]}`;
  assert.ok(widthOf(oldRow) > PORTRAIT_MAX_W, 'the old row is too wide in the wide font');
  assert.equal(layoutReadout(THERMAL_IDLE, widthOf, PORTRAIT_MAX_W),
    `${THERMAL_IDLE[0]}\n${THERMAL_IDLE[1]}  ${THERMAL_IDLE[2]}`);
});

test('Materials Lab readout with live numbers is two rows at 375x667 in the wide font', () => {
  const widthOf = mono(16, WIDE);
  const text = layoutReadout(UTM_LIVE, widthOf, PORTRAIT_MAX_W);
  assert.equal(readoutRowCount(text), 2);
  for (const row of text.split('\n')) assert.ok(widthOf(row) <= PORTRAIT_MAX_W);
});

test('of the splits that fit, the one with the narrowest wide row wins', () => {
  const widthOf = mono(10, 1);
  // Split after 1: rows 2 and 12+2+2 = 16 wide. After 2: 2+2+12 = 16 and 2.
  // After 1 of ['aaaaaaaaaaaa','bb','cc']: 12 and 6 -> widest 120.
  const text = layoutReadout(['aaaaaaaaaaaa', 'bb', 'cc'], widthOf, 130);
  assert.equal(text, 'aaaaaaaaaaaa\nbb  cc');
});

test('a field per line when no two-row split fits', () => {
  const widthOf = mono(10, 1);
  assert.equal(layoutReadout(['aaaaaa', 'bbbbbb', 'cccccc'], widthOf, 70), 'aaaaaa\nbbbbbb\ncccccc');
});

test('no fields, no text', () => {
  assert.equal(layoutReadout([], () => 0, 100), '');
  assert.equal(readoutRowCount(''), 0);
});

test('the rigs lay their readout out with layoutReadout, and nowhere by hand', () => {
  const src = readFileSync(new URL('../src/renderer/game/scenes/LabRigBase.js', import.meta.url), 'utf8');
  assert.match(src, /this\._readoutText\.setText\(layoutReadout\(parts, widthOf, maxW\)\)/);
  assert.doesNotMatch(src, /Math\.ceil\(parts\.length \/ 2\)/);
});
