// Card #202: during the bridge build and load test the companion waits
// clear of the deck, and offers no Talk chip while the ride runs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const layout = JSON.parse(read('public/layouts/dry-wash.layout.json')).objects;

test('the waiting spot is below the deck, even a collapsed one', () => {
  const spot = layout.companion_wait;
  assert.ok(spot, 'companion_wait is in the layout');
  // Deck bottom 444, planks drop 42 on a failed test; her art and Talk
  // chip reach about 80px above her feet.
  assert.ok(spot.y - 76 >= 444 + 42, `feet at ${spot.y} reach the deck`);
  assert.ok(spot.y + 30 <= 600, 'name tag stays inside the world');
});

test('the scene holds companions only while building, quiet during the ride', async () => {
  const src = read('src/renderer/game/scenes/DryWashScene.js');
  const body = src.match(/getCompanionHold\(\) \{([\s\S]*?)\r?\n  \}/)?.[1];
  assert.ok(body, 'DryWashScene.getCompanionHold exists');
  // eslint-disable-next-line no-new-func
  const hold = new Function(body);
  const scene = (build, ride, built) => ({
    _buildPhaseActive: build,
    _bridgeRideActive: ride,
    layout,
    registry: { get: () => ({ bridgeBuilt: built }) },
  });
  const { x, y } = layout.companion_wait;
  assert.equal(hold.call(scene(false, false, false)), null);
  assert.deepEqual(hold.call(scene(true, false, false)), { x, y, quiet: false });
  assert.deepEqual(hold.call(scene(true, true, false)), { x, y, quiet: true });
  assert.equal(hold.call(scene(true, false, true)), null);
  assert.match(read('src/renderer/game/scenes/LocalSceneBase.js'),
    /companion\.update\([^;]*getCompanionHold/);
});

test('a held companion is placed there and, when quiet, cannot be talked to', () => {
  const src = read('src/renderer/game/systems/companionSystem.js');
  assert.match(src, /this\._nearby = !hold\?\.quiet && dist < 105;/);
  assert.match(src, /const nextPos = hold\r?\n/);
});
