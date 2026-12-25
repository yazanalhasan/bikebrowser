/**
 * Findings of the 2026-12-25 follow-behind playtest (pass 2), replayed with
 * real touch, mouse and keyboard input. The Phaser handle is only READ.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'playtest-pass2');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });

const KEY = 'bikebrowser_game_save';
const SAVE = {
  version: 8,
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  completedQuests: [],
  activeQuest: null,
  solvedObstacles: [],
  zuzubucks: 0,
  hasSeenOnboarding: true,
  gameSettings: { speechEnabled: false, autoSpeak: false },
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};

const VIEWPORTS = [
  { tag: 'desktop', width: 1280, height: 720, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: true },
  { tag: 'phone', width: 390, height: 844, touch: true },
];

/** Start a session from `save`. A second call replaces it and reloads. */
async function boot(page, save) {
  const sceneKey = save.player.scene;
  await page.addInitScript(([k, s]) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(k, JSON.stringify(s));
      sessionStorage.setItem('seeded', '1');
    }
  }, [KEY, save]);
  await waitForGameBoot(page);
  await page.waitForFunction((k) => window.__phaserGame.scene.getScene(k)?.scene.isActive(), sceneKey);
  await page.waitForTimeout(1200);
  await dismissDialogs(page);
}

const game = (page) => page.evaluate(() => window.__phaserGame.registry.get('gameState'));

async function use(page, vp) {
  if (vp.touch) await page.getByRole('button', { name: 'Talk or use', exact: true }).tap();
  else {
    // Held for a few frames: a loaded machine can miss an instant tap.
    await page.keyboard.down('e');
    await page.waitForTimeout(200);
    await page.keyboard.up('e');
  }
  await page.waitForTimeout(700);
}

/** Press a world point of a scene where it is drawn on screen. */
async function pressWorld(page, vp, sceneKey, point) {
  const p = await page.evaluate(([k, pt]) => {
    const g = window.__phaserGame;
    const cam = g.scene.getScene(k).cameras.main;
    const box = g.canvas.getBoundingClientRect();
    return {
      x: box.left + (pt.x - cam.worldView.x) * cam.zoom * (box.width / g.scale.width),
      y: box.top + (pt.y - cam.worldView.y) * cam.zoom * (box.height / g.scale.height),
    };
  }, [sceneKey, point]);
  if (vp.touch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
}

for (const vp of VIEWPORTS) {
  test.describe(`pass 2 ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });
    // Two boots in one test: more than the default 30 s on a busy machine.
    test.describe.configure({ timeout: 120_000 });

    test('mend the Dog Park fence, keep the wrench, then use it on the chain (#159)', async ({ page, context }) => {
      await boot(page, { ...SAVE, player: { scene: 'DogParkScene', x: 655, y: 250 } });
      await use(page, vp);
      await expect.poll(async () => (await game(page)).solvedObstacles).toContain('broken_fence');
      await shot(page, `${vp.tag}-159-fence`);
      const mended = await game(page);
      expect(mended.inventory).toContain('wrench');

      // The same toolbox, now at Mr. Chen's bike on the wrench step. Leave the
      // first game before seeding: it saves as it goes out of sight.
      await page.goto('about:blank');
      const next = await context.newPage();
      await boot(next, {
        ...mended,
        player: { scene: 'StreetBlockScene', x: 175, y: 525 },
        activeQuest: { id: 'chain_repair', stepIndex: 3 },
      });
      await use(next, vp);
      await expect.poll(async () => (await game(next)).activeQuest?.stepIndex).toBe(4);
      await shot(next, `${vp.tag}-159-chain`);
    });

    test('leaving Lake Edge puts the child at Lake Edge on the map, also after a reload (#160)', async ({ page }) => {
      await boot(page, { ...SAVE, player: { scene: 'LakeEdgeScene', x: 450, y: 560 } });
      await pressWorld(page, vp, 'LakeEdgeScene', { x: 450, y: 686 });
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('OverworldScene')?.scene.isActive());
      await page.waitForTimeout(1200);
      const at = () => page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('OverworldScene').player.sprite;
        return { x: Math.round(s.x), y: Math.round(s.y) };
      });
      expect(await at()).toEqual({ x: 770, y: 220 });
      await shot(page, `${vp.tag}-160-exit`);
      // Opening the game again goes through the title screen.
      await waitForGameBoot(page);
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('OverworldScene')?.scene.isActive());
      await page.waitForTimeout(1200);
      expect(await at()).toEqual({ x: 770, y: 220 });
    });

    test('the Lost Collar dialog is words, not an asset key (#161)', async ({ page }) => {
      await boot(page, { ...SAVE, player: { scene: 'DogParkScene', x: 180, y: 340 } });
      await use(page, vp);
      await expect(page.getByText(/The name on the tag is worn off/)).toBeVisible();
      await shot(page, `${vp.tag}-161-collar`);
      await expect(page.getByText(/act1\./)).toHaveCount(0);
    });

    test('an Extra Patch Kit bought in the shop arrives in the toolbox (#163)', async ({ page }) => {
      await boot(page, { ...SAVE, zuzubucks: 25, player: { scene: 'ZuzuGarageScene', x: 400, y: 350 } });
      const press = (locator) => (vp.touch ? locator.tap() : locator.click());
      await press(page.getByRole('button', { name: '🏪' }));
      const row = page.getByText('Extra Patch Kit', { exact: true }).locator('xpath=ancestor::div[.//button][1]');
      await press(row.getByRole('button'));
      await expect.poll(async () => (await game(page)).zuzubucks).toBe(15);
      await shot(page, `${vp.tag}-163-shop`);
      const after = await game(page);
      expect(after.inventory.filter((i) => i === 'patch_kit')).toHaveLength(2);
      expect(after.upgrades || []).not.toContain('extra_patch_kit');
    });
  });
}
