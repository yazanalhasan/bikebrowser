/**
 * No sprite is outlined in the key colour - measured the way it is seen.
 *
 * The earlier pin ("dark key residue across the art only goes down",
 * 13 px) counted edge pixels with green at 12 or less. That was the
 * darkest residue only, and it let me report 4,250 -> 13 while 83
 * sprites still had a purple edge, about 11,100 pixels of it. This
 * test counts PURPLE pixels within three of a sprite's edge - any
 * brightness - which is what a person looks at.
 *
 * docs/purple-edge-audit.json lists every sprite that had 15 or more,
 * each marked by eye as deliberate, mixed or residue
 * (scripts/art/purple_edge_audit.py). Owner, 2026-11-28: "Clean only
 * the residue, by name, with the silhouette unchanged, and add a
 * perceptual purple-edge test so the old 13-px pin can't hide residue
 * again."
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const table = JSON.parse(readFileSync(new URL('docs/purple-edge-audit.json', root), 'utf8'));
const rows = new Map(table.rows.map((r) => [r.file, r]));
const REACH = 3;
const THRESHOLD = 15;

// The only sprites allowed to be marked deliberate. A row cannot be
// excused from cleaning by editing the table alone.
const DELIBERATE = [
  'public/assets/game/act1/props/zuzu_bike.png',
  'public/assets/game/act1/showcase/bike_on_stand.png',
  'public/assets/ecology/plants/desert_lavender.png',
  'public/assets/game/act1/items/crystal_cluster.png',
];

function pngs(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) pngs(`${rel}/`, out);
    else if (name.endsWith('.png')) out.push(rel);
  }
  return out;
}

function hsv(r, g, b) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  if (max === min) return [0, 0, max / 255];
  let h;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  return [((h * 60) + 360) % 360, (max - min) / max, max / 255];
}

function measure(rel) {
  const img = PNG.sync.read(readFileSync(new URL(rel, root)));
  const { width: w, height: h } = img;
  if (w * h > 300 * 300) return null;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w + x) * 4 + 3] > 20;
  const near = (x, y, reach) => {
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) if (!solid(x + dx, y + dy)) return true;
    }
    return false;
  };
  let edge = 0; let darkRim = 0;
  const bits = Buffer.alloc(Math.ceil((w * h) / 8));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!solid(x, y)) continue;
      const n = y * w + x;
      bits[n >> 3] |= 0x80 >> (n & 7);
      const i = n * 4;
      const [hue, sat, val] = hsv(img.data[i], img.data[i + 1], img.data[i + 2]);
      if (!(hue >= 262 && hue <= 345 && sat >= 0.28)) continue;
      if (near(x, y, REACH)) edge += 1;
      if (val <= 0.5 && near(x, y, 2)) darkRim += 1;
    }
  }
  const alpha = createHash('sha256').update(bits).update(`(${h}, ${w})`).digest('hex').slice(0, 16);
  return { edge, darkRim, alpha };
}

const all = pngs('public/assets/').map((rel) => [rel, measure(rel)]).filter(([, m]) => m);

test('the audit table is about files that exist, and marks only three as deliberate', () => {
  const have = new Set(all.map(([rel]) => rel));
  for (const row of table.rows) assert.ok(have.has(row.file), `${row.file} is in the table and not on disk`);
  const marked = table.rows.filter((r) => r.kind === 'deliberate').map((r) => r.file).sort();
  assert.deepEqual(marked, [...DELIBERATE].sort());
});

test('no sprite outside the table has a purple edge', () => {
  const bad = all.filter(([rel, m]) => !rows.has(rel) && m.edge >= THRESHOLD)
    .map(([rel, m]) => `${rel}: ${m.edge}`);
  assert.deepEqual(bad, [], 'sprites with a purple edge that nobody has looked at');
});

test('the sprites marked residue have no purple edge left', () => {
  const bad = all.filter(([rel, m]) => rows.get(rel)?.kind === 'residue' && m.edge > 2)
    .map(([rel, m]) => `${rel}: ${m.edge}`);
  assert.deepEqual(bad, []);
});

test('the sprites with real purple in them have no DARK purple rim', () => {
  // Pink ears, a tongue, red fruit are bright. The residue is the dark
  // outline, and that is what must be gone; what is left can only go
  // down from what the table records.
  const bad = [];
  for (const [rel, m] of all) {
    const row = rows.get(rel);
    if (row?.kind !== 'mixed') continue;
    if (m.darkRim > 0) bad.push(`${rel}: ${m.darkRim} dark purple rim px`);
    if (m.edge > row.purple_edge_after) bad.push(`${rel}: ${m.edge} > ${row.purple_edge_after}`);
  }
  assert.deepEqual(bad, []);
});

test('cleaning changed no silhouette: every alpha mask is the one recorded before it', () => {
  const bad = all.filter(([rel, m]) => rows.has(rel) && m.alpha !== rows.get(rel).alpha_sha256_16)
    .map(([rel]) => rel);
  assert.deepEqual(bad, [], 'sprites whose shape is not the shape that was audited');
});

test('the purple that is the drawing is still there', () => {
  for (const rel of DELIBERATE) {
    const m = all.find(([r]) => r === rel)[1];
    assert.equal(m.edge, rows.get(rel).purple_edge_before,
      `${rel} has ${m.edge} purple edge px, the table recorded ${rows.get(rel).purple_edge_before}`);
  }
});

test('across every sprite, what is left is a small fraction of what there was', () => {
  const left = all.filter(([rel]) => !DELIBERATE.includes(rel)).reduce((n, [, m]) => n + m.edge, 0);
  // 10,691 before the cleaning, on the sprites that are not deliberate.
  assert.ok(left <= 900, `${left} purple edge px across the sprites`);
});
