/**
 * Card #204 (QA57-M3): on an upright phone Zuzu and the Home Street sign sat
 * under the title, quest card and toast at Desert Edge's north gate, and the
 * sign's visible left half stood outside the walk-out zone.
 */
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

const SIZES = [{ width: 390, height: 844 }, { width: 768, height: 1024 }];
/** Lowest edge the toast reaches under the HUD cards on a 390px phone. */
const TOAST_BOTTOM = 262;

test.use({ hasTouch: true });

async function boot(page, size, y = 110, x = 530) {
  await page.setViewportSize(size);
  await page.addInitScript((player) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('bikebrowser_game_save', JSON.stringify({
      version: 7,
      player: { ...player, scene: 'DesertEdgeScene' },
      inventory: [],
      completedQuests: ['flat_tire_repair'],
      activeQuest: { id: 'bridge_collapse', stepIndex: 5 },
      zuzubucks: 35,
      hasSeenOnboarding: true,
      materials: {},
      milestones: {},
    }));
  }, { x, y });
  await waitForGameBoot(page);
  await page.evaluate(() => {
    const [live] = window.__phaserGame.scene.getScenes(true);
    if (live.scene.key !== 'DesertEdgeScene') live.scene.start('DesertEdgeScene');
  });
  await page.waitForFunction(() => window.__phaserGame.scene
    .getScene('DesertEdgeScene')?.player?.sprite?.body);
  await expect(page.locator('[data-hud-card="quest"]')).toBeVisible();
  await page.waitForTimeout(1200);
}

/** Screen boxes of the sign, Zuzu (art frame and name) and the HUD. */
function boxes(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('DesertEdgeScene');
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    const onScreen = (o) => {
      const b = o.getBounds();
      return {
        left: canvas.x + (b.x - cam.worldView.x) * cam.zoom,
        top: canvas.y + (b.y - cam.worldView.y) * cam.zoom,
        right: canvas.x + (b.right - cam.worldView.x) * cam.zoom,
        bottom: canvas.y + (b.bottom - cam.worldView.y) * cam.zoom,
      };
    };
    const sign = scene._streetSign;
    // The board: the container's own 184x40, wherever the dodge left it.
    const board = {
      getBounds: () => ({
        x: sign.x - sign.width / 2,
        y: sign.y - sign.height / 2,
        right: sign.x + sign.width / 2,
        bottom: sign.y + sign.height / 2,
      }),
    };
    return {
      sign: onScreen(board),
      zuzu: onScreen(scene.player.container),
      name: onScreen(scene.player.label),
      // The in-world scene name, if it is showing.
      caption: scene.children.list
        .filter((o) => o.visible && o.list?.some((c) => c.text === 'Desert Edge'))
        .map(onScreen),
      hud: [...document.querySelectorAll('[data-hud-card], button')]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width && r.height)
        .map((r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })),
    };
  });
}

const overlaps = (a, b) => a.left < b.right && a.right > b.left
  && a.top < b.bottom && a.bottom > b.top;

const onScene = (page, key) => page.waitForFunction((k) => window.__phaserGame
  .scene.getScenes(true).some((s) => s.scene.key === k), key, { timeout: 8_000 });

for (const size of SIZES) {
  const at = `${size.width}x${size.height}`;

  // The camera follows Zuzu sideways, far enough to scroll the gate out of
  // view; the sign has to stay whole. (Sign only: at the far positions Zuzu's
  // padded art frame can touch the icon rail.)
  for (const x of [100, 690, 900]) {
    test(`${at}: the whole sign stays on screen at the gate (x=${x})`, async ({ page }, info) => {
      await boot(page, size, 60, x);
      const b = await boxes(page);
      await page.screenshot({ path: info.outputPath(`far-${at}-${x}.png`) });
      expect(b.sign.left, 'sign left').toBeGreaterThanOrEqual(0);
      expect(b.sign.right, 'sign right').toBeLessThanOrEqual(size.width);
      expect(b.sign.top, 'sign under the toast').toBeGreaterThanOrEqual(TOAST_BOTTOM);
      expect(b.hud.filter((r) => overlaps(b.sign, r)), 'HUD over sign').toEqual([]);
    });
  }

  for (const x of [380, 530, 600]) {
    test(`${at}: Zuzu and the whole sign are clear of the HUD at the gate (x=${x})`, async ({ page }, info) => {
      await boot(page, size, 60, x);
      const b = await boxes(page);
      await page.screenshot({ path: info.outputPath(`gate-${at}-${x}.png`) });
      for (const key of ['sign', 'zuzu', 'name']) {
        const box = b[key];
        expect(box.left, `${key} left`).toBeGreaterThanOrEqual(0);
        expect(box.right, `${key} right`).toBeLessThanOrEqual(size.width);
        expect(box.top, `${key} under the toast`).toBeGreaterThanOrEqual(TOAST_BOTTOM);
        expect(box.bottom, `${key} bottom`).toBeLessThanOrEqual(size.height);
        expect(b.hud.filter((r) => overlaps(box, r)), `HUD over ${key}`).toEqual([]);
      }
      for (const key of ['zuzu', 'name']) {
        expect(b.caption.filter((r) => overlaps(b[key], r)), `caption over ${key}`).toEqual([]);
      }
    });
  }

  test(`${at}: tapping the sign exits`, async ({ page }) => {
    await boot(page, size);
    const { sign } = await boxes(page);
    await page.touchscreen.tap((sign.left + sign.right) / 2, (sign.top + sign.bottom) / 2);
    await onScene(page, 'StreetBlockScene');
  });
}

test('390x844: holding the up arrow walks out to Home Street', async ({ page }) => {
  await boot(page, SIZES[0]);
  const up = await page.getByRole('button', { name: 'Move up' }).boundingBox();
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: up.x + up.width / 2, y: up.y + up.height / 2 }],
  });
  await onScene(page, 'StreetBlockScene');
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});

test('1280x720: walking north into the left part of the sign exits', async ({ page }) => {
  await boot(page, { width: 1280, height: 720 }, 130, 320);
  await page.keyboard.down('ArrowUp');
  await onScene(page, 'StreetBlockScene');
  await page.keyboard.up('ArrowUp');
});

// The HUD dodge once carried the sign down the screen with the view, until it
// stood under the quest card in open desert, pointing "up" at nothing.
for (const size of [...SIZES, { width: 844, height: 390 }]) {
  const at = `${size.width}x${size.height}`;
  test(`${at}: the sign stays by the gate when Zuzu walks south`, async ({ page }, info) => {
    await boot(page, size);
    const where = () => page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScene('DesertEdgeScene');
      return { y: scene._streetSign.y, zuzu: scene.player.sprite.y };
    });
    const home = await where();
    const seen = [];
    await page.keyboard.down('ArrowDown');
    for (let i = 0; i < 12; i += 1) {
      await page.waitForTimeout(250);
      seen.push(await where());
    }
    await page.keyboard.up('ArrowDown');
    await page.screenshot({ path: info.outputPath(`south-${at}.png`) });
    expect(seen.at(-1).zuzu, 'Zuzu walked south').toBeGreaterThan(home.zuzu + 200);
    expect([...new Set(seen.map((s) => s.y))], 'sign world y').toEqual([home.y]);
  });
}
