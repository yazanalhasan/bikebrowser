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
  await expect(page.getByText('Searching for:')).toBeHidden();
});

/** Stand Zuzu by a garage station (setup only), press E, and wait for its controls. */
async function openStation(page, id, key) {
  const objects = JSON.parse(fs.readFileSync(path.join('public', 'layouts', 'ebike-garage.layout.json'), 'utf8')).objects;
  const at = id === 'interact_battery'
    ? { x: objects[id].x - 36, y: objects[id].y + 20 }
    : { x: objects[id].x, y: objects[id].y };
  await bootGarage(page);
  await page.evaluate(({ x, y }) => window.__phaserGame.scene.getScene('ZuzuGarageScene').player.sprite.body.reset(x, y), at);
  await page.waitForTimeout(400);
  await dismissDialogs(page);
  await page.keyboard.press('e', { delay: 150 });
  await page.waitForFunction((k) => window.__phaserGame.scene.getScene(k)?.scene.isActive(), key, { timeout: 8000 });
  await page.waitForTimeout(600);
}

async function control(page, key, id, touch) {
  const find = () => page.evaluate(([k, i]) => window.__phaserGame.scene.getScene(k).debugControls().find((c) => c.id === i) || null, [key, id]);
  await expect.poll(async () => Boolean(await find()), { timeout: 8000, message: `control ${id}` }).toBe(true);
  const c = await find();
  if (touch) await page.touchscreen.tap(c.x, c.y);
  else await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(250);
}

for (const vp of VIEWPORTS) {
  test.describe(`garage stations ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('Proving Run: the later of two tied hottest segments can be logged (#151)', async ({ page }) => {
      const bench = 'EbikeBenchScene';
      await openStation(page, 'interact_ebike', bench);
      await control(page, bench, 'opt_capacity_ah9', vp.touch);
      await page.keyboard.press('2');
      await control(page, bench, 'primary', vp.touch);
      await page.keyboard.press('3');
      await control(page, bench, 'assist_3_eco', vp.touch);
      await control(page, bench, 'primary', vp.touch);
      await shot(page, `${vp.tag}-bench-ridden`);
      await control(page, bench, 'log_3', vp.touch);
      await shot(page, `${vp.tag}-bench-logged`);
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')).ebike.proven)).toBe(true);
    });

    test('battery workshop: a shorted cell is called a short circuit and the text fits', async ({ page }) => {
      const pack = 'BatteryPackScene';
      await openStation(page, 'interact_battery', pack);
      await control(page, pack, 'pred_v_14_8', vp.touch);
      await control(page, pack, 'primary', vp.touch);
      await control(page, pack, 'term_c1_p', vp.touch);
      await control(page, pack, 'term_c1_m', vp.touch);
      await page.waitForTimeout(600);
      await shot(page, `${vp.tag}-battery-short`);
      const { rects, panel } = await page.evaluate((k) => {
        const s = window.__phaserGame.scene.getScene(k);
        return { rects: s.debugTextRects(), panel: s.debugPanel() };
      }, pack);
      // debugTextRects cuts each string at 40 characters, so match the opening of the note.
      const note = rects.find((r) => r.text.startsWith('One cell has its own plus'));
      expect(note, 'the short-circuit note').toBeTruthy();
      expect(note.y + note.h).toBeLessThanOrEqual(panel.y + panel.h + 1);
      for (const r of rects.filter((q) => q !== note)) {
        const ox = Math.min(r.x + r.w, note.x + note.w) - Math.max(r.x, note.x);
        const oy = Math.min(r.y + r.h, note.y + note.h) - Math.max(r.y, note.y);
        expect(ox > 3 && oy > 3, `note overlaps "${r.text}"`).toBe(false);
      }
    });
  });
}
