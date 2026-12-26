// Act 2 Wave 1 (Q1, Work Board Card #71): headless checks behind the
// Act 1 -> Act 2 transition harness (scripts/act2-q1-transition-harness.mjs).
//
// The browser harness proves the transition on a real build; these tests pin
// the data and logic it relies on, plus the harness's own geometry helpers,
// so a regression is caught even without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  WORLD_LOCATIONS,
  REGIONS,
  isLocationUnlocked,
} from '../src/renderer/game/data/worldMapData.js';
import { evaluateAct1 } from '../src/renderer/game/systems/act1Progress.js';
import { _debugGetAct1CompleteLocations } from '../src/renderer/game/systems/discoveryBridge.js';
import {
  COMING_LATER_QUESTS,
  COMING_LATER_LABEL,
  isQuestStartable,
} from '../src/renderer/game/data/questAvailability.js';
import {
  GATE_ID,
  CEREMONY_SNIPPET,
  LOCKED_BIOLOGY_QUESTS,
  VIEWPORTS,
  ACT1_COMPLETE_SAVE,
  ACT1_INCOMPLETE_SAVE,
  rectsOverlapArea,
  rectInside,
  loadQuestAvailability,
  assertMapSettled,
  biologyGovernance,
  gateOverlaps,
} from '../scripts/act2-q1-transition-harness.mjs';
import { MUTATIONS, BUILD_STEPS, previewArgs, isKilled, assertPortFree } from '../scripts/act2-q1-transition-mutations.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('Q1 harness targets the wider_earth_gate ending node', () => {
  assert.equal(GATE_ID, 'wider_earth_gate');
  const gate = WORLD_LOCATIONS[GATE_ID];
  assert.ok(gate, 'wider_earth_gate exists in WORLD_LOCATIONS');
  assert.equal(gate.region, 'wider_earth');
  assert.deepEqual(gate.unlockReq, { act1Complete: true });
  assert.deepEqual(REGIONS.wider_earth.unlockReq, { act1Complete: true });
});

test('Q1: Act 1 completion unlocks the gate; an unfinished Act 1 keeps it locked', () => {
  assert.equal(evaluateAct1(ACT1_INCOMPLETE_SAVE).complete, false);
  assert.equal(isLocationUnlocked(GATE_ID, ACT1_INCOMPLETE_SAVE), false);
  assert.equal(evaluateAct1(ACT1_COMPLETE_SAVE).complete, true);
  assert.equal(ACT1_COMPLETE_SAVE.act1.complete, true, 'completed save carries the Act 1 stamp that reveals the gate');
  assert.equal(isLocationUnlocked(GATE_ID, ACT1_COMPLETE_SAVE), true);
});

test('Q1: each Act 1 gate alone keeps the wider map locked', () => {
  const cases = {
    bike: { completedQuests: ACT1_COMPLETE_SAVE.completedQuests.filter((q) => q !== 'chain_repair') },
    bridge: { completedQuests: ACT1_COMPLETE_SAVE.completedQuests.filter((q) => q !== 'bridge_collapse'), materialLog: [] },
    ecology: { completedQuests: ACT1_COMPLETE_SAVE.completedQuests.filter((q) => q !== 'food_chain_tracker') },
    chemistry: { completedQuests: ACT1_COMPLETE_SAVE.completedQuests.filter((q) => q !== 'medicine_balance') },
    trust: { reputation: 10 },
  };
  for (const [name, patch] of Object.entries(cases)) {
    const st = { ...ACT1_COMPLETE_SAVE, ...patch };
    assert.equal(evaluateAct1(st).complete, false, `${name} missing -> Act 1 incomplete`);
    assert.equal(isLocationUnlocked(GATE_ID, st), false, `${name} missing -> gate locked`);
  }
});

test('Q1: the gate is a ceremony node with the Act 2 transition text', () => {
  const gate = WORLD_LOCATIONS[GATE_ID];
  assert.equal(gate.ceremony, true);
  assert.equal(gate.entryScene, null, 'ceremony node does not travel anywhere in Act 1');
  assert.ok(gate.ceremonyText.toLowerCase().includes(CEREMONY_SNIPPET));
  assert.match(gate.ceremonyText, /Act 2/);
});

test('Q1: Act 1 completion reveals the gate on the map (milestone reveal list)', () => {
  assert.ok(_debugGetAct1CompleteLocations().includes(GATE_ID));
});

test('Q1: the gate sits clear of the Neighborhood home marker click zone', () => {
  const gate = WORLD_LOCATIONS[GATE_ID];
  // Home marker is drawn at normalized (0.15, 0.20) with a ~150x86 hit zone.
  const dx = Math.abs(gate.mapPos.x - 0.15);
  const dy = Math.abs(gate.mapPos.y - 0.20);
  assert.ok(dx > 0.3 || dy > 0.3, `gate ${JSON.stringify(gate.mapPos)} too close to home marker`);
  assert.ok(gate.mapPos.x > 0.05 && gate.mapPos.x < 0.95 && gate.mapPos.y > 0.05 && gate.mapPos.y < 0.95);
});

test('Q1 governance: the 4 biology quests locked on 2026-11-29 stay locked', () => {
  assert.deepEqual([...LOCKED_BIOLOGY_QUESTS].sort(), [
    'bio_battery_integration', 'engineer_bacteria', 'extract_dna', 'understand_expression',
  ]);
  for (const id of LOCKED_BIOLOGY_QUESTS) {
    assert.equal(COMING_LATER_QUESTS.has(id), true, `${id} still listed as coming later`);
    assert.equal(isQuestStartable(id), false, `${id} not startable`);
  }
  assert.equal(COMING_LATER_LABEL, 'Coming in Act 2');
});

test('Q1 harness loads the quest lock data on every platform (file: URL, not a bare path)', async () => {
  const qa = await loadQuestAvailability();
  assert.equal(typeof qa.isQuestStartable, 'function');
});

test('Q1 harness fails when the map never settles', () => {
  assert.throws(() => assertMapSettled({ settled: false, nodes: 'a:0', waitedMs: 45000 }), /did not settle/);
  assert.doesNotThrow(() => assertMapSettled({ settled: true, nodes: 'a:1', waitedMs: 3000 }));
});

test('Q1 harness checks the biology locks before and after Act 1, with and without PR #47', () => {
  const COMING_LATER = new Set(LOCKED_BIOLOGY_QUESTS);
  const locked = { COMING_LATER_QUESTS: COMING_LATER, isQuestStartable: () => false };
  const act2 = {
    COMING_LATER_QUESTS: COMING_LATER,
    isAct2BiologyUnlocked: (s) => s?.act1?.complete === true,
    isQuestStartable: (id, s) => s?.act1?.complete === true,
  };
  assert.equal(biologyGovernance(locked).ok, true);
  assert.equal(biologyGovernance(act2).ok, true);
  assert.equal(biologyGovernance({ ...act2, isQuestStartable: () => false }).ok, false, 'Act 2 unlock that unlocks nothing');
  assert.equal(biologyGovernance({ ...act2, isQuestStartable: () => true }).ok, false, 'unlocked during Act 1');
  assert.equal(biologyGovernance({ ...locked, isQuestStartable: (id, s) => Boolean(s?.act1?.complete) }).ok, false,
    'startable after Act 1 without the Act 2 unlock');
});

test('Q1 harness covers Desktop 1280x720, Tablet 1024x768 and Phone 390x844 (touch)', () => {
  assert.deepEqual(VIEWPORTS.map((v) => [v.name, v.width, v.height]), [
    ['desktop', 1280, 720],
    ['tablet', 1024, 768],
    ['phone', 390, 844],
  ]);
  assert.equal(VIEWPORTS.find((v) => v.name === 'phone').hasTouch, true);
});

test('Q1 harness geometry helpers measure overlap and clipping correctly', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(rectsOverlapArea(a, { x: 5, y: 5, w: 10, h: 10 }), 25);
  assert.equal(rectsOverlapArea(a, { x: 10, y: 0, w: 5, h: 5 }), 0, 'touching edges do not overlap');
  assert.equal(rectsOverlapArea(a, { x: 20, y: 20, w: 5, h: 5 }), 0);
  assert.equal(rectsOverlapArea(a, null), 0);
  const vp = { x: 0, y: 0, w: 390, h: 844 };
  assert.equal(rectInside({ x: 10, y: 10, w: 50, h: 50 }, vp), true);
  assert.equal(rectInside({ x: 360, y: 10, w: 50, h: 50 }, vp), false, 'right-edge clip detected');
  assert.equal(rectInside({ x: 10, y: 830, w: 50, h: 50 }, vp), false, 'bottom-edge clip detected');
  assert.equal(rectInside({ x: -5, y: 10, w: 50, h: 50 }, vp), false, 'left-edge clip detected');
});

test('Q1 harness overlap check includes the difficulty stars', () => {
  const box = (x, y) => ({ x, y, w: 10, h: 10 });
  const geo = {
    nodes: {
      [GATE_ID]: { circle: box(0, 0), label: box(0, 20), labelText: 'Gate', stars: [box(0, 40)] },
      mine: { circle: box(100, 0), label: box(100, 20), stars: [box(5, 20)] },
    },
    mapTexts: [{ text: 'hint', rect: box(5, 40) }],
    dom: [],
  };
  assert.deepEqual(gateOverlaps(geo).map((o) => `${o.part}>${o.other}`), ['gateLabel>mine.star', 'gateStar>mapText:"hint"']);
});

test('Q1 harness drives the real player path and real input (no scene shortcuts)', () => {
  const src = readFileSync(path.join(ROOT, 'scripts/act2-q1-transition-harness.mjs'), 'utf8');
  assert.ok(!src.includes('_selectLocation('), 'ceremony must come from a real click/tap, not _selectLocation');
  assert.ok(!/\.revealNode\(/.test(src), 'gate reveal must come from Act 1 completion, not a forced revealNode');
  assert.ok(!/scene\.start\(\s*['"]WorldMapScene/.test(src), 'map must be opened through the Bike GPS');
  assert.match(src, /touchscreen\.tap/);
  assert.match(src, /mouse\.click/);
  assert.match(src, /Talk or use/);
  assert.match(src, /keyboard\.press\('e', \{ delay: 150 \}\)/, 'E is held long enough for a game frame to see it');
});

test('Q1 mutation runner builds and previews through node (npm/npx do not spawn on Windows)', () => {
  for (const [script] of [...BUILD_STEPS, previewArgs('1')]) {
    assert.ok(existsSync(path.join(ROOT, script)) || script.startsWith('node_modules'), script);
  }
  const src = readFileSync(path.join(ROOT, 'scripts/act2-q1-transition-mutations.mjs'), 'utf8');
  assert.ok(!/(run|spawn|spawnSync)\(\s*'(npm|npx)'/.test(src), 'npm/npx cannot be spawned without a shell');
});

test('Q1 mutation runner does not count a failed build or a crashed harness as a kill', () => {
  const unit = { exit: 0 };
  assert.equal(isKilled({ harness: { exit: 'build-failed', failed: ['build failed'] }, unit }), false);
  assert.equal(isKilled({ harness: { exit: 1, failed: [] }, unit }), false, 'crash: no check ran');
  assert.equal(isKilled({ harness: { exit: 0, failed: [] }, unit }), false);
  assert.equal(isKilled({ harness: { exit: 1, failed: ['FAIL desktop x'] }, unit }), true);
  const control = { exit: 1, failed: ['FAIL desktop x'] };
  assert.equal(isKilled({ harness: { exit: 1, failed: ['FAIL desktop x'] }, unit, control }), false,
    'a check that fails without the mutation proves nothing');
  assert.equal(isKilled({ harness: { exit: 1, failed: ['FAIL desktop x', 'FAIL phone y'] }, unit, control }), true);
  assert.equal(isKilled({ unitOnly: true, harness: null, unit: { exit: 1 } }), true);
});

test('Q1 biology mutation applies to LF and CRLF checkouts', () => {
  const m8 = MUTATIONS.find((m) => m.id === 'M8-biology-quest-unlocked');
  for (const eol of ['\n', '\r\n']) {
    const src = `new Set([${eol}  'extract_dna',${eol}  'understand_expression',${eol}]);`;
    assert.equal(m8.apply(src), `new Set([${eol}  'understand_expression',${eol}]);`);
  }
});

test('Q1 mutation runner refuses a port that another server already holds', async () => {
  const other = createServer((req, res) => res.end('other'));
  await new Promise((r) => other.listen(0, '127.0.0.1', r));
  const { port } = other.address();
  await assert.rejects(assertPortFree(port), /already in use/);
  await new Promise((r) => { other.close(r); other.closeAllConnections(); });
  await assertPortFree(port);
});

test('Q1 scripts keep default evidence out of the repo', () => {
  for (const f of ['scripts/act2-q1-transition-harness.mjs', 'scripts/act2-q1-transition-mutations.mjs']) {
    const src = readFileSync(path.join(ROOT, f), 'utf8');
    assert.match(src, /arg\('--out', path\.join\(os\.tmpdir\(\),/, f);
  }
});

test('Q1 files carry no culture-specific content (arc.md sections 4 and 8)', () => {
  const files = [
    'scripts/act2-q1-transition-harness.mjs',
    'scripts/act2-q1-transition-mutations.mjs',
    'tests/act2-q1-transition-harness.test.mjs',
  ];
  const banned = new RegExp(['pak' + 'istan', 'mal' + 'ay', 'ur' + 'du', 'bah' + 'asa', 'sar' + 'ong', 'bat' + 'ik', 'mos' + 'que', 'tem' + 'ple', 'baz' + 'aar'].join('|'), 'i');
  for (const f of files) {
    const text = readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!banned.test(text), `${f} mentions culture-specific content`);
  }
});
