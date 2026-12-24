/**
 * A toast can be read for as long as it is on screen.
 *
 * Owner screenshot, Copper Mine: "Collected: ..." was white on a
 * see-through blue, faded to 30% after 4.5 s and stayed there, parked
 * over the play area just above the d-pad.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  TOAST_LIFE_MS, TOAST_FADE_MS, TOAST_TEXT,
  toastGround, toastStyle, contrastRatio,
} from '../src/renderer/game/ui/toastStyle.js';

const CSS = readFileSync('src/renderer/index.css', 'utf8');
const JSX = readFileSync('src/renderer/game/GameContainer.jsx', 'utf8');
const CARD = readFileSync('src/renderer/game/GameToast.jsx', 'utf8');

test('the contrast maths is right before it is trusted', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#ffffff')), 21);
  assert.equal(contrastRatio('#777777', '#777777'), 1);
  // blue-500, the old ground, taken as if it had been solid.
  assert.ok(contrastRatio('#3b82f6', '#ffffff') < 4.5);
});

for (const severity of ['info', 'warning', 'critical', undefined, 'something-new']) {
  test(`white text reads on the ${severity} ground`, () => {
    const ground = toastGround(severity);
    assert.match(ground, /^#[0-9a-f]{6}$/, 'a solid colour, no alpha channel');
    const ratio = contrastRatio(ground, TOAST_TEXT);
    assert.ok(ratio >= 4.5, `${ground} on white text is ${ratio.toFixed(2)}:1, under 4.5:1`);
    assert.equal(toastStyle(severity).backgroundColor, ground);
  });
}

test('a toast is whole for all but a short fade at the very end', () => {
  assert.ok(TOAST_LIFE_MS >= 5000, 'long enough for a child to read');
  assert.ok(TOAST_FADE_MS <= 500, 'the fade is an exit, not half the life');
  assert.equal(toastStyle('info').transitionDuration, `${TOAST_FADE_MS}ms`);
  // The card has two states and no third: there, and gone.
  assert.match(CARD, /opacity: leaving \? 0 : 1/);
  assert.match(CARD, /TOAST_LIFE_MS - TOAST_FADE_MS - age/);
});

test('the life is not a CSS animation, which reduced motion would end at once', () => {
  // accessibility.css: `.bb-reduced-motion * { animation-duration:
  // 0.001ms !important }`. An animated life with fill-mode forwards
  // lands on its last frame - invisible - before the first paint. The
  // e2e caught exactly that on the first attempt at this fix.
  assert.doesNotMatch(CSS, /\.game-toast\s*\{[^}]*animation/);
  assert.doesNotMatch(CARD, /animation(Name|Duration)|animate-/);
  assert.equal(Object.keys(toastStyle('info')).some((k) => k.startsWith('animation')), false);
});

test('the toast markup uses the card and nothing half-transparent', () => {
  const start = JSX.indexOf('AI Toast Notifications');
  const block = JSX.slice(start, JSX.indexOf('Virtual joystick', start));
  assert.match(block, /<GameToast /);
  assert.match(CARD, /toastStyle\(toast\.severity\)/);
  for (const src of [block, CARD]) {
    assert.doesNotMatch(src, /opacity-\d/, 'no opacity class on a toast');
    assert.doesNotMatch(src, /bg-[a-z]+-\d+\/\d+/, 'no see-through ground');
  }
  assert.doesNotMatch(block, /z-25/, 'z-25 is not a Tailwind class and did nothing');
  // And it is removed on the same clock, not a second set of numbers.
  assert.match(JSX, /t\.shownAt < TOAST_LIFE_MS/);
});

test('a short landscape screen gets the toast at the top centre', () => {
  const at = CSS.indexOf('@media (max-height: 500px)', CSS.indexOf('.game-toast-stack'));
  assert.ok(at > 0, 'a short-screen rule for the toast stack');
  const rule = CSS.slice(at);
  assert.match(rule, /bottom:\s*auto/);
  assert.match(rule, /top:\s*[\d.]+rem/);
  assert.match(rule, /left:\s*50%/);
});
