/**
 * The badge that leads to a thing stays on the screen and out from
 * under the HUD.
 *
 * Review of 838f1fe and 51c6d36, item 2: the steel bracket's marker
 * was drawn where the bracket is, which on arrival in the garage is
 * 50 px off the left of a phone and 100 px above a desktop window.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { pointerSpot, POINTER_INSETS } from '../src/renderer/game/systems/targetPointer.js';

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1280, height: 720 };

test('a target in the open is pointed at where it is', () => {
  const spot = pointerSpot({ x: 200, y: 400 }, PHONE);
  assert.deepEqual(spot, { x: 200, y: 400, clamped: false });
});

test('a target off the screen brings the badge to the near edge, on its side', () => {
  // The review's own numbers: x = -51 on the phone, y = -115 on desktop.
  const left = pointerSpot({ x: -51, y: 400 }, PHONE);
  assert.equal(left.clamped, true);
  assert.equal(left.x, POINTER_INSETS.left);
  assert.equal(left.y, 400, 'it keeps the height of the thing it points at');

  const up = pointerSpot({ x: 640, y: -115 }, DESK);
  assert.equal(up.clamped, true);
  assert.equal(up.y, POINTER_INSETS.top);
  assert.equal(up.x, 640);

  for (const [target, screen] of [
    [{ x: -500, y: -500 }, PHONE], [{ x: 9000, y: 9000 }, PHONE],
    [{ x: -500, y: 9000 }, DESK], [{ x: 9000, y: -500 }, DESK],
  ]) {
    const s = pointerSpot(target, screen);
    assert.ok(s.x >= 0 && s.x <= screen.width && s.y >= 0 && s.y <= screen.height,
      `${JSON.stringify(target)} put the badge at ${s.x},${s.y}`);
  }
});

test('a short landscape screen still has somewhere to put it', () => {
  // Top 132 + bottom 216 is more than a 390-px-tall screen has. Each
  // inset is capped at a third, so the free band never closes.
  const screen = { width: 844, height: 390 };
  const top = pointerSpot({ x: 400, y: -200 }, screen);
  const bottom = pointerSpot({ x: 400, y: 2000 }, screen);
  assert.ok(top.y < bottom.y, `the free band is empty: ${top.y}..${bottom.y}`);
  assert.ok(top.y <= 130 && bottom.y >= 260);
});

test('the badge steps out from under a HUD card', () => {
  // The quest card over the garage's top-left corner, which is exactly
  // where the workbench is. The first version of the pointer put the
  // badge inside this rectangle and the first version of the e2e did
  // not notice, because a card is not a button.
  const card = { x: 8, y: 90, w: 352, h: 196 };
  const box = { left: 40, right: 40, up: 28, down: 20 };
  const hit = (s) => s.x - box.left < card.x + card.w && s.x + box.right > card.x
    && s.y - box.up < card.y + card.h && s.y + box.down > card.y;

  const naive = pointerSpot({ x: 136, y: 176 }, DESK);
  assert.equal(hit(naive), true, 'the fixture is honest: unblocked, it lands under the card');

  const spot = pointerSpot({ x: 136, y: 176 }, DESK, POINTER_INSETS, [card], box);
  assert.equal(hit(spot), false, `still under the card at ${spot.x},${spot.y}`);
  assert.equal(spot.clamped, true);
  assert.ok(spot.x >= 0 && spot.x <= DESK.width && spot.y >= 0 && spot.y <= DESK.height);
  // And it did not wander: it is beside the card, not across the room.
  assert.ok(Math.hypot(spot.x - 136, spot.y - 176) < 330,
    `the badge moved ${Math.hypot(spot.x - 136, spot.y - 176).toFixed(0)} px to clear the card`);
});

test('with two things in the way it clears both', () => {
  const blocked = [{ x: 8, y: 90, w: 206, h: 114 }, { x: 8, y: 211, w: 111, h: 30 }];
  const box = { left: 42, right: 42, up: 28, down: 20 };
  const spot = pointerSpot({ x: -51, y: 150 }, PHONE, POINTER_INSETS, blocked, box);
  for (const r of blocked) {
    const under = spot.x - box.left < r.x + r.w && spot.x + box.right > r.x
      && spot.y - box.up < r.y + r.h && spot.y + box.down > r.y;
    assert.equal(under, false, `under ${JSON.stringify(r)} at ${spot.x},${spot.y}`);
  }
});

test('the steel marker is a pointer made of art, not shapes', () => {
  const src = readFileSync(
    new URL('../src/renderer/game/scenes/ZuzuGarageScene.js', import.meta.url), 'utf8');
  const a = src.indexOf('_markSteelSample(x, y) {');
  const body = src.slice(a, src.indexOf('  onUpdate(delta) {', a));
  assert.match(body, /createTargetPointer\(this, \{/);
  assert.match(body, /art: ART\.ui_exclaim/);
  assert.doesNotMatch(body, /add\.(circle|triangle|ellipse|rectangle|graphics)\(/,
    'a shape is standing in for the marker again');
  // It follows the save rather than waiting to be told.
  assert.match(body, /changedata-gameState/);
});

test('the hint sends the child somewhere that exists', () => {
  const quests = readFileSync(
    new URL('../src/renderer/game/data/quests.js', import.meta.url), 'utf8');
  const a = quests.indexOf("id: 'collect_steel'");
  const step = quests.slice(a, quests.indexOf("id: 'weigh_instruction'", a));
  const hint = step.slice(step.indexOf('hint:'));
  assert.match(hint, /west end of Home Street/);
  assert.doesNotMatch(hint, /world map/i, 'the world map has no garage node');
  const map = readFileSync(
    new URL('../src/renderer/game/data/worldMapData.js', import.meta.url), 'utf8');
  assert.doesNotMatch(map, /entryScene: 'ZuzuGarageScene'/,
    'if the world map gains a garage node, the hint can say so - until then it must not');
});
