/**
 * E-bike bench rules (Act 2 Build 2). Pins the physics-driven choices and,
 * above all, the completion gate: no proof without a passing bench test,
 * a passing proving ride on the same design, and a correct log.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_DESIGN, DEFAULT_PLAN, ROUTE, LIMITS, EBIKE_MILESTONE_ID,
  specSheet, runBenchTest, simulateTrial, designKey,
  getEbikeState, setDesignChoice, setAssistChoice, recordBench, recordTrial,
  completeProvingRun, savedTrialMatches, MOTORS, PACK_VOLTAGES, CHEMISTRIES, CAPACITIES,
  CONTROLLERS, WIRINGS, capacityLabel, provingRunShortfall, showsProvenBuild, PROVING_MIN_WH,
} from '../src/renderer/game/systems/ebikeBench.js';
import { defaultMilestoneState } from '../src/renderer/game/systems/milestoneEngine.js';

const GOOD = Object.freeze({
  motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12',
});
const TOUR = ['tour', 'tour', 'tour', 'tour'];
const BOOST_CLIMBS = ['tour', 'boost', 'tour', 'boost'];

function freshState() {
  return { milestones: defaultMilestoneState(), builds: { bike: null, battery: null, ebike: null }, skills: { electrical: 0 } };
}
function stateWith(design, plan) {
  let s = freshState();
  for (const [k, v] of Object.entries(design)) s = setDesignChoice(s, k, v);
  plan.forEach((p, i) => { s = setAssistChoice(s, i, p); });
  return s;
}

test('datasheet follows the pack arithmetic: series x cell volts, Wh = V x Ah', () => {
  const s = specSheet(GOOD);
  assert.equal(s.series, 13);
  assert.ok(Math.abs(s.nominalV - 13 * 3.7) < 0.1);
  assert.ok(Math.abs(s.wh - s.nominalV * s.ah) <= 1);
  assert.equal(s.cells, s.series * s.parallel);
  assert.deepEqual(s.errors, []);
});

test('bench test blocks wrong-voltage and overweight builds, with a reason', () => {
  const overV = runBenchTest({ ...GOOD, controller: 'c36' });
  assert.equal(overV.passed, false);
  assert.ok(overV.faults.some((f) => f.code === 'controller_overvoltage'));

  const motorV = runBenchTest({ ...GOOD, motor: 'm250' });
  assert.ok(motorV.faults.some((f) => f.code === 'motor_overvoltage'));

  const heavy = runBenchTest({ ...GOOD, motor: 'm750', chemistry: 'lfp', capacity: 'ah12' });
  assert.ok(heavy.faults.some((f) => f.code === 'frame_overload'));
  assert.ok(specSheet({ ...GOOD, motor: 'm750', chemistry: 'lfp', capacity: 'ah12' }).addedKg > LIMITS.addedMassKg);
});

test('bench test reports meter readings, not verdicts', () => {
  const r = runBenchTest(GOOD);
  assert.equal(r.passed, true);
  const ids = r.readings.map((x) => x.id);
  for (const id of ['open_v', 'sag_v', 'wire_drop', 'ctrl_c', 'charge_h', 'mass']) assert.ok(ids.includes(id), id);
  assert.ok(r.readings.every((x) => typeof x.value === 'number' && x.unit));
});

test('the ride is deterministic and the trade-offs are real', () => {
  const a = simulateTrial(GOOD, TOUR);
  const b = simulateTrial(GOOD, TOUR);
  assert.deepEqual(a, b);
  assert.equal(a.passed, true);
  assert.ok(a.reserve >= LIMITS.reserve);
  assert.ok(a.peaks.controllerC <= LIMITS.controllerC);

  // Boosting both climbs in the afternoon sun pushes the controller to its limit.
  const hot = simulateTrial(GOOD, BOOST_CLIMBS);
  assert.equal(hot.passed, false);
  assert.ok(hot.faults.some((f) => f.code === 'thermal_cutback'));
  assert.ok(hot.peaks.controllerC > a.peaks.controllerC);

  // The starting build runs out of charge before the end of the route.
  const start = simulateTrial(DEFAULT_DESIGN, DEFAULT_PLAN);
  assert.equal(start.passed, false);
  assert.ok(start.faults.some((f) => f.code === 'flat_battery'));
  assert.equal(start.finished, false);
});

test('thin wiring runs hot under load', () => {
  const thin = simulateTrial({ ...GOOD, motor: 'm750', wiring: 'awg16' }, BOOST_CLIMBS);
  const thick = simulateTrial({ ...GOOD, motor: 'm750', wiring: 'awg10' }, BOOST_CLIMBS);
  assert.ok(thin.peaks.wireC > thick.peaks.wireC + 20);
});

test('cell chemistry is a trade: NMC holds more energy per kg, LFP tolerates heat', () => {
  const nmc = specSheet({ ...GOOD, chemistry: 'nmc' });
  const lfp = specSheet({ ...GOOD, chemistry: 'lfp' });
  assert.ok(nmc.wh / nmc.packKg > lfp.wh / lfp.packKg);
});

test('route covers four segments and the heat of the day rises', () => {
  assert.equal(ROUTE.length, 4);
  for (let i = 1; i < ROUTE.length; i += 1) assert.ok(ROUTE[i].ambientC >= ROUTE[i - 1].ambientC);
});

test('save compatibility: a save with no ebike key reads as defaults and is never throwing', () => {
  const s = getEbikeState({});
  assert.deepEqual(s.design, DEFAULT_DESIGN);
  assert.equal(s.proven, false);
  assert.equal(getEbikeState(null).proven, false);
  assert.equal(getEbikeState({ ebike: 'junk' }).proven, false);
  assert.deepEqual(getEbikeState({ ebike: { design: { motor: 'nope' } } }).design, DEFAULT_DESIGN);
});

test('changing the design discards the bench and ride records of the old one', () => {
  let s = stateWith(GOOD, TOUR);
  s = recordBench(s).state;
  assert.ok(getEbikeState(s).bench);
  s = setDesignChoice(s, 'wiring', 'awg10');
  assert.equal(getEbikeState(s).bench, null);
});

// ── The completion gate ──────────────────────────────────────────────────────

test('GATE: no proof without a bench test', () => {
  const s = stateWith(GOOD, TOUR);
  const r = completeProvingRun(s, 3);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'bench_first');
  assert.equal(r.state.builds.ebike, null);
  assert.equal(recordTrial(s).ok, false);
});

test('GATE: a ride that did not pass cannot complete the build', () => {
  let s = stateWith(GOOD, BOOST_CLIMBS);
  s = recordBench(s).state;
  const t = recordTrial(s);
  assert.equal(t.ok, true);
  assert.equal(t.trial.passed, false);
  const r = completeProvingRun(t.state, t.trial.limitingSegment);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'trial_not_passed');
  assert.equal(r.state.builds.ebike, null);
});

test('GATE: the log must name the segment the telemetry shows', () => {
  let s = stateWith(GOOD, TOUR);
  s = recordTrial(recordBench(s).state).state;
  const t = simulateTrial(GOOD, TOUR);
  const wrong = (t.limitingSegment + 1) % ROUTE.length;
  const r = completeProvingRun(s, wrong);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'wrong_segment');
  assert.equal(completeProvingRun(s, null).ok, false);
});

test('GATE: bench passed on a different design does not count', () => {
  let s = stateWith(GOOD, TOUR);
  s = recordBench(s).state;
  // Tamper: keep the old bench record but swap the design underneath it.
  const tampered = { ...s, ebike: { ...s.ebike, design: { ...GOOD, wiring: 'awg10' } } };
  assert.equal(completeProvingRun(tampered, 3).reason, 'bench_first');
});

test('B1: changing one segment assist clears the saved ride', () => {
  let s = recordTrial(recordBench(stateWith(GOOD, TOUR)).state).state;
  assert.ok(getEbikeState(s).trial);
  s = setAssistChoice(s, 0, 'eco');
  assert.equal(getEbikeState(s).trial, null);
  // Setting the same value again is not a change and keeps the ride.
  let k = recordTrial(recordBench(stateWith(GOOD, TOUR)).state).state;
  k = setAssistChoice(k, 0, 'tour');
  assert.ok(getEbikeState(k).trial);
});

test('B1: a ride on an older plan cannot be logged for the current plan', () => {
  let s = recordTrial(recordBench(stateWith(GOOD, TOUR)).state).state;
  // Hand-edit the plan under the saved ride (the auditor's exploit, no clearing helper).
  const swapped = { ...s, ebike: { ...s.ebike, plan: ['eco', 'tour', 'tour', 'tour'] } };
  assert.equal(savedTrialMatches(getEbikeState(swapped)), false);
  const t = simulateTrial(GOOD, ['eco', 'tour', 'tour', 'tour']);
  const r = completeProvingRun(swapped, t.limitingSegment);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'ride_first');
  assert.equal(r.state.builds.ebike, null);
});

test('B1: the bench verdict is re-run, never read from the save', () => {
  // Find a design that passes the ride on TOUR but fails the bench test.
  let found = null;
  const ids = (o) => o.map((x) => x.id);
  for (const m of ids(MOTORS)) for (const v of ids(PACK_VOLTAGES))
    for (const c of ids(CHEMISTRIES)) for (const a of ids(CAPACITIES))
      for (const ct of ids(CONTROLLERS)) for (const w of ids(WIRINGS)) {
        const d = { motor: m, pack: v, chemistry: c, capacity: a, controller: ct, wiring: w };
        if (!found && !runBenchTest(d).passed && simulateTrial(d, TOUR).passed) found = d;
      }
  assert.ok(found, 'expected a design that rides well but fails the bench');
  let s = stateWith(found, TOUR);
  const t = simulateTrial(found, TOUR);
  // Forged save: bench "passed", trial recorded for this exact design and plan.
  s = { ...s, ebike: { ...s.ebike,
    bench: { designKey: designKey(found), passed: true },
    trial: { designKey: designKey(found), plan: [...TOUR], passed: true, reserve: t.reserve, peakControllerC: t.peaks.controllerC, at: 1 } } };
  const r = completeProvingRun(s, t.limitingSegment);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'bench_first');
  assert.equal(r.state.builds.ebike, null);
});

test('a valid proving run completes the build and the milestone, once, without revoking anything', () => {
  let s = stateWith(GOOD, TOUR);
  s = { ...s, milestones: { ...s.milestones, completed: ['ms_first_repair'], completedAt: { ms_first_repair: 1 } } };
  s = recordTrial(recordBench(s).state).state;
  const t = simulateTrial(GOOD, TOUR);
  const r = completeProvingRun(s, t.limitingSegment, 1234);
  assert.equal(r.ok, true);
  assert.equal(r.state.ebike.proven, true);
  assert.ok(r.state.builds.ebike);
  assert.equal(r.state.builds.ebike.designKey, designKey(GOOD));
  assert.ok(r.state.milestones.completed.includes(EBIKE_MILESTONE_ID));
  assert.ok(r.state.milestones.completed.includes('ms_first_repair'));
  assert.equal(r.state.skills.electrical, 1);
  assert.deepEqual(r.newlyCompleted.map((m) => m.id), [EBIKE_MILESTONE_ID]);

  // Idempotent: a second log changes nothing and awards nothing.
  const again = completeProvingRun(r.state, t.limitingSegment, 9999);
  assert.equal(again.ok, true);
  assert.equal(again.newlyCompleted.length, 0);
  assert.equal(again.state.skills.electrical, 1);
});

test('Act 1 neighbourhood milestone is not delayed by the e-bike', async () => {
  const { default: MILESTONES } = await import('../src/renderer/game/data/milestones.js');
  const hero = MILESTONES.find((m) => m.id === 'ms_neighborhood_hero');
  assert.ok(hero.dependencies.every((d) => !/ebike/.test(d)));
  assert.ok(hero.conditions.every((c) => !/ebike/.test(String(c.target))));
  const mine = MILESTONES.find((m) => m.id === EBIKE_MILESTONE_ID);
  assert.deepEqual(mine.dependencies, []);
});

test('capacity buttons name the capacity the pack really has, for both chemistries', () => {
  for (const chem of CHEMISTRIES) {
    for (const cap of CAPACITIES) {
      const spec = specSheet({ ...GOOD, chemistry: chem.id, capacity: cap.id });
      assert.equal(capacityLabel(cap.id, chem.id), `${spec.ah} Ah`, `${chem.id} ${cap.id}`);
    }
  }
  assert.equal(capacityLabel('ah6', 'nmc'), '7.5 Ah');
  assert.equal(capacityLabel('ah6', 'lfp'), '6 Ah');
});

test('a built 12S2P pack keeps its 10 A limit on the bench and on the road', () => {
  let s = { ...freshState(), batteryPack: { bike: { series: 12, parallel: 2, chemistry: 'nmc' } } };
  for (const [k, v] of Object.entries({ motor: 'm500', pack: 'built', controller: 'c48', wiring: 'awg12' })) s = setDesignChoice(s, k, v);
  const { design } = getEbikeState(s);
  assert.equal(specSheet(design).packMaxA, 10);
  const bench = runBenchTest(design);
  assert.equal(bench.readings.find((r) => r.id === 'burst_a').value, 10);
  assert.ok(bench.warnings.some((w) => w.code === 'pack_current_limit'));
  const ride = simulateTrial(design, ['boost', 'boost', 'boost', 'boost']);
  assert.ok(ride.peaks.amps <= 10, `peak ${ride.peaks.amps} A`);
});

test('no design ever draws more than its pack allows', () => {
  for (const c of CHEMISTRIES) for (const a of CAPACITIES) for (const ct of CONTROLLERS) {
    const d = { ...GOOD, motor: 'm750', chemistry: c.id, capacity: a.id, controller: ct.id };
    const max = specSheet(d).packMaxA;
    assert.ok(simulateTrial(d, ['boost', 'boost', 'boost', 'boost']).peaks.amps <= max);
    assert.ok(runBenchTest(d).readings.find((r) => r.id === 'burst_a').value <= max);
  }
});

// ── "My pack": if it cannot pass the Proving Run, the game says so (card #152) ─

const MY_PACK = Object.freeze({ series: 12, parallel: 2, chemistry: 'nmc' });

/** Every motor, controller, wiring and assist plan on a built pack; returns the passing rides. */
function passingRides(built) {
  const levels = ['off', 'eco', 'tour', 'boost'];
  const found = [];
  for (const m of MOTORS) for (const c of CONTROLLERS) for (const w of WIRINGS) {
    const design = { motor: m.id, pack: 'built', built, controller: c.id, wiring: w.id };
    if (!runBenchTest(design).passed) continue;
    for (let i = 0; i < 256; i += 1) {
      const ride = simulateTrial(design, [0, 1, 2, 3].map((k) => levels[(i >> (2 * k)) & 3]));
      if (ride.passed) found.push(ride);
    }
  }
  return found;
}

test('My pack has no passing ride, and the shortfall text says so and why', () => {
  assert.equal(passingRides(MY_PACK).length, 0, 'if this passes now, remove the shortfall text');
  const text = provingRunShortfall({ pack: 'built', built: MY_PACK });
  assert.match(text, /222 Wh less the 20% reserve is 177/);
  assert.match(text, /cannot pass the Proving Run/);
  assert.match(text, new RegExp(`a ride takes over ${PROVING_MIN_WH} Wh`));
});

test('the quoted energy floor holds: bigger 44.4 V packs never pass on less', () => {
  for (const parallel of [3, 4]) {
    const rides = passingRides({ ...MY_PACK, parallel });
    assert.ok(rides.length > 0, `12S${parallel}P can pass`);
    assert.ok(Math.min(...rides.map((r) => r.totalWh)) > PROVING_MIN_WH);
    assert.equal(provingRunShortfall({ pack: 'built', built: { ...MY_PACK, parallel } }), null);
  }
});

test('a standard pack gets no My-pack warning', () => {
  assert.equal(provingRunShortfall(GOOD), null);
  assert.equal(provingRunShortfall({ ...GOOD, capacity: 'ah6', pack: 'v36' }), null);
});

test('My pack with no workshop record cannot complete the Proving Run', () => {
  const built = { series: 12, parallel: 3, chemistry: 'nmc' };
  let s = { ...freshState(), batteryPack: { bike: built } };
  for (const [k, v] of Object.entries({ motor: 'm500', pack: 'built', controller: 'c48', wiring: 'awg12' })) s = setDesignChoice(s, k, v);
  const ride = passingRides(built).find((r) => r.designKey === designKey(getEbikeState(s).design));
  assert.ok(ride, 'this build has a passing ride');
  ride.plan.forEach((p, i) => { s = setAssistChoice(s, i, p); });
  s = recordTrial(recordBench(s).state).state;
  assert.equal(completeProvingRun(s, ride.limitingSegment).ok, true);

  // The same save, hand-edited: the design claims a pack the workshop never held.
  const forged = { ...s, batteryPack: undefined };
  const r = completeProvingRun(forged, ride.limitingSegment);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'pack_not_built');
  assert.equal(r.state, forged);
});

test('after the run is logged, a changed design is not shown as the finished e-bike', () => {
  let s = stateWith(GOOD, TOUR);
  s = recordTrial(recordBench(s).state).state;
  const ride = simulateTrial(GOOD, TOUR);
  assert.equal(showsProvenBuild(s), false);
  s = completeProvingRun(s, ride.limitingSegment).state;
  assert.equal(showsProvenBuild(s), true);
  const changed = setDesignChoice(s, 'controller', 'c36');
  assert.equal(getEbikeState(changed).proven, true, 'the logged proof stays');
  assert.equal(showsProvenBuild(changed), false);
  assert.equal(showsProvenBuild(setDesignChoice(changed, 'controller', 'c48')), true);
});
