// One Zuzu on the bridge, and about seven seconds to watch him.
//
// Owner report: the test rider crossed in 2.5 seconds at a constant
// speed, and the player's Zuzu stood at the bank the whole time — two
// Zuzus at the moment the chapter pays off.
//
// The review of fd194ce found the second half of that: from 7.0 to
// 8.2 seconds the RIDER was still on screen while the player had
// already been put back. The rider is destroyed before the player
// returns now, and this samples straight through that moment rather
// than stopping when the tween ends.
//
// The scene times its own ride (`_rideStartedAt` / `_rideEndedAt`).
// The first version of this spec set those itself, which made the
// measurement a statement about the test.
import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

/** The owner asked for about seven seconds. */
const MIN_RIDE_MS = 6000;
const MAX_RIDE_MS = 9000;

/** Everything on screen that is Zuzu. */
const COUNT_ZUZU = `(scene) => {
  let visible = 0;
  const seen = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) {
        if (o.visible === false) continue;
        walk(o.list);
        continue;
      }
      if (o.visible === false) continue;
      const key = (o.texture && o.texture.key) || '';
      const frame = (o.frame && o.frame.name) || '';
      if (!/zuzu/i.test(String(key)) && !/zuzu/i.test(String(frame))) continue;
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
    startedAt: scene._rideStartedAt || null,
    endedAt: scene._rideEndedAt || null,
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

test('the bridge test ride shows one Zuzu and lasts about seven seconds',
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, 'DryWashScene');
    await dismissDialogs(page);

    const started = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      if (!scene || typeof scene._onAllPlaced !== 'function') return null;
      const system = scene._bridgeSystem || scene._construction
        || { completeBuild() {} };
      scene._onAllPlaced(scene, system);
      return true;
    });
    test.skip(started === null, 'this build does not expose the load test');

    // Sample well past the restore: the overlap the review found was
    // AFTER the tween finished, in the window where the result card
    // is up and the player is already back.
    const samples = [];
    for (let i = 0; i < 26; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const now = await count(page);
      if (now) samples.push(now);
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(400);
    }

    const worst = samples.reduce(
      (a, s) => (s.visible > a.visible ? s : a), samples[0],
    );
    expect(worst.visible,
      `two Zuzus on screen at once: ${JSON.stringify(worst.seen)}`)
      .toBeLessThanOrEqual(1);

    const during = samples.filter((s) => s.riding);
    expect(during.length, 'the ride was running while this sampled')
      .toBeGreaterThan(3);
    expect(during.every((s) => s.playerHidden),
      'the player is hidden for the whole ride').toBe(true);

    const finished = samples.filter((s) => s.endedAt && s.startedAt);
    expect(finished.length, 'the ride finished during the samples')
      .toBeGreaterThan(0);
    const took = finished[0].endedAt - finished[0].startedAt;
    expect(took, `the ride took ${Math.round(took)}ms`)
      .toBeGreaterThanOrEqual(MIN_RIDE_MS);
    expect(took, `the ride took ${Math.round(took)}ms`)
      .toBeLessThanOrEqual(MAX_RIDE_MS);

    const after = samples.at(-1);
    expect(after.playerHidden, 'the player is back after the ride').toBe(false);
    expect(after.riding, 'the ride is over').toBe(false);
  });
