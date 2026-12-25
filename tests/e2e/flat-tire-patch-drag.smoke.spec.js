// flat-tire-patch-drag.smoke.spec.js — card #765: a wrong patch drop must not
// leave the patch stuck under the wheel's part zones. Real mouse / real touch.

import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

const VIEWPORTS = [[1440, 900], [1024, 768], [390, 844]];

/** Page coordinates of a point authored in the explainer's layout. */
function pagePoint(page, name) {
  return page.evaluate((key) => {
    const scene = window.__phaserGame.scene.getScene('ExplainerScene');
    const at = scene.layout[key];
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    const sx = canvas.width / scene.scale.width;
    const sy = canvas.height / scene.scale.height;
    return {
      x: canvas.left + ((at.x - cam.worldView.x) * cam.zoom + cam.x) * sx,
      y: canvas.top + ((at.y - cam.worldView.y) * cam.zoom + cam.y) * sy,
    };
  }, name);
}

const sceneState = (page) => page.evaluate(() => {
  const scene = window.__phaserGame.scene.getScene('ExplainerScene');
  return {
    step: scene._stepIndex,
    advancing: scene._advancing,
    patch: { x: scene.patch.x, y: scene.patch.y },
    home: { x: scene.layout.patch.x, y: scene.layout.patch.y },
  };
});

for (const [width, height] of VIEWPORTS) {
  for (const touch of [false, true]) {
    test.describe(`${width}x${height} ${touch ? 'touch' : 'mouse'}`, () => {
      test.use({ viewport: { width, height }, hasTouch: touch });

      test('patch can be dragged again after wrong drops', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.addInitScript(() => {
          localStorage.setItem('bikebrowser_game_save', JSON.stringify({
            version: 6,
            player: { x: 400, y: 350, scene: 'StreetBlockScene' },
            activeQuest: { id: 'flat_tire_repair', stepIndex: 1 },
            hasSeenOnboarding: true,
            gameSettings: { speechEnabled: false, autoSpeak: false },
          }));
        });
        await waitForGameBoot(page);
        await page.evaluate(() => window.__phaserGame.scene.start('StreetBlockScene'));
        await page.waitForFunction(() => window.__phaserGame.scene.isActive('StreetBlockScene'));
        await page.evaluate(() => {
          window.__phaserGame.scene.getScene('StreetBlockScene').scene.launch('ExplainerScene', {
            explainerId: 'flat_tire', returnSceneKey: 'StreetBlockScene',
          });
        });
        await page.waitForFunction(() => window.__phaserGame.scene.getScene('ExplainerScene')?.patch?.active);
        await page.waitForTimeout(300);

        const cdp = touch ? await page.context().newCDPSession(page) : null;
        const send = (type, p) => cdp.send('Input.dispatchTouchEvent', {
          type, touchPoints: p ? [{ x: p.x, y: p.y }] : [],
        });
        const tap = async (name) => {
          const p = await pagePoint(page, name);
          if (touch) await page.touchscreen.tap(p.x, p.y);
          else await page.mouse.click(p.x, p.y);
        };
        const drag = async (from, to) => {
          const a = await pagePoint(page, from);
          const b = await pagePoint(page, to);
          const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
          if (touch) await send('touchStart', a);
          else { await page.mouse.move(a.x, a.y); await page.mouse.down(); }
          await page.waitForTimeout(50);
          for (let i = 1; i <= 8; i += 1) {
            if (touch) await send('touchMove', at(i / 8));
            else await page.mouse.move(at(i / 8).x, at(i / 8).y);
            await page.waitForTimeout(20);
          }
          if (touch) await send('touchEnd');
          else await page.mouse.up();
          await page.waitForTimeout(100);
        };
        const stepIs = (n) => expect.poll(async () => {
          const s = await sceneState(page);
          return !s.advancing && s.step === n;
        }).toBe(true);

        await tap('zone_hole');
        await stepIs(1);
        // The centre of zone_tube is the hub, clear of the puncture zone.
        await tap('zone_tube');
        await stepIs(2);

        // Hub (the reported drop), then other places on the wheel.
        for (const wrong of ['wheel', 'zone_tube', 'label_tube']) {
          await page.evaluate(() => window.__phaserGame.scene.getScene('ExplainerScene').feedbackText.setText(''));
          await drag('patch', wrong);
          // The drop must have reached the game, or "patch is home" proves nothing.
          expect(await page.evaluate(() => window.__phaserGame.scene.getScene('ExplainerScene').feedbackText.text),
            `hint after drop on ${wrong}`).toContain('red puncture');
          const s = await sceneState(page);
          expect(s.step, `drop on ${wrong}`).toBe(2);
          expect(s.patch, `patch after drop on ${wrong}`).toEqual(s.home);
        }

        await drag('patch', 'hole');
        await page.waitForFunction(() => !window.__phaserGame.scene.isActive('ExplainerScene'));
        expect(errors).toEqual([]);
      });
    });
  }
}
