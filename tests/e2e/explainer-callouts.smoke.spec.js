// Card #279: the flat-tire callouts stay inside their panels, off the wheel
// and title, at every stage. Real clicks and a real drag.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'StreetBlockScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  completedQuests: [],
  activeQuest: { id: 'flat_tire_repair', stepIndex: 1 },
  zuzubucks: 0,
  hasSeenOnboarding: true,
};

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
];

/** Every problem with the text on screen right now, in design units. */
function problems(page) {
  return page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('ExplainerScene');
    const out = [];
    const rect = (cx, cy, w, h) => ({ l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 });
    const of = (o) => { const b = o.getBounds(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
    const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const inside = (a, b) => a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1;
    const w = s.layout.wheel;
    const R = w.outerR + 16; // tyre stroke and tread
    const onWheel = (a) => Math.hypot(
      Math.max(a.l, Math.min(w.x, a.r)) - w.x,
      Math.max(a.t, Math.min(w.y, a.b)) - w.y,
    ) < R;
    const p = s.layout.panel;
    const panel = rect(p.x, p.y, p.w, p.h);
    const t = s.layout.title;
    const title = rect(t.x, t.y, 310, 46);
    const labels = [...s._elementLabels.entries()];
    labels.forEach(([id, { label, box }], i) => {
      const text = of(label);
      if (!box || !inside(text, rect(box.x, box.y, box.w, box.h))) out.push(`${id}: text spills its box`);
      if (!inside(text, panel)) out.push(`${id}: outside the panel`);
      if (hit(text, title)) out.push(`${id}: on the title`);
      if (onWheel(text)) out.push(`${id}: on the wheel`);
      for (const [other, o] of labels.slice(i + 1)) {
        if (hit(text, of(o.label))) out.push(`${id}: on ${other}`);
      }
    });
    const i = s.layout.instruction;
    const card = rect(i.x, i.y, Math.min(i.w + 48, 620), Math.max(58, s.instructionText.height + 8));
    if (!inside(of(s.instructionText), card)) out.push('instruction spills its card');
    if (!inside(card, panel)) out.push('instruction card outside the panel');
    if (s.feedbackText.text) {
      const f = of(s.feedbackText);
      if (!inside(f, panel)) out.push('feedback outside the panel');
      if (hit(f, card)) out.push('feedback on the instruction card');
    }
    return out;
  });
}

/** Design coordinates to page coordinates, through the overlay camera. */
function toPage(page, key) {
  return page.evaluate((name) => {
    const game = window.__phaserGame;
    const s = game.scene.getScene('ExplainerScene');
    const cam = s.cameras.main;
    const o = s.layout[name];
    const x = (o.x - cam.midPoint.x) * cam.zoom + cam.width / 2;
    const y = (o.y - cam.midPoint.y) * cam.zoom + cam.height / 2;
    const b = game.canvas.getBoundingClientRect();
    return { x: b.left + x * b.width / game.scale.width, y: b.top + y * b.height / game.scale.height };
  }, key);
}

const step = (page) => page.evaluate(() => window.__phaserGame.scene.getScene('ExplainerScene')._stepIndex);

for (const vp of VIEWPORTS) {
  test(`explainer text fits at every stage, ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    }, SAVE);
    await waitForGameBoot(page);
    await page.waitForFunction(() => window.__phaserGame.scene.isActive('StreetBlockScene'));
    await page.evaluate(() => {
      window.__phaserGame.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract();
    });
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('ExplainerScene')?.instructionText?.text);
    await page.waitForTimeout(600);

    const check = async (stage) => {
      await page.waitForTimeout(150);
      expect(await problems(page), stage).toEqual([]);
    };
    const click = async (key) => {
      const at = await toPage(page, key);
      await page.mouse.click(at.x, at.y);
    };

    await check('stage 1');
    await click('hole');
    await expect.poll(() => step(page)).toBe(1);
    await check('stage 2');
    // A point inside the tube ring, clear of the hole.
    await page.mouse.click(...await toPage(page, 'wheel').then(async (c) => {
      const zoom = await page.evaluate(() => window.__phaserGame.scene.getScene('ExplainerScene').cameras.main.zoom);
      return [c.x, c.y - 70 * zoom];
    }));
    await expect.poll(() => step(page)).toBe(2);
    await check('stage 3');

    // The tyre callout is the third one: a tap on the rubber shows it too.
    await page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      s._showElement(s.explainer.elements.find((e) => e.id === 'tire'));
    });
    await check('stage 3, all three callouts');

    const from = await toPage(page, 'patch');
    const to = await toPage(page, 'hole');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await page.mouse.up();
    await check('patched');
  });
}
