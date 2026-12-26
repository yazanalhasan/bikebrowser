// On an upright phone the HUD must not sit on a lab rig (card #538).
//
// Art review of bf874316: the toast band at 12.5rem covered the lower part
// of START TEST.
import { expect, test } from '../quietTest.js';

import { bootToScene, shot } from './helpers/touchOnly.js';

const PHONE = { name: '390x844', width: 390, height: 844 };

for (const key of ['ThermalRigScene', 'MaterialLabScene']) {
  test(`${key}: a toast covers no rig control at ${PHONE.name}`, async ({ page }) => {
    await page.setViewportSize({ width: PHONE.width, height: PHONE.height });
    await bootToScene(page, key);
    // The same registry write MCPSystem makes for its quest guidance.
    await page.evaluate(() => window.__phaserGame.registry.set('mcpAlert', {
      id: 'ai_quest', message: 'Continue your adventure.', severity: 'info', time: 0,
    }));
    const toast = page.locator('.game-toast');
    await expect(toast).toBeVisible();
    await shot(page, key, PHONE.name, 2, 'toast-clear-of-controls');

    const box = await toast.boundingBox();
    const leave = await page.getByTestId('leave-scene').boundingBox();
    const controls = await page.evaluate((sceneKey) => {
      const game = window.__phaserGame;
      const scene = game.scene.getScenes(true).find((s) => s.scene.key === sceneKey);
      const cam = scene.cameras.main;
      const canvas = game.canvas.getBoundingClientRect();
      const sx = canvas.width / game.canvas.width;
      const sy = canvas.height / game.canvas.height;
      // START TEST and every other thing a finger can press, in CSS px.
      return scene.children.list
        .filter((o) => o.input?.enabled && o.visible && o.getBounds)
        .map((o) => {
          const b = o.getBounds();
          return {
            name: o === scene._startBtnBg ? 'START TEST' : o.type,
            x: canvas.x + (b.x - cam.worldView.x) * cam.zoom * sx,
            y: canvas.y + (b.y - cam.worldView.y) * cam.zoom * sy,
            width: b.width * cam.zoom * sx,
            height: b.height * cam.zoom * sy,
          };
        });
    }, key);

    expect(controls.map((c) => c.name)).toContain('START TEST');
    const hit = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x
      && a.y < b.y + b.height && a.y + a.height > b.y;
    expect([...controls, { name: 'Leave', ...leave }].filter((c) => hit(box, c))).toEqual([]);
    expect(box.y + box.height).toBeLessThanOrEqual(PHONE.height);
  });
}
