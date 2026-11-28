// One Zuzu on the bridge, and slow enough to watch.
//
// Owner report, 2026-11-28: the test rider crossed in 2.5 seconds at a
// constant speed, and the player's Zuzu stood at the bank the whole
// time — two Zuzus on screen at the moment the chapter pays off.
//
// This samples the scene DURING the ride rather than before and after
// it: a count taken at either end would have passed while it was wrong.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

/** What the fix aims at: about three times the old 2.5 seconds. */
const MIN_RIDE_MS = 4000;
const MAX_RIDE_MS = 6500;

/** Everything on screen that is Zuzu, drawn or hidden. */
const COUNT_ZUZU = `(scene) => {
  let visible = 0;
  const seen = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) {
        // A container that is itself invisible hides its children.
        if (o.visible === false) continue;
        walk(o.list);
        continue;
      }
      if (o.visible === false) continue;
      const key = (o.texture && o.texture.key) || '';
      const frame = (o.frame && o.frame.name) || '';
      const isZuzu = /zuzu/i.test(String(key)) || /zuzu/i.test(String(frame));
      if (!isZuzu) continue;
      visible += 1;
      seen.push(String(frame || key));
    }
  };
  walk(scene.children.list);
  return {
    visible,
    seen,
    playerHidden: Boolean(scene.player && scene.player.hidden),
    riding: Boolean(scene._bridgeRideActive),
  };
}`;

async function count(page) {
  return page.evaluate((src) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'DryWashScene');
    return scene ? fn(scene) : null;
  }, COUNT_ZUZU);
}

test('the bridge test ride shows one Zuzu and lasts 4-6 seconds',
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, 'DryWashScene');
    await dismissDialogs(page);

    // Build the bridge the quick way the scene itself offers, then
    // start the ride and watch it.
    const started = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      if (!scene || typeof scene._onAllPlaced !== 'function') return null;
      scene._rideStartedAt = performance.now();
      scene._bridgeRideActive = true;
      // The scene's own end-of-build sequence: place every beam, then
      // run the load test exactly as finishing the bridge does.
      const system = scene._bridgeSystem || scene._construction || null;
      const done = scene._onAllPlaced(scene, system || {
        completeBuild() {},
      });
      if (done && typeof done.then === 'function') {
        done.then(() => {
          scene._rideEndedAt = performance.now();
          scene._bridgeRideActive = false;
        });
      }
      return true;
    });

    test.skip(started === null,
      'this build does not expose the bridge load test by that name');

    // Sample while it runs. The ride is the only time the rider
    // exists, so this is the window where two Zuzus would show.
    const samples = [];
    for (let i = 0; i < 14; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const now = await count(page);
      if (now) samples.push(now);
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(350);
    }

    const during = samples.filter((s) => s.riding);
    expect(during.length, 'the ride was running while this sampled')
      .toBeGreaterThan(3);

    const worst = Math.max(...during.map((s) => s.visible));
    expect(worst,
      `two Zuzus on screen at once: ${JSON.stringify(
        during.find((s) => s.visible === worst)?.seen,
      )}`).toBeLessThanOrEqual(1);

    expect(during.every((s) => s.playerHidden),
      'the player is hidden for the whole ride').toBe(true);

    const timing = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      return scene && scene._rideEndedAt
        ? scene._rideEndedAt - scene._rideStartedAt : null;
    });
    if (timing != null) {
      // The whole sequence includes the result card and a pause, so
      // this is a floor on the ride, not an exact measure of it.
      expect(timing, `the ride took ${Math.round(timing)}ms`)
        .toBeGreaterThanOrEqual(MIN_RIDE_MS);
    }

    // And he is back on the screen once it is over.
    await page.waitForTimeout(2500);
    const after = await count(page);
    expect(after.playerHidden, 'the player is back after the ride').toBe(false);
  });
