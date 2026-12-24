/**
 * Act 2 Build 2 (e-bike) art: every contract key has a file that is a transparent,
 * trimmed PNG within its size cap, a provenance row, a sha256 that matches the bytes,
 * and a registry entry the preloader loads (WS-B <-> WS-A contract).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { pngAlphaBounds } from '../scripts/lib/pngAlphaBounds.mjs';
import { ART, ACT1_ART, ACT1_IMAGE_LOADS } from '../src/game/assets/act1ArtRegistry.js';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act2-ebike-art.provenance.json'), 'utf8'));
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act1-art-manifest.json'), 'utf8'));

// The minimum key list from the build plan; the contract file (when present) must not ask for more.
const PLAN_KEYS = [
  'ebike_frame', 'ebike_motor_hub', 'ebike_battery_pack', 'ebike_controller', 'ebike_charger',
  'ebike_display', 'ebike_wiring_loom', 'ebike_workbench_overlay', 'ebike_complete_side',
  'icon_battery_full', 'icon_battery_mid', 'icon_battery_low', 'icon_charge', 'icon_range', 'icon_motor_temp',
];

async function contractSlots() {
  const file = path.join(ROOT, 'src', 'renderer', 'game', 'data', 'ebikeArt.js');
  if (!fs.existsSync(file)) return PLAN_KEYS.map((key) => ({ key, file: `${key}.png`, kind: key.startsWith('icon_') ? 'icon' : 'prop', maxPx: null }));
  const mod = await import(url.pathToFileURL(file).href);
  return mod.EBIKE_ART_SLOTS;
}

test('every e-bike contract key has a provenance row, a file, a size cap and a matching sha256', async () => {
  const slots = await contractSlots();
  assert.ok(slots.length >= PLAN_KEYS.length, 'contract shrank below the plan minimum');
  for (const slot of slots) {
    const row = PROV.find((r) => r.key === slot.key);
    assert.ok(row, `${slot.key}: no provenance row`);
    const file = path.join(ROOT, 'public', 'game', 'ebike', slot.file);
    assert.ok(fs.existsSync(file), `${slot.key}: ${slot.file} missing`);
    const bytes = fs.readFileSync(file);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256, `${slot.key}: sha256 differs from provenance`);
    assert.equal(row.status, 'reference', `${slot.key}: generated art stays "reference" until curated`);
    assert.ok(row.origin === 'generated' || row.origin === 'authored', `${slot.key}: origin`);
    assert.ok(row.date && row.source, `${slot.key}: provenance needs date and source`);
    if (row.origin === 'generated') {
      for (const f of ['seed', 'prompt', 'model', 'loras', 'workflow', 'raw_sha256']) {
        assert.ok(row[f] !== null && row[f] !== undefined, `${slot.key}: generated provenance lacks ${f}`);
      }
      assert.equal(row.gpu_index, 1, `${slot.key}: generated on a GPU other than GPU1`);
    }
    // PNG: 8-bit RGBA, size within the cap, transparent border
    assert.equal(bytes.toString('latin1', 1, 4), 'PNG', `${slot.key}: not a PNG`);
    const w = bytes.readUInt32BE(16);
    const h = bytes.readUInt32BE(20);
    assert.equal(bytes[25], 6, `${slot.key}: must be RGBA (colour type 6)`);
    const cap = slot.maxPx ?? row.max_px;
    assert.ok(Math.max(w, h) <= cap, `${slot.key}: ${w}x${h} exceeds maxPx ${cap}`);
    if (slot.kind === 'icon') assert.deepEqual([w, h], [32, 32], `${slot.key}: icons are 32x32`);
    const { trim } = pngAlphaBounds(file);
    if (slot.kind === 'prop') assert.deepEqual(trim, [0, 0, 0, 0], `${slot.key}: prop not trimmed to its bbox`);
    assert.deepEqual([w, h], row.size, `${slot.key}: size differs from provenance`);
  }
});

test('the e-bike keys are registered so the preloader loads them', async () => {
  const slots = await contractSlots();
  const loads = new Set(ACT1_IMAGE_LOADS.map((l) => l.key));
  for (const { key } of slots) {
    const tex = ART[key];
    assert.ok(tex, `ART.${key} is not registered`);
    assert.ok(ACT1_ART[tex], `${key}: texture ${tex} has no registry record`);
    assert.ok(loads.has(tex), `${key}: texture ${tex} is not in the preload list`);
    assert.ok(ACT1_ART[tex].path.startsWith('game/ebike/'), `${key}: wrong path ${ACT1_ART[tex].path}`);
    const entry = MANIFEST.entries.find((e) => e.slot === key);
    assert.ok(entry, `${key}: no manifest entry`);
    assert.ok(entry.provenance && entry.qa?.score >= 4, `${key}: manifest entry lacks provenance or QA`);
  }
});

test('sprites carry no printed text: provenance prompts forbid it and none asks for it', () => {
  for (const row of PROV.filter((r) => r.origin === 'generated')) {
    assert.match(row.negative_prompt, /text/, `${row.key}: negative prompt must exclude text`);
    assert.doesNotMatch(row.prompt, /\b(label reading|says|writing on|logo of)\b/i, row.key);
  }
});
