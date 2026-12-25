/**
 * Car Quest 1 (cooling) on its dev preview route, played with the mouse and,
 * at phone size, real touch taps: guess, move the slider, test, name, and move
 * Jamilla's camel slider. Screenshots go to BB_SHOT_DIR (default
 * test-results/car).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'car');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SIZES = [
  { name: 'desktop', use: { viewport: { width: 1280, height: 720 }, hasTouch: false, isMobile: false } },
  { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
];

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use(size.use);

    test('cooling quest plays through', async ({ page }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error' && !/UX audit/.test(m.text())) problems.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });

      await page.goto('/preview-car');
      const controls = () => page.evaluate(() => {
        const s = window.__carPreview?.scene.getScene('CarCoolingScene');
        return s?.scene.isActive() ? s.debugControls() : null;
      });
      await expect.poll(controls).not.toBeNull();
      // input is aimed through the camera matrix, which exists once a few frames have drawn
      await page.waitForFunction(() => window.__carPreview.loop.frame > 10);

      const press = async (name, fx = 0.5) => {
        const c = (await controls())[name];
        expect(c, `control ${name}`).toBeTruthy();
        expect(c.h, `${name} tap height`).toBeGreaterThanOrEqual(44);
        const x = c.x + c.w * fx;
        const y = c.y + c.h / 2;
        if (size.use.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
      };
      const record = () => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save'))?.carBuild.quests.cooling);
      const shot = (step) => page.screenshot({ path: path.join(SHOT_DIR, `${size.name}-${step}.png`) });

      await shot('1-guess');
      await press('choiceA'); // the wrong guess: it costs nothing
      await expect.poll(async () => (await record())?.prediction).toBe('true');
      await shot('2-hot');
      await press('testButton');
      expect((await record()).setting).toBeNull();
      await press('slider', 0.58);
      await press('testButton');
      await expect.poll(async () => (await record()).setting).not.toBeNull();
      await shot('3-name');
      await press('choiceB');
      await expect.poll(async () => (await record()).named).toBe(true);
      await press('camelSlider', 0.55);
      await shot('4-done');
      expect(problems).toEqual([]);
    });
  });
}

test('cooling quest plays with the keyboard alone and stays done after a reload', async ({ page }) => {
  await page.goto('/preview-car');
  const ready = () => page.waitForFunction(() => window.__carPreview?.loop.frame > 10
    && window.__carPreview.scene.getScene('CarCoolingScene')?.scene.isActive());
  const record = () => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save'))?.carBuild.quests.cooling);
  await ready();
  await page.keyboard.press('Enter'); // guess
  await expect.poll(async () => (await record())?.prediction).toBe('true');
  for (let i = 0; i < 12; i += 1) await page.keyboard.press('ArrowRight'); // slider 10 -> 58
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter'); // test
  await expect.poll(async () => (await record()).setting).toBe(58);
  await page.keyboard.press('Enter'); // the focus is now on the second sentence
  await expect.poll(async () => (await record()).named).toBe(true);
  await page.reload();
  await ready();
  const controls = await page.evaluate(() => Object.keys(window.__carPreview.scene.getScene('CarCoolingScene').debugControls()));
  expect(controls).toEqual(['slider', 'camelSlider']);
});
