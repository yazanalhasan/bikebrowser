import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachOffCanvasRelease } from '../src/renderer/game/systems/offCanvasRelease.js';

function rig(isDown) {
  const listeners = new Map();
  const target = {
    addEventListener: (t, f) => listeners.set(t, f),
    removeEventListener: (t, f) => { if (listeners.get(t) === f) listeners.delete(t); },
  };
  const released = [];
  const game = { canvas: {}, input: { mousePointer: { isDown }, onMouseUp: (e) => released.push(e) } };
  const detach = attachOffCanvasRelease(game, target);
  return { listeners, released, game, detach };
}

test('a button that went down on the canvas releases over a DOM control', () => {
  const r = rig(true);
  r.listeners.get('mouseup')({ target: {} });
  assert.equal(r.released.length, 1);
});

test('canvas releases and presses that began on the DOM are left alone', () => {
  const own = rig(true);
  own.listeners.get('mouseup')({ target: own.game.canvas });
  const dom = rig(false);
  dom.listeners.get('mouseup')({ target: {} });
  assert.equal(own.released.length + dom.released.length, 0);
  own.detach();
  assert.equal(own.listeners.size, 0);
});

test('the game does not read window presses as world presses', () => {
  const config = readFileSync(new URL('../src/renderer/game/config.js', import.meta.url), 'utf8');
  assert.match(config, /input:\s*\{\s*windowEvents:\s*false\s*\}/);
});
