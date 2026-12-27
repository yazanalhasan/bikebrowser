import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrivalScroll } from '../src/renderer/game/systems/arrivalView.js';
import { getLocalScenes } from '../src/renderer/game/systems/sceneRegistry.js';
import { ATLAS_ZUZU_DRAWN, nameTagOffset } from '../src/renderer/game/systems/labelLayout.js';
import { CHARACTER_PIXEL_SCALE } from '../src/game/art/artConfig.js';

const bounds = { x: 0, y: 0, w: 1536, h: 1024 };
const view = { width: 390, height: 844 };
const player = { x: 620, y: 440, w: 40, h: 60 };
const home = { x: 445, y: 78 };
const chat = { x: 300, y: 756, w: 64, h: 64 };
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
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

test('keeps the player below the toast strip, but lets a place sit in it', () => {
  const zuzu = { x: 620, y: 120, w: 40, h: 100 };
  const place = { x: 500, y: 100, w: 48, h: 48 };
  const at = { x: 445, y: 78 };
  assert.ok(zuzu.y - at.y < 96, 'fixture: in the strip before');
  const got = arrivalScroll({ bounds, view, player: zuzu, home: at, hud: [], places: [[place]], clearTop: 96 });
  assert.equal(got.covered, 0);
  assert.ok(zuzu.y - got.y >= 96, `player at ${zuzu.y - got.y}`);
  assert.ok(place.y - got.y < 96, 'the toast passes; a place need not move for it');
});

test('Zuzu arrives beside the place, not underneath it', () => {
  // Marker layers ride above the character, so a spawn on a pin hides him.
  const L = JSON.parse(readFileSync(new URL('../public/layouts/overworld.layout.json', import.meta.url))).objects;
  const spawns = Object.fromEntries(['default', 'fromGarage', 'fromStreet', 'fromDogPark', 'fromLakeEdge',
    'fromSportsFields', 'fromCommunityPool', 'fromDesertTrail', 'fromMountain'].map((n) => [n, L[`spawn_${n}`]]));
  const r = L.marker_circle.r + L.marker_circle.stroke_width;
  const k = CHARACTER_PIXEL_SCALE;
  const d = ATLAS_ZUZU_DRAWN;
  const hits = [];
  for (const [name, at] of Object.entries(spawns)) {
    // Painted Zuzu down to the bottom of his name tag.
    const zuzu = {
      x: at.x + d.left * k, y: at.y + d.top * k, w: (d.right - d.left) * k, h: -d.top * k + nameTagOffset(true) + 9,
    };
    for (const place of getLocalScenes().filter((s) => s.worldPos)) {
      const { x, y } = place.worldPos;
      // 13px bold "E / Click · Enter" and 12px bold names, generously.
      const parts = [
        { x: x - r, y: y - r, w: r * 2, h: r * 2 },
        { x: x - 55, y: y + L.marker_label.y_offset - 9, w: 110, h: 18 },
      ];
      if (Math.hypot(at.x - x, at.y - y) < 70) {
        parts.push({ x: x - 60, y: y + L.marker_prompt.y_offset - 11, w: 120, h: 22 });
      }
      if (parts.some((p) => overlaps(zuzu, p))) hits.push(`${name} under ${place.name}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('keeps a shown place clear of the screen edge, not just inside it', () => {
  // 3px above the bottom of the ordinary view: whole, but reads as cut off.
  const name = { x: 600, y: 901, w: 90, h: 18 };
  const got = arrivalScroll({ bounds, view, player, home, hud: [], places: [[name]] });
  assert.equal(got.covered, 0);
  const below = got.y + view.height - (name.y + name.h);
  assert.ok(below >= 8 || name.y >= got.y + view.height, `${below}px of air`);
});
