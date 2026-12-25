/**
 * Spaceship fuel bench preview (SHIP-3), played with a real mouse or finger on
 * /ship-preview.html: guess, launch three loads, name it. The Phaser handle is
 * only used to READ where a control is and what the scene says.
 * Screenshots go to BB_SHOT_DIR (default test-results/ship).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'ship');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const VIEWS = [
  { name: 'desktop', viewport: { width: 1280, height: 720 }, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
  { name: 'phone-sideways', viewport: { width: 844, height: 390 }, hasTouch: true },
];

const read = (page, fn) => page.evaluate((name) => window.__shipPreview.scene.getScene('ShipPropellantScene')[name](), fn);
const ready = (page) => page.waitForFunction(
  () => window.__shipPreview?.scene.getScene('ShipPropellantScene')?.debugControls().length > 2,
);

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, launch three loads, name it', async ({ page }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });

      await page.goto('/ship-preview.html');
      await ready(page);
      const saveBefore = await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'));

      const press = async (id) => {
        await expect.poll(async () => (await read(page, 'debugControls')).some((c) => c.id === id && !c.disabled)).toBe(true);
        const c = (await read(page, 'debugControls')).find((k) => k.id === id);
        if (view.hasTouch) await page.touchscreen.tap(c.x, c.y);
        else await page.mouse.click(c.x, c.y);
        await page.waitForTimeout(150);
      };
      const shot = (n) => page.screenshot({ path: path.join(SHOT_DIR, `${view.name}-${n}.png`) });

      await shot('1-guess');
      const first = await read(page, 'debugState');
      expect(first.story, 'the story is on screen').not.toBeNull();
      expect(first.story.bottom, 'story above the question').toBeLessThanOrEqual(first.questionY);
      expect(first.questionY, 'question above the choices').toBeLessThan(first.choicesY);
      expect((await read(page, 'debugState')).ring, 'no answer looks chosen').toBeNull();
      await press('guess_both_up');
      await press('track_start');
      await press('test');
      const little = await read(page, 'debugState');
      for (let i = 0; i < 5; i += 1) await press('more');
      await press('test');
      const lots = await read(page, 'debugState');
      expect(lots.startPush).toBeLessThan(little.startPush);
      expect(lots.finalSpeed).toBeGreaterThan(little.finalSpeed);
      expect(lots.message).toContain(`\nLast time: start ${little.startPush}`);
      await shot('2-launched');
      await press('track_end');
      await press('test');
      expect((await read(page, 'debugState')).step).toBe('name');
      await shot('3-name');
      await press('name_only_slower');
      expect((await read(page, 'debugState')).step).toBe('name');
      await press('name_tradeoff');
      expect((await read(page, 'debugState')).step).toBe('done');
      await shot('4-done');

      expect(await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'))).toBe(saveBefore);
      expect(problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the bench', async ({ page }) => {
  await page.goto('/ship-preview.html');
  await ready(page);
  const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(100); };
  await key('Enter'); // shows the ring, presses nothing
  expect((await read(page, 'debugState')).step).toBe('predict');
  expect((await read(page, 'debugState')).ring).toMatch(/^guess_/);
  await key('Enter');
  await key('Enter'); // launch with a little fuel
  for (let i = 0; i < 5; i += 1) await key('ArrowRight');
  await key('Enter');
  for (let i = 0; i < 5; i += 1) await key('ArrowRight');
  await key('Enter');
  expect((await read(page, 'debugState')).step).toBe('name');
  for (let i = 0; i < 8; i += 1) {
    const focused = await page.evaluate(() => window.__shipPreview.scene.getScene('ShipPropellantScene')._focusId);
    if (focused === 'name_tradeoff') break;
    await key('ArrowDown');
  }
  await key('Enter');
  expect((await read(page, 'debugState')).step).toBe('done');
});
