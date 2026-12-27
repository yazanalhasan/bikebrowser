// No unpainted strip under the Dry Wash while building or riding the bridge.
//
// QA57-m4: at 1440x900 a dark band showed along the bottom. The build camera
// kept the camera's `midPoint.y`, which is only refreshed at render time, so
// on entry it held a stale height and looked past the painted ground.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs, goToScene } from './helpers/touchOnly.js';

/** The step's place in bridge_collapse, read by id so it may move. */
function stepIndex(id) {
  const src = readFileSync(path.resolve('src/renderer/game/data/quests.js'), 'utf8')
    .split(String.fromCharCode(13)).join('');
  const from = src.indexOf("id: 'bridge_collapse'");
  const at = [...src.slice(from).matchAll(/^ {8}id: '(\w+)'/gm)].map((m) => m[1]).indexOf(id);
  if (from === -1 || at === -1) throw new Error(`bridge_collapse step ${id} not found`);
  return at;
}

/** How far the view reaches below the lowest painted ground, in world px. */
const unpainted = (page) => page.evaluate(() => {
  const sc = window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === 'DryWashScene');
  const bake = sc.children.list.find((o) => o.name === 'ground:drywash-bake');
  const key = bake.texture.key;
  const painted = Math.max(...sc.children.list
    .filter((o) => o.texture?.key === key)
    .map((o) => o.getBounds().bottom));
  const cam = sc.cameras.main;
  return {
    building: Boolean(sc._buildPhaseActive),
    riding: Boolean(sc._bridgeRideActive),
    below: cam.scrollY + cam.height / 2 + cam.height / cam.zoom / 2 - painted,
  };
});

test('the Dry Wash is painted to the bottom at 1440x900, building and riding',
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await bootToScene(page, 'ZuzuGarageScene');

    await page.evaluate((stepIndex) => {
      const game = window.__phaserGame;
      const state = game.registry.get('gameState') || {};
      game.registry.set('gameState', {
        ...state,
        activeQuest: { id: 'bridge_collapse', stepIndex },
        inventory: ['mesquite_wood_sample', 'copper_ore_sample', 'steel_sample'],
        bridgeBuilt: false,
        bridgeBuiltSlots: [],
      });
    }, stepIndex('build_bridge'));
    await goToScene(page, 'DryWashScene');
    await dismissDialogs(page);
    await page.waitForTimeout(600);

    const build = await unpainted(page);
    expect(build.building, 'the bridge is being built').toBe(true);
    expect(build.below, 'unpainted world px below the ground while building')
      .toBeLessThanOrEqual(0);

    await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      sc._onAllPlaced(sc, sc._bridgeSystem || { completeBuild() {} });
    });
    await page.waitForTimeout(2500);

    const ride = await unpainted(page);
    expect(ride.riding, 'the test ride is running').toBe(true);
    expect(ride.below, 'unpainted world px below the ground during the ride')
      .toBeLessThanOrEqual(0);
  });
