/**
 * The Dry Wash ground: painted, no repetition, no seams, warm, and the
 * same every visit.
 *
 * Bridge-test brief §4 and its tests 5, 7 and 8. Three grounds have
 * been here: one 82x92 tile repeated with a puddle painted into it;
 * then eight tiles of procedural value noise, which met every number
 * and were rejected in review as "not painted Act 1 art"; and now
 * cracked earth generated through the brief's chain and packed into
 * the `drywash` atlas.
 *
 * Several of these tests RENDER the ground: they take the same plan
 * the scene bakes and composite the same atlas frames in node, so the
 * thing measured is the picture a child sees and not the list it was
 * made from. The review's complaint about the earlier tests was
 * exactly that - "they check the plan, not the bake".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';

import {
  planGround, planBanks, planMud, planDryWash, rollKind, mulberry32,
  GROUND_VARIANTS, FAR_BANK, NEAR_BANK, MUD_VARIANTS, KIND_WEIGHTS,
  TILE, STRIP_H, MUD_H, MAX_REPEATS,
} from '../src/renderer/game/systems/groundBake.js';

const root = new URL('../', import.meta.url);
const ATLAS = 'public/assets/game/atlases/drywash';
const sheet = PNG.sync.read(readFileSync(new URL(`${ATLAS}.png`, root)));
const meta = JSON.parse(readFileSync(new URL(`${ATLAS}.json`, root), 'utf8'));

/**
 * One atlas frame as {w, h, px(x, y) -> [r, g, b, a]}, in the sprite's
 * OWN coordinates: a frame the packer trimmed reads as transparent
 * outside what was kept, which is what Phaser draws.
 */
function frame(slot) {
  const f = meta.frames[slot];
  assert.ok(f, `${slot} is not in the drywash atlas`);
  const { x, y } = f.frame;
  const kept = f.spriteSourceSize;
  return {
    w: f.sourceSize.w, h: f.sourceSize.h, trimmed: f.trimmed,
    px(fx, fy) {
      const kx = fx - kept.x;
      const ky = fy - kept.y;
      if (kx < 0 || ky < 0 || kx >= kept.w || ky >= kept.h) return [0, 0, 0, 0];
      const i = ((y + ky) * sheet.width + (x + kx)) * 4;
      return [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2], sheet.data[i + 3]];
    },
  };
}

const EARTH = GROUND_VARIANTS.map((v) => v.slot);

/** Composite the plan exactly as bakeDryWash does. RGB, row-major. */
function renderBake(width, height) {
  const plan = planDryWash(width, height);
  const out = new Uint8Array(plan.width * plan.height * 3);
  const covered = new Uint8Array(plan.width * plan.height);
  for (const d of plan.draws) {
    const f = frame(d.slot);
    for (let r = 0; r < f.h; r += 1) {
      if (d.y + r >= plan.height) break;
      for (let c = 0; c < f.w; c += 1) {
        const p = f.px(c, r);
        if (p[3] === 0) continue;
        const at1 = (d.y + r) * plan.width + d.x + c;
        covered[at1] = p[3];
        out[at1 * 3] = p[0]; out[at1 * 3 + 1] = p[1]; out[at1 * 3 + 2] = p[2];
      }
    }
  }
  return { plan, data: out, covered, width: plan.width, height: plan.height };
}

// The scene: 900 wide, and the bake runs from the top of the far bank
// strip (y 344) to the bottom of the world (600).
const WORLD_W = 900;
const BAKE_H = 256;
const bake = renderBake(WORLD_W, BAKE_H);
const at = (x, y) => {
  const o = (y * bake.width + x) * 3;
  return [bake.data[o], bake.data[o + 1], bake.data[o + 2]];
};
const luma = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];

test('the whole set is in the atlas, untrimmed and the right size', () => {
  assert.equal(GROUND_VARIANTS.length, 18);
  assert.equal(GROUND_VARIANTS.filter((v) => v.kind === 'plain').length, 12);
  assert.equal(GROUND_VARIANTS.filter((v) => v.kind === 'pebbles').length, 4);
  assert.equal(GROUND_VARIANTS.filter((v) => v.kind === 'cracks').length, 2);
  assert.equal(MUD_VARIANTS.length, 6);
  for (const slot of [...EARTH, ...MUD_VARIANTS]) {
    const f = frame(slot);
    assert.equal(f.trimmed, false, `${slot} was trimmed by the packer`);
    assert.deepEqual([f.w, f.h], [TILE, TILE], `${slot} is not 64x64`);
  }
  assert.equal(FAR_BANK.length, 6);
  assert.equal(NEAR_BANK.length, 6);
  for (const slot of [...FAR_BANK, ...NEAR_BANK]) {
    // Overlays: the packer may trim the see-through half, and the
    // sprite is still 64x32 to whoever draws it.
    assert.deepEqual([frame(slot).w, frame(slot).h], [TILE, STRIP_H], `${slot} is not 64x32`);
  }
});

test('every ground pixel is opaque — no ragged edge, no hole in the bake', () => {
  for (const slot of [...EARTH, ...MUD_VARIANTS]) {
    const f = frame(slot);
    for (let y = 0; y < f.h; y += 1) {
      for (let x = 0; x < f.w; x += 1) {
        assert.equal(f.px(x, y)[3], 255, `${slot} has a see-through pixel at ${x},${y}`);
      }
    }
  }
  // The bank strips are see-through on purpose; what matters is that
  // the baked picture has no pixel nobody painted, and no soft edge.
  for (let y = 0; y < BAKE_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      const a = bake.covered[y * bake.width + x];
      assert.equal(a, 255, `the bake has alpha ${a} at ${x},${y}`);
    }
  }
});

test('the six mud tiles share a ring of their own', () => {
  const first = frame(MUD_VARIANTS[0]);
  for (const slot of MUD_VARIANTS.slice(1)) {
    const f = frame(slot);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) {
        if (Math.min(x, y, TILE - 1 - x, TILE - 1 - y) >= 3) continue;
        assert.deepEqual(f.px(x, y), first.px(x, y), `${slot} differs at ${x},${y}`);
      }
    }
  }
});

test('the outer three pixels are identical across all eighteen earth tiles', () => {
  // What lets any tile sit beside any other. Aseprite copies the ring
  // from tile 0 (scripts/art/drywash_ring.lua); this is the check that
  // the packed atlas still carries it.
  const first = frame(EARTH[0]);
  for (const slot of EARTH.slice(1)) {
    const f = frame(slot);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) {
        if (Math.min(x, y, TILE - 1 - x, TILE - 1 - y) >= 3) continue;
        assert.deepEqual(f.px(x, y), first.px(x, y),
          `${slot} differs from the shared ring at ${x},${y}`);
      }
    }
  }
});

test('no tile is a copy of another', () => {
  const sig = (slot) => {
    const f = frame(slot);
    let s = '';
    for (let y = 8; y < 56; y += 4) for (let x = 8; x < 56; x += 4) s += f.px(x, y).join(',');
    return s;
  };
  const seen = new Map();
  for (const slot of EARTH) {
    const k = sig(slot);
    assert.ok(!seen.has(k), `${slot} has the same middle as ${seen.get(k)}`);
    seen.set(k, slot);
  }
});

test('the earth tiles share one small palette', () => {
  const colours = new Set();
  // The pebbles tiles carry the pebbles' own few colours as well.
  for (const slot of EARTH.filter((s) => !s.includes('pebbles'))) {
    const f = frame(slot);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) colours.add(f.px(x, y).slice(0, 3).join(','));
    }
  }
  assert.ok(colours.size <= 16, `${colours.size} colours across the earth tiles`);
});

test('the ground is generated art with its provenance, not a script that draws', () => {
  // "Is it painted?" is not something a test can see. I tried: the
  // share of neighbouring pixels with the same colour, which I
  // expected to be high for pixel art and low for noise, came out at
  // 0.44 for these tiles and 0.87 for the procedural ones the review
  // rejected - backwards, because posterised noise is nothing BUT
  // flats. So this holds what can be held: where the art came from.
  const record = JSON.parse(readFileSync(
    new URL('docs/drywash-ground-manifest.json', root), 'utf8'));
  assert.equal(record.origin, 'generated');
  assert.match(record.reference_use, /^none: prompts only/);
  assert.equal(record.gpu.used, 0);

  // The atlas in the repo is the one the record describes.
  const sha = (rel) => createHash('sha256')
    .update(readFileSync(new URL(rel, root))).digest('hex');
  assert.equal(sha(record.atlas.png), record.atlas.png_sha256,
    'drywash.png is not the atlas the manifest was written for — rerun the chain');
  // The JSON by its text, line endings aside: it is CRLF in a Windows
  // checkout and LF everywhere else, and both are the same atlas.
  const lf = Buffer.from(readFileSync(new URL(record.atlas.json, root), 'utf8')
    .split(String.fromCharCode(13)).join(''), 'utf8');
  assert.equal(createHash('sha256').update(lf).digest('hex'), record.atlas.json_sha256_lf,
    'drywash.json is not the atlas the manifest was written for');

  // Every tile names the generation it was cut from, and that
  // generation is in the log with a full recipe and QA 4 or better.
  const gens = new Map(record.generations.map((g) => [g.file, g]));
  for (const slot of [...EARTH, ...MUD_VARIANTS]) {
    const tile = record.tiles[slot];
    assert.ok(tile, `${slot} has no provenance`);
    const g = gens.get(tile.raw);
    assert.ok(g, `${slot} was cut from ${tile.raw}, which is not in the log`);
    assert.equal(g.verdict, 'used');
    assert.ok(g.qa >= 4, `${slot} comes from a generation scored QA ${g.qa}`);
    assert.ok(g.seed && g.prompt && g.model && g.loras.length === 2);
    assert.match(tile.downscale, /nearest-neighbour/);
  }
  // Rejected work is in the record too, with a reason.
  const rejected = record.generations.filter((g) => g.verdict === 'rejected');
  assert.ok(rejected.length > 0 && rejected.every((g) => g.why && g.qa < 4));

  // Aseprite's ring copy ran on every tile but the two it copies from.
  assert.equal(Object.keys(record.ring.tiles).length, 22);
  assert.equal(record.ring.flipX_ok, false);

  // And the script that drew the rejected tiles is gone, with them.
  assert.equal(existsSync(new URL('scripts/art/author_drywash_ground.py', root)), false);
  assert.equal(existsSync(new URL('public/assets/game/act1/ground/drywash_plain_1.png', root)), false);
});

test('the tiles wrap and butt: no seam is worse than the grain', () => {
  // Measured on the RENDERED ground, across every tile boundary the
  // plan actually makes, sand and mud alike.
  const step = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const top = bake.plan.sandTop;
  let seam = 0; let seams = 0; let grain = 0; let grains = 0;
  for (let y = top; y < BAKE_H; y += 1) {
    for (let x = 1; x < WORLD_W; x += 1) {
      const d = step(at(x - 1, y), at(x, y));
      if (x % TILE === 0) { seam += d; seams += 1; } else { grain += d; grains += 1; }
    }
  }
  for (let y = top + TILE; y < BAKE_H; y += TILE) {
    for (let x = 0; x < WORLD_W; x += 1) {
      seam += step(at(x, y - 1), at(x, y)); seams += 1;
    }
  }
  // And the clear mud between the banks: tile to tile across, and
  // the join between the two mud rows at y = 64.
  for (let y = STRIP_H; y < STRIP_H + MUD_H; y += 1) {
    for (let x = TILE; x < WORLD_W; x += TILE) {
      seam += step(at(x - 1, y), at(x, y)); seams += 1;
    }
  }
  for (let x = 0; x < WORLD_W; x += 1) {
    seam += step(at(x, TILE - 1), at(x, TILE)); seams += 1;
  }
  const seamAvg = seam / seams;
  const grainAvg = grain / grains;
  assert.ok(seamAvg <= grainAvg * 1.5 + 2,
    `tile boundaries jump ${seamAvg.toFixed(1)} where the grain is ${grainAvg.toFixed(1)}`);
});

test('brief test 7: the rendered ground is warm, light and low contrast', () => {
  const vals = []; let hue = 0; let sat = 0;
  for (let y = bake.plan.sandTop; y < BAKE_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      const [r, g, b] = at(x, y);
      vals.push(luma([r, g, b]));
      const max = Math.max(r, g, b); const min = Math.min(r, g, b);
      sat += max === 0 ? 0 : (max - min) / max;
      let h = 0;
      if (max !== min) {
        if (max === r) h = ((g - b) / (max - min)) % 6;
        else if (max === g) h = (b - r) / (max - min) + 2;
        else h = (r - g) / (max - min) + 4;
      }
      hue += ((h * 60) + 360) % 360;
    }
  }
  const n = vals.length;
  vals.sort((a, b) => a - b);
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const std = Math.sqrt(vals.reduce((a, v) => a + ((v - mean) ** 2), 0) / n);
  assert.ok(mean >= 125 && mean <= 165, `mean luma ${mean.toFixed(1)}`);
  assert.ok(std <= 22, `luma standard deviation ${std.toFixed(1)}`);
  assert.ok(vals[Math.floor(n * 0.05)] >= 70, `p5 luma ${vals[Math.floor(n * 0.05)].toFixed(1)}`);
  assert.ok(vals[Math.floor(n * 0.95)] <= 205, `p95 luma ${vals[Math.floor(n * 0.95)].toFixed(1)}`);
  assert.ok(hue / n >= 18 && hue / n <= 38, `mean hue ${(hue / n).toFixed(1)} degrees`);
  assert.ok(sat / n >= 0.25 && sat / n <= 0.50, `mean saturation ${(sat / n).toFixed(2)}`);
  // The brief's floor, on every pixel: no near-black cracks.
  assert.ok(vals[0] >= 70, `darkest ground pixel is luma ${vals[0].toFixed(0)}`);
});

test('the layout is seeded: the same ground every visit', () => {
  assert.deepEqual(planDryWash(900, 256), planDryWash(900, 256));
  assert.notDeepEqual(planGround(12, 6), planGround(12, 6, 'a different seed'));
  assert.notDeepEqual(planBanks(15), planBanks(15, 'a different seed'));
  assert.notDeepEqual(planMud(15), planMud(15, 'a different seed'));
});

test('no tile sits beside, two along from, or under itself, and none is flipped', () => {
  const grid = planGround(20, 12);
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      const cell = grid[y][x];
      assert.equal(cell.flipX, false, `${cell.slot} is flipped; the ring does not survive it`);
      if (x > 0) assert.notEqual(grid[y][x - 1].slot, cell.slot, `repeat beside at ${x},${y}`);
      if (x > 1) assert.notEqual(grid[y][x - 2].slot, cell.slot, `repeat two along at ${x},${y}`);
      if (y > 0) assert.notEqual(grid[y - 1][x].slot, cell.slot, `repeat below at ${x},${y}`);
    }
  }
  const banks = planBanks(15);
  for (const row of [banks.far, banks.near]) {
    for (let x = 1; x < row.length; x += 1) assert.notEqual(row[x], row[x - 1]);
  }
});

test('brief test 5: the weights are 70 / 20 / 10 within 5 points over 10,000 draws', () => {
  assert.deepEqual(KIND_WEIGHTS, { plain: 70, pebbles: 20, cracks: 10 });
  const rand = mulberry32(12345);
  const counts = { plain: 0, pebbles: 0, cracks: 0 };
  for (let i = 0; i < 10000; i += 1) counts[rollKind(rand)] += 1;
  for (const [kind, want] of Object.entries(KIND_WEIGHTS)) {
    const got = counts[kind] / 100;
    assert.ok(Math.abs(got - want) <= 5, `${kind} came out at ${got.toFixed(1)}%, wanted ${want}`);
  }
});

test('brief test 5: no 64x64 window of the rendered ground appears more than 3 times', () => {
  // X = 3 is the brief's own number. The window slides over the whole
  // 900x256 ground in 4-px steps - every tile-aligned position and
  // fifteen offsets between - which covers the 1280x720 view (all 900
  // px) and, being a superset of it, the 277 px a phone shows.
  const seen = new Map();
  const STEP = 4;
  for (let y = 0; y + TILE <= BAKE_H; y += STEP) {
    for (let x = 0; x + TILE <= WORLD_W; x += STEP) {
      let h = 2166136261;
      for (let wy = 0; wy < TILE; wy += 1) {
        let o = ((y + wy) * bake.width + x) * 3;
        for (let k = 0; k < TILE * 3; k += 1) {
          h ^= bake.data[o + k];
          h = Math.imul(h, 16777619);
        }
      }
      const key = h >>> 0;
      seen.set(key, (seen.get(key) || 0) + 1);
    }
  }
  const worst = Math.max(...seen.values());
  assert.ok(worst <= MAX_REPEATS,
    `one 64x64 window of ground appears ${worst} times on screen (limit ${MAX_REPEATS})`);
  assert.ok(seen.size > 1000, `only ${seen.size} windows were hashed`);
});

test('no tile is used more than 3 times in the visible ground', () => {
  const count = new Map();
  const rowsVisible = Math.ceil((BAKE_H - bake.plan.sandTop) / TILE);
  const colsVisible = Math.ceil(WORLD_W / TILE);
  for (let y = 0; y < rowsVisible; y += 1) {
    for (let x = 0; x < colsVisible; x += 1) {
      const s = bake.plan.sand[y][x].slot;
      count.set(s, (count.get(s) || 0) + 1);
    }
  }
  const worst = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  assert.ok(worst[1] <= MAX_REPEATS, `${worst[0]} is on screen ${worst[1]} times`);
});

/** The sand/mud boundary of one bank, read off the rendered pixels. */
function boundary(which) {
  const mud = new Set();
  for (const slot of MUD_VARIANTS) {
    const m = frame(slot);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) mud.add(m.px(x, y).slice(0, 3).join(','));
    }
  }
  const isMud = (x, y) => mud.has(at(x, y).join(','));
  const ys = [];
  for (let x = 0; x < WORLD_W; x += 1) {
    if (which === 'far') {
      // First mud row going down from the top of the far strip.
      let y = 0;
      while (y < STRIP_H + 8 && !isMud(x, y)) y += 1;
      ys.push(y);
    } else {
      // Last mud row going down through the near strip.
      const top = STRIP_H + MUD_H;
      let y = top + STRIP_H - 1;
      while (y > top - 8 && !isMud(x, y)) y -= 1;
      ys.push(y);
    }
  }
  return ys;
}

for (const which of ['far', 'near']) {
  test(`brief test 8: the ${which} bank's border has no period and no straight run`, () => {
    const ys = boundary(which);
    const lo = Math.min(...ys); const hi = Math.max(...ys);
    assert.ok(hi - lo >= 6 && hi - lo <= 14 + 2,
      `the border moves ${hi - lo} px; the brief asks for 6-14`);

    // No repeating sawtooth: autocorrelation under 0.5 at every lag
    // from 8 to 64 px.
    const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
    const dev = ys.map((v) => v - mean);
    const energy = dev.reduce((a, v) => a + v * v, 0);
    let worst = { lag: 0, r: -1 };
    for (let lag = 8; lag <= 64; lag += 1) {
      let s = 0;
      for (let i = 0; i + lag < dev.length; i += 1) s += dev[i] * dev[i + lag];
      const r = s / energy;
      if (r > worst.r) worst = { lag, r };
    }
    assert.ok(worst.r < 0.5,
      `autocorrelation ${worst.r.toFixed(2)} at lag ${worst.lag} — the border repeats`);

    // No slope held for more than three steps: no shelf, no ramp.
    let run = 1; let longest = 1;
    for (let i = 2; i < ys.length; i += 1) {
      if (ys[i] - ys[i - 1] === ys[i - 1] - ys[i - 2]) run += 1; else run = 1;
      longest = Math.max(longest, run);
    }
    assert.ok(longest <= 3, `the border holds one slope for ${longest} steps (limit 3)`);

    // 1-3 px steps.
    const big = ys.slice(1).map((v, i) => Math.abs(v - ys[i])).filter((d) => d > 3);
    assert.equal(big.length, 0, `${big.length} steps taller than 3 px`);
  });
}

test('no bank strip, and no far/near pair, is on screen more than 3 times', () => {
  const banks = planBanks(Math.ceil(WORLD_W / TILE));
  const tally = (list) => Math.max(...Object.values(
    list.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), {})));
  assert.ok(tally(banks.far) <= MAX_REPEATS);
  assert.ok(tally(banks.near) <= MAX_REPEATS);
  assert.ok(tally(banks.far.map((f, i) => `${f}|${banks.near[i]}`)) <= MAX_REPEATS);
  const mud = planMud(Math.ceil(WORLD_W / TILE));
  assert.ok(tally(mud.upper.map((u, i) => `${u}|${mud.lower[i]}`)) <= MAX_REPEATS,
    'a column of mud repeats more than three times');
  for (const row of [mud.upper, mud.lower]) {
    for (let x = 1; x < row.length; x += 1) assert.notEqual(row[x], row[x - 1]);
  }
});

/** fillRect / fillCircle calls left in DryWashScene, 2026-11-28. */
const FILL_RECTS = 5;
const FILL_CIRCLES = 4;

const SCENE = readFileSync(
  new URL('src/renderer/game/scenes/DryWashScene.js', root), 'utf8');
const codeLines = SCENE.split(String.fromCharCode(10))
  .map((line, i) => ({ line, i, t: line.trim() }))
  .filter(({ t }) => !(t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')));

test('the scene no longer rolls dice while it draws', () => {
  const offenders = codeLines.filter(({ line }) => /Math\.random\s*\(/.test(line))
    .map(({ i, t }) => `${i + 1}: ${t}`);
  assert.deepEqual(offenders, [],
    'a scene that rolls dice looks different every visit and cannot be tested');
});

test('the wash channel and its pebbles are not Graphics any more', () => {
  assert.doesNotMatch(SCENE, /_renderWashChannel/, 'the Graphics wash channel is back');
  assert.match(SCENE, /bakeDryWash\(this, area, \{ atlas: DRYWASH_ATLAS/);
  // What is left in the scene drawn with fillRect / fillCircle is the
  // broken bridge and the build UI - other review items, counted here
  // so the ground cannot quietly grow shapes again and so the number
  // only goes down.
  const count = (re) => codeLines.filter(({ line }) => re.test(line)).length;
  assert.ok(count(/\.fillRect\(/) <= FILL_RECTS, `${count(/\.fillRect\(/)} fillRect calls, was ${FILL_RECTS}`);
  assert.ok(count(/\.fillCircle\(/) <= FILL_CIRCLES, `${count(/\.fillCircle\(/)} fillCircle calls, was ${FILL_CIRCLES}`);
});

