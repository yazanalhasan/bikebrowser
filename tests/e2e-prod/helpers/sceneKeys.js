/**
 * Every scene in SCENE_LIST, read from config.js at import time.
 *
 * Not a copied list: a copy goes stale the first time someone adds a
 * scene, and a suite that claims to cover "every scene" while missing
 * the new one is worse than no claim. The keys are string literals in
 * config.js precisely so minification cannot rename them (MUST 0.16),
 * which also makes them safe to read with a regex here — importing
 * config.js itself would drag Phaser into node.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

// A repo-root-relative path, not import.meta.url: Playwright compiles
// a spec's imports to CommonJS, where import.meta does not exist, and
// the whole file fails to load with "exports is not defined".
const CONFIG = path.resolve('src/renderer/game/config.js');

function readSceneKeys() {
  const src = readFileSync(CONFIG, 'utf8');
  const start = src.indexOf('export const SCENE_LIST');
  if (start === -1) throw new Error('SCENE_LIST not found in config.js');
  const body = src.slice(start, src.indexOf('];', start));
  const keys = [...body.matchAll(/\{ key: '([^']+)', scene:/g)].map((m) => m[1]);
  if (keys.length < 15) {
    throw new Error(`only ${keys.length} scene keys parsed out of SCENE_LIST — `
      + 'the shape of that list changed and this reader did not');
  }
  return keys;
}

export const SCENE_KEYS = readSceneKeys();
