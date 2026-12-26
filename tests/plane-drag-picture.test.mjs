/** Boxy or sleek: the plane has wings and the rain cloud stays off the meters. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { meterBox, cloudAt, dragPlane, planeAt, groundY, TAIL, CLOUD_REACH } from '../src/renderer/game/systems/planeDragPicture.js';

const layout = JSON.parse(readFileSync(new URL('../public/layouts/plane-quest.layout.json', import.meta.url), 'utf8'));
const FIELDS = [layout.objects.field, layout.portrait.objects.field, layout.landscapeCompact.objects.field];

test('the plane has a wing that sticks out below its body, and stands on wheels', () => {
  for (let shape = 0; shape <= 4; shape += 1) {
    const p = dragPlane(shape);
    assert.ok(Math.max(...p.wing.map(([, y]) => y)) >= p.h / 2 + 8, `no wing showing at ${shape}`);
    assert.ok(p.wheels.y + p.wheels.r <= p.ride, 'wheels stay above the ground line');
  }
});

test('the rain cloud never covers a meter, and stays in the picture', () => {
  for (const f of FIELDS) {
    for (const [late, t] of [[false, 1], [true, 0], [true, 0.5], [true, 1]]) {
      const c = cloudAt(f, late, t);
      const box = { l: c.x - CLOUD_REACH.left, r: c.x + CLOUD_REACH.right, t: c.y - CLOUD_REACH.up, b: c.y + CLOUD_REACH.down };
      assert.ok(box.l >= f.x && box.r <= f.x + f.w, `cloud leaves the field, ${f.w}`);
      assert.ok(box.b <= groundY(f), `cloud in the grass, ${f.w}`);
      for (let i = 0; i < 3; i += 1) {
        const m = meterBox(f, i);
        assert.ok(box.r < m.x || box.l > m.x + m.w || box.b < m.y || box.t > m.y + m.h, `meter ${i}, field ${f.w}`);
      }
    }
  }
});

test('the plane never flies into the meters', () => {
  for (const f of FIELDS) {
    for (let shape = 0; shape <= 4; shape += 1) {
      for (const speed of [null, 2 + shape]) {
        const top = planeAt(f, shape, speed, 1).y - dragPlane(shape).h / 2 - TAIL;
        assert.ok(top >= meterBox(f, 2).y + meterBox(f, 2).h - 2, `shape ${shape}, field ${f.w}: ${top - f.y}`);
      }
    }
  }
});
