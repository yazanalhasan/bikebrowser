// Card #951: at 375x667 nearest sampling dropped rows out of the lab text and
// "SLATE" read as "SI AII". Read the filter the GPU really has on every text.
import { expect, test } from '../quietTest.js';
import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const GL_NEAREST = 9728;
const GL_LINEAR = 9729;

const filters = (page, key) => page.evaluate((k) => {
  const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === k);
  const out = [];
  const walk = (list) => list.forEach((o) => {
    if (o.type === 'Container') walk(o.list);
    else if (o.type === 'Text' && o.text) {
      out.push({ text: o.text, mag: o.frame.source.glTexture.magFilter });
    }
  });
  walk(sc.children.list);
  return { zoom: sc.cameras.main.zoom, texts: out };
}, key);

async function expectFilter(page, key, want, when) {
  const { texts } = await filters(page, key);
  expect(texts.length, `text on screen ${when}`).toBeGreaterThan(5);
  expect(texts.filter((t) => t.mag !== want).map((t) => t.text), `${key} ${when}`).toEqual([]);
}

for (const key of ['MaterialLabScene', 'ThermalRigScene']) {
  test(`${key}: text is smoothed below 1x, on arrival and after resize`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await bootToScene(page, key);
    await dismissDialogs(page);
    await page.waitForTimeout(1200);
    expect((await filters(page, key)).zoom).toBeLessThan(1);
    await expectFilter(page, key, GL_LINEAR, 'on arrival');
    await page.screenshot({ path: testInfo.outputPath('375x667-arrive.png') });

    await page.setViewportSize({ width: 1024, height: 1366 });
    await page.waitForTimeout(800);
    expect((await filters(page, key)).zoom).toBeGreaterThanOrEqual(1);
    await expectFilter(page, key, GL_NEAREST, 'grown past 1x');

    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(800);
    await expectFilter(page, key, GL_LINEAR, 'after resize');
    await page.screenshot({ path: testInfo.outputPath('375x667-resized.png') });
  });
}
