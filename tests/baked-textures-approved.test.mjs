/**
 * A texture baked at run time from approved art is approved art.
 *
 * tests/e2e/no-legacy-art.smoke.spec.js failed three times on the Dry
 * Wash with "textures outside the approved manifest: drywash_ground_bake"
 * (full run of 2026-11-29; the same on 537f25ba). The ground there is
 * baked into one texture when the scene opens. It has no file, so it was
 * never in the manifest's list. It is declared by name instead - and this
 * holds the declaration to what makes it true: the bake draws frames of
 * the one atlas it is given and nothing else.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r/g, '');
const bake = read('src/renderer/game/systems/groundBake.js');
const container = read('src/renderer/game/GameContainer.jsx');

test('the baked ground key is declared once and used as the default', () => {
  assert.match(bake, /export const GROUND_BAKE_KEY = 'drywash_ground_bake';/);
  assert.match(bake, /export const BAKED_TEXTURE_KEYS = Object\.freeze\(\[GROUND_BAKE_KEY\]\);/);
  assert.match(bake, /key = GROUND_BAKE_KEY,/);
  assert.equal((bake.match(/'drywash_ground_bake'/g) || []).length, 1, 'the name is written in one place');
});

test('the audit list the game exposes includes the baked textures', () => {
  const start = container.indexOf('window.__approvedTextureKeys = [');
  assert.notEqual(start, -1);
  const list = container.slice(start, container.indexOf('];', start));
  assert.match(list, /\.\.\.BAKED_TEXTURE_KEYS,/);
  assert.match(container, /import \{ BAKED_TEXTURE_KEYS \} from '\.\/systems\/groundBake\.js';/);
});

test('the bake draws only frames of the atlas it is given', () => {
  const images = [...bake.matchAll(/scene\.make\.image\(\{([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(images.length >= 1, 'the bake makes images to draw');
  for (const args of images) {
    assert.match(args, /key: atlas\b/, `an image in the bake is not from the atlas: {${args}}`);
  }
  // Nothing else is drawn into the render texture.
  const draws = [...bake.matchAll(/rt\.draw\(([^,)]+)/g)].map((m) => m[1].trim());
  assert.deepEqual([...new Set(draws)], ['img']);
});
