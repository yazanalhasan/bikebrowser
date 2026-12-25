/**
 * Battery workshop rules (Act 2 Build 2): series vs parallel, by doing.
 * Pins the arithmetic (series: volts add, Ah same; parallel: volts same,
 * Ah add; SxP), the honest failure modes, the predict-first completion gate
 * and the hand-off to the e-bike bench.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CELL_TYPES, makeCell, makeModule, seriesOf, parallelOf, idealPack, analyzePack, isHealthy, loadTest,
  meetsTarget, lockPrediction, completeStage, stageUnits, unlockedStageCount,
  getBatteryState, termPos, termNeg, LEAD_POS, LEAD_NEG, BATTERY_MILESTONE_ID,
} from '../src/renderer/game/systems/batteryPack.js';
import { STAGES, STAGE_BY_ID } from '../src/renderer/game/data/batteryPackStages.js';
import {
  setDesignChoice, getEbikeState, specSheet, runBenchTest, designKey, normalizeDesign,
} from '../src/renderer/game/systems/ebikeBench.js';
import { defaultMilestoneState } from '../src/renderer/game/systems/milestoneEngine.js';

const P = termPos;
const N = termNeg;

const cells = (n, type = 'nmc', prefix = 'c') => Array.from({ length: n }, (_, i) => makeCell(`${prefix}${i + 1}`, type));
const near = (a, b, eps = 0.051) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

/** Wire ids end to end: + of each to - of the next; leads on the ends. */
function chain(ids) {
  const links = [];
  for (let i = 0; i < ids.length - 1; i += 1) links.push([P(ids[i]), N(ids[i + 1])]);
  links.push([LEAD_NEG, N(ids[0])]);
  links.push([LEAD_POS, P(ids[ids.length - 1])]);
  return links;
}
/** All ids side by side: every + together, every - together. */
function side(ids) {
  const links = [];
  for (let i = 0; i < ids.length - 1; i += 1) {
    links.push([P(ids[i]), P(ids[i + 1])]);
    links.push([N(ids[i]), N(ids[i + 1])]);
  }
  links.push([LEAD_NEG, N(ids[0])]);
  links.push([LEAD_POS, P(ids[0])]);
  return links;
}

// ── Layer 1: the arithmetic ──────────────────────────────────────────────────

test('series: volts ADD, amp-hours stay the same (4 cells -> 14.8 V, 2.5 Ah)', () => {
  const a = analyzePack({ units: cells(4), links: chain(['c1', 'c2', 'c3', 'c4']) });
  assert.equal(a.status, 'ok');
  assert.equal(a.voltage, 14.8);
  assert.equal(a.ah, 2.5);
  assert.equal(a.wh, 37);
  assert.equal(a.config, '4S1P');
  assert.ok(isHealthy(a));
});

test('parallel: volts stay the same, amp-hours ADD (4 cells -> 3.7 V, 10 Ah)', () => {
  const a = analyzePack({ units: cells(4), links: side(['c1', 'c2', 'c3', 'c4']) });
  assert.equal(a.voltage, 3.7);
  assert.equal(a.ah, 10);
  assert.equal(a.wh, 37);
  assert.equal(a.config, '1S4P');
});

test('mixed 4S2P: 14.8 V and 5 Ah, and it matches the closed-form idealPack', () => {
  const units = [...cells(4, 'nmc', 'a'), ...cells(4, 'nmc', 'b')];
  const links = [
    ...[['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['b1', 'b2'], ['b2', 'b3'], ['b3', 'b4']].map(([x, y]) => [P(x), N(y)]),
    [N('a1'), N('b1')], [P('a4'), P('b4')],
    [LEAD_NEG, N('a1')], [LEAD_POS, P('a4')],
  ];
  const a = analyzePack({ units, links });
  assert.equal(a.voltage, 14.8);
  assert.equal(a.ah, 5);
  assert.equal(a.wh, 74);
  assert.equal(a.config, '4S2P');
  assert.equal(a.cellsUsed, 8);
  assert.ok(isHealthy(a));
  const ideal = idealPack(CELL_TYPES.nmc, 4, 2);
  assert.equal(ideal.v, a.voltage);
  assert.equal(ideal.ah, a.ah);
  assert.equal(ideal.wh, a.wh);
  near(ideal.ohm, a.ohm, 0.001);
  assert.equal(ideal.maxA, a.maxA);
});

test('mixed 2P4S built the other way (cross-linked strings of parallel pairs) reads the same totals', () => {
  // 4 groups in series, each group = 2 cells in parallel: the "4S2P" wired as P-then-S
  const units = cells(8);
  const g = [['c1', 'c2'], ['c3', 'c4'], ['c5', 'c6'], ['c7', 'c8']];
  const links = [];
  g.forEach(([x, y]) => { links.push([P(x), P(y)], [N(x), N(y)]); });
  for (let i = 0; i < 3; i += 1) links.push([P(g[i][0]), N(g[i + 1][0])]);
  links.push([LEAD_NEG, N('c1')], [LEAD_POS, P('c7')]);
  const a = analyzePack({ units, links });
  assert.equal(a.voltage, 14.8);
  assert.equal(a.ah, 5);
  assert.equal(a.config, '4S2P');
});

test('1S1P: one cell on the leads reads the cell', () => {
  const a = analyzePack({ units: cells(1), links: chain(['c1']) });
  assert.equal(a.voltage, 3.7);
  assert.equal(a.ah, 2.5);
  assert.equal(a.config, '1S1P');
});

test('0 cells / no wires / nothing on the leads: empty or open, never a reading', () => {
  assert.equal(analyzePack({ units: [], links: [] }).status, 'empty');
  assert.equal(analyzePack({ units: cells(3), links: [] }).status, 'empty');
  assert.equal(analyzePack({}).status, 'empty');
  const open = analyzePack({ units: [], links: [[LEAD_POS, LEAD_NEG]] });
  assert.equal(open.status, 'short');
  const noCells = analyzePack({ units: cells(2), links: [[LEAD_POS, P('c1')]] });
  assert.equal(noCells.status, 'open');
  assert.equal(noCells.voltage, 0);
});

test('series amp-hours are limited by the smallest cell (mixed Ah in one string)', () => {
  const units = [makeCell('c1', 'nmc'), makeCell('c2', 'lfp')];
  const a = analyzePack({ units, links: chain(['c1', 'c2']) });
  near(a.voltage, 6.9);
  assert.equal(a.ah, 1.5);
});

test('unknown terminals and bad links are ignored, not trusted', () => {
  const a = analyzePack({ units: cells(1), links: [...chain(['c1']), ['ghost:+', 'c1:-'], [null, undefined]] });
  assert.equal(a.voltage, 3.7);
});

// ── Teachable failure modes ──────────────────────────────────────────────────

test('a cell wired backwards in series takes its voltage away: 4 cells read 7.4 V, not 14.8 V', () => {
  const units = cells(4);
  // c1 -> c2 -> (c3 backwards: its + meets c2's +) -> c4
  const links2 = [
    [P('c1'), N('c2')], [P('c2'), P('c3')], [N('c3'), N('c4')],
    [LEAD_NEG, N('c1')], [LEAD_POS, P('c4')],
  ];
  const a = analyzePack({ units, links: links2 });
  assert.equal(a.status, 'ok');
  assert.equal(a.voltage, 7.4);
  assert.deepEqual(a.reversed, ['c3']);
  assert.ok(a.issues.some((i) => i.code === 'reversed'));
  assert.equal(isHealthy(a), false);
  assert.equal(a.config, null);
});

test('two of four reversed reads 0 V', () => {
  const units = cells(4);
  const links = [
    [P('c1'), N('c2')], [P('c2'), P('c3')], [N('c3'), P('c4')],
    [LEAD_NEG, N('c1')], [LEAD_POS, N('c4')],
  ];
  // c3 and c4 both face the wrong way
  const a = analyzePack({ units, links });
  assert.equal(a.voltage, 0);
  assert.equal(a.wh, 0);
  assert.equal(isHealthy(a), false);
});

test('pack leads swapped: reads negative and says so', () => {
  const a = analyzePack({ units: cells(2), links: [[P('c1'), N('c2')], [LEAD_POS, N('c1')], [LEAD_NEG, P('c2')]] });
  assert.equal(a.voltage, -7.4);
  assert.ok(a.issues.some((i) => i.code === 'leads_swapped'));
  assert.equal(a.wh, 0);
  assert.equal(isHealthy(a), false);
});

test('mismatched cells in parallel: "cells fight" with the equalising current', () => {
  const units = [makeCell('c1', 'nmc'), makeCell('d1', 'lfp')];
  const a = analyzePack({ units, links: side(['c1', 'd1']) });
  const issue = a.issues.find((i) => i.code === 'parallel_mismatch');
  assert.ok(issue, 'mismatch reported');
  near(issue.deltaV, 0.5);
  near(issue.equalizeA, 0.5 / (0.06 + 0.045), 0.06);
  assert.equal(isHealthy(a), false);
  // the reading is between the two cells, never above the higher one
  assert.ok(a.voltage > 3.2 && a.voltage < 3.7);
  assert.equal(a.ah, 4);
});

test('a backwards cell in parallel is a short loop, flagged and not healthy', () => {
  const units = cells(2);
  const links = [[P('c1'), N('c2')], [N('c1'), P('c2')], [LEAD_NEG, N('c1')], [LEAD_POS, P('c1')]];
  const a = analyzePack({ units, links });
  assert.ok(a.issues.some((i) => i.code === 'parallel_reversed'));
  assert.equal(isHealthy(a), false);
});

test('cells within tolerance in parallel are fine (3.70 vs 3.60 -> no fight)', () => {
  const a = makeCell('c1', 'nmc');
  const b = { ...makeCell('c2', 'nmc'), v: 3.6 };
  const r = analyzePack({ units: [a, b], links: side(['c1', 'c2']) });
  assert.equal(r.issues.filter((i) => i.code === 'parallel_mismatch').length, 0);
});

test('a cell with its own ends joined is shorted and drops out', () => {
  const links = [...chain(['c1', 'c2']), [P('c3'), N('c3')]];
  const a = analyzePack({ units: cells(3), links });
  assert.equal(a.voltage, 7.4);
  assert.ok(a.issues.some((i) => i.code === 'cell_shorted' && i.ids[0] === 'c3'));
  assert.equal(isHealthy(a), false);
});

test('dead-end cells are loose: they do nothing and are listed, the pack still reads', () => {
  const links = [...chain(['c1', 'c2']), [P('c3'), N('c3x')]];
  const units = [...cells(3), makeCell('c3x')];
  const a = analyzePack({ units, links });
  assert.equal(a.voltage, 7.4);
  assert.deepEqual([...a.loose].sort(), ['c3', 'c3x'].sort());
  assert.equal(isHealthy(a), true, 'loose cells alone do not make a pack unhealthy');
});

test('a chain that does not reach one lead is open, not a reading', () => {
  const a = analyzePack({ units: cells(2), links: [[P('c1'), N('c2')], [LEAD_NEG, N('c1')]] });
  assert.equal(a.status, 'open');
  assert.equal(a.voltage, 0);
});

test('leads touching is a short circuit', () => {
  const a = analyzePack({ units: cells(2), links: [[LEAD_POS, N('c1')], [LEAD_NEG, N('c1')]] });
  assert.equal(a.status, 'short');
});

test('a bridge that is neither series nor parallel is "tangled", not guessed', () => {
  // Wheatstone bridge of 5 cells
  const units = cells(5);
  const links = [
    [LEAD_NEG, N('c1')], [LEAD_NEG, N('c2')],
    [P('c1'), N('c3')], [P('c1'), P('c5')], [P('c2'), N('c5')], [P('c2'), N('c4')],
    [P('c3'), LEAD_POS], [P('c4'), LEAD_POS],
  ];
  const a = analyzePack({ units, links });
  assert.equal(a.status, 'tangled');
});

// ── Closed forms ─────────────────────────────────────────────────────────────

test('seriesOf / parallelOf are the textbook formulas', () => {
  const x = { v: 3.7, ah: 2.5, ohm: 0.06, maxA: 5 };
  const s = seriesOf(x, x);
  assert.deepEqual([s.v, s.ah, s.ohm, s.maxA], [7.4, 2.5, 0.12, 5]);
  const p = parallelOf(x, x);
  near(p.v, 3.7, 1e-9);
  assert.equal(p.ah, 5);
  near(p.ohm, 0.03, 1e-9);
  assert.equal(p.maxA, 10);
});

// ── Lamp ─────────────────────────────────────────────────────────────────────

test('lamp: series makes it brighter, parallel makes it last longer', () => {
  const lamp37 = { ratedV: 3.7, ratedW: 1 };
  const lamp148 = { ratedV: 14.8, ratedW: 3 };
  const one = analyzePack({ units: cells(1), links: chain(['c1']) });
  const four = analyzePack({ units: cells(4), links: chain(['c1', 'c2', 'c3', 'c4']) });
  const four_p = analyzePack({ units: cells(4), links: side(['c1', 'c2', 'c3', 'c4']) });

  const dim = loadTest(one, lamp148);
  const bright = loadTest(four, lamp148);
  assert.ok(bright.brightness > dim.brightness * 5, 'series: much brighter');
  assert.equal(dim.level, 'dim');
  assert.ok(['bright', 'half'].includes(bright.level));

  const short = loadTest(one, lamp37);
  const long = loadTest(four_p, lamp37);
  near(long.brightness, short.brightness, 0.02); // same push, same brightness
  assert.ok(long.runtimeH > short.runtimeH * 3.5, 'parallel: runs ~4x longer');
  // series with a lamp made for 3.7 V is over-driven, shown as glare, not a crash
  const glare = loadTest(four, lamp37);
  assert.equal(glare.level, 'glare');
  assert.equal(glare.overload, true);
});

test('lamp is dark on a broken pack', () => {
  const a = analyzePack({ units: cells(2), links: [[LEAD_POS, P('c1')]] });
  assert.equal(loadTest(a, { ratedV: 3.7, ratedW: 1 }).lit, false);
});

// ── Stage targets and the predict-first gate ─────────────────────────────────

function fresh() {
  return { milestones: defaultMilestoneState(), builds: {}, skills: { electrical: 0 }, journal: [] };
}
const WIRES = {
  series: chain(['c1', 'c2', 'c3', 'c4']),
  parallel: side(['c1', 'c2', 'c3', 'c4']),
  both: [
    ...[['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['b1', 'b2'], ['b2', 'b3'], ['b3', 'b4']].map(([x, y]) => [P(x), N(y)]),
    [N('a1'), N('b1')], [P('a4'), P('b4')], [LEAD_NEG, N('a1')], [LEAD_POS, P('a4')],
  ],
  bike: chain(['m1', 'm2', 'm3']),
};
const GUESS = { series: { v: 14.8 }, parallel: { ah: 10 }, both: { v: 14.8, ah: 5 }, bike: { v: 44.4 } };

test('every stage is solvable with simple wiring and meets its own target', () => {
  STAGES.forEach((st) => {
    const a = analyzePack({ units: stageUnits(st), links: WIRES[st.id] });
    assert.ok(meetsTarget(a, st.target), `${st.id}: ${JSON.stringify(a)}`);
  });
});

test('no stage is passed by the first wrong idea', () => {
  const s1 = STAGE_BY_ID.series;
  // all four in parallel is NOT 14.8 V
  assert.equal(meetsTarget(analyzePack({ units: stageUnits(s1), links: side(['c1', 'c2', 'c3', 'c4']) }), s1.target), false);
  // only 3 cells in series is 11.1 V
  assert.equal(meetsTarget(analyzePack({ units: stageUnits(s1), links: chain(['c1', 'c2', 'c3']) }), s1.target), false);
  // stage 3 with a single 4S string (no second string) is 14.8 V but 2.5 Ah
  const s3 = STAGE_BY_ID.both;
  assert.equal(meetsTarget(analyzePack({ units: stageUnits(s3), links: chain(['a1', 'a2', 'a3', 'a4']) }), s3.target), false);
  // stage 2 including the odd cell in parallel is not healthy
  const s2 = STAGE_BY_ID.parallel;
  assert.equal(meetsTarget(analyzePack({ units: stageUnits(s2), links: side(['c1', 'c2', 'c3', 'c4', 'd1']) }), s2.target), false);
});

test('completion needs a prediction locked FIRST, for THIS stage', () => {
  const r = completeStage(fresh(), 'series', WIRES.series);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'predict_first');
  const lockedOther = lockPrediction(fresh(), 'series', GUESS.series).state;
  assert.equal(completeStage(lockedOther, 'parallel', WIRES.parallel).reason, 'locked');
});

test('a prediction must answer every question with an offered option', () => {
  assert.equal(lockPrediction(fresh(), 'series', {}).reason, 'incomplete');
  assert.equal(lockPrediction(fresh(), 'series', { v: 13 }).reason, 'incomplete');
  assert.equal(lockPrediction(fresh(), 'nope', { v: 1 }).reason, 'unknown_stage');
  assert.equal(lockPrediction(fresh(), 'both', GUESS.both).reason, 'locked');
});

test('stages unlock one at a time, and a wrong guess still completes (it costs nothing)', () => {
  let s = fresh();
  assert.equal(unlockedStageCount(s), 1);
  s = lockPrediction(s, 'series', { v: 3.7 }).state; // wrong guess
  const r = completeStage(s, 'series', WIRES.series);
  assert.equal(r.ok, true);
  assert.equal(r.entry.correct.v, false);
  assert.equal(r.entry.predicted.v, 3.7);
  assert.equal(r.entry.actual.v, 14.8);
  assert.match(r.feedback, /differently/);
  s = r.state;
  assert.equal(getBatteryState(s).pending, null);
  assert.equal(unlockedStageCount(s), 2);
  assert.equal(getBatteryState(s).ledger.length, 1);
  assert.ok(s.journal.some((l) => l.includes('Battery workshop')));
});

test('the wiring is re-derived: a wrong build is refused even with a prediction', () => {
  const s = lockPrediction(fresh(), 'series', GUESS.series).state;
  const r = completeStage(s, 'series', side(['c1', 'c2', 'c3', 'c4']));
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'target_not_met');
  assert.equal(completeStage(s, 'series', []).reason, 'target_not_met');
});

test('full run: stage 3 completes ms_battery_pack_built, stage 4 saves a pack for the bike', () => {
  let s = fresh();
  for (const id of ['series', 'parallel', 'both']) {
    s = lockPrediction(s, id, GUESS[id]).state;
    const r = completeStage(s, id, WIRES[id]);
    assert.equal(r.ok, true, `${id}: ${r.reason}`);
    s = r.state;
    if (id === 'both') assert.deepEqual(r.newlyCompleted.map((m) => m.id ?? m), [BATTERY_MILESTONE_ID]);
  }
  assert.ok(s.milestones.completed.includes(BATTERY_MILESTONE_ID));
  assert.equal(s.skills.electrical, 1);
  assert.equal(getBatteryState(s).bike, null, 'the 4S2P pack is the lesson, not yet a bike pack');
  s = lockPrediction(s, 'bike', GUESS.bike).state;
  const r4 = completeStage(s, 'bike', WIRES.bike);
  assert.equal(r4.ok, true);
  assert.deepEqual(getBatteryState(r4.state).bike, {
    series: 12, parallel: 2, chemistry: 'nmc', voltage: 44.4, ah: 5, wh: 222, at: getBatteryState(r4.state).bike.at,
  });
  // replaying is harmless and never revokes anything
  const again = completeStage(lockPrediction(r4.state, 'both', GUESS.both).state, 'both', WIRES.both);
  assert.equal(again.ok, true);
  assert.ok(again.state.milestones.completed.includes(BATTERY_MILESTONE_ID));
});

test('getBatteryState never throws on garbage', () => {
  for (const bad of [null, undefined, 5, { batteryPack: 'x' }, { batteryPack: { done: 'no', bike: { series: 'x' }, pending: 7 } }]) {
    const s = getBatteryState(bad);
    assert.deepEqual(s.done, []);
    assert.equal(s.bike, null);
    assert.equal(s.pending, null);
  }
});

// ── Hand-off to the e-bike bench ─────────────────────────────────────────────

function builtState() {
  let s = fresh();
  for (const id of ['series', 'parallel', 'both', 'bike']) {
    s = lockPrediction(s, id, GUESS[id]).state;
    s = completeStage(s, id, WIRES[id]).state;
  }
  return s;
}

test('the bench can only choose "My pack" after a bike pack was built', () => {
  const none = setDesignChoice(fresh(), 'pack', 'built');
  assert.equal(getEbikeState(none).design.pack, 'v36', 'refused: nothing built yet');
  const ok = setDesignChoice(builtState(), 'pack', 'built');
  const d = getEbikeState(ok).design;
  assert.equal(d.pack, 'built');
  assert.deepEqual(d.built, { series: 12, parallel: 2, chemistry: 'nmc' });
});

test('the bench datasheet uses the pack the child wired (12S2P = 44.4 V, 5 Ah, 222 Wh)', () => {
  const d = getEbikeState(setDesignChoice(builtState(), 'pack', 'built')).design;
  const spec = specSheet(d);
  assert.equal(spec.series, 12);
  assert.equal(spec.parallel, 2);
  assert.equal(spec.cells, 24);
  near(spec.nominalV, 44.4, 0.06);
  assert.equal(spec.ah, 5);
  assert.equal(spec.wh, 222);
  assert.match(designKey(d), /\|12S2Pnmc$/);
  // ordinary designs keep their old key (completion rules untouched)
  assert.equal(designKey({ motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12' }), 'm500|v48|nmc|ah12|c48|awg12');
});

test('the built pack goes through the real bench test; a mismatched controller still faults', () => {
  let s = setDesignChoice(builtState(), 'pack', 'built');
  s = setDesignChoice(s, 'controller', 'c36'); // 36 V controller cannot take a 50 V full pack
  assert.ok(runBenchTest(getEbikeState(s).design).faults.some((f) => f.code === 'controller_overvoltage'));
  s = setDesignChoice(s, 'controller', 'c48');
  s = setDesignChoice(s, 'motor', 'm500');
  s = setDesignChoice(s, 'wiring', 'awg12');
  const bench = runBenchTest(getEbikeState(s).design);
  assert.equal(bench.faults.filter((f) => f.code === 'controller_overvoltage').length, 0);
});

test('choosing cells or capacity after "My pack" returns to a standard pack (no silent override)', () => {
  let s = setDesignChoice(builtState(), 'pack', 'built');
  s = setDesignChoice(s, 'capacity', 'ah12');
  const d = getEbikeState(s).design;
  assert.equal(d.pack, 'v48');
  assert.equal(d.built, undefined);
  assert.equal(normalizeDesign({ ...d, pack: 'built' }).pack, 'v36', 'built with no record falls back to default');
});

test('module spec round-trips', () => {
  const m = makeModule('m', { type: 'nmc', v: 14.8, ah: 5, ohm: 0.12, maxA: 10, s: 4, p: 2 });
  assert.equal(m.cells, 8);
});

// ── Show why, and the series-vs-parallel comparison ──────────────────────────

import { explainPack, describeShape, comparePacks, COMPARE_LAMP } from '../src/renderer/game/systems/batteryPack.js';

test('explainPack shows the arithmetic: series adds volts, Ah stays; parallel adds Ah, volts stay', () => {
  const s = analyzePack({ units: cells(4), links: chain(['c1', 'c2', 'c3', 'c4']) });
  const sl = explainPack(s, cells(4));
  assert.equal(sl[0], 'Pack: 4 in series, 1 parallel branch (4S1P)');
  assert.match(sl[1], /3\.7 \+ 3\.7 \+ 3\.7 \+ 3\.7 = 14\.8 V/);
  assert.match(sl[2], /each cell stays 2\.5 Ah/);
  const p = analyzePack({ units: cells(4), links: side(['c1', 'c2', 'c3', 'c4']) });
  const pl = explainPack(p, cells(4));
  assert.match(pl[1], /each cell stays 3\.7 V/);
  assert.match(pl[2], /2\.5 \+ 2\.5 \+ 2\.5 \+ 2\.5 = 10 Ah/);
  assert.equal(describeShape({ s: 4, p: 2 }), '4 in series, 2 parallel branches');
});

test('explainPack says nothing for a broken, mixed or empty pack (the note explains those)', () => {
  assert.deepEqual(explainPack(analyzePack({ units: [], links: [] }), []), []);
  const bad = analyzePack({ units: cells(2), links: [[LEAD_NEG, LEAD_POS]] });
  assert.deepEqual(explainPack(bad, cells(2)), []);
  const mixed = [makeCell('c1', 'nmc'), makeCell('c2', 'lfp')];
  assert.deepEqual(explainPack(analyzePack({ units: mixed, links: chain(['c1', 'c2']) }), mixed), []);
});

test('comparePacks: same four cells, same lamp - series is brighter, parallel lasts longer', () => {
  const c = comparePacks('nmc', 4);
  assert.equal(c.series.analysis.voltage, 14.8);
  assert.equal(c.series.analysis.ah, 2.5);
  assert.equal(c.parallel.analysis.voltage, 3.7);
  assert.equal(c.parallel.analysis.ah, 10);
  assert.ok(c.series.lamp.brightness > c.parallel.lamp.brightness * 2, 'series brighter');
  assert.ok(c.parallel.lamp.runtimeH > c.series.lamp.runtimeH * 5, 'parallel lasts longer');
  assert.equal(c.series.effect, 'brighter');
  assert.equal(c.parallel.effect, 'lasts longer');
  assert.equal(COMPARE_LAMP.ratedV, 14.8);
  assert.equal(c.series.lamp.level, 'bright');
  assert.equal(c.parallel.lamp.level, 'dim');
});

import { isFighting } from '../src/renderer/game/systems/batteryPack.js';
import { explainParts } from '../src/renderer/game/systems/batteryPack.js';
test('explainParts gives the meter sums, and nothing for a pack that is not clean', () => {
  const u = cells(4);
  const s = explainParts(analyzePack({ units: u, links: chain(['c1', 'c2', 'c3', 'c4']) }), u);
  assert.equal(s.vSum, '3.7 + 3.7 + 3.7 + 3.7');
  assert.equal(s.vTotal, '14.8 V');
  assert.equal(s.ahSum, '2.5 stays');
  assert.equal(s.ahLine, 'stays 2.5 Ah (Ah only add in parallel)');
  assert.equal(s.vLine, '3.7 + 3.7 + 3.7 + 3.7 = 14.8 V');
  const p = explainParts(analyzePack({ units: u, links: side(['c1', 'c2', 'c3', 'c4']) }), u);
  assert.equal(p.ahSum, '2.5 + 2.5 + 2.5 + 2.5');
  assert.equal(p.ahTotal, '10 Ah');
  assert.equal(p.ahLine, '2.5 + 2.5 + 2.5 + 2.5 = 10 Ah');
  assert.equal(p.vLine, 'stays 3.7 V (volts only add in series)');
  assert.equal(explainParts(analyzePack({ units: u, links: [] }), u), null);
});

test('explainPack counts modules, not the cells inside them (3 modules in series = 44.4 V, not 12 terms)', () => {
  const spec = { v: 14.8, ah: 5, ohm: 0.12, maxA: 10, s: 4, p: 2 };
  const mods = ['m1', 'm2', 'm3'].map((id) => makeModule(id, spec));
  const a = analyzePack({ units: mods, links: chain(['m1', 'm2', 'm3']) });
  assert.equal(a.voltage, 44.4);
  const l = explainPack(a, mods);
  assert.equal(l[0], 'Pack: 12 in series, 2 parallel branches (12S2P)');
  assert.equal(l[1], 'Volts add in series: 14.8 + 14.8 + 14.8 = 44.4 V');
  assert.match(l[2], /each module stays 5 Ah/);
  const parts = explainParts(a, mods);
  assert.equal(parts.vShort, '14.8+14.8+14.8');
  assert.equal(parts.ahShort, 'stays 5 Ah');
});

// ── Mismatched parallel is a de-energized fault, not a rewarded pack ─────────

test('parallel cells at different voltages: no output, lamp dark and blocked, target not met', () => {
  const units = [makeCell('c1', 'nmc'), makeCell('d1', 'lfp')];
  const links = [[P('c1'), P('d1')], [N('c1'), N('d1')], [LEAD_NEG, N('c1')], [LEAD_POS, P('c1')]];
  const a = analyzePack({ units, links });
  assert.ok(a.issues.some((i) => i.code === 'parallel_mismatch'));
  assert.ok(a.fightingA > 0);
  assert.equal(isFighting(a), true);
  assert.equal(a.output, null);
  const t = loadTest(a, { ratedV: 3.7, ratedW: 1, label: 'x' });
  assert.deepEqual([t.lit, t.level, t.brightness, t.blocked], [false, 'off', 0, true]);
  assert.equal(meetsTarget(a, { v: 3.45, ah: 4, vTol: 1, ahTol: 1 }), false);
});

test('matched parallel cells still energize normally (the fault is only for mismatches)', () => {
  const units = cells(2);
  const a = analyzePack({ units, links: side(['c1', 'c2']) });
  assert.equal(a.fightingA, 0);
  assert.equal(isFighting(a), false);
  assert.deepEqual(a.output, { voltage: 3.7, ah: 5, wh: 19, maxA: 10 });
  assert.equal(loadTest(a, { ratedV: 3.7, ratedW: 1, label: 'x' }).lit, true);
});

test('a reversed cell in parallel is also a fault with no output', () => {
  const units = cells(2);
  const a = analyzePack({ units, links: [[P('c1'), N('c2')], [N('c1'), P('c2')], [LEAD_NEG, N('c1')], [LEAD_POS, P('c1')]] });
  assert.equal(isFighting(a), true);
  assert.equal(a.output, null);
});
