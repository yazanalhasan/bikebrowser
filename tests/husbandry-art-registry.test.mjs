/**
 * Husbandry sprite art (cards #339-#342): every group contract in src/renderer/game/data/husbandry*Art.js is checked
 * (file within cap, transparent trimmed PNG, provenance row, sha256, manifest entry, registry key, Act 1 gates zero),
 * and every animal has an idle and an action frame. Identical in every husbandry art branch: it scans what is present.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { checkArtSet } from './helpers/artSetChecks.mjs';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(ROOT, 'src', 'renderer', 'game', 'data');
const files = fs.readdirSync(dataDir).filter((f) => /^husbandry\w*Art\.js$/.test(f)).sort();

test('at least one husbandry art group is present', () => {
  assert.ok(files.length >= 1);
});

for (const f of files) {
  const mod = await import(url.pathToFileURL(path.join(dataDir, f)).href);
  const slotsName = Object.keys(mod).find((k) => k.endsWith('_ART_SLOTS'));
  const dirName = Object.keys(mod).find((k) => k.endsWith('_ART_DIR'));
  const slots = mod[slotsName];
  const dir = mod[dirName];
  const group = dir.split('/').pop();
  checkArtSet({
    name: `husbandry-${group}`, slots, dir, prefix: 'husbandry', minSlots: 4,
    provenance: `docs/husbandry-${group}-art.provenance.json`, gates: `docs/husbandry-${group}-art.gates.json`,
  });
  test(`husbandry-${group}: every animal has an idle frame and an action frame`, () => {
    const animals = new Set(slots.map((s) => s.key.replace(/^hus_/, '').replace(/_(idle|act)$/, '')));
    for (const a of animals) {
      assert.ok(slots.some((s) => s.key === `hus_${a}_idle`), `${a}: no idle frame`);
      assert.ok(slots.some((s) => s.key === `hus_${a}_act`), `${a}: no action frame`);
    }
  });
}
