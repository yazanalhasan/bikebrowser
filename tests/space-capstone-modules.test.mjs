import test from 'node:test';
import assert from 'node:assert/strict';
import { GENE_MODULES, getGeneModule, listGeneModules } from '../src/renderer/game/data/geneModules.js';
import { CONDITION_IDS } from '../src/renderer/game/data/targetWorlds.js';
import { GENES } from '../src/renderer/game/data/biology.js';
import { REGION_MAP } from '../src/renderer/game/data/regions.js';

const FIELDS = ['id', 'name', 'invented', 'regionId', 'lesson', 'existingGeneId', 'gains', 'upkeep',
  'conflicts', 'unlockedBy', 'realIdea', 'selectionKnob', 'kidText'];

test('there are eight modules with unique ids and every s9.2 field', () => {
  assert.equal(GENE_MODULES.length, 8);
  assert.equal(new Set(GENE_MODULES.map((m) => m.id)).size, 8);
  for (const m of GENE_MODULES) {
    for (const f of FIELDS) assert.ok(f in m, `${m.id} lacks ${f}`);
    assert.equal(m.invented, true);
    assert.match(m.kidText, /^Imagine /);
  }
});

test('regions and reused genes exist', () => {
  for (const m of GENE_MODULES) {
    assert.ok(REGION_MAP[m.regionId], `${m.id}: unknown region ${m.regionId}`);
    assert.ok(REGION_MAP[m.unlockedBy.regionId], `${m.id}: unknown unlock region`);
    assert.ok(m.unlockedBy.lesson);
    if (m.existingGeneId !== null) assert.ok(GENES[m.existingGeneId], `${m.id}: ${m.existingGeneId}`);
  }
});

test('effects use known conditions, every module costs upkeep, conflicts are mutual', () => {
  for (const m of GENE_MODULES) {
    assert.ok(m.upkeep > 0, `${m.id} is free`);
    const touched = [...Object.keys(m.gains), ...(m.partnerRisk?.loses ?? [])];
    for (const c of touched) assert.ok(CONDITION_IDS.includes(c), `${m.id}: ${c}`);
    for (const other of m.conflicts) assert.ok(getGeneModule(other)?.conflicts.includes(m.id));
  }
});

test('lookups are null-safe and the list is a copy', () => {
  assert.equal(getGeneModule('salt_shield').existingGeneId, 'water_retention');
  assert.equal(getGeneModule('nope'), null);
  listGeneModules().pop();
  assert.equal(listGeneModules().length, 8);
});
