/**
 * Phaser 4.2.1 upgrade (overnight brief P1, 2026-11-29): the things that
 * break silently if someone "tidies" them back.
 *
 * Each was found by running the game on 4.2.1, not from the changelog
 * alone:
 *   - the engine version is pinned exactly;
 *   - WebGL first; pixelArt and roundPixels set by hand (v4 defaults
 *     roundPixels to false);
 *   - the Dry Wash bake: draw() only queues, so render() must come before
 *     saveTexture(), the stamps must outlive render(), and setFilter() on
 *     the baked texture blanks it;
 *   - the World Map's clip: GeometryMask is Canvas-only in v4.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r/g, '');
/** Source with comments blanked, so a rule cannot be satisfied by prose. */
const code = (s) => s
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');

test('phaser is pinned to exactly 4.2.1', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies.phaser, '4.2.1');
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(lock.packages['node_modules/phaser'].version, '4.2.1');
});

test('the game asks for WebGL first, with pixel art and round pixels on', () => {
  const config = code(read('src/renderer/game/config.js'));
  assert.match(config, /type: Phaser\.AUTO,/);
  assert.doesNotMatch(config, /Phaser\.CANVAS/);
  assert.match(config, /pixelArt: true,/);
  assert.match(config, /roundPixels: true,/);
});

test('the Dry Wash bake renders before it saves, and keeps its stamps until then', () => {
  const bake = code(read('src/renderer/game/systems/groundBake.js'));
  const body = bake.slice(bake.indexOf('export function bakeDryWash'));
  const at = (needle) => {
    const i = body.indexOf(needle);
    assert.notEqual(i, -1, `bakeDryWash still has: ${needle}`);
    return i;
  };
  const draw = at('rt.draw(');
  const render = at('rt.render()');
  const destroyStamps = at('for (const img of stamps) img.destroy()');
  const save = at('rt.saveTexture(key)');
  assert.ok(draw < render && render < destroyStamps && destroyStamps < save,
    'order must be: draw, render, destroy the stamps, save');
  // Nothing destroys a stamp inside the draw loop.
  assert.doesNotMatch(body.slice(draw, render), /\.destroy\(\)/);
});

test('nothing sets a filter on the baked texture (it blanks it in Phaser 4)', () => {
  const bake = code(read('src/renderer/game/systems/groundBake.js'));
  assert.doesNotMatch(bake, /setFilter\(/);
});

test('the World Map clips with the Mask filter on WebGL and a GeometryMask only on Canvas', () => {
  const map = code(read('src/renderer/game/scenes/WorldMapScene.js'));
  assert.equal((map.match(/clipToRect\(this, g, mapLeft, mapTop, mapW, mapH\)/g) || []).length, 2,
    'terrain and landmarks are both clipped');
  assert.equal((map.match(/createGeometryMask\(\)/g) || []).length, 1, 'one GeometryMask, in the helper');
  const helper = map.slice(map.indexOf('export function clipToRect'), map.indexOf('export default class WorldMapScene'));
  assert.match(helper, /renderer\.type === Phaser\.WEBGL/);
  assert.match(helper, /target\.enableFilters\(\)/);
  assert.match(helper, /filters\.external\.addMask\(shape, false, scene\.cameras\.main, 'world'\)/);
  const webgl = helper.slice(helper.indexOf('Phaser.WEBGL'), helper.indexOf('target.setMask('));
  assert.match(webgl, /return mask;/, 'the WebGL branch returns before the Canvas mask');
});

test('no removed Phaser 3 API is used', () => {
  const removed = /setTintFill\(|\.tintFill\b|setPipeline\(|\.preFX\b|\.postFX\b|Phaser\.Geom\.Point\b|Phaser\.Math\.PI2\b|Phaser\.Structs?\.|createBitmapMask\(|BitmapMask\b/;
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSyncSafe(dir)) {
      const rel = `${dir}/${name}`;
      if (isDir(rel)) walk(rel);
      else if (/\.(js|jsx)$/.test(name)) {
        code(read(rel)).split('\n').forEach((line, i) => {
          if (removed.test(line)) hits.push(`${rel}:${i + 1}  ${line.trim().slice(0, 60)}`);
        });
      }
    }
  };
  walk('src');
  assert.deepEqual(hits, []);
});

import { readdirSync, statSync } from 'node:fs';

function readdirSyncSafe(rel) {
  return readdirSync(new URL(`../${rel}`, import.meta.url));
}
function isDir(rel) {
  return statSync(new URL(`../${rel}`, import.meta.url)).isDirectory();
}
