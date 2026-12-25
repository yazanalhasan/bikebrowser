/**
 * Act 2 ecology-andes-part art: every contract key has a file that is a transparent,
 * trimmed PNG within its size cap, a provenance row, a sha256 that matches the bytes,
 * and a registry entry the preloader loads.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { PNG } from 'pngjs';
import { pngAlphaBounds } from '../scripts/lib/pngAlphaBounds.mjs';
import { ART, ACT1_IMAGE_LOADS } from '../src/game/assets/act1ArtRegistry.js';
import { ECOLOGY_ANDES_ART_SLOTS } from '../src/renderer/game/data/ecologyAndesArt.js';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act2-eco-altiplano-art.provenance.json'), 'utf8'));
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act1-art-manifest.json'), 'utf8'));

test('every ecology-andes contract key has a provenance row, a file, a size cap and a matching sha256', () => {
  assert.ok(ECOLOGY_ANDES_ART_SLOTS.length >= 7);
  for (const slot of ECOLOGY_ANDES_ART_SLOTS) {
    const row = PROV.find((r) => r.key === slot.key);
    assert.ok(row, `${slot.key}: no provenance row`);
    assert.equal(row.status, 'reference');
    assert.ok(['authored', 'generated'].includes(row.origin));
    const file = path.join(ROOT, 'public', 'game', 'ecology-andes', slot.file);
    assert.ok(fs.existsSync(file), `${slot.file} missing`);
    const bytes = fs.readFileSync(file);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256, `${slot.key}: sha256 differs from provenance`);
    const png = PNG.sync.read(bytes);
    assert.ok(Math.max(png.width, png.height) <= slot.maxPx, `${slot.key}: ${png.width}x${png.height} over ${slot.maxPx}`);
    const a = (x, y) => png.data[(y * png.width + x) * 4 + 3];
    const edge = [
      [...Array(png.width).keys()].some((x) => a(x, 0) > 0),
      [...Array(png.width).keys()].some((x) => a(x, png.height - 1) > 0),
      [...Array(png.height).keys()].some((y) => a(0, y) > 0),
      [...Array(png.height).keys()].some((y) => a(png.width - 1, y) > 0),
    ];
    // the five lamp states share one canvas (so the lamp never jumps), so only the other sprites are tight
    assert.deepEqual(edge, [true, true, true, true], `${slot.key}: not trimmed to its bounding box`);
    assert.equal(pngAlphaBounds(file).left ?? 0, 0);
    if (row.origin === 'generated') {
      for (const k of ['prompt', 'seed', 'model', 'raw_sha256']) assert.ok(row[k] != null, `${slot.key}: generated but no ${k}`);
    }
  }
});

test('ecology-andes art is registered in the manifest and loaded by the registry', () => {
  for (const slot of ECOLOGY_ANDES_ART_SLOTS) {
    const e = MANIFEST.entries.find((x) => x.slot === slot.key);
    assert.ok(e, `${slot.key}: not in the manifest`);
    assert.equal(e.status, 'reference');
    assert.equal(e.target_repo_path, `public/game/ecology-andes/${slot.file}`);
    assert.equal(ART[slot.key], `ecologyAndes.${slot.key}`, `${slot.key}: registry key`);
  }
  const loads = JSON.stringify(ACT1_IMAGE_LOADS);
  for (const slot of ECOLOGY_ANDES_ART_SLOTS) assert.ok(loads.includes(`game/ecology-andes/${slot.file}`), `${slot.key}: not preloaded`);
});

test('the Act 1 purple / key-residue gates are recorded and every number is zero', () => {
  const gates = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act2-eco-altiplano-art.gates.json'), 'utf8'));
  for (const slot of ECOLOGY_ANDES_ART_SLOTS) {
    const g = gates[slot.file];
    assert.ok(g, `${slot.file}: no gate numbers recorded`);
    for (const [k, v] of Object.entries(g)) assert.equal(v, 0, `${slot.file}: ${k} = ${v}`);
  }
});
