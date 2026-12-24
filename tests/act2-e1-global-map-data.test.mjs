/**
 * Act 2 Wave 1 (E1) — region-neutral Act 2 world map data and the
 * Wider Earth transition gate.
 *
 * Behavioral checks: every assertion calls the public data/system API
 * and inspects results (no source-string matching for behavior).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as worldMap from '../src/renderer/game/data/worldMapData.js';
import * as questAvailability from '../src/renderer/game/data/questAvailability.js';
import { evaluateAct1 } from '../src/renderer/game/systems/act1Progress.js';

const root = new URL('../', import.meta.url);
const readSrc = (rel) => readFileSync(new URL(rel, root), 'utf8').replace(/\r\n/g, '\n');

async function loadAct2Data() {
  return import('../src/renderer/game/data/act2WorldMapData.js');
}
async function loadGate() {
  return import('../src/renderer/game/systems/act2WiderEarthGate.js');
}

const ACT1_DONE_QUESTS = [
  'flat_tire_repair', 'chain_repair', 'bridge_collapse',
  'desert_healer', 'medicine_balance',
];
const act1CompleteState = () => ({
  completedQuests: [...ACT1_DONE_QUESTS],
  reputation: 40,
  materialLog: [{ id: 'x' }],
});
const freshState = () => ({ completedQuests: [], reputation: 0 });
const almostDoneState = () => ({
  completedQuests: ACT1_DONE_QUESTS.filter((q) => q !== 'medicine_balance'),
  reputation: 60,
  materialLog: [{ id: 'x' }],
});

const LOCKED_BIO = ['extract_dna', 'understand_expression', 'engineer_bacteria', 'bio_battery_integration'];

// Culture gate: words that would indicate culture-specific content.
const CULTURE_TERMS = [
  'pakistan', 'pakistani', 'urdu', 'malay', 'malaysia', 'melayu', 'andes', 'andean', 'mexico',
  'arabian', 'arabic', 'turkish', 'persian', 'swahili', 'kenya', 'quechua', 'navajo', 'hindi',
  'temple', 'mosque', 'church', 'festival', 'traditional', 'village elder', 'tribe', 'tribal',
  'cuisine', 'language', 'culture', 'cultural',
];

function allStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}

// ── Act 1 baseline (must stay unchanged) ─────────────────────────────────────

test('Act 1 map data unchanged: regions and locations keep their ids, positions and unlock rules', () => {
  assert.deepEqual(Object.keys(worldMap.REGIONS), ['arizona_desert', 'mountain_range', 'wider_earth']);
  assert.deepEqual(Object.keys(worldMap.WORLD_LOCATIONS), [
    'desert_foraging', 'copper_mine', 'salt_river', 'dry_wash', 'wider_earth_gate',
  ]);
  const gate = worldMap.WORLD_LOCATIONS.wider_earth_gate;
  assert.equal(gate.region, 'wider_earth');
  assert.deepEqual(gate.unlockReq, { act1Complete: true });
  assert.deepEqual(gate.mapPos, { x: 0.85, y: 0.78 });
  assert.deepEqual(worldMap.REGIONS.wider_earth.unlockReq, { act1Complete: true });
});

test('Act 1 gate stays shut before Act 1 completion and opens after it', () => {
  assert.equal(evaluateAct1(freshState()).complete, false);
  assert.equal(evaluateAct1(almostDoneState()).complete, false);
  assert.equal(evaluateAct1(act1CompleteState()).complete, true);
  assert.equal(worldMap.isLocationUnlocked('wider_earth_gate', freshState()), false);
  assert.equal(worldMap.isLocationUnlocked('wider_earth_gate', almostDoneState()), false);
  assert.equal(worldMap.isLocationUnlocked('wider_earth_gate', act1CompleteState()), true);
  assert.equal(worldMap.isRegionUnlocked('wider_earth', almostDoneState()), false);
});

test('Act 1 status list contains exactly the five Act 1 nodes in every state', () => {
  for (const st of [freshState(), almostDoneState(), act1CompleteState()]) {
    const ids = worldMap.getWorldMapStatus(st).map((l) => l.id);
    assert.deepEqual(ids, ['desert_foraging', 'copper_mine', 'salt_river', 'dry_wash', 'wider_earth_gate']);
  }
});

// ── Act 2 map data ──────────────────────────────────────────────────────────

test('Act 2 data exports region-neutral regions and pins', async () => {
  const d = await loadAct2Data();
  assert.ok(d.ACT2_REGIONS && typeof d.ACT2_REGIONS === 'object');
  assert.ok(d.ACT2_PINS && typeof d.ACT2_PINS === 'object');
  const regions = Object.values(d.ACT2_REGIONS);
  const pins = Object.values(d.ACT2_PINS);
  assert.ok(regions.length >= 3, 'at least 3 Act 2 regions');
  assert.ok(pins.length >= regions.length, 'every region has pins');
  for (const r of regions) {
    assert.equal(typeof r.id, 'string');
    assert.equal(d.ACT2_REGIONS[r.id], r, 'region keyed by id');
    assert.ok(r.name && r.description, r.id + ' has name and description');
    assert.ok(r.educationalDomain, r.id + ' declares an educational domain (arc.md 8.3)');
    assert.ok(r.mapPos && r.mapPos.x >= 0 && r.mapPos.x <= 1 && r.mapPos.y >= 0 && r.mapPos.y <= 1);
    assert.equal(r.act, 2);
    assert.ok(pins.some((p) => p.region === r.id), r.id + ' has at least one pin');
  }
  for (const p of pins) {
    assert.equal(d.ACT2_PINS[p.id], p, 'pin keyed by id');
    assert.ok(d.ACT2_REGIONS[p.region], p.id + ' belongs to an Act 2 region');
    assert.ok(p.name && p.description, p.id + ' has name and description');
    assert.ok(p.educationalDomain, p.id + ' declares an educational domain');
    assert.ok(p.mapPos && p.mapPos.x >= 0 && p.mapPos.x <= 1 && p.mapPos.y >= 0 && p.mapPos.y <= 1);
    assert.equal(p.entryScene ?? null, null, p.id + ' has no scene wired in Wave 1');
  }
  for (const id of [...Object.keys(d.ACT2_REGIONS), ...Object.keys(d.ACT2_PINS)]) {
    assert.ok(!(id in worldMap.REGIONS) && !(id in worldMap.WORLD_LOCATIONS), id + ' collides with Act 1');
  }
});

test('Act 2 data carries zero culture-specific content and no pictographs', async () => {
  const d = await loadAct2Data();
  const strings = [...allStrings(d.ACT2_REGIONS), ...allStrings(d.ACT2_PINS)].map((s) => s.toLowerCase());
  for (const s of strings) {
    for (const term of CULTURE_TERMS) {
      assert.ok(!new RegExp('\\b' + term + '\\b').test(s), 'culture term "' + term + '" in "' + s + '"');
    }
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/u.test(s), 'pictograph in "' + s + '"');
  }
  for (const rel of ['src/renderer/game/data/act2WorldMapData.js', 'src/renderer/game/systems/act2WiderEarthGate.js']) {
    const src = readSrc(rel).toLowerCase();
    for (const term of ['pakistan', 'malay', 'urdu']) assert.ok(!src.includes(term), term + ' in ' + rel);
  }
});

test('Act 2 data never references the four locked biology quests and they stay locked', async () => {
  const d = await loadAct2Data();
  const blob = JSON.stringify([d.ACT2_REGIONS, d.ACT2_PINS]);
  for (const q of LOCKED_BIO) assert.ok(!blob.includes(q), q + ' referenced by Act 2 map data');
  for (const q of LOCKED_BIO) {
    assert.ok(questAvailability.COMING_LATER_QUESTS.has(q));
    assert.equal(questAvailability.isQuestStartable(q), false);
  }
  assert.equal(questAvailability.COMING_LATER_LABEL, 'Coming in Act 2');
});

test('worldMapData.js re-exports the Act 2 data without changing Act 1 tables', async () => {
  const d = await loadAct2Data();
  assert.equal(worldMap.ACT2_REGIONS, d.ACT2_REGIONS);
  assert.equal(worldMap.ACT2_PINS, d.ACT2_PINS);
});

// ── Wider Earth transition gate ─────────────────────────────────────────────

test('Wider Earth transition is closed before Act 1 completion', async () => {
  const g = await loadGate();
  for (const st of [freshState(), almostDoneState(), {}, null, undefined]) {
    assert.equal(g.isWiderEarthGateOpen(st), false);
    const t = g.getWiderEarthTransition(st);
    assert.equal(t.gateId, 'wider_earth_gate');
    assert.equal(t.canTransition, false);
    assert.equal(t.status, 'locked');
    assert.ok(typeof t.reason === 'string' && t.reason.length > 0);
  }
});

test('Wider Earth transition opens only once Act 1 is complete', async () => {
  const g = await loadGate();
  assert.equal(g.isWiderEarthGateOpen(act1CompleteState()), true);
  const t = g.getWiderEarthTransition(act1CompleteState());
  assert.equal(t.canTransition, true);
  assert.equal(t.status, 'open');
  assert.equal(t.from, 'wider_earth_gate');
  assert.equal(t.toAct, 2);
});

test('Gate never opens earlier than the Act 1 world-map unlock of wider_earth_gate', async () => {
  const g = await loadGate();
  const states = [
    freshState(), almostDoneState(), act1CompleteState(),
    { completedQuests: ACT1_DONE_QUESTS, reputation: 39, materialLog: [{}] },
    { completedQuests: ACT1_DONE_QUESTS, reputation: 40, materialLog: [] },
    { completedQuests: ['flat_tire_repair'], reputation: 100 },
    { act1: { complete: true }, completedQuests: [], reputation: 0 },
  ];
  for (const st of states) {
    if (g.isWiderEarthGateOpen(st)) {
      assert.equal(worldMap.isLocationUnlocked('wider_earth_gate', st), true, 'gate open while map node locked');
      assert.equal(evaluateAct1(st).complete, true);
    }
  }
});

test('Act 2 regions and pins are all locked until the Wider Earth gate opens', async () => {
  const g = await loadGate();
  const d = await loadAct2Data();
  for (const st of [freshState(), almostDoneState()]) {
    const view = g.getAct2MapView(st);
    assert.equal(view.gateOpen, false);
    assert.equal(view.regions.length, Object.keys(d.ACT2_REGIONS).length);
    assert.equal(view.pins.length, Object.keys(d.ACT2_PINS).length);
    assert.ok(view.regions.every((r) => r.unlocked === false));
    assert.ok(view.pins.every((p) => p.unlocked === false));
    for (const id of Object.keys(d.ACT2_REGIONS)) assert.equal(g.isAct2RegionUnlocked(id, st), false);
    for (const id of Object.keys(d.ACT2_PINS)) assert.equal(g.isAct2PinUnlocked(id, st), false);
  }
  const open = g.getAct2MapView(act1CompleteState());
  assert.equal(open.gateOpen, true);
  assert.ok(open.regions.every((r) => r.unlocked === true));
  assert.ok(open.pins.some((p) => p.unlocked === true));
  assert.equal(g.isAct2RegionUnlocked('no_such_region', act1CompleteState()), false);
  assert.equal(g.isAct2PinUnlocked('no_such_pin', act1CompleteState()), false);
});

test('Pins with their own Act 2 progress requirement stay locked until it is met', async () => {
  const g = await loadGate();
  const d = await loadAct2Data();
  const gated = Object.values(d.ACT2_PINS).filter((p) => p.unlockReq && (p.unlockReq.pinsVisitedAny || p.unlockReq.pinsVisitedAll));
  assert.ok(gated.length >= 1, 'at least one pin demonstrates progress plumbing');
  for (const p of gated) {
    assert.equal(g.isAct2PinUnlocked(p.id, act1CompleteState()), false, p.id + ' locked with no Act 2 progress');
    const need = [...(p.unlockReq.pinsVisitedAny || []), ...(p.unlockReq.pinsVisitedAll || [])];
    const progressed = { ...act1CompleteState(), act2: { visitedPins: need } };
    assert.equal(g.isAct2PinUnlocked(p.id, progressed), true, p.id + ' unlocks after visiting prerequisites');
    assert.equal(g.isAct2PinUnlocked(p.id, { act2: { visitedPins: need } }), false, p.id + ' still needs Act 1 complete');
  }
});

test('Gate plumbing never changes the caller state and reports Act 2 progress', async () => {
  const g = await loadGate();
  const st = act1CompleteState();
  const snapshot = JSON.stringify(st);
  g.getAct2MapView(st);
  g.getWiderEarthTransition(st);
  g.getAct2Progress(st);
  assert.equal(JSON.stringify(st), snapshot);
  const p0 = g.getAct2Progress(freshState());
  assert.equal(p0.gateOpen, false);
  assert.equal(p0.visited, 0);
  const p1 = g.getAct2Progress(act1CompleteState());
  assert.equal(p1.gateOpen, true);
  assert.ok(p1.totalPins > 0);
  assert.equal(p1.visited, 0);
});

test('Visiting an Act 2 pin records progress purely and only when the pin is unlocked', async () => {
  const g = await loadGate();
  const d = await loadAct2Data();
  const entry = Object.values(d.ACT2_PINS).find((p) => !p.unlockReq);
  assert.ok(entry, 'an entry pin with no extra requirement exists');
  const locked = g.recordAct2PinVisit(freshState(), entry.id);
  assert.equal(locked.recorded, false);
  assert.deepEqual(locked.state.act2?.visitedPins ?? [], []);
  const st = act1CompleteState();
  const res = g.recordAct2PinVisit(st, entry.id);
  assert.equal(res.recorded, true);
  assert.deepEqual(res.state.act2.visitedPins, [entry.id]);
  assert.equal(st.act2, undefined, 'input state not mutated');
  const again = g.recordAct2PinVisit(res.state, entry.id);
  assert.deepEqual(again.state.act2.visitedPins, [entry.id], 'no duplicate visits');
  assert.equal(g.recordAct2PinVisit(st, 'no_such_pin').recorded, false);
  assert.equal(g.getAct2Progress(res.state).visited, 1);
});

test('Gate system has no scene imports (arc.md 4)', () => {
  const src = readSrc('src/renderer/game/systems/act2WiderEarthGate.js');
  assert.ok(!/from ['"].*\/scenes\//.test(src));
  const data = readSrc('src/renderer/game/data/act2WorldMapData.js');
  assert.ok(!/from ['"].*\/(scenes|systems)\//.test(data), 'data imports neither scenes nor systems');
});
