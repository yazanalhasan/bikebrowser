/**
 * Card #949: in the first view after arriving on the neighborhood map, no
 * place icon or name sits under a HUD control.
 */
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs, setViewport } from './helpers/overlapAudit.js';

test.describe.configure({ timeout: 240_000 });

const OUT = process.env.SHOT_DIR || 'test-results/arrival-949';
const SAVE = { version: 7, player: { x: 400, y: 350, scene: 'ZuzuGarageScene' }, inventory: [], completedQuests: [],
  activeQuest: null, zuzubucks: 0, hasSeenOnboarding: true, materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 } };
/** Every scene a child can arrive from, and a first visit. */
const FROM = ['ZuzuGarageScene', 'StreetBlockScene', 'DogParkScene', 'LakeEdgeScene', 'SportsFieldsScene',
  'CommunityPoolScene', 'DesertTrailScene', 'MountainScene', 'CopperMineScene'];

const arrive = async (page, from) => {
  await page.evaluate((prev) => {
    const game = window.__phaserGame;
    game.scene.getScenes(true).forEach((s) => { if (!/Overlay/.test(s.scene.key)) game.scene.stop(s.scene.key); });
    const state = game.registry.get('gameState');
    game.registry.set('gameState', { ...state, player: { x: 400, y: 350, scene: prev } });
    game.scene.start('OverworldScene');
  }, from);
  await page.waitForTimeout(1500);
  await dismissDialogs(page);
  await page.waitForTimeout(500);
};

const covered = (page) => page.evaluate(() => {
  const game = window.__phaserGame;
  const scene = game.scene.getScene('OverworldScene');
  const cam = scene.cameras.main;
  const c = game.canvas.getBoundingClientRect();
  const k = c.width / game.scale.width;
  const box = (name, b) => ({ name,
    left: c.left + (b.x - cam.scrollX) * k, top: c.top + (b.y - cam.scrollY) * k,
    right: c.left + (b.right - cam.scrollX) * k, bottom: c.top + (b.bottom - cam.scrollY) * k });
  const places = scene._locationMarkers.flatMap((m) => [
    box(`${m.sceneDef.name} icon`, m.marker.getBounds()), box(`${m.sceneDef.name} name`, m.label.getBounds())]);
  const controls = [...document.querySelectorAll('button, [role="button"], [data-hud-card]')]
    .map((e) => ({ name: e.getAttribute('aria-label') || e.title || e.textContent.trim().slice(0, 30), r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width >= 8 && r.height >= 8);
  const hits = [];
  for (const p of places) {
    if (p.right <= c.left || p.left >= c.right || p.bottom <= c.top || p.top >= c.bottom) continue;
    for (const { name, r } of controls) {
      if (p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top) hits.push(`${p.name} under ${name}`);
    }
  }
  const z = scene.player.sprite.getBounds();
  return { hits, controls: controls.length,
    player: z.x >= cam.scrollX && z.right <= cam.scrollX + cam.width && z.y >= cam.scrollY && z.bottom <= cam.scrollY + cam.height };
});

const SIZES = [[1280, 720], [1440, 900], [1024, 768], [390, 844]];
// A quest card makes the top-left of the HUD much bigger.
const CASES = SIZES.flatMap(([w, h]) => [[w, h, null], [w, h, { id: 'flat_tire_repair', stepIndex: 1 }]]);
for (const [width, height, activeQuest] of CASES) {
  test(`no place under a HUD control on arrival at ${width}x${height}${activeQuest ? ' with a quest card' : ''}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((s) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)), { ...SAVE, activeQuest });
    await waitForGameBoot(page);
    await setViewport(page, { width, height });
    const bad = [];
    for (const from of FROM) {
      await arrive(page, from);
      const got = await covered(page);
      await page.screenshot({ path: `${OUT}/${width}x${height}${activeQuest ? '-quest' : ''}-from-${from}.png` });
      expect(got.controls).toBeGreaterThan(5);
      if (got.hits.length) bad.push(`${from}: ${got.hits.join('; ')}`);
      if (!got.player) bad.push(`${from}: player off screen`);
    }
    expect(bad).toEqual([]);

    // Walking hands the camera back to the ordinary follow.
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(2500);
    await page.keyboard.up('ArrowDown');
    await page.waitForTimeout(1500);
    const offset = await page.evaluate(() => {
      const o = window.__phaserGame.scene.getScene('OverworldScene').cameras.main.followOffset;
      return Math.abs(o.x) + Math.abs(o.y);
    });
    expect(offset).toBe(0);
    expect(errors).toEqual([]);
  });
}
