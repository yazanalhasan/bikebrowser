/**
 * Card #435: ChatGPT's FIX findings on PR #107, pinned on the shipped bovid sprites.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('provenance does not credit a generator whose pixels are not in the sprites', () => {
  // scripts/art/paint_bovids.py paints the Blender poses procedurally; it never reads the ComfyUI output.
  const rows = JSON.parse(fs.readFileSync(new URL('../docs/husbandry-bovids-art.provenance.json', import.meta.url), 'utf8'));
  assert.deepEqual(rows.filter((r) => r.origin !== 'authored' || r.prompt || r.seed).map((r) => r.key), []);
});
