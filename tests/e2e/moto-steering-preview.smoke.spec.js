/**
 * Steering bench preview (MOTO-3), played with a real mouse or finger on
 * /moto-preview.html: guess, ride both ends, name it. The Phaser handle is
 * only used to READ where a control is and what the scene says.
 * Screenshots go to BB_SHOT_DIR (default test-results/moto).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'moto');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const VIEWS = [
  { name: 'desktop', viewport: { width: 1280, height: 720 }, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
  { name: 'phone-sideways', viewport: { width: 844, height: 390 }, hasTouch: true },
];

const read = (page, fn) => page.evaluate((name) => window.__motoPreview.scene.getScene('MotoSteeringScene')[name](), fn);

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, ride both ends, name it', async ({ page }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });

      await page.goto('/moto-preview.html');
      await page.waitForFunction(() => window.__motoPreview?.scene.getScene('MotoSteeringScene')?.debugControls().length > 2);
      const saveBefore = await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'));

      const press = async (id) => {
        await expect.poll(async () => (await read(page, 'debugControls')).some((c) => c.id === id && !c.disabled)).toBe(true);
        const c = (await read(page, 'debugControls')).find((k) => k.id === id);
        if (view.hasTouch) await page.touchscreen.tap(c.x, c.y);
        else await page.mouse.click(c.x, c.y);
        await page.waitForTimeout(150);
      };
      const shot = (n) => page.screenshot({ path: path.join(SHOT_DIR, `${view.name}-${n}.png`) });

      for (let i = 0; i < 2; i += 1) await press('next');
      await shot('1-guess');
      await press('guess_turns_quicker');
      await press('track_start');
      await press('test');
      expect((await read(page, 'debugState')).seen).toEqual(['quick']);
      await press('track_end');
      await press('test');
      expect((await read(page, 'debugState')).step).toBe('name');
      await shot('2-name');
      await press('name_stable_quicker');
      expect((await read(page, 'debugState')).step).toBe('name');
      await press('name_stable_slower');
      expect((await read(page, 'debugState')).step).toBe('done');
      await shot('3-done');

      expect(await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'))).toBe(saveBefore);
      expect(problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the bench', async ({ page }) => {
  await page.goto('/moto-preview.html');
  await page.waitForFunction(() => window.__motoPreview?.scene.getScene('MotoSteeringScene')?.debugControls().length > 2);
  const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(100); };
  await key('Enter'); // shows the ring
  for (let i = 0; i < 2; i += 1) await key('Enter'); // reads the setup lines
  await key('Enter'); // shows the ring again
  await key('Enter'); // the first guess has the focus
  for (let i = 0; i < 10; i += 1) await key('ArrowLeft');
  await key('Enter'); // test ride
  for (let i = 0; i < 10; i += 1) await key('ArrowRight');
  await key('Enter');
  expect((await read(page, 'debugState')).step).toBe('name');
  // Walk the ring to the right sentence.
  for (let i = 0; i < 8; i += 1) {
    const focused = await page.evaluate(() => window.__motoPreview.scene.getScene('MotoSteeringScene')._focusId);
    if (focused === 'name_stable_slower') break;
    await key('ArrowDown');
  }
  await key('Enter');
  expect((await read(page, 'debugState')).step).toBe('done');
});
