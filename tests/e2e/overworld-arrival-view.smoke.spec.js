/**
 * Card #949: in the first view after arriving on the neighborhood map, no
 * place icon or name sits under a HUD control or is cut by the screen edge,
 * and all of Zuzu is clear of both, with no marker drawn over him.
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
  // A hot day: the heat pill is part of the HUD, and comes up after arrival.
  await page.evaluate((id) => {
    const { registry } = window.__phaserGame;
    registry.set('heatHud', { warning: true, waterPct: 80, hydration: 0.8 });
    // ...and so is the toast that announces it, over the play area.
    registry.set('mcpAlert', { id, severity: 'warning',
      message: 'Extreme heat (80% water)! Step into tree shade, go indoors, or use Prickly Pear / Hydration Jelly in Pack.' });
  }, `heat_warning_${from}`);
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
  // Zuzu's painted pixels, read off the texture: the sprite cell is mostly clear.
  const art = scene.player._avatar.sprite;
  const { name: frame, width: fw, height: fh } = art.frame;
  let [x0, y0, x1, y1] = [fw, fh, 0, 0];
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      if (game.textures.getPixelAlpha(x, y, art.texture.key, frame) <= 8) continue;
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
    }
  }
  const s = scene.player.container.scaleY;
  const left = scene.player.container.x - art.displayOriginX * s;
  const top = scene.player.container.y - art.displayOriginY * s;
  const drawn = { x: left + x0 * s, right: left + x1 * s, y: top + y0 * s, bottom: top + y1 * s };
  const zuzu = [box('Zuzu', drawn), box('Zuzu name', scene.player.label.getBounds())];
  const controls = [...document.querySelectorAll('button, [role="button"], [data-hud-card], [data-testid="heat-hydration-pill"]')]
    .map((e) => ({ name: e.getAttribute('aria-label') || e.title || e.textContent.trim().slice(0, 30), r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width >= 8 && r.height >= 8);
  const hits = [];
  for (const p of [...places, ...zuzu]) {
    if (p.right <= c.left || p.left >= c.right || p.bottom <= c.top || p.top >= c.bottom) continue;
    for (const { name, r } of controls) {
      if (p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top) hits.push(`${p.name} under ${name}`);
    }
  }
  const cut = [...places, ...zuzu].filter((p) => {
    const seen = p.right > c.left && p.left < c.right && p.bottom > c.top && p.top < c.bottom;
    return seen && (p.left < c.left - 0.5 || p.right > c.right + 0.5 || p.top < c.top - 0.5 || p.bottom > c.bottom + 0.5);
  }).map((p) => p.name);
  const player = zuzu.every((p) => p.right > c.left && p.left < c.right && p.bottom > c.top && p.top < c.bottom);
  // Markers are drawn over the characters, so none may sit on Zuzu.
  const prompts = scene._locationMarkers.filter((m) => m.prompt.visible)
    .map((m) => box(`${m.sceneDef.name} prompt`, m.prompt.getBounds()));
  const buried = [...places, ...prompts].flatMap((p) => zuzu
    .filter((z) => p.left < z.right && p.right > z.left && p.top < z.bottom && p.bottom > z.top)
    .map((z) => `${p.name} over ${z.name}`));
  const toasts = [...document.querySelectorAll('[data-toast]')].map((t) => t.getBoundingClientRect());
  for (const t of toasts) {
    for (const z of zuzu) {
      if (z.left < t.right && z.right > t.left && z.top < t.bottom && z.bottom > t.top) buried.push(`toast over ${z.name}`);
    }
  }
  return { hits, cut, buried, controls: controls.length, player, toasts: toasts.length };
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
      await expect(page.getByTestId('heat-hydration-pill')).toBeVisible();
      expect(got.toasts).toBeGreaterThan(0);
      if (got.hits.length) bad.push(`${from}: ${got.hits.join('; ')}`);
      if (got.cut.length) bad.push(`${from}: cut by the edge: ${got.cut.join(', ')}`);
      if (got.buried.length) bad.push(`${from}: ${got.buried.join('; ')}`);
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

test('leaving through an exit lands on the authored spawn, and a reload keeps it', async ({ page }) => {
  const save = { ...SAVE, player: { x: 400, y: 300, scene: 'DogParkScene' } };
  // Seeded once only, so the reload reads what the game wrote.
  await page.addInitScript((s) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s));
    sessionStorage.setItem('seeded', '1');
  }, save);
  await waitForGameBoot(page);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('DogParkScene')?._exits?.length);
  await dismissDialogs(page);
  await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('DogParkScene');
    const exit = scene._exits.find((e) => e.targetScene === 'OverworldScene');
    scene.player.sprite.body.reset(exit.zone.x, exit.zone.y);
  });

  const where = async () => {
    await page.waitForFunction(() => window.__phaserGame.scene.isActive('OverworldScene')
      && window.__phaserGame.scene.getScene('OverworldScene').player);
    await page.waitForTimeout(1000);
    return page.evaluate(() => {
      const game = window.__phaserGame;
      const scene = game.scene.getScene('OverworldScene');
      const at = scene.layout.spawn_fromDogPark;
      const { x, y } = scene.player.sprite;
      return { x: Math.round(x), y: Math.round(y), at: { x: at.x, y: at.y },
        saved: game.registry.get('gameState').player };
    });
  };
  const first = await where();
  expect({ x: first.x, y: first.y }).toEqual(first.at);
  expect(first.saved).toEqual({ ...first.at, scene: 'OverworldScene' });

  await page.reload();
  await waitForGameBoot(page);
  const again = await where();
  expect({ x: again.x, y: again.y }).toEqual(first.at);
});
