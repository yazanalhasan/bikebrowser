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
import { expect, test } from '../quietTest.js';

import { ACT1_ART } from '../../src/game/assets/act1ArtRegistry.js';
import { VIEWPORTS, bootToScene, dismissDialogs, shot } from './helpers/touchOnly.js';

/**
 * Which way each animal is DRAWN, read off the art at 5x on
 * 2026-11-28 and written down here — not read from the registry,
 * which is the thing being checked. Flipping a facing in the
 * manifest and the registry together used to pass everything.
 *
 * Each row carries the sha-256 of the file it was read from. If
 * the art is redrawn the hash stops matching and somebody has to
 * look at it again, which is what keeps a hard-coded expectation
 * from going quietly stale.
 */
const DRAWN_FACING = [
  { slot: 'dog_brown', file: 'dog_brown.png', facing: 'right', sha: '90edb96400ae2ef9' },
  { slot: 'dog_poodle', file: 'dog_poodle.png', facing: 'left', sha: '50900e1d3d207e70' },
  { slot: 'dog_vest', file: 'dog_vest.png', facing: 'right', sha: '921a3a3ee06b6bbe' },
  { slot: 'fish', file: 'fish.png', facing: 'left', sha: '1b1ce706c67d4bbf' },
  { slot: 'frog', file: 'frog.png', facing: 'left', sha: '071bee5bc99ddac6' },
  { slot: 'heron', file: 'heron.png', facing: 'left', sha: '7f3df36cce6e1c51' },
  { slot: 'hawk', file: 'hawk.png', facing: 'right', sha: '8c804aaa28f626c7' },
  { slot: 'lizard', file: 'lizard.png', facing: 'left', sha: '11e8aea1a18a2533' },
  { slot: 'goat', file: 'bighorn_sheep.png', facing: 'left', sha: 'a271ea6bf5b96fb3' },
  { slot: 'javelina', file: 'javelina.png', facing: 'left', sha: '28fe73d0b69db380' },
  { slot: 'jackrabbit', file: 'jackrabbit.png', facing: 'right', sha: 'bddda31190e124fa' },
];

test('the registry agrees with the art for every animal in the table', () => {
  // Once, outside the movement loop. The per-scene tests only check
  // the sprites their own scene happens to show, so flipping the
  // javelina's row failed exactly one of 46 tests and read as a
  // flake rather than as the error it is (review item 4).
  const bySlot = new Map();
  for (const [key, entry] of Object.entries(ACT1_ART)) {
    if (entry?.slot) bySlot.set(entry.slot, { key, entry });
  }
  const wrong = [];
  for (const row of DRAWN_FACING) {
    const found = bySlot.get(row.slot);
    if (!found) { wrong.push(`${row.slot} is not in the art registry`); continue; }
    if (found.entry.facing !== row.facing) {
      wrong.push(`${row.slot}: the registry says ${found.entry.facing}, `
        + `the art is drawn facing ${row.facing}`);
    }
  }
  expect(wrong, 'the registry disagrees with the drawn art').toEqual([]);
});

/** Scenes with sprites that move sideways, and how to find them. */
test('the art these facings were read from has not changed', async () => {
  // A hard-coded expectation is only honest while the thing it
  // describes is the same thing. If a sprite is redrawn, its hash
  // changes and somebody has to look at which way the new drawing
  // faces instead of inheriting an answer about the old one.
  const { createHash } = await import('node:crypto');
  const { readFileSync } = await import('node:fs');
  const stale = [];
  for (const row of DRAWN_FACING) {
    const buf = readFileSync(`public/assets/game/act1/animals/${row.file}`);
    const sha = createHash('sha256').update(buf).digest('hex').slice(0, 16);
    if (sha !== row.sha) stale.push(`${row.file}: ${row.sha} -> ${sha}`);
  }
  expect(stale, 'art changed since its facing was read; look at it again')
    .toEqual([]);
});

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
    pick: `(scene) => scene.children.list.filter((o) => o.texture
      && /fish|frog/.test(o.texture.key || ''))`,
    expect: ['fish', 'frog'],
  },
  {
    scene: 'DesertForagingScene',
    what: 'the lizard and the hawk',
    pick: `(scene) => scene.children.list.filter((o) => o.texture
      && /lizard|hawk/.test(o.texture.key || ''))`,
    expect: ['lizard', 'hawk'],
  },
  {
    scene: 'DesertTrailScene',
    what: 'the lizard',
    pick: `(scene) => scene.children.list.filter((o) => o.texture
      && /lizard/.test(o.texture.key || ''))`,
    expect: ['lizard'],
  },
  {
    scene: 'MountainScene',
    what: 'the eagle and the bighorn',
    pick: `(scene) => scene.children.list.filter((o) => o.texture
      && /hawk|bighorn/.test(o.texture.key || ''))`,
    expect: ['hawk', 'bighorn'],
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

        // The registry has to agree with what the art actually shows.
        // Reading the expectation out of the registry — which is what
        // this did — means flipping the registry flips the test with
        // it, and the review proved exactly that.
        const facing = {};
        for (const key of keys) {
          const slot = ACT1_ART[key]?.slot;
          const drawn = DRAWN_FACING.find((d) => d.slot === slot);
          expect(drawn, `${slot || key} is in this spec's own facing table`)
            .toBeTruthy();
          expect(ACT1_ART[key]?.facing,
            `the registry's facing for ${slot} must match the art`)
            .toBe(drawn.facing);
          facing[key] = drawn.facing;
        }

        // A flip is judged against the movement that FOLLOWS it, not
        // the movement before it. faceTravel points the sprite at the
        // START of a leg, so at a turnaround the old pairing compared
        // the new leg's flipX with the old leg's dx and called a
        // correct sprite backwards — the Mountain eagle at 844x390
        // failed that way about one run in three. An interval the
        // turn happens inside is skipped, because the sprite is
        // genuinely both ways within it.
        const wrong = {};
        let moving = 0;
        for (let i = 0; i < samples.length - 1; i += 1) {
          const now = samples[i];
          const next = samples[i + 1];
          for (let d = 0; d < now.length; d += 1) {
            if (!next[d] || next[d].key !== now[d].key) continue;
            if (now[d].flipX !== next[d].flipX) continue;  // turned mid-interval
            const dx = next[d].x - now[d].x;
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
