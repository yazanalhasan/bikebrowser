/**
 * Card #766: the tire diagram matches a real wheel, and the exercise does not
 * patch a tube that is still inside its tire.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { inRing } from '../src/renderer/game/utils/ringHit.js';
import explainer from '../src/renderer/game/data/explainers/flatTireExplainer.js';

const file = JSON.parse(readFileSync(
  new URL('../public/layouts/flat-tire-explainer.layout.json', import.meta.url), 'utf8',
));
const BOTH = [['landscape', file.objects], ['portrait', file.portrait.objects]];

for (const [name, o] of BOTH) {
  const fromCentre = (p) => Math.hypot(p.x - o.wheel.x, p.y - o.wheel.y);
  const tubeIn = o.tube.r - o.tube.lineWidth / 2;
  const tubeOut = o.tube.r + o.tube.lineWidth / 2;
  const tireIn = o.wheel.outerR - 16; // the tire is stroked 32 wide

  test(`${name}: the tube is drawn between the rim and the outer tire`, () => {
    assert.ok(tubeIn >= o.rim.r + o.rim.lineWidth / 2, `tube starts at ${tubeIn}, inside the rim`);
    assert.ok(tubeOut <= tireIn, `tube ends at ${tubeOut}, past the tire's inner edge ${tireIn}`);
  });

  test(`${name}: tube and tire are hit-tested as separate rings`, () => {
    const { zone_tube: tube, zone_tire: tire } = o;
    assert.ok(tube.rInner >= o.rim.r && tube.rOuter <= tireIn);
    assert.ok(tire.rInner >= tube.rOuter && tire.rOuter >= o.wheel.outerR + 11);
    assert.ok(!inRing(0, 0, tube.rInner, tube.rOuter), 'the hub is not the tube');
    assert.ok(inRing(o.tube.r, 0, tube.rInner, tube.rOuter));
    assert.ok(!inRing(o.wheel.outerR, 0, tube.rInner, tube.rOuter));
    assert.ok(inRing(o.wheel.outerR, 0, tire.rInner, tire.rOuter));
    assert.ok(inRing(o.tap_tube.x - tube.x, o.tap_tube.y - tube.y, tube.rInner, tube.rOuter));
  });

  test(`${name}: the puncture passes through tire and tube`, () => {
    const r = fromCentre(o.hole);
    assert.ok(r - o.hole.r < tubeOut, `puncture at ${r.toFixed(0)} misses the tube`);
    assert.ok(r + o.hole.r > tireIn, `puncture at ${r.toFixed(0)} misses the tire`);
    assert.ok(o.nail.rInner > tubeIn && o.nail.rInner < tubeOut, 'the nail tip is in the tube');
    assert.ok(o.nail.rOuter > o.wheel.outerR, 'the nail head is outside the tire');
    assert.deepEqual([o.zone_hole.x, o.zone_hole.y], [o.hole.x, o.hole.y]);
  });
}

test('the exercise marks the puncture; patching waits for the tire to come off', () => {
  const step = explainer.steps.find((s) => s.action === 'drag_patch');
  assert.match(step.instruction, /mark/i);
  assert.doesNotMatch(`${step.instruction} ${step.success}`, /seals|nice repair/i);
  assert.match(step.success, /comes off the rim/);
});

test('the puncture callout leaves the nail head in view', () => {
  const o = file.objects;
  const angle = Math.atan2(o.hole.y - o.wheel.y, o.hole.x - o.wheel.x);
  const headRight = o.wheel.x + Math.cos(angle) * o.nail.rOuter + o.nail.headWidth / 2;
  // The callout box is drawn 18 wider than its text width.
  assert.ok(o.label_hole.x - (o.label_hole.w + 18) / 2 > headRight);
});

test('the finished repair pulls the nail, refits the tire and inflates it', () => {
  for (const path of ['quests.js', 'npcDialogueTemplates.js']) {
    const src = readFileSync(new URL(`../src/renderer/game/data/${path}`, import.meta.url), 'utf8');
    const done = src.match(/The tire is fixed! Mrs\. Ramirez is (so happy|impressed)\./g).length;
    const refit = src.match(/pulled out the nail[^'"]*back on the rim and pumped it up/g)?.length;
    assert.equal(refit, done, `${path}: every ending says how the wheel went back together`);
  }
});
