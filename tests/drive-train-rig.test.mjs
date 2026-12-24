// Overnight plan, step 3: the bike on the rear-wheel lift stand. The
// model (pedal -> chain -> rear wheel) and the rule that nothing is
// drawn until the owner's art exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  DRIVETRAIN, SHOWCASE_SLOTS, STAND, chainFrame, createDriveTrain, frameFor, gearRatio,
  mountShowcase, poseDriveTrain, showcaseArtReady, showcaseEnabled, standPose, stepDriveTrain,
} from '../src/renderer/game/systems/driveTrainRig.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const TAU = Math.PI * 2;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

/** Turn the pedals `turns` times over `frames` frames of 16 ms. */
function pedal(state, turns, frames = 60) {
  let s = state;
  for (let i = 0; i < frames; i += 1) s = stepDriveTrain(s, (turns * TAU) / frames, 16);
  return s;
}

test('pedal, chain and rear wheel stay in step: one pedal turn is 32 links and two wheel turns', () => {
  const s = pedal(createDriveTrain(), 1);
  near(s.crank, TAU);
  near(s.chainLinks, DRIVETRAIN.chainringTeeth);
  near(s.wheel, TAU * gearRatio());
  assert.equal(gearRatio(), 2);
  assert.equal(s.driving, true);
  // And at every frame on the way, not only at the end.
  let t = createDriveTrain();
  for (let i = 0; i < 90; i += 1) {
    t = stepDriveTrain(t, 0.05, 16);
    near(t.wheel, t.crank * gearRatio());
    near(t.chainLinks, (t.crank / TAU) * DRIVETRAIN.chainringTeeth);
  }
});

test('stop pedalling and the raised wheel coasts on, slows, and stops', () => {
  let s = pedal(createDriveTrain(), 1);
  const speed = s.wheelSpeed;
  const at = s.wheel;
  s = stepDriveTrain(s, 0, 16);
  assert.equal(s.driving, false);
  assert.ok(s.wheelSpeed > 0 && s.wheelSpeed < speed);
  assert.ok(s.wheel > at);
  for (let i = 0; i < 4000; i += 1) s = stepDriveTrain(s, 0, 16);
  assert.equal(s.wheelSpeed, 0);
  const rest = s.wheel;
  s = stepDriveTrain(s, 0, 16);
  assert.equal(s.wheel, rest);
});

test('pedal backwards: the chain runs back and the wheel does not follow', () => {
  let s = createDriveTrain();
  for (let i = 0; i < 30; i += 1) s = stepDriveTrain(s, -0.1, 16);
  assert.ok(s.chainLinks < 0);
  assert.equal(s.wheel, 0);
  assert.equal(s.wheelSpeed, 0);
});

test('with the chain off, the pedals turn nothing', () => {
  const s = pedal(createDriveTrain({ seated: false }), 2);
  near(s.crank, 2 * TAU);
  assert.equal(s.chainLinks, 0);
  assert.equal(s.wheel, 0);
  assert.equal(s.driving, false);
});

test('slow pedalling does not brake a wheel that is already spinning faster', () => {
  let s = pedal(createDriveTrain(), 2, 30);
  const fast = s.wheelSpeed;
  s = stepDriveTrain(s, 0.001, 16);
  assert.equal(s.driving, false);
  assert.ok(s.wheelSpeed > (0.001 * gearRatio()) / 16);
  assert.ok(s.wheelSpeed <= fast);
});

test('the rear tyre is clear of the floor and the front tyre is on it', () => {
  const pose = standPose();
  assert.ok(pose.rearGapPx >= 4, 'the gap has to be seen');
  assert.equal(pose.frontGapPx, 0);
  assert.ok(pose.pitchRad > 0 && pose.pitchRad < 0.15, 'a small lean forward, not a wheelie');
  near(Math.sin(pose.pitchRad) * STAND.wheelbasePx, STAND.rearGapPx - STAND.frontGapPx);
});

test('frames: a 12-spoke wheel strip repeats every 30 degrees; the crank strip covers a whole turn', () => {
  const w = SHOWCASE_SLOTS.wheel;
  assert.equal(frameFor(0, w.frames, w.symmetry), 0);
  assert.equal(frameFor(TAU / 12 + 1e-9, w.frames, w.symmetry), 0);
  assert.equal(frameFor(TAU / 24, w.frames, w.symmetry), 4);
  assert.equal(frameFor(-1e-9, w.frames, w.symmetry), w.frames - 1);
  assert.equal(frameFor(TAU / 2, 8, 1), 4);
  assert.equal(frameFor(123.4, 1), 0);
  assert.equal(chainFrame(0.5, 4), 2);
  assert.equal(chainFrame(-0.25, 4), 3);
  const seen = [];
  const parts = {
    wheel: { setFrame: (f) => seen.push(['wheel', f]) },
    crank: { setFrame: (f) => seen.push(['crank', f]) },
    chain: { setFrame: (f) => seen.push(['chain', f]) },
  };
  poseDriveTrain(parts, { wheel: TAU / 24, crank: TAU / 2, chainLinks: 0.5 });
  assert.deepEqual(seen, [['wheel', 4], ['crank', 4], ['chain', 2]]);
});

test('nothing is drawn until the showcase is asked for and every picture exists', () => {
  const added = [];
  const scene = (have) => ({
    textures: { exists: (k) => have.includes(k) },
    add: {
      image: (...a) => { added.push(a); throw new Error('drew something'); },
      sprite: (...a) => { added.push(a); throw new Error('drew something'); },
    },
    events: { on() {}, once() {}, off() {} },
  });
  const keys = Object.values(SHOWCASE_SLOTS).map((s) => s.key);
  assert.equal(showcaseEnabled(), false);
  assert.equal(mountShowcase(scene(keys), { x: 0, floorY: 0 }), null, 'off by default');
  assert.equal(mountShowcase(scene([]), { x: 0, floorY: 0, enabled: true }), null, 'no art');
  assert.equal(mountShowcase(scene(keys.slice(1)), { x: 0, floorY: 0, enabled: true }), null, 'one picture missing');
  assert.equal(showcaseArtReady(scene(keys)), true);
  assert.deepEqual(added, []);
});

test('with art and the switch, the rig mounts on the shared floor line and pedals', () => {
  const made = [];
  const obj = (kind, x, y, key) => {
    const o = { kind, x, y, key, frame: 0, destroyed: false };
    o.setOrigin = () => o; o.setDepth = () => o;
    o.setFrame = (f) => { o.frame = f; return o; };
    o.destroy = () => { o.destroyed = true; };
    made.push(o);
    return o;
  };
  const handlers = {};
  const scene = {
    textures: { exists: () => true },
    add: { image: (x, y, k) => obj('image', x, y, k), sprite: (x, y, k) => obj('sprite', x, y, k) },
    events: { on: (k, fn) => { handlers[k] = fn; }, once() {}, off: (k) => { delete handlers[k]; } },
  };
  const rig = mountShowcase(scene, { x: 100, floorY: 200, enabled: true });
  assert.ok(rig);
  assert.equal(rig.stand.y, 200, 'the stand is on the floor');
  assert.equal(rig.bike.y, 200, 'the bike shares the floor line (6 px lift is painted in art)');
  assert.equal(rig.parts.wheel.y, 200, 'the rear wheel shares the floor line');
  assert.equal(rig.parts.chain.y, 200, 'the chain shares the floor line');
  assert.equal(rig.parts.crank.y, 200, 'the crank shares the floor line');
  rig.pedal(1, 480);
  for (let i = 0; i < 30; i += 1) handlers.update(0, 16);
  near(rig.state.crank, TAU);
  near(rig.state.wheel, 2 * TAU, 1e-6);
  rig.setSeated(false);
  const wheelAt = rig.state.wheelSpeed;
  rig.pedal(1, 480);
  for (let i = 0; i < 30; i += 1) handlers.update(0, 16);
  assert.ok(rig.state.wheelSpeed < wheelAt, 'chain off: the wheel only coasts');
  rig.destroy();
  assert.ok(made.every((o) => o.destroyed));
  assert.equal(handlers.update, undefined);
});

test('the garage keeps its rack bike unless the showcase mounts, and draws no stand-in', () => {
  const garage = read('src/renderer/game/scenes/ZuzuGarageScene.js');
  assert.match(garage, /this\._showcase = mountShowcase\(this, \{ x: o\.x, floorY: o\.y \+ 40, depth: 3 \}\);/);
  assert.match(garage, /if \(this\._showcase\) \{\s+rackBike\?\.setVisible\(false\);/);
  const rig = read('src/renderer/game/systems/driveTrainRig.js');
  for (const banned of ['add.graphics', 'add.circle', 'add.rectangle', 'add.ellipse', 'fillRect', 'fillCircle', 'setRotation', '.rotation', '.angle =']) {
    assert.equal(rig.includes(banned), false, `driveTrainRig.js must not use ${banned}`);
  }
  // The pending art is listed for the owner.
  const doc = read('docs/garage-showcase-slots.md');
  for (const slot of Object.values(SHOWCASE_SLOTS)) assert.ok(doc.includes(`\`${slot.key}\``), slot.key);
});
