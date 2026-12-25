/**
 * Card CAP-0 (#387): docs/SPACE_CAPSTONE.md is a design pack with machine-checked schema blocks.
 * The two JSON blocks are the contract for targetWorlds.js (#370) and geneModules.js (#371);
 * the task table must carry Depends-on / acceptance / Verify on every row (board protocol).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import REGIONS from '../src/renderer/game/data/regions.js';
import { GENES } from '../src/renderer/game/data/biology.js';

const DOC = fs.readFileSync(new URL('../docs/SPACE_CAPSTONE.md', import.meta.url), 'utf8');
const CONDITIONS = ['cold', 'heat', 'thin_air', 'dim_light', 'radiation', 'salt', 'dryness', 'poor_soil'];
const WORLD_REQUIRED = ['id', 'name', 'invented', 'difficulty', 'realAnchor', 'conditions', 'swing', 'hazards', 'nativeLife', 'protectionClass', 'avoidZones', 'dayNightMinutes', 'kidText'];
const MODULE_REQUIRED = ['id', 'name', 'invented', 'regionId', 'lesson', 'existingGeneId', 'gains', 'upkeep', 'conflicts', 'unlockedBy', 'realIdea', 'selectionKnob', 'kidText'];
const WORLD_REGIONS = ['andes', 'turkish', 'persian', 'arabian', 'swahili', 'chinese'];

function block(name) {
  const m = DOC.match(new RegExp('```json ' + name + '\\n([\\s\\S]*?)```'));
  assert.ok(m, `json block "${name}" missing`);
  return JSON.parse(m[1]);
}

export function worldProblems(worlds) {
  const p = [];
  const ids = new Set();
  for (const w of worlds) {
    for (const k of WORLD_REQUIRED) if (!(k in w)) p.push(`${w.id}: missing ${k}`);
    if (ids.has(w.id)) p.push(`${w.id}: duplicate id`);
    ids.add(w.id);
    if (w.invented !== true) p.push(`${w.id}: must be flagged invented`);
    for (const c of CONDITIONS) {
      const v = w.conditions?.[c];
      if (!(typeof v === 'number' && v >= 0 && v <= 100)) p.push(`${w.id}: condition ${c} not 0-100`);
    }
    for (const c of Object.keys(w.conditions || {})) if (!CONDITIONS.includes(c)) p.push(`${w.id}: unknown condition ${c}`);
    if (w.nativeLife === 'unknown' && w.protectionClass !== 'sealed-only') p.push(`${w.id}: unknown native life must be sealed-only`);
    for (const f of w.realAnchor?.facts || []) {
      if (f.opened !== true || !/^https:\/\//.test(f.source || '')) p.push(`${w.id}: real fact ${f.key} lacks an opened https source`);
    }
  }
  return p;
}

export function moduleProblems(modules, regionIds, geneIds) {
  const p = [];
  const ids = new Set(modules.map((m) => m.id));
  if (ids.size !== modules.length) p.push('duplicate module id');
  for (const m of modules) {
    for (const k of MODULE_REQUIRED) if (!(k in m)) p.push(`${m.id}: missing ${k}`);
    if (!regionIds.includes(m.regionId)) p.push(`${m.id}: unknown region ${m.regionId}`);
    if (m.existingGeneId !== null && !geneIds.includes(m.existingGeneId)) p.push(`${m.id}: unknown gene ${m.existingGeneId}`);
    if (!(typeof m.upkeep === 'number' && m.upkeep > 0)) p.push(`${m.id}: needs a positive upkeep`);
    for (const c of Object.keys(m.gains || {})) if (!CONDITIONS.includes(c)) p.push(`${m.id}: unknown condition ${c}`);
    for (const c of m.conflicts || []) if (!ids.has(c)) p.push(`${m.id}: conflict with unknown module ${c}`);
    if (m.unlockedBy?.regionId !== m.regionId) p.push(`${m.id}: unlockedBy region differs`);
  }
  return p;
}

test('doc cites the rulings and has every required section', () => {
  for (const ref of ['#283', '#284', '#286', '#276', '#363']) assert.ok(DOC.includes(ref), `cite ${ref}`);
  for (const h of ['## 3. Target worlds', '## 4. Directed evolution', '## 5. Each region', '## 6. Scoring', '## 7. Planetary-protection', '## 9. Data fields', '## 10. Art and audio', '## 11. Real facts', '## 12. Ready task list']) {
    assert.ok(DOC.includes(h), `missing section ${h}`);
  }
});

test('worlds block: valid, 4 worlds, one sealed-only, real anchors carry opened sources', () => {
  const worlds = block('worlds');
  assert.ok(worlds.length >= 4);
  assert.ok(worlds.some((w) => w.protectionClass === 'sealed-only'));
  assert.ok(worlds.some((w) => w.realAnchor) && worlds.some((w) => !w.realAnchor), 'sentinel: real and invented both present');
  assert.deepEqual(worldProblems(worlds), []);
});

test('modules block: valid, links to real region ids and GENES, every world region has a module', () => {
  const modules = block('modules');
  const regionIds = REGIONS.map((r) => r.id);
  assert.deepEqual(moduleProblems(modules, regionIds, Object.keys(GENES)), []);
  for (const r of WORLD_REGIONS) assert.ok(modules.some((m) => m.regionId === r), `no module for ${r}`);
  assert.ok(modules.some((m) => m.existingGeneId), 'sentinel: at least one module reuses GENES');
});

test('trade-offs are present in data: a module with a negative gain, a conflict pair and a partner risk', () => {
  const modules = block('modules');
  assert.ok(modules.some((m) => Object.values(m.gains).some((v) => v < 0)));
  assert.ok(modules.some((m) => m.conflicts.length > 0));
  assert.ok(modules.some((m) => m.partnerRisk));
});

test('task table: every row has agent, Depends-on, acceptance and Verify; dependencies resolve and are acyclic', () => {
  const sec = DOC.split('## 12. Ready task list')[1].split('## 13.')[0];
  const rows = sec.split('\n').filter((l) => /^\| #\d+ /.test(l)).map((l) => l.split('|').map((c) => c.trim()).slice(1, -1));
  assert.ok(rows.length >= 18, `expected >= 18 task rows, got ${rows.length}`);
  const own = new Set(rows.map((r) => r[0].match(/^#(\d+)/)[1]));
  const edges = new Map();
  for (const [card, agent, prio, branch, dep, acc, ver] of rows) {
    const id = card.match(/^#(\d+)/)[1];
    assert.ok(agent && prio && branch, `${card}: agent/priority/branch`);
    assert.ok(/^none$|^#\d+(, #\d+)*$/.test(dep), `${card}: Depends-on must be none or #ids, got "${dep}"`);
    assert.ok(acc.length > 20, `${card}: acceptance missing`);
    assert.ok(ver.length > 10, `${card}: Verify missing`);
    edges.set(id, dep === 'none' ? [] : dep.split(', ').map((d) => d.slice(1)).filter((d) => own.has(d)));
  }
  const state = new Map();
  const visit = (n) => {
    if (state.get(n) === 1) throw new Error(`dependency cycle at #${n}`);
    if (state.get(n) === 2) return;
    state.set(n, 1);
    for (const d of edges.get(n) || []) visit(d);
    state.set(n, 2);
  };
  for (const n of edges.keys()) visit(n);
});

test('mutation: the checkers reject bad data', () => {
  const worlds = block('worlds');
  const broken = structuredClone(worlds);
  delete broken[0].conditions.cold;
  assert.ok(worldProblems(broken).length > 0, 'missing condition must fail');
  const unsealed = structuredClone(worlds);
  unsealed.find((w) => w.nativeLife === 'unknown').protectionClass = 'open-with-checks';
  assert.ok(worldProblems(unsealed).length > 0, 'unknown native life must be sealed-only');
  const noSource = structuredClone(worlds);
  noSource[0].realAnchor.facts[0].opened = false;
  assert.ok(worldProblems(noSource).length > 0, 'unopened real fact must fail');
  const modules = block('modules');
  const bad = structuredClone(modules);
  bad[0].regionId = 'atlantis';
  assert.ok(moduleProblems(bad, REGIONS.map((r) => r.id), Object.keys(GENES)).length > 0);
  const badGene = structuredClone(modules);
  badGene.find((m) => m.existingGeneId).existingGeneId = 'nope';
  assert.ok(moduleProblems(badGene, REGIONS.map((r) => r.id), Object.keys(GENES)).length > 0);
});
