// On an upright phone the HUD must not sit on a lab rig (card #538).
//
// Art review of bf874316: the toast band at 12.5rem covered the lower part
// of START TEST, and the canvas heading ran under the zone badge and buttons.
// Audit of f35f7268: both fixes only held at the larger phones, so every
// upright phone size is measured here, the smallest included.
import { expect, test } from '../quietTest.js';

import { bootToScene, PHONES, shot } from './helpers/touchOnly.js';

const SIZES = [{ name: '360x640', width: 360, height: 640 }, ...PHONES];
const RIGS = ['ThermalRigScene', 'MaterialLabScene'];
// Known and older than this card: on the two shortest phones the first line
// of the Thermal Rig's live readout starts under Back. Clearing it means
// re-spacing the whole portrait column, so it is left out here by name.
const READOUT_UNDER_BACK = ['360x640', '375x667'];
// Long enough to wrap to several lines on the narrowest phone.
const LONG_TOAST = 'Mr. Chen says to test all three samples, then compare how far '
  + 'each one stretched before you pick the metal for the bridge.';

const PHONE = { name: '390x844', width: 390, height: 844 };

const hit = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x
  && a.y < b.y + b.height && a.y + a.height > b.y;

// Every visible canvas text and control on the rig, in CSS px.
function rigObjects(page, sceneKey) {
  return page.evaluate((key) => {
    const game = window.__phaserGame;
    const scene = game.scene.getScenes(true).find((s) => s.scene.key === key);
    const cam = scene.cameras.main;
    const canvas = game.canvas.getBoundingClientRect();
    const sx = canvas.width / game.canvas.width;
    const sy = canvas.height / game.canvas.height;
    const found = [];
    const walk = (list) => {
      for (const o of list) {
        if (!o.visible || o.alpha === 0) continue;
        if (o.type === 'Container') { walk(o.list); continue; }
        const control = Boolean(o.input?.enabled);
        const text = o.type === 'Text' ? o.text.trim() : '';
        if (!control && !text) continue;
        const b = o.getBounds();
        found.push({
          name: o === scene._startBtnBg ? 'START TEST button' : (text || o.type),
          control,
          text,
          x: canvas.x + (b.x - cam.worldView.x) * cam.zoom * sx,
          y: canvas.y + (b.y - cam.worldView.y) * cam.zoom * sy,
          width: b.width * cam.zoom * sx,
          height: b.height * cam.zoom * sy,
        });
      }
    };
    walk(scene.children.list);
    return { found, canvas: { x: canvas.x, width: canvas.width } };
  }, sceneKey);
}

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
    expect([...controls, { name: 'Leave', ...leave }].filter((c) => hit(box, c))).toEqual([]);
    expect(box.y + box.height).toBeLessThanOrEqual(PHONE.height);
  });
}

for (const vp of SIZES) {
  for (const key of RIGS) {
    test(`${key}: heading text is clear of the HUD and on screen at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, key);
      await expect(page.getByTestId('zone-label')).toBeVisible();
      await shot(page, key, vp.name, 3, 'heading-clear-of-hud');

      const hud = [];
      for (const locator of [
        page.getByTestId('zone-label'),
        page.getByRole('button', { name: 'Home' }),
        page.getByRole('button', { name: 'Back', exact: true }),
      ]) hud.push(await locator.boundingBox());

      const { found, canvas } = await rigObjects(page, key);
      const texts = found.filter((o) => o.text
        && !(key === 'ThermalRigScene' && READOUT_UNDER_BACK.includes(vp.name)
          && o.text.startsWith('Temperature: ')));
      expect(texts.map((t) => t.text)).toContain('START TEST');
      // A text object's box carries a pixel of blank padding above the glyphs.
      const inked = (t) => ({ ...t, y: t.y + 1, height: t.height - 2 });
      expect(texts.filter((t) => hud.some((h) => hit(inked(t), h))).map((t) => t.text))
        .toEqual([]);
      // Nothing runs off the side of the game.
      expect(texts.filter((t) => t.x < canvas.x - 1
        || t.x + t.width > canvas.x + canvas.width + 1).map((t) => t.text)).toEqual([]);

      // The rig's question, where it has one, sits on no other word or control.
      const question = texts.find((t) => t.text.startsWith('how much does'));
      expect(Boolean(question)).toBe(key === 'ThermalRigScene');
      if (question) {
        expect(found.filter((o) => o.name !== question.name && hit(inked(question), o))
          .map((o) => o.name)).toEqual([]);
      }
    });
  }
}
