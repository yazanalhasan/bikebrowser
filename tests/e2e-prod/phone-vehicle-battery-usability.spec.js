/**
 * Board #1180 / #1181 — phone usability on the real built app.
 *
 * #1180: every Vehicle Lab and Boat Quest control is at least 44×44 CSS px
 * on desktop 1280×720, tablet 1024×768, and phone 390×844, stays on screen,
 * and does not overlap another control.
 *
 * #1181: Battery Pack overlay text on a 390×844 phone renders at or above
 * the 12 CSS px readable floor.
 *
 * Measurements are computed bounding boxes on the page (canvas scale ×
 * camera zoom), not design-pixel font sizes. Zero console or page errors.
 */
import { expect, test } from '../quietTest.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: false },
  { name: 'phone', width: 390, height: 844, touch: true },
];

const MIN_TAP = 44;
const MIN_TEXT = 12;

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
    quests: Object.fromEntries(['cooling', 'braking', 'suspension', 'stiffness', 'voltage']
      .map((id) => [id, { named: true }])),
  },
};

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  return problems;
}

async function boot(page, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((save) => {
    localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
  }, LADDER_SAVE);
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  const splash = page.getByRole('button', { name: /Start Adventure!|Continue Adventure/ }).first();
  await splash.waitFor({ state: 'visible', timeout: 20_000 });
  if (vp.touch) {
    const box = await splash.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } else {
    await splash.click();
  }
  await page.waitForFunction(() => Boolean(window.__phaserGame), null, { timeout: 40_000 });
  await page.waitForFunction(
    () => window.__phaserGame.scene.scenes.some((s) => s.scene?.isActive?.()),
    null,
    { timeout: 20_000 },
  );
  await page.waitForTimeout(600);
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

async function openBattery(page) {
  await page.evaluate(() => {
    const g = window.__phaserGame;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('ZuzuGarageScene');
  });
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('ZuzuGarageScene'));
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const garage = window.__phaserGame.scene.getScene('ZuzuGarageScene');
    garage.scene.pause('ZuzuGarageScene');
    garage.scene.launch('BatteryPackScene', { returnSceneKey: 'ZuzuGarageScene' });
  });
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('BatteryPackScene'));
  await page.waitForTimeout(600);
}

/** Screen-space boxes for every interactive control and HUD button. */
async function measureControls(page, sceneKey) {
  return page.evaluate((key) => {
    const scene = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === key);
    if (!scene) return { error: `${key} is not running` };
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const r = canvas.getBoundingClientRect();
    const sx = r.width / canvas.width;
    const sy = r.height / canvas.height;
    const zoom = cam.zoom;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const toScreen = (wx, wy) => ({
      x: r.x + ((wx - cam.worldView.x) * zoom) * sx,
      y: r.y + ((wy - cam.worldView.y) * zoom) * sy,
    });

    const controls = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.visible === false || (o.alpha != null && o.alpha <= 0.05)) continue;
        if (o.type === 'Container' && o.list) { walk(o.list); continue; }
        if (!o.input?.enabled) continue;
        const hit = o.input.hitArea;
        const dw = o.displayWidth || 0;
        const dh = o.displayHeight || 0;
        const hw = hit?.width ?? (hit?.radius != null ? hit.radius * 2 : dw);
        const hh = hit?.height ?? (hit?.radius != null ? hit.radius * 2 : dh);
        if (hw < 4 || hh < 4) continue;
        // Full-screen dimmers are not buttons.
        if (hw * zoom * sx > vw * 0.9 && hh * zoom * sy > vh * 0.9) continue;
        const b = o.getBounds();
        const tl = toScreen(b.x, b.y);
        const width = Math.max(hw, b.width) * zoom * sx;
        const height = Math.max(hh, b.height) * zoom * sy;
        controls.push({
          name: (o.text || o.texture?.key || o.type).toString().slice(0, 32),
          x: tl.x, y: tl.y, w: width, h: height,
        });
      }
    };
    walk(scene.children.list);

    document.querySelectorAll('button, [role="button"]').forEach((el) => {
      const b = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return;
      if (b.width < 8 || b.height < 8) return;
      controls.push({
        name: (el.getAttribute('aria-label') || el.textContent || 'button').trim().slice(0, 32),
        x: b.x, y: b.y, w: b.width, h: b.height,
      });
    });

    return { controls, vw, vh, zoom };
  }, sceneKey);
}

async function measureBatteryText(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('BatteryPackScene');
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const r = canvas.getBoundingClientRect();
    const kx = (r.width / canvas.width) * cam.zoom;
    const ky = (r.height / canvas.height) * cam.zoom;
    const texts = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.visible === false || (o.alpha != null && o.alpha <= 0.05)) continue;
        if (o.type === 'Container' && o.list) { walk(o.list); continue; }
        if (o.type !== 'Text' || !String(o.text || '').trim()) continue;
        const font = parseFloat(o.style?.fontSize || '0');
        const b = o.getBounds();
        texts.push({
          text: String(o.text).trim().slice(0, 48).replace(/\n/g, ' '),
          css: font * kx,
          boundsH: b.height * ky,
          x: b.x, y: b.y, w: b.width, h: b.height,
        });
      }
    };
    walk(scene.children.list);
    return { texts, panel: scene.debugPanel(), zoom: cam.zoom };
  });
}

function assertTapTargets(controls, vw, vh, label) {
  const small = controls
    .filter((c) => c.w + 0.5 < MIN_TAP || c.h + 0.5 < MIN_TAP)
    .map((c) => `"${c.name}" ${c.w.toFixed(1)}x${c.h.toFixed(1)}`);
  expect(small, `${label}: controls under ${MIN_TAP} CSS px`).toEqual([]);

  const clipped = controls
    .filter((c) => c.x < -1 || c.y < -1 || c.x + c.w > vw + 1 || c.y + c.h > vh + 1)
    .map((c) => `"${c.name}" at ${c.x.toFixed(0)},${c.y.toFixed(0)} ${c.w.toFixed(0)}x${c.h.toFixed(0)}`);
  expect(clipped, `${label}: controls clipped off-screen`).toEqual([]);

  const overlaps = [];
  for (let i = 0; i < controls.length; i += 1) {
    for (let j = i + 1; j < controls.length; j += 1) {
      const a = controls[i];
      const b = controls[j];
      const ow = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ow > 2 && oh > 2) {
        overlaps.push(`"${a.name}" overlaps "${b.name}" (${ow.toFixed(0)}x${oh.toFixed(0)})`);
      }
    }
  }
  expect(overlaps, `${label}: overlapping controls`).toEqual([]);
}

for (const vp of VIEWPORTS) {
  test.describe(`#1180 #1181 @ ${vp.name} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('Vehicle Lab controls are finger-sized, on screen, and unstacked', async ({ page }) => {
      test.setTimeout(120_000);
      const problems = watchErrors(page);
      await boot(page, vp);
      await openScene(page, 'VehicleLabScene', { returnSceneKey: 'ZuzuGarageScene' });
      const found = await measureControls(page, 'VehicleLabScene');
      expect(found.error).toBeUndefined();
      expect(found.controls.length).toBeGreaterThan(3);
      assertTapTargets(found.controls, found.vw, found.vh, `Vehicle Lab ${vp.name}`);
      expect(problems).toEqual([]);
    });

    test('Boat Quest controls are finger-sized in predict and test steps', async ({ page }) => {
      test.setTimeout(120_000);
      const problems = watchErrors(page);
      await boot(page, vp);
      await openScene(page, 'BoatQuestScene', { questId: 'hull', returnSceneKey: 'VehicleLabScene' });
      let found = await measureControls(page, 'BoatQuestScene');
      expect(found.error).toBeUndefined();
      assertTapTargets(found.controls, found.vw, found.vh, `Boat Quest predict ${vp.name}`);

      const guess = await page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('BoatQuestScene');
        const cam = s.cameras.main;
        const canvas = s.game.canvas.getBoundingClientRect();
        const sx = canvas.width / s.scale.width;
        const sy = canvas.height / s.scale.height;
        const box = s.layout.choice_0;
        return {
          x: canvas.left + (box.x - cam.worldView.x) * cam.zoom * sx,
          y: canvas.top + (box.y - cam.worldView.y) * cam.zoom * sy,
        };
      });
      if (vp.touch) await page.touchscreen.tap(guess.x, guess.y);
      else await page.mouse.click(guess.x, guess.y);
      await page.waitForTimeout(400);

      found = await measureControls(page, 'BoatQuestScene');
      assertTapTargets(found.controls, found.vw, found.vh, `Boat Quest test ${vp.name}`);
      expect(problems).toEqual([]);
    });

    test('Battery Pack text meets the readable floor', async ({ page }) => {
      test.setTimeout(120_000);
      const problems = watchErrors(page);
      await boot(page, vp);
      await openBattery(page);

      const check = async (where) => {
        const { texts } = await measureBatteryText(page);
        expect(texts.length, `${where}: Battery Pack drew text`).toBeGreaterThan(5);
        const floor = vp.name === 'phone' ? MIN_TEXT : 10;
        const tiny = texts
          .filter((t) => t.css + 0.05 < floor)
          .map((t) => `"${t.text}" ${t.css.toFixed(1)} CSS px`);
        expect(tiny, `${where}: text under ${floor} CSS px`).toEqual([]);
      };

      await check(`Battery Pack predict ${vp.name}`);

      const tapControl = async (id) => {
        const c = await page.evaluate((want) => {
          const s = window.__phaserGame.scene.getScene('BatteryPackScene');
          return (s.debugControls() || []).find((x) => x.id === want) || null;
        }, id);
        expect(c, `Battery Pack control ${id}`).toBeTruthy();
        if (vp.touch) await page.touchscreen.tap(c.x, c.y);
        else await page.mouse.click(c.x, c.y);
        await page.waitForTimeout(250);
      };
      await tapControl('pred_v_14_8');
      await tapControl('primary');
      await expect.poll(async () => page.evaluate(() => (
        window.__phaserGame.scene.getScene('BatteryPackScene').debugState().phase
      ))).toBe('play');
      await check(`Battery Pack play ${vp.name}`);
      expect(problems).toEqual([]);
    });
  });
}
