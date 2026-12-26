import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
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

// Card 752: the first set was flat fills in another brown, unlike the Act 1 library.
const INK = '42,26,20';
async function pixels(row) {
  const { data, info } = await sharp(new URL('../' + row.target_repo_path, import.meta.url).pathname.replace(/^\/(\w:)/, '$1'))
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4);
  return { width: info.width, height: info.height, at };
}

test('every sprite silhouette is ringed with the style guide dark warm brown', async () => {
  for (const row of rows.filter(r => r.kind !== 'scene_ground')) {
    const { width, height, at } = await pixels(row);
    const clear = (x, y) => x < 0 || y < 0 || x >= width || y >= height || at(x, y)[3] === 0;
    let bare = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (clear(x, y)) continue;
        const edge = clear(x - 1, y) || clear(x + 1, y) || clear(x, y - 1) || clear(x, y + 1);
        if (edge && at(x, y).subarray(0, 3).join() !== INK) bare++;
      }
    }
    assert.equal(bare, 0, row.slot);
  }
});

test('stations and the room are shaded pixel art, not flat fills', async () => {
  for (const row of rows.filter(r => r.kind === 'scene_ground' || (r.size[0] === 153 && r.slot !== 'lab_desk'))) {
    const { width, height, at } = await pixels(row);
    const colours = new Set();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) if (at(x, y)[3]) colours.add(at(x, y).subarray(0, 3).join());
    }
    assert.ok(colours.size >= 60, `${row.slot}: ${colours.size} colours`);
  }
});

// Card 628: the review asked for visible algae on the reef; the painted source has none.
test('the reef station shows green algae', async () => {
  const { width, height, at } = await pixels(rows.find(r => r.slot === 'lab_reef'));
  let green = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = at(x, y);
      if (a && g > r + 30 && g > b + 30) green++;
    }
  }
  assert.ok(green >= 120, `${green} green pixels`);
});
