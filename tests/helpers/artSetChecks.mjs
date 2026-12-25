/**
 * Shared checks for a registered art set (husbandry groups, Andes zones, Andes upgrade icons):
 * every contract key has a file within its size cap, a provenance row, a sha256 that matches the bytes,
 * a manifest entry (status reference) and a registry key the preloader loads; sprites/icons are transparent
 * and trimmed; the Act 1 purple / key-residue gate numbers are recorded and zero.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { PNG } from 'pngjs';
import { ART, ACT1_IMAGE_LOADS } from '../../src/game/assets/act1ArtRegistry.js';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act1-art-manifest.json'), 'utf8'));

/** set = { name, slots, dir (under public/), provenance, gates (or null), prefix, minSlots } */
export function checkArtSet(set) {
  const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, set.provenance), 'utf8'));
  const loads = JSON.stringify(ACT1_IMAGE_LOADS);

  test(`${set.name}: every contract key has a provenance row, a file, a size cap and a matching sha256`, () => {
    assert.ok(set.slots.length >= set.minSlots, `${set.name}: contract has ${set.slots.length} slots, needs >= ${set.minSlots}`);
    assert.equal(PROV.length, set.slots.length, 'provenance rows == contract slots');
    for (const slot of set.slots) {
      const row = PROV.find((r) => r.key === slot.key);
      assert.ok(row, `${slot.key}: no provenance row`);
      assert.equal(row.status, 'reference');
      assert.ok(['authored', 'generated'].includes(row.origin));
      const file = path.join(ROOT, 'public', set.dir, slot.file);
      assert.ok(fs.existsSync(file), `${slot.file} missing`);
      const bytes = fs.readFileSync(file);
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256, `${slot.key}: sha256 differs from provenance`);
      const png = PNG.sync.read(bytes);
      assert.ok(Math.max(png.width, png.height) <= slot.maxPx, `${slot.key}: ${png.width}x${png.height} over ${slot.maxPx}`);
      if (slot.kind === 'icon') {
        assert.deepEqual([png.width, png.height], [32, 32], `${slot.key}: icons are 32x32`);
      } else if (slot.kind === 'zone') {
        assert.ok(png.width >= 256 && png.height >= 128, `${slot.key}: zone backdrop too small`);
      } else {
        const a = (x, y) => png.data[(y * png.width + x) * 4 + 3];
        const edge = [
          [...Array(png.width).keys()].some((x) => a(x, 0) > 0),
          [...Array(png.width).keys()].some((x) => a(x, png.height - 1) > 0),
          [...Array(png.height).keys()].some((y) => a(0, y) > 0),
          [...Array(png.height).keys()].some((y) => a(png.width - 1, y) > 0),
        ];
        assert.deepEqual(edge, [true, true, true, true], `${slot.key}: not trimmed to its bounding box`);
        let transparent = 0;
        for (let i = 3; i < png.data.length; i += 4) if (png.data[i] === 0) transparent += 1;
        assert.ok(transparent > 0, `${slot.key}: no transparent pixel`);
      }
      if (row.origin === 'generated') {
        for (const k of ['prompt', 'seed', 'model', 'raw_sha256', 'gpu_index']) assert.ok(row[k] != null, `${slot.key}: generated but no ${k}`);
      }
    }
  });

  test(`${set.name}: registered in the manifest and loaded by the registry`, () => {
    for (const slot of set.slots) {
      const e = MANIFEST.entries.find((x) => x.slot === slot.key);
      assert.ok(e, `${slot.key}: not in the manifest`);
      assert.equal(e.status, 'reference');
      assert.equal(e.target_repo_path, `public/${set.dir}/${slot.file}`);
      assert.equal(ART[slot.key], `${set.prefix}.${slot.key}`, `${slot.key}: registry key`);
      assert.ok(loads.includes(`${set.dir}/${slot.file}`), `${slot.key}: not preloaded`);
    }
  });

  if (set.gates) {
    test(`${set.name}: the Act 1 purple / key-residue gates are recorded and every number is zero`, () => {
      const gates = JSON.parse(fs.readFileSync(path.join(ROOT, set.gates), 'utf8'));
      for (const slot of set.slots) {
        const g = gates[slot.file];
        assert.ok(g, `${slot.file}: no gate numbers recorded`);
        for (const [k, v] of Object.entries(g)) assert.equal(v, 0, `${slot.file}: ${k} = ${v}`);
      }
    });
  }
}
