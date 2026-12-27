import test from 'node:test';
import assert from 'node:assert/strict';
import { arrivalScroll } from '../src/renderer/game/systems/arrivalView.js';

const bounds = { x: 0, y: 0, w: 1536, h: 1024 };
const view = { width: 390, height: 844 };
const player = { x: 620, y: 440, w: 40, h: 60 };
const home = { x: 445, y: 78 };
const chat = { x: 300, y: 756, w: 64, h: 64 };
const under = (c, p, r) => p.x - c.x < r.x + r.w && p.x - c.x + p.w > r.x
  && p.y - c.y < r.y + r.h && p.y - c.y + p.h > r.y;

test('leaves the ordinary view alone when nothing is under a control', () => {
  const got = arrivalScroll({ bounds, view, player, home, hud: [chat], places: [[{ x: 600, y: 200, w: 48, h: 48 }]] });
  assert.deepEqual(got, { x: 445, y: 78, covered: 0 });
});

test('moves the view just far enough to free a place from the chat button', () => {
  const place = { x: 750, y: 840, w: 48, h: 48 };
  assert.ok(under(home, place, chat), 'fixture: covered before');
  const got = arrivalScroll({ bounds, view, player, home, hud: [chat], places: [[place]] });
  assert.equal(got.covered, 0);
  assert.ok(!under(got, place, chat));
  assert.ok(Math.hypot(got.x - home.x, got.y - home.y) < 90);
  assert.ok(player.x >= got.x && player.x + player.w <= got.x + view.width);
});

test('stays inside the map and reports what it cannot clear', () => {
  const hud = [{ x: 0, y: 0, w: 390, h: 844 }];
  const got = arrivalScroll({ bounds, view, player, home, hud, places: [[{ x: 620, y: 500, w: 48, h: 48 }]] });
  assert.ok(got.x >= 0 && got.x <= 1146 && got.y >= 0 && got.y <= 180);
  assert.ok(got.covered > 0);
});

test('leaves no place cut by the screen edge', () => {
  // Name and pin straddle the left edge of the ordinary view.
  const parts = [{ x: 430, y: 300, w: 48, h: 48 }, { x: 410, y: 350, w: 90, h: 18 }];
  const got = arrivalScroll({ bounds, view, player, home, hud: [], places: [parts] });
  assert.equal(got.covered, 0);
  const whole = got.x <= 410 && got.x + view.width >= 500;
  assert.ok(whole || got.x >= 500 || got.x + view.width <= 410, `cut at x=${got.x}`);
});

test('keeps all of the player out from under a control', () => {
  const title = { x: 135, y: 0, w: 168, h: 40 };
  const tall = { x: 620, y: 90, w: 40, h: 90 };
  const low = { x: 445, y: 78 };
  assert.ok(under(low, tall, title), 'fixture: covered before');
  const got = arrivalScroll({ bounds, view, player: tall, home: low, hud: [title], places: [] });
  assert.equal(got.covered, 0);
  assert.ok(!under(got, tall, title));
});
