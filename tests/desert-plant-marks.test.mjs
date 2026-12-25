import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DESERT_PLANTS, coversMapNode, desertPlantFor, drawDesertPlant,
} from '../src/renderer/game/utils/desertPlantMarks.js';

/** Records what a plant paints; rp is identity so coords are local. */
function paint(kind) {
  const calls = [];
  const g = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) });
  drawDesertPlant(g, (x, y) => ({ x, y }), 1, kind);
  return calls;
}

test('every desert plant paints something round or pointed, inside a map mark', () => {
  for (const kind of DESERT_PLANTS) {
    const calls = paint(kind);
    assert.ok(calls.some(([n]) => n === 'fillCircle' || n === 'fillPoints'), `${kind} paints`);
    const points = calls.flatMap(([n, ...a]) => {
      if (n === 'fillPoints') return a[0];
      if (n === 'fillCircle') return [{ x: a[0], y: a[1] }];
      if (n === 'fillTriangle') return [{ x: a[0], y: a[1] }, { x: a[2], y: a[3] }, { x: a[4], y: a[5] }];
      return [];
    });
    for (const p of points) {
      assert.ok(Math.abs(p.x) <= 12 && Math.abs(p.y) <= 12, `${kind} stays small`);
    }
  }
});

test('saguaro arms turn upward, so it cannot read as a cross', () => {
  const circles = paint('saguaro').filter(([n]) => n === 'fillCircle');
  for (const side of [-1, 1]) {
    const arm = circles.filter(([, x]) => Math.sign(x) === side && Math.abs(x) >= 5);
    const ys = arm.map(([, , y]) => y);
    assert.ok(Math.max(...ys) - Math.min(...ys) >= 4, 'the arm has a vertical rise');
  }
});

test('desertPlantFor covers every plant and never goes out of range', () => {
  assert.deepEqual([0, 0.5, 0.99].map(desertPlantFor), DESERT_PLANTS);
  assert.ok(DESERT_PLANTS.includes(desertPlantFor(1)));
});

test('scatter marks keep off a node, its name and its stars', () => {
  const nodes = [{ x: 100, y: 100 }];
  for (const [x, y] of [[100, 100], [140, 140], [100, 165]]) assert.ok(coversMapNode(x, y, nodes));
  for (const [x, y] of [[170, 100], [100, 60], [100, 180]]) assert.ok(!coversMapNode(x, y, nodes));
});
