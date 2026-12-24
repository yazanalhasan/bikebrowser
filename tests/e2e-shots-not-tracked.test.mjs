/**
 * Running the e2e suite does not rewrite tracked files (review SHOULD,
 * 2026-11-28: about 300 PNGs under qa/lifecycle/ showed as modified after
 * every run).
 *
 * Read from source rather than imported: the helper imports Playwright's
 * test runner, which refuses to load outside a Playwright run.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r/g, '');

function specFiles(dir, out = []) {
  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (fs.statSync(path.join(ROOT, rel)).isDirectory()) specFiles(rel, out);
    else if (/\.(js|mjs)$/.test(name)) out.push(rel);
  }
  return out;
}

test('lifecycle screenshots default to an ignored folder, and qa/ is opt-in', () => {
  const helper = read('tests/e2e-prod/helpers/touchOnly.js');
  const body = helper.slice(helper.indexOf('export function lifecycleShotDir'));
  const fn = body.slice(0, body.indexOf('\n}\n') + 3).replace('export function', 'function');
  // eslint-disable-next-line no-new-func
  const lifecycleShotDir = new Function(`${fn}; return lifecycleShotDir;`)();
  assert.equal(lifecycleShotDir({}), 'test-results/lifecycle');
  assert.equal(lifecycleShotDir({ BB_QA_SHOTS: '0' }), 'test-results/lifecycle');
  assert.equal(lifecycleShotDir({ BB_QA_SHOTS: '1' }), 'qa/lifecycle');
});

test('test-results/ is ignored by git', () => {
  assert.match(read('.gitignore'), /^test-results\/$/m);
});

test('no production e2e file writes a screenshot path under qa/ by hand', () => {
  const offenders = [];
  for (const rel of specFiles('tests/e2e-prod')) {
    const lines = read(rel).split('\n');
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      if (/path:\s*[`'"]qa\//.test(line)) offenders.push(`${rel}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});
