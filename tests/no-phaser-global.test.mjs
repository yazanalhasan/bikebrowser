/**
 * Nothing reads `Phaser` as a global.
 *
 * Phaser 3's package left a global of that name behind, so a module that
 * forgot to import it still worked. Phaser 4 (ESM) does not: the Dry Wash
 * crashed on entry with "Phaser is not defined" from one such line in
 * systems/parallax.js (found during the 4.2.1 upgrade, 2026-11-29). Every
 * file that uses `Phaser.` in code must import it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function files(dir, out = []) {
  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (fs.statSync(path.join(ROOT, rel)).isDirectory()) files(rel, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(rel);
  }
  return out;
}

/** Source with comments blanked out, line numbers kept. */
function codeOnly(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((line) => line.replace(/(^|[^:'"`])\/\/.*$/, '$1'));
}

test('every file that uses Phaser in code imports it', () => {
  const offenders = [];
  let checked = 0;
  for (const rel of files('src')) {
    const source = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r/g, '');
    const imports = /^import\s+(\*\s+as\s+)?Phaser\b|^import\s+Phaser\b|from\s+['"]phaser['"]/m.test(source);
    codeOnly(source).forEach((line, i) => {
      if (!/\bPhaser\./.test(line)) return;
      checked += 1;
      if (!imports) offenders.push(`${rel}:${i + 1}  ${line.trim().slice(0, 70)}`);
    });
  }
  assert.ok(checked >= 30, `looked at ${checked} lines that use Phaser`);
  assert.deepEqual(offenders, []);
});
