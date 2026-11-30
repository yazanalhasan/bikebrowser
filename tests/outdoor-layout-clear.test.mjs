/**
 * Nothing stands on a building, on a spawn, or on bare floor pretending
 * to be something. Owner report, 2026-11-29:
 *
 *   - Mariam and the Scorching Pavement sat on the roof of the house in
 *     the bottom right of Home Street;
 *   - a tree lay across the front of Zuzu's House;
 *   - Mr. Chen's bike reached under the bottom-left house;
 *   - three orange lines were drawn across the Copper Mine floor.
 *
 * This is the data half of the rule: it reads every layout file and
 * the sprite geometry out of the draw code, so it runs in a second and
 * fails on the commit that moves something onto a house. The other
 * half, tests/e2e-prod/outdoor-layout-clear.spec.js, measures the live
 * scenes, labels included.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { SCENE_OBSTACLES } from '../src/renderer/game/data/obstacles.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const layoutOf = (file) => {
  const json = JSON.parse(read(`public/layouts/${file}`));
  return json.objects || json;
};
const street = layoutOf('street-block.layout.json');
const streetSrc = read('src/renderer/game/scenes/StreetBlockScene.js');
const registrySrc = read('src/renderer/game/systems/sceneRegistry.js');

// ── geometry, read from the draw code ─────────────────────────────────────

function treeGeometry() {
  const block = streetSrc.slice(streetSrc.indexOf('_drawTree(x, y'));
  const feet = block.match(/addProp\(ART\.shade_tree, x, y \+ (\d+) \* scale/);
  const height = block.match(/displayHeight: Math\.round\((\d+) \* scale\)/);
  assert.ok(feet && height, '_drawTree no longer looks the way this test reads it');
  return { feetDy: Number(feet[1]), height: Number(height[1]) };
}
function atlasProp(fnName, frameName) {
  const block = streetSrc.slice(streetSrc.indexOf(fnName));
  const feet = block.match(/add\.image\(x, y \+ (\d+), NEIGHBORHOOD_ATLAS/);
  assert.ok(feet, `${fnName} no longer draws from a ground anchor`);
  const atlas = JSON.parse(read('public/assets/game/atlases/neighborhood.json'));
  const frames = Array.isArray(atlas.frames)
    ? Object.fromEntries(atlas.frames.map((f) => [f.filename, f])) : atlas.frames;
  return { feetDy: Number(feet[1]), height: frames[frameName].frame.h, width: frames[frameName].frame.w };
}
const TREE = treeGeometry();
/** The cottonwood is drawn about as wide as it is tall. */
const TREE_W = 112;
const BIKE = atlasProp('_drawBike(x, y', 'prop_mr_chen_bike');
const GPS = atlasProp('_drawGpsPost(x, y', 'prop_bike_gps');
/** A person: 96 px sheet, feet on the anchor; the figure is about half the cell wide. */
const PERSON = { w: 48, h: 84 };

/** Painted frames carry a transparent margin. Boxes are judged this far inside their edge. */
const MARGIN = 12;

const rect = (name, left, top, right, bottom) => ({ name, left, top, right, bottom });
const inset = (r, m = MARGIN) => rect(r.name, r.left + m, r.top + m, r.right - m, r.bottom - m);
const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const treeRect = (t, i) => {
  const s = t.scale || 1;
  const feet = t.y + TREE.feetDy * s;
  return rect(`trees[${i}]`, t.x - (TREE_W * s) / 2, feet - TREE.height * s, t.x + (TREE_W * s) / 2, feet);
};
const propRect = (name, o, g) => rect(name, o.x - g.width / 2, o.y + g.feetDy - g.height, o.x + g.width / 2, o.y + g.feetDy);
const personRect = (name, o) => rect(name, o.x - PERSON.w / 2, o.y - PERSON.h, o.x + PERSON.w / 2, o.y);

/** A house as the scene draws it: `facadeH = body.h + |body.y - roof.y2|`, bottom-anchored. */
function buildings(objects) {
  return Object.keys(objects)
    .filter((k) => k.endsWith('_house_body'))
    .map((k) => {
      const body = objects[k];
      const roof = objects[k.replace('_body', '_roof')];
      const height = roof ? body.h + Math.abs(body.y - roof.y2) : body.h;
      const bottom = body.y + body.h / 2;
      return rect(k.replace('_body', ''), body.x - body.w / 2, bottom - height, body.x + body.w / 2, bottom);
    });
}

function streetThings(objects, hazards) {
  return [
    ...(objects.trees || []).map(treeRect),
    ...['ramirez_bike_icon', 'chen_bike_icon'].filter((k) => objects[k]).map((k) => propRect(k, objects[k], BIKE)),
    ...(objects.gps_post ? [propRect('gps_post', objects.gps_post, GPS)] : []),
    ...Object.keys(objects).filter((k) => k.startsWith('npc_')).map((k) => personRect(k, objects[k])),
    ...hazards.map((h) => rect(`obstacle ${h.id}`, h.x - h.width / 2, h.y - h.height / 2, h.x + h.width / 2, h.y + h.height / 2)),
  ];
}
const streetHazards = SCENE_OBSTACLES.StreetBlockScene.obstacles.filter((o) => o.type === 'hazard');

function onBuildings(things, houses) {
  const out = [];
  for (const t of things) {
    for (const h of houses) {
      if (hit(inset(t), inset(h))) out.push(`${t.name} is on ${h.name}`);
    }
  }
  return out;
}

// ── Home Street ───────────────────────────────────────────────────────────

test('the test reads the scene the way the scene draws it', () => {
  assert.match(streetSrc, /const facadeH = body\.h \+ Math\.abs\(body\.y - roof\.y2\);/);
  assert.match(streetSrc, /\.setOrigin\(0\.5, 1\)\s+\.setDisplaySize\(body\.w, facadeH\)/);
  assert.deepEqual(TREE, { feetDy: 24, height: 110 });
  assert.deepEqual([BIKE.width, BIKE.height, BIKE.feetDy], [160, 120, 30]);
  const houses = buildings(street);
  assert.equal(houses.length, 5);
  assert.deepEqual(houses.find((h) => h.name === 'yellow_house'), rect('yellow_house', 620, 395, 780, 600));
  assert.deepEqual(houses.find((h) => h.name === 'zuzu_house'), rect('zuzu_house', 40, 0, 220, 240));
});

test('Home Street: no person, tree, bike, post or hazard is on a house', () => {
  assert.deepEqual(onBuildings(streetThings(street, streetHazards), buildings(street)), []);
});

test('the four things the owner pointed at would fail this test where they were', () => {
  const houses = buildings(street);
  const was = (thing) => onBuildings([thing], houses);
  assert.deepEqual(was(personRect('npc_mariam', { x: 700, y: 470 })), ['npc_mariam is on yellow_house']);
  assert.deepEqual(was(rect('obstacle heat_zone', 590, 360, 710, 440)), ['obstacle heat_zone is on yellow_house']);
  assert.deepEqual(was(treeRect({ x: 70, y: 120 }, 0)), ['trees[0] is on zuzu_house']);
  assert.deepEqual(was(propRect('chen_bike_icon', { x: 250, y: 525 }, BIKE)), ['chen_bike_icon is on green_house']);
  // And two the owner did not name but the same rule finds.
  assert.deepEqual(was(treeRect({ x: 935, y: 200 }, 4)), ['trees[4] is on blue_house']);
  assert.deepEqual(was(treeRect({ x: 240, y: 650 }, 6)), ['trees[6] is on green_house']);
});

test('Home Street: there are still eight trees, and none covers another', () => {
  const trees = street.trees.map(treeRect);
  assert.equal(trees.length, 8);
  const hits = [];
  trees.forEach((a, i) => trees.slice(i + 1).forEach((b) => { if (hit(inset(a), inset(b))) hits.push(`${a.name} and ${b.name}`); }));
  assert.deepEqual(hits, []);
});

test('Home Street: where Zuzu arrives, nothing is standing', () => {
  // Feet, not heads. Seen from above, a child standing in front of a
  // bike or a house overlaps it on screen and that is fine; standing in
  // the same patch of ground is not. So: Zuzu's feet against the lower
  // third of each thing (where it meets the ground), and against a house.
  const block = registrySrc.slice(registrySrc.indexOf("name: \"Zuzu's Street\""));
  const table = block.slice(block.indexOf('spawns:'), block.indexOf('exits:'));
  const feet = [...table.matchAll(/(\w+): \{ x: (\d+), y: (\d+) \}/g)]
    .map(([, name, x, y]) => rect(`spawn ${name}`, Number(x) - 20, Number(y) - 24, Number(x) + 20, Number(y)));
  assert.deepEqual(feet.map((r) => r.name), ['spawn default', 'spawn fromGarage', 'spawn fromOverworld', 'spawn fromDesertEdge']);
  const ground = (t) => rect(t.name, t.left + MARGIN, t.bottom - (t.bottom - t.top) * 0.35, t.right - MARGIN, t.bottom);
  const things = streetThings(street, []);
  const hits = [];
  for (const s of feet) {
    for (const t of things) if (hit(s, ground(t))) hits.push(`${t.name} is on ${s.name}`);
    for (const h of buildings(street)) if (hit(s, inset(h))) hits.push(`${s.name} is on ${h.name}`);
  }
  assert.deepEqual(hits, []);
  // It bites: a bike parked on the garage-door spawn is caught.
  assert.equal(hit(feet[1], ground(propRect('bike', { x: 120, y: 290 }, BIKE))), true);
});

test("Home Street: Mr. Chen's bike is clear of the house beside it and near Mr. Chen", () => {
  const bike = propRect('chen_bike_icon', street.chen_bike_icon, BIKE);
  const green = buildings(street).find((h) => h.name === 'green_house');
  assert.ok(bike.right <= green.left, `the bike ends at x=${bike.right}; the house starts at ${green.left}`);
  const chen = street.npc_mr_chen;
  assert.ok(Math.hypot(chen.x - street.chen_bike_icon.x, chen.y - street.chen_bike_icon.y) < 220, 'the bike wandered off from its owner');
  // No tree shares the bike's patch of lawn.
  for (const t of street.trees.map(treeRect)) assert.equal(hit(inset(t), inset(bike)), false, `${t.name} is on the bike`);
});

test('Home Street: Mariam is on the kerb or the street, and the hot pavement is on the road', () => {
  const road = { top: street.road.y - street.road.h / 2, bottom: street.road.y + street.road.h / 2 };
  const kerbBottom = street.sidewalk_bottom.y + street.sidewalk_bottom.h / 2;
  const m = street.npc_mariam;
  assert.ok(m.y >= road.top && m.y <= kerbBottom + 12, `Mariam's feet are at y=${m.y}`);
  const heat = streetHazards.find((h) => h.id === 'heat_zone');
  assert.ok(heat.y - heat.height / 2 >= road.top && heat.y + heat.height / 2 <= road.bottom,
    'the hot pavement is not wholly on the road');
  // There is still a way round it without leaving the paved street.
  assert.ok((heat.y - heat.height / 2) - (street.sidewalk_top.y - street.sidewalk_top.h / 2) >= 36);
});

// ── every layout ──────────────────────────────────────────────────────────

test('no layout anywhere stands a person, tree or plant on a building it defines', () => {
  const offenders = [];
  let withBuildings = 0;
  for (const file of readdirSync(new URL('public/layouts/', root))) {
    if (!file.endsWith('.layout.json')) continue;
    const json = JSON.parse(read(`public/layouts/${file}`));
    for (const [variant, objects] of [['landscape', json.objects || json], ['portrait', json.portrait?.objects]]) {
      if (!objects) continue;
      const houses = buildings(objects);
      if (!houses.length) continue;
      withBuildings += 1;
      const things = [
        ...(Array.isArray(objects.trees) ? objects.trees.map(treeRect) : []),
        ...(Array.isArray(objects.plants) ? objects.plants.map((p, i) => ({ ...treeRect(p, i), name: `plants[${i}]` })) : []),
        ...(Array.isArray(objects.animals) ? objects.animals.map((a, i) => personRect(`animals[${i}]`, a)) : []),
        ...Object.keys(objects).filter((k) => k.startsWith('npc_')).map((k) => personRect(k, objects[k])),
        ...['ramirez_bike_icon', 'chen_bike_icon'].filter((k) => objects[k]).map((k) => propRect(k, objects[k], BIKE)),
      ];
      for (const line of onBuildings(things, houses)) offenders.push(`${file} (${variant}): ${line}`);
    }
  }
  assert.ok(withBuildings >= 1, 'no layout with a building was found: did the keys change?');
  assert.deepEqual(offenders, []);
});

// ── Copper Mine ───────────────────────────────────────────────────────────

test('Copper Mine: no drawn vein lines, and every sparkle sits on painted ore', () => {
  const mineSrc = read('src/renderer/game/scenes/CopperMineScene.js');
  const code = mineSrc.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  assert.equal(/veins\b/.test(code), false, 'the vein lines are back');
  assert.equal(/0xc87533/i.test(code), false, 'the vein colour is back');
  const mine = layoutOf('copper-mine.layout.json');
  const ores = [mine.resource_surface_copper, mine.resource_deep_copper];
  assert.match(mineSrc, /icon: ART\.surface_copper/);
  assert.match(mineSrc, /icon: ART\.deep_copper/);
  assert.ok(mine.sparkles.length >= 1);
  for (const s of mine.sparkles) {
    assert.ok(ores.some((o) => Math.hypot(o.x - s.x, o.y - s.y) <= 16), `the sparkle at (${s.x},${s.y}) is on bare floor`);
  }
});
