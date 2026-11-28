// Nothing in this game travels backwards.
//
// Review MUST 10 and item 4. The Dog Park flipped a dog when it moved
// left, which is only right for art drawn facing right: the poodle is
// drawn facing LEFT and was wrong in 100% of its moving samples. The
// river had the same bug in a different shape — the fish and the frog
// are drawn facing left and their tweens yoyo, so every return leg
// was tail-first.
//
// The check is the review's own method, kept: sample each sprite's x
// and flipX over several seconds and assert the head leads at every
// sample where it is actually moving. A still of the opening frame
// cannot see any of this.
import { expect, test } from 'playwright/test';

import { ACT1_ART } from '../../src/game/assets/act1ArtRegistry.js';
import { VIEWPORTS, bootToScene, dismissDialogs, shot } from './helpers/touchOnly.js';

/** Scenes with sprites that move sideways, and how to find them. */
const MOVERS = [
  {
    scene: 'DogParkScene',
    what: 'dogs',
    pick: '(scene) => scene._dogs || []',
    expect: ['poodle'],
  },
  {
    scene: 'SaltRiverScene',
    what: 'river wildlife',
    // Everything the scene tweens sideways: the fish and the frog.
    pick: `(scene) => scene.children.list.filter((o) => o.texture
      && /fish|frog/.test(o.texture.key || ''))`,
    expect: ['fish', 'frog'],
  },
];

for (const mover of MOVERS) {
  for (const vp of VIEWPORTS) {
    test(`${mover.scene}: ${mover.what} face the way they move at ${vp.name}`,
      async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await bootToScene(page, mover.scene);
        await dismissDialogs(page);

        const keys = await page.evaluate(([key, src]) => {
          // eslint-disable-next-line no-new-func
          const pick = new Function(`return (${src});`)();
          const scene = window.__phaserGame.scene.getScenes(true)
            .find((s) => s.scene.key === key);
          return pick(scene).map((o) => o.texture?.key || o.type);
        }, [mover.scene, mover.pick]);

        expect(keys.length, `${mover.scene} has sprites to watch`)
          .toBeGreaterThan(0);
        for (const want of mover.expect) {
          expect(keys.some((k) => k.includes(want)), `including the ${want}`)
            .toBe(true);
        }

        const samples = [];
        for (let i = 0; i < 40; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          samples.push(await page.evaluate(([key, src]) => {
            // eslint-disable-next-line no-new-func
            const pick = new Function(`return (${src});`)();
            const scene = window.__phaserGame.scene.getScenes(true)
              .find((s) => s.scene.key === key);
            return pick(scene).map((o) => ({
              key: o.texture?.key || '',
              x: o.x,
              flipX: Boolean(o.flipX),
            }));
          }, [mover.scene, mover.pick]));
          // eslint-disable-next-line no-await-in-loop
          await page.waitForTimeout(120);
        }
        await shot(page, mover.scene, vp.name, 60, `${mover.what.replace(/\s+/g, '-')}-moving`);

        // Which way is each picture drawn? From the registry the game
        // reads, so the test cannot hold a different opinion.
        const facing = Object.fromEntries(
          keys.map((k) => [k, ACT1_ART[k]?.facing || null]),
        );
        for (const want of mover.expect) {
          const key = keys.find((k) => k.includes(want));
          expect(facing[key], `${want} records which way it is drawn`)
            .toMatch(/left|right/);
        }

        const wrong = {};
        let moving = 0;
        for (let i = 1; i < samples.length; i += 1) {
          const prev = samples[i - 1];
          const now = samples[i];
          for (let d = 0; d < now.length; d += 1) {
            if (!prev[d] || prev[d].key !== now[d].key) continue;
            const dx = now[d].x - prev[d].x;
            if (Math.abs(dx) < 0.4) continue;              // standing still
            moving += 1;
            const drawnLeft = facing[now[d].key] === 'left';
            const want = (dx < 0) !== drawnLeft;
            if (now[d].flipX !== want) {
              wrong[now[d].key] = (wrong[now[d].key] || 0) + 1;
            }
          }
        }

        expect(moving, 'something moved during the samples').toBeGreaterThan(5);
        expect(wrong, `sprites facing backwards (of ${moving} moving samples)`)
          .toEqual({});
      });
  }
}
