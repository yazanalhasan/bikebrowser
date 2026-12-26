// The repair stands and the e-bike bench arrived on separate branches and
// were drawn on the same floor. Neither branch's tests could see the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../public/layouts/${name}.layout.json`, import.meta.url))).objects;
const garage = read('zuzu-garage');
const ebike = read('ebike-garage');

const STANDS = ['practice', 'ebike_stand', 'car_stand', 'motorcycle_stand', 'dhow_stand',
  'motorboat_stand', 'airplane_stand', 'spaceship_stand'].map((n) => [n, garage[`interact_${n}`]]);

test('no repair stand sits on the e-bike bench or the battery station', () => {
  // Half a stand sign wide, half a stand icon tall.
  const [mx, my] = [50, 20];
  for (const [name, at] of STANDS) {
    for (const key of ['bench', 'battery_station']) {
      const b = ebike[key];
      const hit = Math.abs(at.x - b.x) < b.w / 2 + mx && Math.abs(at.y - b.y) < b.h / 2 + my;
      assert.ok(!hit, `${name} overlaps ${key}`);
    }
  }
});

test('every hotspot a stand competes with is farther than its reach', () => {
  const others = [ebike.interact_ebike, ebike.interact_battery, garage.interact_bike,
    garage.interact_lab, garage.interact_thermal];
  STANDS.forEach(([name, at], i) => {
    for (const o of [...others, ...STANDS.slice(i + 1).map(([, p]) => p)]) {
      assert.ok(Math.hypot(at.x - o.x, at.y - o.y) > 60, `${name} crowds ${o.x},${o.y}`);
    }
  });
});

test("the door to Jamilla's lab is clear of the e-bike bench and battery station", () => {
  const door = garage.bio_lab_door;
  for (const key of ['bench', 'battery_station']) {
    const b = ebike[key];
    const hit = Math.abs(door.x - b.x) < (door.w + b.w) / 2 && Math.abs(door.y - b.y) < (door.h + b.h) / 2;
    assert.ok(!hit, `the lab door overlaps ${key}`);
  }
  for (const o of [ebike.interact_ebike, ebike.interact_battery, garage.interact_notebook]) {
    assert.ok(Math.hypot(garage.interact_bio_lab.x - o.x, garage.interact_bio_lab.y - o.y) > 70);
  }
});
