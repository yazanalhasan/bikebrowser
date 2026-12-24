/**
 * Dog Park plants (owner brief, 2026-11-29).
 *
 * Yerba Mansa in the Dog Park was a prop: the park had a private copy of
 * the plant handler that only ever gave an item during a matching forage
 * step, and no quest asks for the root. The creosote bush gave nothing
 * while the Dirty Spring at Lake Edge was waiting for its leaves, because
 * puzzle items were only looked up in the same scene.
 *
 * Held here: the decision (systems/forageDecision.js), the park using the
 * shared flora system from its layout, the grants table telling the truth,
 * and which Act 1 plants still have no painted art.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decideForage, unsolvedPuzzleItems } from '../src/renderer/game/systems/forageDecision.js';
import { FORAGE_PLANTS, getForageItems, getPickLine } from '../src/renderer/game/data/foragePlants.js';
import { SCENE_OBSTACLES, checkObstacleCondition } from '../src/renderer/game/data/obstacles.js';
import { SCENE_ITEM_GRANTS } from '../src/renderer/game/data/sceneItemGrants.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r/g, '');
const layout = (name) => JSON.parse(read(`public/layouts/${name}`)).objects;

const allPuzzleIds = Object.values(SCENE_OBSTACLES).flatMap((s) => (s.puzzles || []).map((p) => p.id));
const idle = (extra = {}) => ({ inventory: [], solvedObstacles: allPuzzleIds, activeQuest: null, ...extra });

// ── C. free foraging ───────────────────────────────────────────────────────

test('with no quest and no puzzle, Yerba Mansa still gives its root', () => {
  const got = decideForage({ state: idle(), species: 'yerba_mansa' });
  assert.deepEqual(got, { item: 'yerba_mansa_root', reason: 'free', advancesStep: false, declined: null });
});

test('a second tap gives nothing more: he already has some', () => {
  const got = decideForage({ state: idle({ inventory: ['yerba_mansa_root'] }), species: 'yerba_mansa' });
  assert.equal(got.item, null);
  assert.equal(got.declined, 'have');
});

test('one free pick per plant per visit, even after the item is used up', () => {
  const got = decideForage({ state: idle(), species: 'yerba_mansa', pickedThisVisit: true });
  assert.equal(got.item, null);
  assert.equal(got.declined, 'picked');
});

test('every forage plant gives something for free, and has a short line a child can read', () => {
  for (const species of Object.keys(FORAGE_PLANTS)) {
    const got = decideForage({ state: idle(), species });
    assert.equal(got.item, getForageItems(species)[0], species);
    const line = getPickLine(species);
    assert.ok(line && line.length <= 60, `${species} pick line is short: "${line}"`);
    assert.ok(!/antimicrobial|anti-inflammatory|saponin|surfactant|stimulant/i.test(line),
      `${species} pick line uses plain words: "${line}"`);
  }
  assert.equal(getPickLine('yerba_mansa'), 'It fights germs.');
});

test('an unknown plant gives nothing and does not throw', () => {
  assert.deepEqual(decideForage({ state: idle(), species: 'no_such_plant' }),
    { item: null, reason: null, advancesStep: false, declined: null });
});

// ── a quest step still comes first ─────────────────────────────────────────

test('a forage step for this plant is what advances the quest', () => {
  // Every real forage step in the game, not one picked by name.
  let checked = 0;
  for (const quest of Object.values(QUESTS)) {
    quest.steps.forEach((step, stepIndex) => {
      if (step.type !== 'forage') return;
      const species = Object.keys(FORAGE_PLANTS)
        .find((s) => getForageItems(s).includes(step.requiredItem));
      if (!species) return;
      const state = idle({ activeQuest: { id: quest.id, stepIndex } });
      const got = decideForage({ state, species, pickedThisVisit: true });
      assert.equal(got.item, step.requiredItem, `${quest.id}/${step.id}`);
      assert.equal(got.reason, 'step');
      assert.equal(got.advancesStep, true);
      checked += 1;
    });
  }
  assert.ok(checked >= 3, `checked ${checked} forage steps`);
});

// ── D. puzzles in other scenes ─────────────────────────────────────────────

const spring = Object.values(SCENE_OBSTACLES).flatMap((s) => s.puzzles || [])
  .find((p) => p.id === 'contaminated_spring');

test('the Dirty Spring exists and takes leaves, resin or yerba mansa root', () => {
  assert.ok(spring, 'contaminated_spring is still a puzzle');
  assert.equal(spring.solveCondition.type, 'itemAny');
  for (const item of ['creosote_leaves', 'creosote_resin', 'yerba_mansa_root']) {
    assert.ok(checkObstacleCondition(spring, { inventory: [item] }).passed, item);
  }
});

test('while the spring is unsolved, the creosote in the Dog Park gives leaves for it', () => {
  const state = idle({ solvedObstacles: allPuzzleIds.filter((id) => id !== 'contaminated_spring') });
  assert.ok(unsolvedPuzzleItems(state).has('creosote_leaves'));
  const got = decideForage({ state, species: 'creosote' });
  assert.equal(got.item, 'creosote_leaves');
  assert.equal(got.reason, 'puzzle');
});

test('a puzzle that takes any of several items wants nothing once he carries one', () => {
  const state = idle({
    inventory: ['yerba_mansa_root'],
    solvedObstacles: allPuzzleIds.filter((id) => id !== 'contaminated_spring'),
  });
  assert.ok(!unsolvedPuzzleItems(state).has('creosote_leaves'));
});

test('a solved puzzle wants nothing', () => {
  assert.equal(unsolvedPuzzleItems(idle()).size, 0);
});

// ── B. the park uses the shared flora system ───────────────────────────────

const park = layout('dog-park.layout.json');
const parkSource = read('src/renderer/game/scenes/DogParkScene.js');

test('the Dog Park layout lists its plants the way Desert Edge does', () => {
  assert.ok(Array.isArray(park.plants), 'dog-park.layout.json has a plants array');
  assert.deepEqual(park.plants.map((p) => p.species).sort(), ['creosote', 'ephedra', 'yerba_mansa']);
  for (const p of park.plants) {
    assert.ok(p.label && Number.isFinite(p.x) && Number.isFinite(p.y) && p.radius > 0, p.species);
    assert.ok(FORAGE_PLANTS[p.species], `${p.species} has forage data`);
  }
  for (const old of ['plant_ephedra', 'plant_yerba_mansa', 'plant_creosote']) {
    assert.equal(park[old], undefined, `${old} is gone from the layout`);
  }
});

test('the Dog Park mounts its plants through foragingScenery and has no handler of its own', () => {
  assert.match(parkSource, /mountLayoutFlora\(this, this\.layout\.plants/);
  assert.doesNotMatch(parkSource, /_handlePlantInteract/);
  assert.doesNotMatch(parkSource, /plantRenderer/);
  assert.doesNotMatch(parkSource, /PLANT_INFO/);
});

test('the shared handler asks forageDecision, and looks for puzzles in every scene', () => {
  const scenery = read('src/renderer/game/systems/foragingScenery.js');
  assert.match(scenery, /decideForage\(/);
  assert.doesNotMatch(scenery, /getSceneObstacles/, 'no same-scene-only puzzle lookup');
});

// ── E. the grants table tells the truth ────────────────────────────────────

test('every scene with layout plants declares the first item of each plant as an unconditional grant', () => {
  for (const [file, sceneKey] of [['dog-park.layout.json', 'DogParkScene'], ['desert-edge.layout.json', 'DesertEdgeScene']]) {
    const grants = SCENE_ITEM_GRANTS[sceneKey] || [];
    for (const p of layout(file).plants) {
      const first = getForageItems(p.species)[0];
      const row = grants.find((g) => g.itemId === first);
      assert.ok(row, `${sceneKey} declares ${first}`);
      assert.equal(row.condition, undefined, `${sceneKey} grants ${first} with no condition`);
    }
  }
});

// ── F. painted art ─────────────────────────────────────────────────────────

// Species an Act 1 layout places that still fall back to plantRenderer's
// code-drawn shapes. Yerba Mansa waits for a PNG the owner has to approve
// (GPU job + look); remove it from this list when the PNG lands.
const WAITING_FOR_ART = ['yerba_mansa'];

test('every Act 1 interactable plant has a PNG, except the ones listed as waiting', () => {
  const manifest = read('src/renderer/game/systems/ecology/ecologyAssetManifest.js');
  const placed = new Set();
  for (const file of fs.readdirSync(path.join(ROOT, 'public', 'layouts'))) {
    for (const p of layout(file).plants || []) placed.add(p.species);
  }
  assert.ok(placed.size >= 10, 'the layouts were read');
  const withoutArt = [...placed].filter((species) => {
    const onDisk = fs.existsSync(path.join(ROOT, 'public', 'assets', 'ecology', 'plants', `${species}.png`));
    const registered = new RegExp(`\\b${species}:\\s+\`\\$\\{ECOLOGY_ASSET_BASE\\}/plants/${species}\\.png\``).test(manifest);
    return !(onDisk && registered);
  }).sort();
  assert.deepEqual(withoutArt, WAITING_FOR_ART);
});
