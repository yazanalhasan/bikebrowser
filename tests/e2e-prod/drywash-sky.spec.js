// Nothing draws a line across the Dry Wash sky, and the sky reaches
// the top of the screen on a tall phone.
//
// Review of 838f1fe and 51c6d36: "sky seam at 390x844". It was not in
// the sky. Every scene strokes a 2 px accent outline round its world
// rectangle; a portrait phone sees above the top of the world, and
// the outline's top edge crossed the painted sunset at world y = 0.
// The art was regenerated once looking for a seam that the art never
// had - this test reads the screen instead.
import { expect, test } from '../quietTest.js';
import { PNG } from 'pngjs';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const PHONES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '412x915', width: 412, height: 915 },
  { name: '360x740', width: 360, height: 740 },
];

for (const vp of PHONES) {
  test(`no line crosses the Dry Wash sky at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'DryWashScene');
    await dismissDialogs(page);
    await page.waitForTimeout(500);

    const info = await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      const cam = sc.cameras.main;
      const sky = sc.children.list.find((o) => o.name === 'parallax:drywash_sky');
      const r = window.__phaserGame.canvas.getBoundingClientRect();
      return {
        viewTop: cam.worldView.y,
        skyTop: sky.getBounds().y,
        // Page y of world y = 0.
        edgeY: r.y + (0 - cam.worldView.y) * cam.zoom * (r.height / cam.height),
      };
    });

    // The camera does see above the world here, or this proves nothing.
    expect(info.viewTop, 'this phone sees above the top of the world').toBeLessThan(-20);
    expect(info.skyTop, 'the sky reaches the top of what the camera sees')
      .toBeLessThanOrEqual(info.viewTop);

    // The pixels. Across the middle of the screen, clear of the HUD's
    // corners, the row at the world's top edge must look like the rows
    // just above and below it. A stroked outline is a row that matches
    // neither.
    const shot = PNG.sync.read(await page.screenshot());
    const y = Math.round(info.edgeY);
    const px = (x, yy) => {
      const i = (yy * shot.width + x) * 4;
      return [shot.data[i], shot.data[i + 1], shot.data[i + 2]];
    };
    const diff = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    let worst = 0;
    let odd = 0;
    let n = 0;
    for (let x = Math.round(vp.width * 0.35); x < Math.round(vp.width * 0.8); x += 1) {
      for (const row of [y - 1, y, y + 1]) {
        const here = px(x, row);
        const d = Math.min(diff(here, px(x, y - 5)), diff(here, px(x, y + 5)));
        worst = Math.max(worst, d);
        if (d > 60) odd += 1;
        n += 1;
      }
    }
    expect(odd / n, `${(odd / n * 100).toFixed(0)}% of the pixels along the world's top edge `
      + `match neither the sky above nor the sky below (worst step ${worst})`).toBeLessThan(0.15);
  });
}
