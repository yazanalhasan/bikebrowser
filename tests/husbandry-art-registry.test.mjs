/**
 * Husbandry sprite groups (cards #336-#344): for every group that has a provenance file, every contract key has a
 * transparent PNG (tight, or with the group margin) within its size cap, a provenance row, a sha256 that matches the bytes, a manifest entry,
 * a registry key the preloader loads and zero Act 1 purple/key-residue numbers. Also: each animal has idle + action.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { PNG } from 'pngjs';
import { ART, ACT1_IMAGE_LOADS } from '../src/game/assets/act1ArtRegistry.js';

import { husbandryArtKey } from '../src/renderer/game/data/husbandryArt/husbandryArtKey.js';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act1-art-manifest.json'), 'utf8'));
const CONTRACTS = path.join(ROOT, 'src', 'renderer', 'game', 'data', 'husbandryArt');
const MARGIN = { canids: 1 }; // transparent px at left, top and right
const groups = fs.existsSync(CONTRACTS) ? fs.readdirSync(CONTRACTS).filter((f) => f.endsWith('Art.js')).map((f) => f.replace(/Art\.js$/, '')) : [];

test('husbandryArtKey: null for an unknown slot or an unloaded texture, the key otherwise', () => {
  assert.equal(husbandryArtKey('no_such_slot'), null);
  assert.equal(husbandryArtKey('lesson_cell_jar'), null, 'only husbandry.* keys');
  const anySlot = Object.keys(ART).find((k) => String(ART[k]).startsWith('husbandry.'));
  assert.ok(anySlot, 'no husbandry slot in the registry');
  assert.equal(husbandryArtKey(anySlot), ART[anySlot]);
  assert.equal(husbandryArtKey(anySlot, { textures: { exists: () => false } }), null);
  assert.equal(husbandryArtKey(anySlot, { textures: { exists: () => true } }), ART[anySlot]);
});

test('at least one husbandry art group is registered', () => {
  assert.ok(groups.length >= 1, 'no src/renderer/game/data/husbandryArt/<group>Art.js');
});

for (const group of groups) {
  test(`husbandry ${group}: files, provenance, size caps, margin, sha256, gates`, async () => {
    const { SLOTS } = await import(url.pathToFileURL(path.join(CONTRACTS, `${group}Art.js`)).href);
    const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', `husbandry-${group}-art.provenance.json`), 'utf8'));
    const gates = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', `husbandry-${group}-art.gates.json`), 'utf8'));
    assert.ok(SLOTS.length >= 2);
    const animals = new Map();
    for (const slot of SLOTS) {
      const row = PROV.find((r) => r.key === slot.key);
      assert.ok(row, `${slot.key}: no provenance row`);
      assert.equal(row.status, 'reference');
      assert.ok(['authored', 'generated'].includes(row.origin));
      if (row.origin === 'generated') for (const k of ['prompt', 'seed', 'model', 'raw_sha256']) assert.ok(row[k] != null, `${slot.key}: generated but no ${k}`);
      const file = path.join(ROOT, 'public', 'game', 'husbandry', group, slot.file);
      assert.ok(fs.existsSync(file), `${slot.file} missing`);
      const bytes = fs.readFileSync(file);
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256, `${slot.key}: sha256 differs`);
      const png = PNG.sync.read(bytes);
      assert.ok(Math.max(png.width, png.height) <= slot.maxPx, `${slot.key}: ${png.width}x${png.height} over ${slot.maxPx}`);
      // Feet sit on the bottom row (ground anchor). Left, top and right are tight, except groups that carry a
      // sampling margin (card #431: ChatGPT rejected canids whose noses, ears and tails touched the canvas edge).
      const pad = MARGIN[group] ?? 0;
      const a = (x, y) => png.data[(y * png.width + x) * 4 + 3];
      const xs = []; const ys = [];
      for (let y = 0; y < png.height; y += 1) for (let x = 0; x < png.width; x += 1) if (a(x, y) > 0) { xs.push(x); ys.push(y); }
      const clear = { left: Math.min(...xs), top: Math.min(...ys), right: png.width - 1 - Math.max(...xs), bottom: png.height - 1 - Math.max(...ys) };
      assert.deepEqual(clear, { left: pad, top: pad, right: pad, bottom: 0 }, `${slot.key}: wrong transparent margin`);
      assert.equal(png.colorType, 6, `${slot.key}: not an RGBA PNG`);
      const g = gates[slot.file];
      assert.ok(g, `${slot.file}: no gate numbers`);
      for (const [k, v] of Object.entries(g)) assert.equal(v, 0, `${slot.file}: ${k} = ${v}`);
      if (slot.animal) animals.set(slot.animal, (animals.get(slot.animal) ?? new Set()).add(slot.frame));
    }
    for (const [animal, frames] of animals) assert.deepEqual([...frames].sort(), ['action', 'idle'], `${animal}: needs idle + action`);
  });

  test(`husbandry ${group}: manifest entries and registry keys load`, async () => {
    const { SLOTS } = await import(url.pathToFileURL(path.join(CONTRACTS, `${group}Art.js`)).href);
    const loads = JSON.stringify(ACT1_IMAGE_LOADS);
    for (const slot of SLOTS) {
      const e = MANIFEST.entries.find((x) => x.slot === slot.key);
      assert.ok(e, `${slot.key}: not in the manifest`);
      assert.equal(e.status, 'reference');
      assert.equal(e.target_repo_path, `public/game/husbandry/${group}/${slot.file}`);
      assert.equal(ART[slot.key], `husbandry.${slot.key}`, `${slot.key}: registry key`);
      assert.ok(loads.includes(`game/husbandry/${group}/${slot.file}`), `${slot.key}: not preloaded`);
    }
  });
}
