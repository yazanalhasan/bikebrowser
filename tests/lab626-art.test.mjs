import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ART, ACT1_ART } from '../src/game/assets/act1ArtRegistry.js';
import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';

const rows = JSON.parse(readFileSync(new URL('../docs/lab626.provenance.json', import.meta.url)));
test('gallery art has complete, registered and reproducible image records', () => {
  assert.equal(new Set(rows.map(row => row.slot)).size, 16);
  for (const row of rows) {
    const key = ART[row.slot];
    const entry = ACT1_ART[key];
    const image = readFileSync(new URL('../' + row.target_repo_path, import.meta.url));
    assert.equal(createHash('sha256').update(image).digest('hex'), row.sha256, key);
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], row.size);
    assert.deepEqual([entry.width, entry.height], row.size);
    assert.equal(entry.anchor, row.anchor_hint);
    assert.ok(ASSET_MANIFEST.images.some(item => item.key === key &&
      item.path === '/' + row.target_repo_path.slice('public/'.length)), key);
  }
});
test('gallery stations share one footprint and the full crown fits above the pot', () => {
  for (const name of ['life_needs', 'alpine', 'folding', 'cell', 'membrane', 'reef', 'thin_air', 'capstone_link']) {
    const art = ACT1_ART[ART['lab_' + name]];
    assert.equal(art.width, ACT1_ART[ART.lab_desk].width);
    assert.equal(art.anchor, 'ground');
  }
  assert.ok(ACT1_ART[ART.lab_life_needs].height >= 140);
});
