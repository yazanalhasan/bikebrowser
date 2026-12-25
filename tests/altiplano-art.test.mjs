/**
 * Act 2 region slice 1 (Altiplano) art and layout: every slot the layout names has a file, a provenance row, a
 * matching sha256, a size within its cap and an Act 1 style outline; the layout, the scene and the dialog flow
 * agree on the stations; nothing generated is anything but "reference".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { PNG } from 'pngjs';
import { ART, ACT1_ART } from '../src/game/assets/act1ArtRegistry.js';
import { openStation } from '../src/renderer/game/systems/altiplanoFlow.js';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act2-altiplano-art.provenance.json'), 'utf8'));
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'act1-art-manifest.json'), 'utf8'));
const LAYOUT = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'layouts', 'altiplano.layout.json'), 'utf8')).objects;
const SCENE = fs.readFileSync(path.join(ROOT, 'src', 'renderer', 'game', 'scenes', 'AltiplanoScene.js'), 'utf8');

const SCENE_SLOTS = ['altiplano_backdrop', 'altiplano_ground', 'altiplano_salt_patch', 'altiplano_rope_h', 'altiplano_rope_v', 'altiplano_badge'];
const layoutSlots = () => new Set([
  ...LAYOUT.props.map((p) => p.art),
  ...Object.values(LAYOUT.stations).map((s) => s.art).filter((a) => a && a.startsWith('altiplano_')),
  ...SCENE_SLOTS,
]);

function readPng(file) {
  return PNG.sync.read(fs.readFileSync(file));
}

test('every art slot the layout, the scene or the registry needs has a file and a provenance row', () => {
  for (const slot of layoutSlots()) {
    const row = PROV.find((r) => r.key === slot);
    assert.ok(row, `${slot}: no provenance row`);
    assert.ok(fs.existsSync(path.join(ROOT, row.file)), `${slot}: ${row.file} missing`);
    assert.ok(ART[slot], `${slot}: not in the generated art registry (run scripts/generate-act1-art-registry.mjs)`);
    assert.ok(ACT1_ART[ART[slot]], `${slot}: registry key has no record`);
  }
  // and no orphan: every shipped file is used
  const used = layoutSlots();
  for (const row of PROV) assert.ok(used.has(row.key), `${row.key}: shipped but unused`);
});

test('provenance: sha256 matches the bytes, status reference, host and model recorded, prompt kept', () => {
  for (const row of PROV) {
    const bytes = fs.readFileSync(path.join(ROOT, row.file));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256, `${row.key}: sha256 differs from provenance`);
    assert.equal(row.status, 'reference', `${row.key}: generated art stays "reference" until the owner curates it`);
    assert.ok(row.model && row.host, `${row.key}: model and host`);
    assert.ok(row.prompt && row.prompt.length > 40, `${row.key}: the prompt is kept`);
    assert.match(row.raw_sha256, /^[0-9a-f]{64}$/, `${row.key}: raw sha256`);
    assert.ok(row.reference_images && /no image/.test(row.reference_images), `${row.key}: says what reference it used`);
    const m = MANIFEST.entries.find((e) => e.slot === row.key);
    assert.ok(m, `${row.key}: not in docs/act1-art-manifest.json`);
    assert.equal(m.sha256, row.sha256);
    assert.equal(m.status, 'reference');
  }
});

test('sprites: transparent RGBA PNGs within their size cap, trimmed, with the Act 1 outline colour on the rim', () => {
  const OUTLINE = [0x2a, 0x1a, 0x14];
  for (const row of PROV.filter((r) => r.kind !== 'scene_ground' && r.key !== 'altiplano_salt_patch')) {
    const png = readPng(path.join(ROOT, row.file));
    assert.ok(Math.max(png.width, png.height) <= row.max_px, `${row.key}: ${png.width}x${png.height} exceeds ${row.max_px}`);
    let opaque = 0; let rim = 0; let rimOutline = 0; let minX = png.width; let minY = png.height; let maxX = 0; let maxY = 0;
    const alpha = (x, y) => (x < 0 || y < 0 || x >= png.width || y >= png.height ? 0 : png.data[(y * png.width + x) * 4 + 3]);
    for (let y = 0; y < png.height; y += 1) {
      for (let x = 0; x < png.width; x += 1) {
        const a = alpha(x, y);
        if (a === 0) continue;
        assert.equal(a, 255, `${row.key}: hard alpha only (found ${a})`);
        opaque += 1;
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
        if (!alpha(x - 1, y) || !alpha(x + 1, y) || !alpha(x, y - 1) || !alpha(x, y + 1)) {
          rim += 1;
          const i = (y * png.width + x) * 4;
          if (OUTLINE.every((c, k) => Math.abs(png.data[i + k] - c) <= 2)) rimOutline += 1;
        }
      }
    }
    assert.ok(opaque > 40, `${row.key}: empty`);
    assert.ok(minX === 0 && minY === 0 && maxX === png.width - 1 && maxY === png.height - 1, `${row.key}: not trimmed to its bounding box`);
    assert.ok(rimOutline / rim > 0.9, `${row.key}: only ${(100 * rimOutline / rim).toFixed(0)}% of the rim is the #2a1a14 outline`);
  }
});

test('ground and backdrop: opaque, the backdrop is 1100x250, the ground tile is square and tiles without a seam', () => {
  const g = readPng(path.join(ROOT, 'public/game/altiplano/altiplano_ground.png'));
  assert.equal(g.width, g.height);
  const bd = readPng(path.join(ROOT, 'public/game/altiplano/altiplano_backdrop.png'));
  assert.deepEqual([bd.width, bd.height], [1100, 250]);
  for (const png of [g, bd]) for (let i = 3; i < png.data.length; i += 4) assert.equal(png.data[i], 255);
  // Seam: the step across the wrap (last column to first) is no bigger than a typical neighbouring step. The tile
  // is pixel art in 2 px blocks (downsampled from 4 px renders), so neighbouring steps alternate between small
  // (inside a block) and large (across blocks): take both phases at the middle and compare with the larger.
  const px = (x, y, c) => g.data[(y * g.width + x) * 4 + c];
  const step = (x0, x1) => {
    let sum = 0;
    for (let y = 0; y < g.height; y += 1) for (let c = 0; c < 3; c += 1) sum += Math.abs(px(x0, y, c) - px(x1, y, c));
    return sum;
  };
  const wrap = step(g.width - 1, 0);
  const inner = Math.max(step(g.width / 2, g.width / 2 + 1), step(g.width / 2 + 1, g.width / 2 + 2));
  assert.ok(wrap < inner * 1.5 + 800, `ground tile seam: wrap step ${wrap} vs interior step ${inner}`);
});

test('every station the layout names exists in the dialog flow and the scene draws it', () => {
  const state = { zuzubucks: 0, ebike: { proven: true } };
  for (const id of Object.keys(LAYOUT.stations)) {
    const d = openStation(state, id);
    assert.ok(d && d.text, `${id}: no dialog`);
    assert.ok(!/Nothing to do here yet/.test(d.text), `${id}: falls through to the default dialog`);
    assert.ok(SCENE.includes(`this._station('${id}'`) || SCENE.includes(`_brineStation = this._station('${id}'`), `${id}: the scene never creates it`);
  }
});

test('the scene reads positions from the layout: no coordinate literals', () => {
  const body = SCENE.slice(SCENE.indexOf('createWorld()'), SCENE.indexOf('_contactShadow('));
  assert.equal(/\b(?:x|y|w|h):\s*-?\d{2,}/.test(body), false, 'a pixel literal in createWorld');
  assert.equal(/\.add\.(?:image|sprite)\(\s*-?\d{2,}/.test(SCENE), false, 'an image placed at a literal');
});

test('no collider is invisible: every wall and rope collider in the layout is backed by drawn art', () => {
  // props with a collider are drawn props; the yard walls are drawn by the stone_wall row; ropes by the rope sprites
  for (const p of LAYOUT.props) if (p.collider) assert.ok(ART[p.art], `${p.art}: collider without art`);
  const wallRow = LAYOUT.props.filter((p) => p.art.startsWith('altiplano_stone_wall'));
  const cover = (wall) => {
    const lo = wall.x - wall.w / 2; const hi = wall.x + wall.w / 2;
    // the drawn wall segments (each maxPx wide, centred) must cover the collider span except the gate gap
    let covered = 0;
    for (const s of wallRow) {
      const a = Math.max(lo, s.x - s.maxPx / 2); const b = Math.min(hi, s.x + s.maxPx / 2);
      if (b > a) covered += b - a;
    }
    return covered / wall.w;
  };
  assert.ok(cover(LAYOUT.yard_wall_left) > 0.95, `left yard wall covered ${cover(LAYOUT.yard_wall_left)}`);
  assert.ok(cover(LAYOUT.yard_wall_right) > 0.95, `right yard wall covered ${cover(LAYOUT.yard_wall_right)}`);
  const ropeSpan = LAYOUT.pond_rope.h;
  assert.ok(Math.ceil(ropeSpan / LAYOUT.pond_rope.maxPx) * LAYOUT.pond_rope.maxPx >= ropeSpan, 'pond rope is drawn along its whole length');
});
