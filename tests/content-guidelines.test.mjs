/**
 * Card #265 (WX-E11): docs/CONTENT_GUIDELINES.md and the NPC real-figure rules.
 * Rules (also in the doc): every NPC has a boolean `real`; a real NPC has a role and a why;
 * reserved ids (living people, Bwana Heri) stay out of region data until the owner answers #237/#238.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const ROOT = new URL('../', import.meta.url);
const DOC = fs.readFileSync(new URL('docs/CONTENT_GUIDELINES.md', ROOT), 'utf8');
const RESERVED = ['beiranvand', 'bai_yongkang', 'bwana_heri'];
const KINDS = ['historical', 'legendary', 'living', 'composite'];

export function npcProblems(npcs) {
  const problems = [];
  const seen = new Set();
  for (const n of npcs) {
    const label = n && (n.id || n.name) ? String(n.id || n.name) : '(unnamed)';
    if (!n || typeof n.real !== 'boolean') problems.push(`${label}: missing boolean real flag`);
    if (n && n.real === true) {
      if (!String(n.role || '').trim()) problems.push(`${label}: real figure without role`);
      if (!String(n.why || '').trim()) problems.push(`${label}: real figure without why note`);
    }
    if (n && n.kind !== undefined && !KINDS.includes(n.kind)) problems.push(`${label}: unknown kind ${n.kind}`);
    if (n && n.id) {
      if (seen.has(n.id)) problems.push(`${label}: duplicate id`);
      seen.add(n.id);
      if (RESERVED.some((r) => String(n.id).toLowerCase().includes(r))) problems.push(`${label}: reserved id (#237/#238 undecided)`);
    }
  }
  return problems;
}

function roster() {
  const m = DOC.match(/```json roster\n([\s\S]*?)```/);
  assert.ok(m, 'roster block missing from CONTENT_GUIDELINES.md');
  return JSON.parse(m[1]);
}

function findNpcArrays(value, out = [], depth = 0, seen = new Set()) {
  if (!value || typeof value !== 'object' || depth > 6 || seen.has(value)) return out;
  seen.add(value);
  for (const [k, v] of Object.entries(value)) {
    if (/^npcs$/i.test(k) && Array.isArray(v)) out.push(...v);
    else findNpcArrays(v, out, depth + 1, seen);
  }
  return out;
}

test('guidelines doc cites the rulings it stands on', () => {
  for (const ref of ['#111', '#226', '#276', '#286']) assert.ok(DOC.includes(ref), `doc must cite ${ref}`);
});

test('roster: non-empty, has real and fictional entries, every entry passes the rules', () => {
  const r = roster();
  assert.ok(r.length >= 5, 'roster should not be empty');
  assert.ok(r.some((n) => n.real === true) && r.some((n) => n.real === false), 'sentinel: need both real and fictional');
  assert.deepEqual(npcProblems(r), []);
  for (const n of r) assert.equal(n.likeness, 'none', `${n.id}: no likeness allowed`);
});

test('the five named real figures are in the roster as real with role and why', () => {
  const r = roster();
  for (const id of ['manco_capac', 'nasreddin_hodja', 'aesop', 'rumi', 'shaaban_robert']) {
    const n = r.find((x) => x.id === id);
    assert.ok(n, `${id} missing`);
    assert.equal(n.real, true);
  }
});

test('region data NPCs obey the same rules (currently none: sentinel above covers the checker)', async () => {
  const files = ['src/renderer/game/data/regions.js', 'src/renderer/game/data/altiplano.js'];
  const npcs = [];
  for (const f of files) {
    const mod = await import(new URL(f, ROOT).href);
    npcs.push(...findNpcArrays({ ...mod }));
  }
  assert.deepEqual(npcProblems(npcs), []);
});

test('mutation: the checker rejects bad records', () => {
  assert.ok(npcProblems([{ id: 'x', name: 'X' }]).length > 0, 'missing real flag must fail');
  assert.ok(npcProblems([{ id: 'x', real: true, role: 'mentor' }]).length > 0, 'real without why must fail');
  assert.ok(npcProblems([{ id: 'x', real: true, why: 'because' }]).length > 0, 'real without role must fail');
  assert.ok(npcProblems([{ id: 'bai_yongkang', real: true, role: 'r', why: 'w' }]).length > 0, 'reserved id must fail');
  assert.ok(npcProblems([{ id: 'a', real: false }, { id: 'a', real: false }]).length > 0, 'duplicate id must fail');
  assert.deepEqual(npcProblems([{ id: 'ok', real: false }]), []);
});
