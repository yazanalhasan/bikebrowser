// flat-tire-diagram.smoke.spec.js — card #766: real clicks on the rings. The
// hub is not the inner tube, the tire is not the tube, the tube band is.

import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

const VIEWPORTS = [[1440, 900], [1024, 768], [390, 844]];

for (const [width, height] of VIEWPORTS) {
  test(`tube and tire are hit as rings at ${width}x${height}`, async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.setViewportSize({ width, height });
    // A fresh save opens the welcome dialog over the chalk tile.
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
    await page.waitForTimeout(400);

    /** Page coordinates of a layout point, optionally offset from it. */
    const point = (key, dx = 0, dy = 0) => page.evaluate(([k, ox, oy]) => {
      const scene = window.__phaserGame.scene.getScene('ExplainerScene');
      const at = scene.layout[k];
      const cam = scene.cameras.main;
      const canvas = scene.game.canvas.getBoundingClientRect();
      return {
        x: canvas.left + ((at.x + ox - cam.worldView.x) * cam.zoom + cam.x) * (canvas.width / scene.scale.width),
        y: canvas.top + ((at.y + oy - cam.worldView.y) * cam.zoom + cam.y) * (canvas.height / scene.scale.height),
      };
    }, [key, dx, dy]);
    const click = async (p) => { await page.mouse.click(p.x, p.y); await page.waitForTimeout(100); };
    const state = () => page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      return { step: s._stepIndex, advancing: s._advancing, feedback: s.feedbackText.text };
    });
    const stepIs = (n) => expect.poll(async () => {
      const s = await state();
      return !s.advancing && s.step === n;
    }).toBe(true);

    await click(await point('hole'));
    await stepIs(1);

    const outerR = await page.evaluate(() => window.__phaserGame.scene.getScene('ExplainerScene').layout.wheel.outerR);
    for (const [name, p] of [['hub', await point('wheel')], ['tire', await point('wheel', 0, -outerR)]]) {
      await click(p);
      expect((await state()).step, `${name} must not count as the tube`).toBe(1);
    }
    await click(await point('tap_tube'));
    await stepIs(2);
    // Worst case: every callout open at once. Each must hold its own text and
    // stay off the wheel, the title, the step pips and the other callouts.
    const callouts = await page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      s.explainer.elements.forEach((e) => s._showElement(e));
      const { wheel, title, step_pips: pips, panel } = s.layout;
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const box = (cx, cy, w, h) => ({ left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 });
      const inside = (a, b) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
      const boxes = [...s._elementLabels].map(([id, o]) => ({ id, box: o.box, text: o.label.getBounds() }));
      const bad = [];
      for (const [i, c] of boxes.entries()) {
        const b = c.box;
        const t = { left: c.text.left, right: c.text.right, top: c.text.top, bottom: c.text.bottom };
        if (!inside(t, b)) bad.push(`${c.id}: text ${Math.round(t.bottom - t.top)} high spills its box`);
        if (!inside(b, box(panel.x, panel.y, panel.w, panel.h))) bad.push(`${c.id}: leaves the panel`);
        const dx = Math.max(b.left - wheel.x, 0, wheel.x - b.right);
        const dy = Math.max(b.top - wheel.y, 0, wheel.y - b.bottom);
        if (Math.hypot(dx, dy) < wheel.outerR + 16) bad.push(`${c.id}: covers the wheel`);
        if (hit(b, box(title.x, title.y, 310, 46))) bad.push(`${c.id}: covers the title`);
        if (pips.some((p) => hit(b, box(p.x, p.y, (p.r + 2) * 2, (p.r + 2) * 2)))) bad.push(`${c.id}: covers the pips`);
        for (const other of boxes.slice(i + 1)) {
          if (hit(b, other.box)) bad.push(`${c.id}: collides with ${other.id}`);
        }
      }
      return { count: boxes.length, bad };
    });
    expect(callouts).toEqual({ count: 3, bad: [] });
    await page.screenshot({ path: testInfo.outputPath(`diagram-${width}x${height}.png`) });

    const from = await point('patch');
    const to = await point('hole');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
    // Success closes the exercise 750 ms later, so watch every frame.
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('ExplainerScene')
      .feedbackText.text.includes('Marked'), null, { polling: 'raf' });
    const fit = await page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      const { instruction, panel } = s.layout;
      const t = s.feedbackText.getBounds();
      return {
        clearOfInstruction: t.top >= instruction.y + 29, // the box is 58 high
        inPanel: t.bottom <= panel.y + panel.h / 2,
      };
    });
    expect(fit).toEqual({ clearOfInstruction: true, inPanel: true });
    await page.screenshot({ path: testInfo.outputPath(`marked-${width}x${height}.png`) });
    expect(errors).toEqual([]);
  });
}
