/**
 * Card #951: the fitted lab wall puts pale cabinet doors under the bench
 * captions, and thin grey type vanished into them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p) => readFileSync(new URL(`../src/renderer/game/${p}`, import.meta.url), 'utf8');

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test('the caption ink stands out from its own outline', async () => {
  const { LAB_CAPTION_INK: ink } = await import('../src/renderer/game/systems/lab/captionStyle.js');
  assert.ok(ink.strokeThickness >= 3);
  const ratio = (luminance(ink.color) + 0.05) / (luminance(ink.stroke) + 0.05);
  assert.ok(ratio >= 7, `contrast ${ratio.toFixed(1)}`);
});

test('every caption that sits straight on the lab wall is outlined', () => {
  for (const [file, caption] of [
    ['systems/lab/calipers.js', "'Coupons: 10 cm³ uniform'"],
    ['systems/lab/densitySlate.js', "'Density Slate'"],
    ['systems/lab/scaleStation.js', "'SCALE'"],
    ['scenes/LabRigBase.js', "'Run the test'"],
  ]) {
    const text = src(file);
    const at = text.indexOf(`, ${caption}, {`);
    assert.ok(at >= 0, `${caption} is drawn in ${file}`);
    const style = text.slice(at, text.indexOf('})', at));
    assert.match(style, /\.\.\.LAB_CAPTION_INK/, `${caption} has no outline`);
  }
});
