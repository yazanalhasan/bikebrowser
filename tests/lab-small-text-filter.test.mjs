/**
 * Card #951: at 375x667 the labs sit below 1x, and nearest sampling read the
 * "SLATE" button as "SI AII".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';

import {
  smoothTextBelowOneX, LINEAR_FILTER, NEAREST_FILTER,
} from '../src/renderer/game/systems/lab/smallTextFilter.js';

const text = () => {
  const t = { type: 'Text', filter: null };
  t.texture = { setFilter: (f) => { t.filter = f; } };
  // As Phaser does: a redraw uploads the canvas as NEAREST again.
  t.updateText = () => { t.filter = NEAREST_FILTER; };
  return t;
};

test('text is smoothed below 1x, early, nested or late, and crisp again above', () => {
  const [early, nested, late] = [text(), text(), text()];
  const scene = {
    children: { list: [early, { type: 'Container', list: [nested] }] },
    events: new EventEmitter(),
  };
  let zoom = 0.776;
  const refit = smoothTextBelowOneX(scene, () => zoom);
  scene.children.list.push(late);
  scene.events.emit('addedtoscene', late);
  for (const t of [early, nested, late]) {
    assert.equal(t.filter, LINEAR_FILTER);
    t.updateText();
    assert.equal(t.filter, LINEAR_FILTER, 'kept after a redraw');
  }

  zoom = 1.2;
  refit();
  for (const t of [early, nested, late]) assert.equal(t.filter, NEAREST_FILTER);

  scene.events.emit('shutdown');
  assert.equal(scene.events.listenerCount('addedtoscene'), 0);
});

test('both rig labs get it from their base, on arrival and on resize', () => {
  const rig = readFileSync(new URL('../src/renderer/game/scenes/LabRigBase.js', import.meta.url), 'utf8');
  assert.match(rig, /this\._smoothSmallText\(\);/);
  assert.match(rig, /smoothTextBelowOneX\(this,/);
  assert.match(rig, /this\.scale\.on\('resize', refit\)/);
});
