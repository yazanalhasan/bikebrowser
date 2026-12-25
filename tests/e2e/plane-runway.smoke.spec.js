/**
 * Airplane quest 1 on the preview route, played with real clicks and keys:
 * predict, try the low valley, run off the end up high, find the runway that
 * flies and keeps the farms, read what it means. Three viewports, no errors.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'plane-runway');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SIZES = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] };

const state = (page) => page.evaluate(() => window.__planeGame.registry.get('gameState'));

/** Where a control is on screen, read from the scene; then a real click. */
async function press(page, id) {
  const at = await page.waitForFunction((wanted) => {
    const game = window.__planeGame;
    const scene = game?.scene.getScene('PlaneRunwayScene');
    const c = scene?._controls?.find((x) => x.id === wanted && !x.disabled);
    if (!c || scene._dirty) return null;
    const cam = scene.cameras.main;
    const box = game.canvas.getBoundingClientRect();
    return {
      x: box.left + (c.x + c.w / 2 - cam.worldView.x) * cam.zoom,
      y: box.top + (c.y + c.h / 2 - cam.worldView.y) * cam.zoom,
      h: c.h * cam.zoom,
    };
  }, id).then((h) => h.jsonValue());
  // Phaser takes a new button into its input list on the next frame.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.mouse.click(at.x, at.y);
}

for (const [name, [width, height]] of Object.entries(SIZES)) {
  test(`runway quest plays through on ${name}`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/UX audit service/.test(m.text())) problems.push(m.text());
    });
    await page.setViewportSize({ width, height });
    // A player's save that the preview must leave exactly as it was.
    await page.addInitScript(() => localStorage.setItem('bikebrowser_game_save', 'PLAYER'));
    await page.goto('/preview-plane');
    const shot = (label) => page.screenshot({ path: path.join(SHOT_DIR, `${name}-${label}.png`) });

    await page.waitForFunction(() => window.__planeGame?.scene.getScene('PlaneRunwayScene')?._controls?.length);
    await shot('1-predict');
    await press(page, 'predict_longer');

    const flyAt = async (place, length) => {
      await press(page, `place_${place}`);
      for (;;) {
        const now = (await state(page)).plane.runway.length ?? 1;
        if (now === length) break;
        await press(page, now < length ? 'longer' : 'shorter');
        await page.waitForFunction((was) => window.__planeGame.registry.get('gameState').plane.runway.length !== was, now);
      }
      await press(page, 'takeoff');
      await page.waitForFunction(() => {
        const s = window.__planeGame.scene.getScene('PlaneRunwayScene');
        return !s._roll && s._result && !s._dirty;
      });
    };

    await flyAt('low', 3);
    await flyAt('high', 3);
    await shot('2-ran-off');
    await flyAt('high', 8);
    await shot('3-too-costly');
    await flyAt('high', 5);
    await shot('4-good');
    await press(page, 'name');
    await shot('5-name');
    await press(page, 'gotit');

    await expect.poll(async () => (await state(page)).plane.quests.runway?.done).toBe(true);
    await shot('6-done');
    expect(await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'))).toBe('PLAYER');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_plane_preview')));
    expect(saved.spaceship_thrust.complete).toBe(false);
    expect(saved.spaceship_thrust.lessons.runway.predictedRight).toBe(true);
    expect(problems).toEqual([]);
  });
}

test('the keyboard alone can predict and take off', async ({ page }) => {
  await page.goto('/preview-plane');
  await page.waitForFunction(() => window.__planeGame?.scene.getScene('PlaneRunwayScene')?._controls?.length);
  await page.keyboard.press('Enter'); // shows the ring, chooses nothing
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).plane?.runway?.prediction).toBe('longer');

  // Walk the focus to "Take off!"; it must still be there after the run.
  const focused = () => page.evaluate(() => {
    const s = window.__planeGame.scene.getScene('PlaneRunwayScene');
    return !s._roll && !s._dirty ? s._controls[s._focusIndex]?.id : null;
  });
  await expect.poll(async () => {
    if (await focused() === 'takeoff') return true;
    await page.keyboard.press('Tab');
    return false;
  }).toBe(true);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).plane.runway.seen.lowFlew).toBe(false);
  await expect.poll(focused).toBe('takeoff');
});
