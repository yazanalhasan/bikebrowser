/**
 * A lab rig's heading is its name, with no emoji in front of it.
 *
 * Review of 51c6d36, item 4: "emoji in the MaterialLab/ThermalRig
 * titles". Every rig drew an emoji before its title - a test tube on
 * the Material Lab, a thermometer on the Thermal Rig, a microscope on
 * any rig that did not choose one. An emoji is whatever picture the
 * device's font has; it is not the game's art.
 *
 * The heading on a phone already dropped it for lack of room. Now the
 * wide heading does too, and the hook that supplied it is gone, so a
 * new rig cannot bring one back by overriding it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../src/renderer/game/scenes/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

test('no scene supplies a title emoji', () => {
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    assert.ok(!src.includes('getRigTitleEmoji'), `${f} still has the title-emoji hook`);
  }
});

test('the rig heading is built from the title alone', () => {
  const src = readFileSync(new URL('LabRigBase.js', dir), 'utf8');
  const at = src.indexOf('const title = this.getRigTitle()');
  assert.ok(at > 0, 'the heading code has moved; update this test');
  const block = src.slice(at, src.indexOf('const subtitle', at));
  assert.ok(!/emoji/i.test(block.replace(/\/\/.*$/gm, '')), 'the heading still adds an emoji');
  assert.match(block, /narrow \? title\.split\('—'\)\[0\]\.trim\(\) : title\b/);
});

test('no rig title or subtitle has an emoji typed into it either', () => {
  // The hook is gone; the other way in is to type one into the string.
  const offenders = [];
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/getRig(?:Title|Subtitle)\(\)\s*\{\s*return\s+([^;]+);/g)) {
      if (EMOJI.test(m[1])) offenders.push(`${f}: ${m[1].trim()}`);
    }
  }
  assert.deepEqual(offenders, []);
});
