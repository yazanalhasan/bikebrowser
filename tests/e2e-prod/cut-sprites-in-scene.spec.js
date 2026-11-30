// The finished sprites are in their scenes at their new sizes.
//
// Review of 51c6d36, item 4: the fish, the food-chain tray and the old
// crate were cut by the edge of their images and have been finished
// (tests/act1-cut-sprites-whole.test.mjs measures the files). A file
// can be right and the scene still show the old picture, squashed back
// to the old size: this looks at what the running scene draws.
import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const CASES = [
  { scene: 'SaltRiverScene', key: 'act1.animals.fish', size: [89, 37] },
  { scene: 'DesertTrailScene', key: 'act1.props.old_crate', size: [71, 63] },
];

for (const c of CASES) {
  test(`${c.key} is drawn whole in ${c.scene}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, c.scene);
    await dismissDialogs(page);
    await page.waitForTimeout(400);
    const found = await page.evaluate(({ scene, key }) => {
      const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === scene);
      const out = [];
      const walk = (list) => {
        for (const o of list) {
          if (o.list) walk(o.list);
          if (o.texture?.key === key) {
            out.push({
              frameW: o.frame.realWidth, frameH: o.frame.realHeight,
              // Same scale both ways, or the picture is squashed.
              scaleX: Math.abs(o.scaleX), scaleY: Math.abs(o.scaleY),
              cropped: !!o.isCropped,
            });
          }
        }
      };
      walk(sc.children.list);
      return out;
    }, c);
    await page.screenshot({ path: `test-results/cut-sprites-${c.scene}.png` });
    expect(found.length, `${c.key} is on screen in ${c.scene}`).toBeGreaterThan(0);
    for (const f of found) {
      expect([f.frameW, f.frameH], 'the texture is the finished file').toEqual(c.size);
      expect(Math.abs(f.scaleX - f.scaleY), 'not squashed').toBeLessThan(0.01);
      expect(f.cropped, 'not cropped').toBe(false);
    }
  });
}
