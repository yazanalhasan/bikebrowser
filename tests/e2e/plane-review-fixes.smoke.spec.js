/**
 * Fixes from the 2026-12-25 preview review of the airplane quests, checked on
 * a desktop and on a phone held both ways.
 */
import { test, expect } from '../quietTest.js';

const SIZES = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] };

const open = async (page, id, save) => {
  if (save) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem('seeded')) localStorage.setItem('bikebrowser_plane_preview', s);
      sessionStorage.setItem('seeded', '1');
    }, JSON.stringify(save));
  }
  await page.goto(`/preview-plane?quest=${id}`);
};

const key = (id) => `Plane${id[0].toUpperCase()}${id.slice(1)}Scene`;

const ready = (page, id) => page.waitForFunction((k) => {
  const s = window.__planeGame?.scene.getScene(k);
  return Boolean(s?.sys.isActive() && s._controls?.length && !s._dirty && !s._anim && !s._roll);
}, key(id));

const read = (page, id, field) => page.evaluate(([k, f]) => window.__planeGame.scene.getScene(k)[f], [key(id), field]);

const press = async (page, id, name) => {
  await page.keyboard.press(name);
  await ready(page, id);
};

for (const [size, [width, height]] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport: { width, height }, hasTouch: size !== 'desktop' });

    for (const id of ['runway', 'stall', 'balance', 'drag', 'engine', 'controls']) {
      test(`${id}: no answer looks chosen until a key is pressed`, async ({ page }) => {
        await open(page, id, { plane: { [id]: { introSeen: true, warmedUp: true } } });
        await ready(page, id);
        expect(await read(page, id, '_ring')).toBeNull();
        await press(page, id, 'ArrowDown');
        expect(await read(page, id, '_ring')).toMatch(/^predict_/);
      });
    }

    test('turning never says "you can turn" over a stalled plane', async ({ page }) => {
      const controls = {
        introSeen: true, prediction: 'costs_speed', airspeed: 'slow', deflection: 4,
        seen: { small: true, neat: true, big: true, slowStall: true },
      };
      await open(page, 'controls', { plane: { controls } });
      await ready(page, 'controls');
      const screen = () => page.evaluate(() => {
        const s = window.__planeGame.scene.getScene('PlaneControlsScene');
        const words = s._layer.list.filter((o) => o.type === 'Text').map((o) => o.text);
        return { praised: words.includes('You can turn the plane!'), stalled: words.includes('STALL!') };
      });
      const act = (id) => page.evaluate((wanted) => window.__planeGame.scene.getScene('PlaneControlsScene')
        ._controls.find((c) => c.id === wanted).onClick(), id);
      const press = async (id) => { await act(id); await ready(page, 'controls'); };

      await press('action');                       // stall it, then finish
      await press('name');
      while (await page.evaluate(() => window.__planeGame.scene.getScene('PlaneControlsScene')
        ._controls.some((c) => c.id === 'next'))) await press('next');
      await press('last');
      expect(await screen()).toEqual({ praised: true, stalled: false });

      await press('airspeed_slow');                // stall it again afterwards
      await press('more');
      await press('more');
      await press('action');
      expect(await screen()).toEqual({ praised: false, stalled: true });
    });

    test('the game has the whole screen, with no website bar to leave by', async ({ page }) => {
      await open(page, 'controls');
      await ready(page, 'controls');
      await expect(page.getByTestId('app-header')).toHaveCount(0);
      await expect(page.getByTestId('app-footer')).toHaveCount(0);
      const box = await page.locator('canvas').boundingBox();
      expect([Math.round(box.y), Math.round(box.height)]).toEqual([0, height]);
    });

    for (const id of ['runway', 'stall', 'balance', 'drag', 'engine', 'controls']) {
      test(`${id}: the X button leaves the preview for home`, async ({ page }) => {
        await open(page, id);
        await ready(page, id);
        const at = await page.evaluate((k) => {
          const game = window.__planeGame;
          const s = game.scene.getScene(k);
          const c = s._controls.find((x) => x.id === 'close');
          if (!c) return null;
          const cam = s.cameras.main;
          const box = game.canvas.getBoundingClientRect();
          return {
            x: box.left + (c.x + c.w / 2 - cam.worldView.x) * cam.zoom,
            y: box.top + (c.y + c.h / 2 - cam.worldView.y) * cam.zoom,
            size: Math.min(c.w, c.h) * cam.zoom,
          };
        }, key(id));
        expect(at).not.toBeNull();
        if (size !== 'desktop') expect(at.size).toBeGreaterThanOrEqual(44);
        await page.screenshot({ path: test.info().outputPath('way-out.png') });
        if (process.env.BB_SHOT_DIR) await page.screenshot({ path: `${process.env.BB_SHOT_DIR}/close-${id}-${width}.png` });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        if (size === 'desktop') await page.mouse.click(at.x, at.y);
        else await page.touchscreen.tap(at.x, at.y);
        await expect(page).toHaveURL(/\/$/);
        await expect(page.getByTestId('plane-preview')).toHaveCount(0);
        await expect(page.getByTestId('app-header')).toBeVisible();
      });
    }

    test('a stall warning on the ground says what it means', async ({ page }) => {
      await open(page, 'balance', { plane: { balance: { introSeen: true, prediction: 'tip_up', position: 6 } } });
      await ready(page, 'balance');
      await page.evaluate(() => window.__planeGame.scene.getScene('PlaneBalanceScene')
        ._controls.find((c) => c.id === 'action').onClick());
      await ready(page, 'balance');
      const words = await page.evaluate(() => window.__planeGame.scene.getScene('PlaneBalanceScene')
        ._layer.list.filter((o) => o.type === 'Text').map((o) => o.text.replace(/\s+/g, ' ')));
      expect(words).toContain('STALL!');
      expect(words).toContain('In the air, it stalls.');
      await page.screenshot({ path: test.info().outputPath('ground-stall.png') });
      if (process.env.BB_SHOT_DIR) await page.screenshot({ path: `${process.env.BB_SHOT_DIR}/ground-stall-${width}.png` });
    });

    test('reading the intro by keyboard does not leave an answer ringed', async ({ page }) => {
      await open(page, 'stall');
      await ready(page, 'stall');
      // Show the ring, then turn every page of the intro.
      await press(page, 'stall', 'Enter');
      const onIntro = () => page.evaluate(() => window.__planeGame.scene.getScene('PlaneStallScene')
        ._controls.some((c) => c.id === 'next' || c.id === 'last'));
      while (await onIntro()) await press(page, 'stall', 'Enter');
      expect(await read(page, 'stall', '_ring')).toBeNull();
    });
  });
}
