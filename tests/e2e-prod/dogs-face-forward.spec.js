// No dog walks backwards.
//
// Review MUST 10: the Dog Park flips a dog when it moves left, which
// is only right for art drawn facing right. The poodle is drawn facing
// left, so it was wrong in 100% of its moving samples at all six sizes
// (the review sampled every 100ms for 12s: 104/104 at 1280, 110/110 at
// 360x640, and so on).
//
// This is that measurement, kept. It samples each dog's x and flipX
// over several seconds and asserts the head leads at every sample
// where the dog is actually moving. A still of the opening frame
// cannot see this: a dog standing at its spawn is facing fine.
import { expect, test } from 'playwright/test';

import { ACT1_ART } from '../../src/game/assets/act1ArtRegistry.js';
import { bootToScene, shot } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

for (const vp of SIZES) {
  test(`the Dog Park's dogs face the way they walk at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'DogParkScene');

    const dogs = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DogParkScene');
      return (scene._dogs || []).map((d) => d.texture?.key || d.type);
    });
    expect(dogs.length, 'the park has dogs').toBeGreaterThan(0);
    expect(dogs.some((k) => /poodle/.test(k)), 'including the poodle').toBe(true);

    // Sample movement. Each dog wanders on a yoyo tween, so a few
    // seconds covers both directions.
    const samples = [];
    for (let i = 0; i < 45; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      samples.push(await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'DogParkScene');
        return (scene._dogs || []).map((d) => ({
          key: d.texture?.key || '',
          x: d.x,
          flipX: Boolean(d.flipX),
        }));
      }));
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(120);
    }
    await shot(page, 'DogParkScene', vp.name, 60, 'dogs-walking');

    // Which way is each picture drawn? From the registry the game
    // itself reads, so the test cannot hold a different opinion.
    const facing = Object.fromEntries(
      dogs.map((key) => [key, ACT1_ART[key]?.facing || null]),
    );
    expect(facing[dogs.find((k) => /poodle/.test(k))],
      'the poodle art is recorded as facing left').toBe('left');

    const wrong = {};
    let moving = 0;
    for (let i = 1; i < samples.length; i += 1) {
      const prev = samples[i - 1];
      const now = samples[i];
      for (let d = 0; d < now.length; d += 1) {
        const dx = now[d].x - prev[d].x;
        if (Math.abs(dx) < 0.4) continue;              // standing still
        moving += 1;
        const drawnLeft = facing[now[d].key] === 'left';
        // The head leads: flipped exactly when the direction of travel
        // disagrees with the way the picture is drawn.
        const want = (dx < 0) !== drawnLeft;
        if (now[d].flipX !== want) {
          wrong[now[d].key] = (wrong[now[d].key] || 0) + 1;
        }
      }
    }

    expect(moving, 'the dogs moved during the samples').toBeGreaterThan(10);
    expect(wrong, `dogs facing the wrong way (of ${moving} moving samples)`)
      .toEqual({});
  });
}
