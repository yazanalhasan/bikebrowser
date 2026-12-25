/**
 * A `//` comment placed in the middle of a line turns the rest of that line
 * into comment. It happened on the e-bike bench: every part button lost its
 * rating, the build stayed green and no test noticed. This looks for trailing
 * comments that still read like object properties.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCENES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'renderer', 'game', 'scenes');
// code, then a comment that holds `key: value, key:` and so was meant to run
const SWALLOWED = /^\s*[^\s/].*[,;)}\]]\s*\/\/.*\b\w+:\s[^,]+,\s*\w+:\s/;

test('no scene has properties swallowed by a mid-line comment', () => {
  const hits = [];
  for (const name of fs.readdirSync(SCENES, { recursive: true })) {
    if (!String(name).endsWith('.js')) continue;
    fs.readFileSync(path.join(SCENES, String(name)), 'utf8').split(/\r?\n/).forEach((line, i) => {
      if (SWALLOWED.test(line)) hits.push(`${name}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the pattern catches the line that shipped', () => {
  assert.match("          selected: a === b, // a built pack sets its own capacity sub: opt.short || '', fontSize: n >= 4 ? 12 : 13, subSize: 10,", SWALLOWED);
});
