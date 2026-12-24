/**
 * The loose pieces on the Dry Wash ground: seeded, spaced, and never
 * in the way.
 *
 * Bridge-test brief §4.3 and its test 10: props on their own layer by
 * Poisson-disk sampling from a seed, the mix by weight, exclusion
 * zones round everything a child walks through or taps, and no more
 * than about 40 in a 1280x720 view. Puddles only in the `lowspots`
 * the layout lists (§4.1.1).
 *
 * `dryWashScatter` is the function the scene calls; this asks it the
 * same question with the real layout file.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { scatterProps, inZone } from '../src/renderer/game/systems/propScatter.js';
import { dryWashScatter } from '../src/renderer/game/scenes/dryWashScatter.js';

const root = new URL('../', import.meta.url);
const raw = JSON.parse(readFileSync(
  new URL('public/layouts/dry-wash.layout.json', root), 'utf8'));
const layout = raw.objects || raw;
const atlas = JSON.parse(readFileSync(
  new URL('public/assets/game/atlases/drywash.json', root), 'utf8'));
const registry = readFileSync(
  new URL('src/game/assets/act1ArtRegistry.js', root), 'utf8');

const W = 900;
const H = 600;
const spawn = { x: 100, y: 470 };
const interactables = [{ x: layout.living_basin.x, y: layout.living_basin.y, r: 150 }];
const plan = dryWashScatter({ layout, width: W, height: H, spawn, interactables });
const wash = layout.wash_channel;

test('the scatter is seeded: the same bush in the same place every visit', () => {
  const again = dryWashScatter({ layout, width: W, height: H, spawn, interactables });
  assert.deepEqual(again.props, plan.props);
  assert.deepEqual(again.banks, plan.banks);
});

test('there is a scatter, and it is not a crowd', () => {
  assert.ok(plan.props.length >= 12, `only ${plan.props.length} props placed`);
  const all = plan.props.length + plan.banks.length + plan.puddles.length;
  // The 1280x720 view shows the whole 900-px world, so this is the
  // brief's "at most about 40 in view".
  assert.ok(all <= 40, `${all} loose pieces in view`);
});

test('shrubs, cacti and rocks keep 56 px apart; gravel and twigs 20', () => {
  const big = plan.props.filter((p) => !p.decal);
  for (let i = 0; i < big.length; i += 1) {
    for (let j = i + 1; j < big.length; j += 1) {
      const d = Math.hypot(big[i].x - big[j].x, big[i].y - big[j].y);
      assert.ok(d >= 56, `${big[i].id} and ${big[j].id} are ${d.toFixed(0)} px apart`);
    }
  }
  for (let i = 0; i < plan.props.length; i += 1) {
    for (let j = i + 1; j < plan.props.length; j += 1) {
      const a = plan.props[i]; const b = plan.props[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= 20, `${a.id} and ${b.id} are ${d.toFixed(0)} px apart`);
    }
  }
});

test('nothing stands in the gap, a path, the exit, the basin or on a person', () => {
  const washTop = wash.y - wash.half_height;
  const washBottom = wash.y + wash.half_height;
  const chen = layout.mr_chen_npc;
  const exit = layout.exit_zone_south;
  const basin = layout.living_basin;
  for (const p of plan.props) {
    assert.ok(p.y < washTop - 24 || p.y > washBottom + 24,
      `${p.id} at ${p.x},${p.y} is in the gap or its 24-px margin`);
    assert.ok(Math.hypot(p.x - chen.x, p.y - chen.y) > 64, `${p.id} is on Mr. Chen`);
    assert.ok(Math.hypot(p.x - spawn.x, p.y - spawn.y) > 64, `${p.id} is on the spawn`);
    assert.ok(!(Math.abs(p.x - exit.x) <= exit.w / 2 && Math.abs(p.y - exit.y) <= exit.h / 2),
      `${p.id} is in the exit zone`);
    assert.ok(!(Math.abs(p.x - basin.x) <= basin.w / 2 + 24
      && Math.abs(p.y - basin.y) <= basin.h / 2 + 24), `${p.id} is in the basin`);
    for (const i of interactables) {
      assert.ok(Math.hypot(p.x - i.x, p.y - i.y) > i.r, `${p.id} is inside an interactable`);
    }
    // And, as one statement: it is in none of the zones the scene built.
    for (const zone of plan.exclude) {
      assert.equal(inZone(zone, p.x, p.y), false,
        `${p.id} at ${p.x},${p.y} is inside a ${zone.type} exclusion zone`);
    }
  }
});

test('the walk from the west bank to the bridge and on to the lock is clear', () => {
  // The corridor, checked independently of the scene's own zone list:
  // 40 px either side of the line a child actually walks.
  const washBottom = wash.y + wash.half_height;
  const lock = layout.locked_trail_lock_icon;
  const route = [
    { x: 0, y: washBottom + 60 }, { x: layout.mr_chen_npc.x, y: washBottom + 60 },
    { x: lock.x - 60, y: washBottom + 60 }, { x: lock.x, y: lock.y },
  ];
  const corridor = { type: 'path', half: 40, points: route };
  for (const p of plan.props) {
    assert.equal(inZone(corridor, p.x, p.y), false, `${p.id} at ${p.x},${p.y} blocks the path`);
  }
});

test('puddles are only in the low spots, two to four of them, off the path', () => {
  assert.ok(Array.isArray(layout.lowspots), 'the layout has a lowspots list');
  assert.ok(layout.lowspots.length >= 2 && layout.lowspots.length <= 4);
  assert.deepEqual(plan.puddles.map((p) => [p.x, p.y]),
    layout.lowspots.map((s) => [s.x, s.y]));
  const washTop = wash.y - wash.half_height;
  const washBottom = wash.y + wash.half_height;
  const basin = layout.living_basin;
  for (const s of layout.lowspots) {
    // On the wash floor, at the foot of a bank...
    assert.ok(s.y > washTop && s.y < washBottom, `lowspot ${s.x},${s.y} is not in the wash`);
    // ...not on the bridge line (the beams span x 220-670)...
    assert.ok(s.x < 200 || s.x > 600 || Math.abs(s.x - basin.x) < basin.w / 2 + 80,
      `lowspot ${s.x},${s.y} is on the bridge approach`);
    // ...and not beside Mr. Chen.
    assert.ok(Math.hypot(s.x - layout.mr_chen_npc.x, s.y - layout.mr_chen_npc.y) > 64);
  }
});

test('every piece the scatter names is art that ships', () => {
  for (const p of [...plan.props, ...plan.banks, ...plan.puddles]) {
    if (p.art) {
      assert.ok(registry.includes(`"${p.art}":`), `${p.art} is not in the art registry`);
    } else {
      assert.ok(atlas.frames[p.frame], `${p.frame} is not in the drywash atlas`);
    }
  }
});

test('the mix follows the brief, and the main kinds turn up', () => {
  const ids = new Set(plan.props.map((p) => p.id));
  for (const id of ['creosote', 'prickly_pear', 'rock']) {
    assert.ok(ids.has(id), `no ${id} was placed`);
  }
});

test('the sampler itself: spacing, exclusion and the seed', () => {
  const cfg = {
    seed: 'unit',
    bounds: [{ x: 0, y: 0, w: 400, h: 300 }],
    exclude: [{ type: 'circle', x: 200, y: 150, r: 80 }, { type: 'rect', x: 0, y: 0, w: 60, h: 300 }],
    max: 30,
    kinds: [
      { id: 'a', weight: 3, spacing: 40, frames: ['a1', 'a2'] },
      { id: 'b', weight: 1, spacing: 15, frames: ['b1'], decal: true },
    ],
  };
  const out = scatterProps(cfg);
  assert.deepEqual(scatterProps(cfg), out);
  assert.notDeepEqual(scatterProps({ ...cfg, seed: 'other' }), out);
  assert.ok(out.length > 10);
  for (const p of out) {
    assert.ok(Math.hypot(p.x - 200, p.y - 150) > 80);
    assert.ok(p.x > 60);
    assert.equal(p.x, Math.round(p.x), 'props sit on whole pixels');
  }
  for (let i = 0; i < out.length; i += 1) {
    for (let j = i + 1; j < out.length; j += 1) {
      const need = Math.max(out[i].spacing, out[j].spacing);
      assert.ok(Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y) >= need);
    }
  }
  // Back to front, so a nearer bush is drawn over a farther one.
  for (let i = 1; i < out.length; i += 1) assert.ok(out[i].y >= out[i - 1].y);
});
