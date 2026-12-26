// PR #173 Area 5: BoatQuestScene clicks must not throw, and the phone HUD
// must not cover the Vehicle Lab / Boat Bench close and action controls.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: false },
  { name: 'phone', width: 390, height: 844, touch: true },
];

const LADDER_SAVE = {
  version: 9,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  ebike: { proven: true },
  builds: { ebike: { designKey: 'seed' } },
  motorcycleBench: {
    steering: { prediction: 'turns_slower', runs: [0, 10], named: 'stable_slower' },
    clutch: { prediction: 'ease_out', runs: [0, 5, 10], named: 'little_at_a_time' },
    balancer: { prediction: 'bigger_smoother', runs: [0, 5, 10], named: 'calm_but_heavy' },
    swingarm: { prediction: 'middle_best', runs: [0, 5, 10], named: 'best_between' },
    countersteer: {
      prediction: 'push_left',
      runs: [{ push: 'left', speed: 'road' }, { push: 'right', speed: 'road' }],
      named: 'push_left_go_left',
    },
  },
  carBuild: {
    frame: 'buildable',
    shape: 1,
    quests: Object.fromEntries(['cooling', 'braking', 'suspension', 'stiffness', 'voltage'].map((id) => [id, { named: true }])),
  },
};

function watchProblems(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(msg.text());
  });
  return problems;
}

async function boot(page, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((save) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(save)), LADDER_SAVE);
  await waitForGameBoot(page);
  await page.waitForTimeout(800);
  await dismissDialogs(page);
}

async function openScene(page, key, data = {}) {
  await page.evaluate(([sceneKey, payload]) => {
    const g = window.__phaserGame;
    g.registry.set('dialogEvent', null);
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start(sceneKey, payload);
  }, [key, data]);
  await page.waitForFunction((sceneKey) => window.__phaserGame.scene.isActive(sceneKey), key);
  await page.waitForTimeout(500);
}

async function scenePoint(page, sceneKey, x, y) {
  return page.evaluate(([key, wx, wy]) => {
    const scene = window.__phaserGame.scene.getScene(key);
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    const sx = canvas.width / scene.scale.width;
    const sy = canvas.height / scene.scale.height;
    return {
      x: canvas.left + (wx - cam.worldView.x) * cam.zoom * sx,
      y: canvas.top + (wy - cam.worldView.y) * cam.zoom * sy,
    };
  }, [sceneKey, x, y]);
}

function overlaps(a, b, gap = 2) {
  return a.left < b.right + gap && a.right > b.left - gap
    && a.top < b.bottom + gap && a.bottom > b.top - gap;
}

async function hudBoxes(page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll('button[title], [data-testid="leave-scene"], button[aria-label*="Talk or use"]')];
    return nodes
      .filter((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          name: el.getAttribute('title') || el.getAttribute('aria-label') || el.textContent,
          left: r.left, top: r.top, right: r.right, bottom: r.bottom,
        };
      });
  });
}

async function textBox(page, sceneKey, label) {
  return page.evaluate(([key, wanted]) => {
    const scene = window.__phaserGame.scene.getScene(key);
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    const sx = canvas.width / scene.scale.width;
    const sy = canvas.height / scene.scale.height;
    const obj = scene.children.list.find((o) => o.type === 'Text' && o.text === wanted && o.visible);
    if (!obj) return null;
    const b = obj.getBounds();
    return {
      left: canvas.left + (b.x - cam.worldView.x) * cam.zoom * sx,
      top: canvas.top + (b.y - cam.worldView.y) * cam.zoom * sy,
      right: canvas.left + (b.right - cam.worldView.x) * cam.zoom * sx,
      bottom: canvas.top + (b.bottom - cam.worldView.y) * cam.zoom * sy,
    };
  }, [sceneKey, label]);
}

for (const vp of VIEWPORTS) {
  test.describe(`lab HUD @ ${vp.name} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('BoatQuestScene clicks and taps raise no page errors', async ({ page }) => {
      const problems = watchProblems(page);
      await boot(page, vp);
      await openScene(page, 'BoatQuestScene', { questId: 'hull', returnSceneKey: 'VehicleLabScene' });
      const canvas = page.locator('canvas');
      const box = await canvas.boundingBox();
      const tap = async (x, y) => {
        if (vp.touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        await page.waitForTimeout(200);
      };
      await tap(box.x + box.width / 2, box.y + box.height / 2);
      const close = await page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('BoatQuestScene');
        return { x: s.layout.close.x, y: s.layout.close.y };
      });
      const closePt = await scenePoint(page, 'BoatQuestScene', close.x, close.y);
      // Click the panel, not the close control, so the scene stays up.
      await tap(box.x + 24, box.y + box.height / 2);
      expect(problems.filter((p) => /_onPointer|is not a function/.test(p))).toEqual([]);
      expect(problems).toEqual([]);
      expect(closePt.x).toBeGreaterThan(0);
    });

    test('Vehicle Lab and Boat Bench keep close and Try this clear of the HUD', async ({ page }) => {
      const problems = watchProblems(page);
      await boot(page, vp);

      await openScene(page, 'VehicleLabScene', { returnSceneKey: 'ZuzuGarageScene' });
      await expect(page.getByTitle('Quest Board')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Move up' })).toHaveCount(0);
      const labClose = await textBox(page, 'VehicleLabScene', 'X');
      expect(labClose).toBeTruthy();
      for (const hud of await hudBoxes(page)) {
        expect(overlaps(labClose, hud), `Vehicle Lab X overlaps ${hud.name}`).toBe(false);
      }
      const labClosePt = await scenePoint(page, 'VehicleLabScene',
        ...(await page.evaluate(() => {
          const c = window.__phaserGame.scene.getScene('VehicleLabScene').layout.close;
          return [c.x, c.y];
        })));
      if (vp.touch) await page.touchscreen.tap(labClosePt.x, labClosePt.y);
      else await page.mouse.click(labClosePt.x, labClosePt.y);
      await page.waitForFunction(() => window.__phaserGame.scene.isActive('ZuzuGarageScene'));

      await openScene(page, 'BoatQuestScene', { questId: 'hull', returnSceneKey: 'VehicleLabScene' });
      await expect(page.getByTitle('Quest Board')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Move up' })).toHaveCount(0);
      const boatClose = await textBox(page, 'BoatQuestScene', 'X');
      expect(boatClose).toBeTruthy();
      for (const hud of await hudBoxes(page)) {
        expect(overlaps(boatClose, hud), `Boat Bench X overlaps ${hud.name}`).toBe(false);
      }

      const guess = await page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('BoatQuestScene');
        const box = s.layout.choice_0;
        return { x: box.x, y: box.y };
      });
      const guessPt = await scenePoint(page, 'BoatQuestScene', guess.x, guess.y);
      if (vp.touch) await page.touchscreen.tap(guessPt.x, guessPt.y);
      else await page.mouse.click(guessPt.x, guessPt.y);
      await page.waitForTimeout(300);

      const tryThis = await textBox(page, 'BoatQuestScene', 'Try this');
      expect(tryThis).toBeTruthy();
      for (const hud of await hudBoxes(page)) {
        expect(overlaps(tryThis, hud), `Try this overlaps ${hud.name}`).toBe(false);
      }
      const action = await page.evaluate(() => {
        const a = window.__phaserGame.scene.getScene('BoatQuestScene').layout.action;
        return { x: a.x, y: a.y };
      });
      const actionPt = await scenePoint(page, 'BoatQuestScene', action.x, action.y);
      if (vp.touch) await page.touchscreen.tap(actionPt.x, actionPt.y);
      else await page.mouse.click(actionPt.x, actionPt.y);
      await page.waitForTimeout(300);
      const step = await page.evaluate(() => {
        const state = window.__phaserGame.registry.get('gameState');
        return state?.boatBuild?.quests?.hull?.runs?.length || 0;
      });
      expect(step).toBeGreaterThan(0);
      expect(problems).toEqual([]);
    });
  });
}
