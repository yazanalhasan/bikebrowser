/**
 * Plays a spaceship bench on /ship-preview.html with a real mouse, finger or
 * keyboard. The Phaser handle is only used to READ where a control is and what
 * the scene says. Screenshots go to BB_SHOT_DIR (default test-results/ship).
 * The spec passes in `test` from quietTest.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect } from 'playwright/test';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'ship');

const VIEWS = [
  { name: 'desktop', viewport: { width: 1280, height: 720 }, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
  { name: 'phone-sideways', viewport: { width: 844, height: 390 }, hasTouch: true },
];

/**
 * @param {object} spec
 *   quest, sceneKey
 *   guess       a prediction id
 *   settings    slider positions that show everything the quest must show
 *   wrongName, name
 */
export function playShipBench(test, { quest, sceneKey, guess, settings, wrongName, name, check }) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const read = (page, fn) => page.evaluate(
    ([key, method]) => window.__shipPreview.scene.getScene(key)[method](), [sceneKey, fn],
  );
  const open = async (page) => {
    await page.goto(`/ship-preview.html?quest=${quest}`);
    await page.waitForFunction(
      (key) => window.__shipPreview?.scene.getScene(key)?.debugControls().length > 2, sceneKey,
    );
  };

  for (const view of VIEWS) {
    test.describe(view.name, () => {
      test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

      test('guess, test, name it', async ({ page }) => {
        const problems = [];
        page.on('pageerror', (e) => problems.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
        page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });

        await open(page);
        const saveBefore = await page.evaluate(() => JSON.stringify(window.localStorage));

        const press = async (id) => {
          await expect.poll(async () => (await read(page, 'debugControls')).some((c) => c.id === id && !c.disabled)).toBe(true);
          const c = (await read(page, 'debugControls')).find((k) => k.id === id);
          if (view.hasTouch) await page.touchscreen.tap(c.x, c.y);
          else await page.mouse.click(c.x, c.y);
          await page.waitForTimeout(150);
        };
        // The slider is moved with its own buttons, from the low end.
        const moveTo = async (value) => {
          await press('track_start');
          const from = (await read(page, 'debugState')).setting;
          for (let i = from; i < value; i += 1) await press('more');
          expect((await read(page, 'debugState')).setting).toBe(value);
        };
        const shot = async (n) => {
          await page.waitForTimeout(1600); // let a launch picture finish
          await page.screenshot({ path: path.join(SHOT_DIR, `${quest}-${view.name}-${n}.png`) });
        };

        await shot('1-guess');
        const first = await read(page, 'debugState');
        expect(first.story, 'the story is on screen').not.toBeNull();
        expect(first.story.bottom, 'story above the question').toBeLessThanOrEqual(first.questionY);
        expect(first.questionY, 'question above the choices').toBeLessThan(first.choicesY);
        expect((await read(page, 'debugState')).ring, 'no answer looks chosen').toBeNull();
        await press(`guess_${guess}`);
        for (const [i, value] of settings.entries()) {
          await moveTo(value);
          await press('test');
          const state = await read(page, 'debugState');
          expect(state.tested).toBe(value);
          await check?.(state, value);
          await shot(`2-test${i + 1}`);
        }
        expect((await read(page, 'debugState')).step).toBe('name');
        await shot('3-name');
        await press(`name_${wrongName}`);
        expect((await read(page, 'debugState')).step).toBe('name');
        await press(`name_${name}`);
        expect((await read(page, 'debugState')).step).toBe('done');
        await shot('4-done');

        expect(await page.evaluate(() => JSON.stringify(window.localStorage))).toBe(saveBefore);
        expect(problems).toEqual([]);
      });
    });
  }

  test('keyboard alone finishes the bench', async ({ page }) => {
    await open(page);
    const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(100); };
    await key('Enter'); // shows the ring, presses nothing
    expect((await read(page, 'debugState')).step).toBe('predict');
    expect((await read(page, 'debugState')).ring).toMatch(/^guess_/);
    await key('Enter');
    let at = (await read(page, 'debugState')).setting;
    for (const value of settings) {
      for (; at < value; at += 1) await key('ArrowRight');
      for (; at > value; at -= 1) await key('ArrowLeft');
      await key('Enter');
    }
    expect((await read(page, 'debugState')).step).toBe('name');
    for (let i = 0; i < 8; i += 1) {
      const focused = await page.evaluate((k) => window.__shipPreview.scene.getScene(k)._focusId, sceneKey);
      if (focused === `name_${name}`) break;
      await key('ArrowDown');
    }
    await key('Enter');
    expect((await read(page, 'debugState')).step).toBe('done');
  });
}
