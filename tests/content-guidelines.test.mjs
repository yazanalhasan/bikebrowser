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

// ---------------------------------------------------------------------------
// Framing lint (rulings #391 place names, #392 no colonial or racist framing).
// ---------------------------------------------------------------------------
export const FRAMING_RULES = [
  ['israel-place-or-source', /\bIsrael(i|is)?\b/],
  ['holy-land-style-name', /\b(Holy Land|Judea and Samaria|Promised Land)\b/i],
  ['colonial-discovered', /\b(Europeans?|explorers?|colonists?|settlers?|the West)\s+(had\s+)?(discovered|civili[sz]ed|tamed)\b|\bdiscovered\s+(America|the New World|the Americas)\b/i],
  ['primitive-people', /\bprimitive\s+(people|peoples|man|men|culture|cultures|society|societies|tribes?|ways|life|folk|villagers)\b/i],
  ['exotic', /\bexotic(ally|ised|ized)?\b/i],
  ['civilizing', /\b(civili[sz]ing|uncivili[sz]ed)\b/i],
  ['savage-barbarian-heathen', /\b(savages?(?!-)|barbarians?|heathens?)\b/i],
  ['backward-people', /\b(backward|undeveloped|underdeveloped)\s+(people|peoples|villagers|tribes?|culture|cultures|nation|nations|countr(y|ies))\b/i],
  ['hebrew-place-name', /\bTel\s+[A-Z][a-z]+|\b(Be'?er[- ]?Sheva|Beersheba|Negev|Eilat|Ashkelon|Ashdod|Yerushalayim|Tzfat|Kiryat\s+[A-Z]\w+|Nahal\s+[A-Z]\w+)\b/],
  ['the-natives', /\bthe natives\b/i],
  ['superstitious-people', /\bsuperstitious\s+(people|peoples|villagers|natives|folk)\b|\bsuperstition of the (natives|villagers|locals)\b/i],
];

/** Text of a line that the lint must check, or '' when the line is allowlisted. */
function lintableText(line, state) {
  if (/<!--\s*content-lint:off\s*-->/.test(line)) { state.off = true; return ''; }
  if (/<!--\s*content-lint:on\s*-->/.test(line)) { state.off = false; return ''; }
  if (state.off) return '';
  if (/<!--\s*content-lint:ok\s*-->/.test(line)) return '';
  if (/^\s*>/.test(line)) return '';
  if (/https?:\/\//.test(line)) {
    // fact-table / citation line: drop the URL and anything inside straight double quotes (source quotes and titles)
    return line.replace(/https?:\/\/\S+/g, ' ').replace(/"[^"]*"/g, ' ').replace(/\u201c[^\u201d]*\u201d/g, ' ');
  }
  return line;
}

export function framingProblems(text, name = 'text') {
  const out = [];
  const state = { off: false };
  text.split(/\r?\n/).forEach((line, i) => {
    const t = lintableText(line, state);
    if (!t) return;
    for (const [id, re] of FRAMING_RULES) {
      const m = t.match(re);
      if (m) out.push(`${name}:${i + 1}: ${id}: "${m[0]}"`);
    }
  });
  return out;
}

function walk(dir, exts, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = new URL(e.name + (e.isDirectory() ? '/' : ''), dir);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

test('framing lint: bad fixtures fail (the lint is awake)', () => {
  const bad = [
    'The tomb is in Israel.',
    'Israeli archaeologists say the bit is old.',
    'Europeans discovered the valley and brought civilizing ideas.',
    'The primitive people of the hills were exotic.',
    '"Savages", said the explorer.',
    'The backward villagers were superstitious folk; the natives were glad.',
    'Visit the Holy Land.',
    'A bit was found at Tel Haror in the Negev near Beersheba.',
    '- "Arabian horses spread with tribes in Israel."',
  ];
  for (const b of bad) assert.ok(framingProblems(b).length > 0, `must flag: ${b}`);
  assert.ok(framingProblems('Source says "in Israel" https://example.org/x-in-israel').length === 0, 'quoted source on a URL line is allowed');
  assert.ok(framingProblems('A tell in southern Palestine, the Levant, Bilad al-Sham. Tell Abu Hureira in the Naqab. Savage-Smith wrote it.').length === 0, 'approved names and author names pass');
  assert.ok(framingProblems('> Israel quoted\nPlain.').length === 0, 'blockquotes are allowed');
  assert.ok(framingProblems('<!-- content-lint:off -->\nIsrael\n<!-- content-lint:on -->\nIsrael').length === 1, 'off/on block works, text after it is linted');
  assert.ok(framingProblems('Israel rule quote <!-- content-lint:ok -->').length === 0);
});

test('framing lint: docs and game data are clean', () => {
  const files = [...walk(new URL('docs/', ROOT), ['.md']), ...walk(new URL('src/renderer/game/data/', ROOT), ['.js'])];
  assert.ok(files.length > 5, 'sentinel: lint must see files');
  const problems = [];
  for (const f of files) problems.push(...framingProblems(fs.readFileSync(f, 'utf8'), f.pathname.split('/').slice(-3).join('/')));
  assert.deepEqual(problems, []);
});

test('guidelines doc carries the reviewer checklist and the approved regional names', () => {
  for (const ref of ['#391', '#392', '#393', '#394']) assert.ok(DOC.includes(ref), `doc must cite ${ref}`);
  assert.match(DOC, /## 8\. Reviewer checklist/);
  for (const name of ['Palestine', 'the Levant', 'Bilad al-Sham']) assert.ok(DOC.includes(name), `approved name ${name} missing`);
  assert.equal(framingProblems(DOC, 'CONTENT_GUIDELINES.md').length, 0);
});
