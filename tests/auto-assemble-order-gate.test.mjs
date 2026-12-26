import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { shouldOpenOrderKit } from '../src/services/kitAssembler.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/renderer/pages/builder/AutoAssembleKitPanel.jsx'), 'utf8');

test('Auto-Assemble opens Order Kit only for an orderable kit', () => {
  assert.equal(shouldOpenOrderKit({ orderable: true, parts: [{ id: 'motor-bbs02-48' }] }), true);
  assert.equal(shouldOpenOrderKit({ orderable: false, parts: [{ id: 'motor-bbs02-48' }] }), false);
  assert.equal(shouldOpenOrderKit({ orderable: true, parts: [] }), false);
  assert.equal(shouldOpenOrderKit({ parts: [{ id: 'motor-bbs02-48' }] }), false);
});

test('AutoAssembleKitPanel gates Order Kit on shouldOpenOrderKit', () => {
  assert.match(panel, /shouldOpenOrderKit/);
  assert.match(panel, /if \(shouldOpenOrderKit\(result\)\) onOrderKit\(\)/);
  assert.doesNotMatch(panel, /if \(result\.parts\?\.length\) onOrderKit\(\)/);
});
