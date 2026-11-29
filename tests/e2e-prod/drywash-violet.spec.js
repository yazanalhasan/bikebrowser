// The Dry Wash sunset is red-orange with a little violet in it, on the
// screen, at both sizes.
//
// Owner decision, 2026-11-28 (b): "ADD a little violet back (a subtle
// band near the top or horizon); keep the red-orange as the base."
//
// This reads the SCREEN, not the image file. The first two versions of
// the band passed every check on the file and were 2.2% and 0.0% of
// the sky on a desktop screen: a 1280x720 camera is zoomed and sits
// low, it shows only the strip of sky nearest the horizon, and the
// band had been painted above that.
import { expect, test } from 'playwright/test';
import { PNG } from 'pngjs';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const SIZES = [
  // `most`: the largest share of the open sky that is still "a
  // little". A desktop shows only the 47 world px of sky nearest the
  // horizon, which is where the band is, so the band is a larger part
  // of what it shows than of the phone's whole sky.
  { name: '1280x720', width: 1280, height: 720, most: 0.4 },
  { name: '390x844', width: 390, height: 844, most: 0.15 },
];

function hue(r, g, b) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  if (max === min) return [0, 0];
  let h;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  return [((h * 60) + 360) % 360, (max - min) / max];
}

for (const vp of SIZES) {
  test(`the Dry Wash sky shows a little violet over red-orange at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'DryWashScene');
    await dismissDialogs(page);
    await page.waitForTimeout(500);

    // The open sky: from the top of the screen down to the page y of
    // world y 140, which is above the highest summit.
    const bottom = await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'DryWashScene');
      const cam = sc.cameras.main;
      const r = window.__phaserGame.canvas.getBoundingClientRect();
      return r.y + (140 - cam.worldView.y) * cam.zoom * (r.height / cam.height);
    });
    const png = await page.screenshot({ path: `test-results/drywash-violet-${vp.name}.png` });
    const shot = PNG.sync.read(png);
    // Between the HUD's left-hand buttons and its right-hand column.
    const x0 = Math.round(vp.width * 0.3);
    const x1 = Math.round(vp.width * 0.8);
    const y1 = Math.min(shot.height, Math.round(bottom));
    expect(y1, 'there is open sky on this screen').toBeGreaterThan(60);

    let n = 0; let violet = 0; let warm = 0; let magenta = 0;
    for (let y = 0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const i = (y * shot.width + x) * 4;
        const [h, s] = hue(shot.data[i], shot.data[i + 1], shot.data[i + 2]);
        n += 1;
        if (s < 0.2) continue;
        if (h >= 245 && h < 295) violet += 1;
        else if (h >= 295 && h <= 345) magenta += 1;
        else if (h <= 55 || h > 345) warm += 1;
      }
    }
    const pct = (v) => `${(v * 100 / n).toFixed(1)}%`;
    expect(violet / n, `${pct(violet)} of the open sky is violet: none to speak of`)
      .toBeGreaterThanOrEqual(0.04);
    expect(violet / n, `${pct(violet)} of the open sky is violet: that is not "a little"`)
      .toBeLessThanOrEqual(vp.most);
    expect(warm / n, `only ${pct(warm)} of the open sky is red, orange or gold`)
      .toBeGreaterThanOrEqual(0.6);
    expect(magenta / n, `${pct(magenta)} of the open sky is magenta`).toBeLessThanOrEqual(0.03);
  });
}
