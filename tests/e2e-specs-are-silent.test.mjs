/**
 * The e2e suite does not speak out loud on the machine it runs on.
 *
 * Owner report, 2026-11-28/29: the garage welcome and the lab greetings
 * kept repeating from the i9's speakers. It was the suite: each test boots
 * a new game, the game speaks through the browser's speech engine, and on
 * Windows that reaches the loudspeaker even from a headless browser.
 * tests/quietTest.js speaks every utterance at volume 0; this holds every
 * spec to using it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r/g, '');

function files(dir, out = []) {
  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (fs.statSync(path.join(ROOT, rel)).isDirectory()) files(rel, out);
    else if (/\.(js|mjs|ts)$/.test(name)) out.push(rel);
  }
  return out;
}

const e2eFiles = [...files('tests/e2e'), ...files('tests/e2e-prod')];

test('there are e2e files to check', () => {
  assert.ok(e2eFiles.filter((f) => /\.spec\./.test(f)).length >= 40);
});

test('no e2e file takes `test` straight from Playwright', () => {
  const loud = [];
  for (const rel of e2eFiles) {
    for (const m of read(rel).matchAll(/import\s*\{([^}]*)\}\s*from\s*['"](?:@playwright\/test|playwright\/test)['"]/g)) {
      const names = m[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0]);
      if (names.includes('test')) loud.push(rel);
    }
  }
  assert.deepEqual(loud, [], 'import { test } from the quietTest.js helper instead');
});

test('every spec gets its `test` from quietTest.js', () => {
  const missing = e2eFiles
    .filter((rel) => /\.spec\./.test(rel))
    .filter((rel) => !/import\s*\{[^}]*\btest\b[^}]*\}\s*from\s*['"](\.\.\/)+quietTest\.js['"]/.test(read(rel)));
  assert.deepEqual(missing, []);
});

test('no spec opens a browser or a context of its own, which would skip the silencer', () => {
  const own = e2eFiles.filter((rel) => /\.newContext\(|chromium\.launch|launchPersistentContext/.test(read(rel)));
  assert.deepEqual(own, []);
});

test('the silencer turns the volume down and still really speaks', () => {
  const src = read('tests/quietTest.js');
  assert.match(src, /utterance\.volume = 0/);
  assert.match(src, /return speak\(utterance\)/);
  assert.match(src, /context\.addInitScript\(SILENCE_SPEECH\)/);
});

test('the silencer, run against a stand-in speech engine', async () => {
  // Pull the function out of the file and run it with a fake `window`.
  const src = read('tests/quietTest.js');
  const start = src.indexOf('export const SILENCE_SPEECH = ');
  const body = src.slice(start + 'export const SILENCE_SPEECH = '.length, src.indexOf('\n};\n', start) + 2);
  const spoken = [];
  const window = { speechSynthesis: { speak(u) { spoken.push({ text: u.text, volume: u.volume }); return 'real'; } } };
  // eslint-disable-next-line no-new-func
  const silence = new Function('window', `return (${body});`)(window);
  silence();
  silence(); // twice: it must not wrap itself again
  const result = window.speechSynthesis.speak({ text: 'Welcome to my garage!', volume: 1 });
  assert.equal(result, 'real');
  assert.deepEqual(spoken, [{ text: 'Welcome to my garage!', volume: 0 }]);
});
