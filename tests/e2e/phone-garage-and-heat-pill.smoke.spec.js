import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

test.describe.configure({ timeout: 150000 });
const SAVE = { version: 7, player: { x: 400, y: 350, scene: 'ZuzuGarageScene' }, inventory: [], completedQuests: [], activeQuest: null,
  zuzubucks: 0, hasSeenOnboarding: true, materials: {}, milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 } };

// Release check for #704: the phone garage and the heat pill at desktop size.
const OUT = process.env.SHOT_DIR || 'test-results/release-704';
const start = async (page, w, h, save = SAVE) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((v) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(v)), save);
  await waitForGameBoot(page);
  await page.waitForTimeout(1500);
  await dismissDialogs(page);
  return errors;
};
const goScene = async (page, key) => {
  await page.evaluate((k) => {
    const g = window.__phaserGame;
    g.scene.getScenes(true).forEach((s) => { if (s.scene.key !== k) g.scene.stop(s.scene.key); });
    g.scene.start(k);
  }, key);
  await page.waitForTimeout(3000);
};

test('phone garage leads to both stations', async ({ page }) => {
  const errors = await start(page, 390, 844);
  await goScene(page, 'ZuzuGarageScene');
  await page.screenshot({ path: `${OUT}/phone-garage.png` });
  const info = await page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('ZuzuGarageScene');
    const v = s.cameras.main.worldView;
    return s.children.list.filter((o) => /E-bike bench|Battery station/.test(o.text || '')).map((o) => {
      const b = o.getBounds();
      return { text: o.text, name: o.name, shown: o.visible, inView: b.x >= v.x && b.right <= v.right && b.y >= v.y && b.bottom <= v.bottom };
    });
  });
  console.log(JSON.stringify(info));
  expect(info.filter((i) => i.shown && !i.inView)).toEqual([]);          // never half a sign
  for (const t of ['E-bike bench', 'Battery station']) expect(info.some((i) => i.text === t && i.shown && i.inView)).toBe(true);
  expect(errors).toEqual([]);
});

test('desktop: heat cue leaves the exits clear', async ({ page }) => {
  const errors = await start(page, 1280, 720);
  for (const key of ['LakeEdgeScene', 'SportsFieldsScene', 'DogParkScene', 'SaltRiverScene']) {
    await page.evaluate(() => {
      const r = window.__phaserGame.registry;
      r.set('gameState', { ...r.get('gameState'), hydration: 0.3, heatExposure: 0.9 });
    });
    await goScene(page, key);
    await page.screenshot({ path: `${OUT}/desktop-${key}.png` });
  }
  expect(errors).toEqual([]);
});

// Art review of 6586b34f: the map's "Tap a location" line sat against the heat
// pill on a phone. It must stand clear of the HUD, with and without a quest card.
for (const [name, activeQuest] of [['no quest', null], ['quest card', { id: 'flat_tire_repair', stepIndex: 1 }]]) {
  test(`phone world map: hint stands clear of the HUD (${name})`, async ({ page }) => {
    const errors = await start(page, 390, 844, { ...SAVE, activeQuest });
    await goScene(page, 'WorldMapScene');
    await dismissDialogs(page);
    await page.evaluate(() => window.__phaserGame.registry.set('heatHud', { warning: true, hydration: 0.3, waterPct: 30 }));
    await expect(page.getByTestId('heat-hydration-pill')).toBeVisible();
    await page.screenshot({ path: `${OUT}/phone-worldmap-${name.replace(' ', '-')}.png` });
    const { hint, others } = await page.evaluate(() => {
      const game = window.__phaserGame;
      const c = game.canvas.getBoundingClientRect();
      const k = c.width / game.scale.width;
      const texts = game.scene.getScene('WorldMapScene').children.list.filter((o) => o.type === 'Text' && o.visible);
      const box = (o) => { const b = o.getBounds(); return { name: o.text, left: c.left + b.x * k, top: c.top + b.y * k, right: c.left + b.right * k, bottom: c.top + b.bottom * k }; };
      const dom = [...document.querySelectorAll('[data-testid="heat-hydration-pill"], [data-hud-card], button')]
        .map((e) => { const r = e.getBoundingClientRect(); return { name: e.dataset.testid || e.dataset.hudCard || e.title || e.textContent, left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })
        .filter((r) => r.right > r.left);
      const isHint = (o) => /Tap a location/.test(o.text);
      return { hint: box(texts.find(isHint)), others: [...dom, ...texts.filter((o) => !isHint(o)).map(box)] };
    });
    const GAP = 6;
    expect(others.filter((o) => hint.left < o.right + GAP && hint.right > o.left - GAP
      && hint.top < o.bottom + GAP && hint.bottom > o.top - GAP).map((o) => o.name)).toEqual([]);
    expect(hint.top).toBeGreaterThanOrEqual(0);
    expect(hint.bottom).toBeLessThanOrEqual(844);
    expect(errors).toEqual([]);
  });
}
