import test from 'node:test';
import assert from 'node:assert/strict';
import {
  simulateTrial, completeProvingRun, setDesignChoice, setAssistChoice, recordBench, recordTrial,
} from '../src/renderer/game/systems/ebikeBench.js';

// The playtest build: 36 V NMC, the middle capacity, Compact, 16 AWG, Tour Tour Tour Eco.
function riddenTie() {
  let s = {};
  for (const [k, v] of Object.entries({ motor: 'm250', pack: 'v36', chemistry: 'nmc', capacity: 'ah9', controller: 'c36', wiring: 'awg16' })) s = setDesignChoice(s, k, v);
  ['tour', 'tour', 'tour', 'eco'].forEach((a, i) => { s = setAssistChoice(s, i, a); });
  s = recordBench(s).state;
  return recordTrial(s).state;
}

test('either of two segments tied for hottest can be logged (#151)', () => {
  const s = riddenTie();
  const t = simulateTrial(s.ebike.design, s.ebike.plan);
  assert.equal(t.passed, true);
  assert.equal(t.segments[2].peakControllerC, t.peaks.controllerC);
  assert.equal(t.segments[3].peakControllerC, t.peaks.controllerC);
  for (const i of [2, 3]) assert.equal(completeProvingRun(s, i).ok, true, `segment ${i + 1}`);
  for (const i of [0, 1, 4, -1, 2.5, null, '2']) assert.equal(completeProvingRun(s, i).reason, 'wrong_segment', `marked ${i}`);
});
