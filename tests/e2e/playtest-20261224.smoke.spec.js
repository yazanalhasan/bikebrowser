/**
 * Findings of the 2026-12-24 follow-behind playtest, replayed with real
 * touch, mouse and keyboard input. The Phaser handle is only READ.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'playtest-20261224');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: [],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};

const VIEWPORTS = [
  { tag: 'desktop', width: 1280, height: 720, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: true },
  { tag: 'phone', width: 390, height: 844, touch: true },
];

async function bootGarage(page) {
  await page.addInitScript((s) => { if (!localStorage.getItem('bikebrowser_game_save')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)); }, SAVE);
  await waitForGameBoot(page);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
  await page.waitForTimeout(1200);
  await dismissDialogs(page);
}

const centre = async (locator) => {
  const b = await locator.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

async function activeScenes(page) {
  return page.evaluate(() => window.__phaserGame.scene.getScenes(true).map((s) => s.scene.key));
}

for (const vp of VIEWPORTS) {
  test.describe(`B1 ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('a press on the movement pad is not also a tap on the world', async ({ page }) => {
      await bootGarage(page);
      await page.evaluate(() => {
        window.__worldPresses = 0;
        window.__phaserGame.scene.getScene('ZuzuGarageScene').input.on('pointerdown', () => { window.__worldPresses += 1; });
      });
      const press = async (p) => {
        if (vp.touch) await page.touchscreen.tap(p.x, p.y);
        else await page.mouse.click(p.x, p.y);
        await page.waitForTimeout(350);
      };
      await press(await centre(page.getByRole('button', { name: 'Move left' })));
      await press(await centre(page.getByRole('button', { name: 'Talk or use', exact: true })));
      expect(await page.evaluate(() => window.__worldPresses)).toBe(0);
      // The control: a tap on the floor itself still reaches the world.
      await press({ x: vp.width / 2, y: vp.height / 2 });
      expect(await page.evaluate(() => window.__worldPresses)).toBeGreaterThan(0);
    });

    test('a mouse drag that ends over the HUD releases the world pointer', async ({ page }) => {
      test.skip(vp.touch, 'a touch ends on the element it started on');
      await bootGarage(page);
      const up = await centre(page.getByRole('button', { name: 'Move up' }));
      await page.mouse.move(vp.width / 2, vp.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(100);
      await page.mouse.move(up.x, up.y, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.__phaserGame.input.mousePointer.isDown)).toBe(false);
    });
  });
}

test.describe('B1 the reported repro', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('walk right, tap up: the child stays in the garage', async ({ page, context }) => {
    await bootGarage(page);
    const cdp = await context.newCDPSession(page);
    const right = await centre(page.getByRole('button', { name: 'Move right' }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] });
    await page.waitForTimeout(900);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(600);
    await shot(page, 'b1-before-up');
    const up = await centre(page.getByRole('button', { name: 'Move up' }));
    await page.touchscreen.tap(up.x, up.y);
    await page.waitForTimeout(1500);
    await shot(page, 'b1-after-up');
    expect(await activeScenes(page)).toContain('ZuzuGarageScene');
  });
});

for (const vp of VIEWPORTS) {
  test.describe(`web pages ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });
    const inside = async (locator) => {
      const b = await locator.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
      return b;
    };

    test('Multiplication Garage: the answer box and Check are on screen and work (#153)', async ({ page }) => {
      await page.goto('/multiplication-trainer');
      const answer = page.getByLabel('Multiplication answer');
      const check = page.getByRole('button', { name: 'Check' });
      await expect(check).toBeVisible();
      await page.waitForTimeout(500);
      await shot(page, `${vp.tag}-multiplication`);
      await inside(answer);
      const b = await inside(check);
      // The page does not open scrolled sideways either.
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
      await answer.fill('999');
      if (vp.touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await expect(page.getByText(/^Not yet\. .*Try the split/)).toBeVisible();
    });
  });
}

test('video search with no query does not spin forever', async ({ page }) => {
  await page.goto('/youtube/search');
  await expect(page.getByPlaceholder('Search for videos...')).toBeVisible();
  await page.waitForTimeout(5000);
  await shot(page, 'youtube-no-query');
  await expect(page.getByText('Finding the best videos for you...')).toHaveCount(0);
  await expect(page.locator('.spinner')).toHaveCount(0);
  // Nothing was searched for, so nothing was "not found" either.
  await expect(page.getByText('No videos found')).toHaveCount(0);
});
