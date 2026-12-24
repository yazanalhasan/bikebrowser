/**
 * The Dry Wash load test measures something, and can fail.
 *
 * Review MUST 18: the test was an animation. A bike rolled across at
 * a constant height, the build completed, and nothing about the
 * bridge affected the outcome — a cutscene wearing a test's clothes.
 *
 * What makes this a test is that a different bridge gets a different
 * answer, so that is what these check: the three materials the lab
 * teaches, through the same function the scene calls.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FAIL_SAG_RATIO, MAX_LIFTABLE_KG, describeLoadTest, runLoadTest, sagPixels,
} from '../src/renderer/game/systems/construction/loadTest.js';

test('mesquite holds 100 kg, and visibly bends doing it', () => {
  const r = runLoadTest({ materialId: 'mesquite_wood' });
  assert.equal(r.held, true, describeLoadTest(r));
  assert.equal(r.reason, 'holds');
  // It has to bend enough to be worth watching, and not so much that
  // the deck looks broken.
  assert.ok(r.deflectionMm > 1, `sags only ${r.deflectionMm.toFixed(2)}mm`);
  assert.ok(r.sagRatio < FAIL_SAG_RATIO);
  assert.ok(r.plankKg < MAX_LIFTABLE_KG,
    `a mesquite plank is ${r.plankKg.toFixed(1)}kg — a child has to carry it`);
  assert.match(describeLoadTest(r), /rides across/);
});

test('steel and copper fail, and fail for the reason the lab taught', () => {
  // The lab's takeaway is "steel: strongest, but heavy; copper:
  // stretches, but weak and heavy; mesquite: strong enough and light
  // for the bridge". Working the numbers agreed: at a plausible plank
  // size 100 kg breaks none of them — what stops steel and copper is
  // that one plank weighs 124 kg and 142 kg.
  for (const id of ['structural_steel', 'copper']) {
    const r = runLoadTest({ materialId: id });
    assert.equal(r.held, false, `${id} should not be buildable`);
    assert.equal(r.reason, 'too heavy to build with');
    assert.ok(r.plankKg > MAX_LIFTABLE_KG * 4,
      `${id} plank is ${r.plankKg.toFixed(0)}kg`);
    assert.match(describeLoadTest(r), /kg — nobody could carry one/);
  }
});

test('a stiffer deck sags less, and the drawn sag keeps that order', () => {
  const wood = runLoadTest({ materialId: 'mesquite_wood' });
  const steel = runLoadTest({ materialId: 'structural_steel' });
  assert.ok(steel.deflectionMm < wood.deflectionMm,
    'steel is stiffer than mesquite and must sag less');
  // The drawn sag is exaggerated so a child can see it, but a failure
  // always drops the full amount, so it reads as a failure.
  assert.ok(sagPixels(wood) > 0);
  assert.ok(sagPixels(wood) <= 14);
  assert.equal(sagPixels(steel), 14, 'a failed deck drops the full amount');
});

test('a thin enough plank fails on sag, not on weight', () => {
  // The sag branch has to be reachable too, or it is decoration.
  const r = runLoadTest({
    materialId: 'mesquite_wood', spanMm: 2600, thicknessMm: 20,
  });
  assert.equal(r.held, false);
  assert.equal(r.reason, 'sags too far');
  assert.match(describeLoadTest(r), /too far to ride across/);
});

test('an unknown material is an error, not a silent pass', () => {
  // The scene reads the material off the blueprint. If a future
  // blueprint names something this table has never heard of, that has
  // to stop the test rather than quietly return "holds".
  assert.throws(() => runLoadTest({ materialId: 'unobtanium' }),
    /no stiffness or density recorded/);
});

test('the blueprint says what the bridge is made of', async () => {
  const { BRIDGE_MESQUITE_BLUEPRINT } = await import(
    '../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.equal(BRIDGE_MESQUITE_BLUEPRINT.material, 'mesquite_wood',
    'the load test reads this; without it the test cannot measure anything');
  // And it is a material the test knows about.
  const r = runLoadTest({ materialId: BRIDGE_MESQUITE_BLUEPRINT.material });
  assert.equal(r.held, true);
});
