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
 * Phone landscape 844×390: Boat Quest keeps `< Back to Vehicle Lab` at
 * least 8 CSS px from every choice and keeps the prompt clear of the
 * water box; Battery Pack play keeps every meter label and text box
 * from overlapping. Tabs stay clear of Home, Back, and the close
 * control; meter rows keep a readable height; footer buttons stay
 * at least 44 CSS px; Boat Quest's panel stays clear of Home and Back.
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
const MIN_GAP = 8;
const LANDSCAPE = { name: 'phone-landscape', width: 844, height: 390, touch: true };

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

function boxesOverlap(a, b, slop = 1) {
  const ow = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ow > slop && oh > slop;
}

function verticalOverlap(a, b) {
  return Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
}

async function measureBoatLandscape(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('BoatQuestScene');
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const r = canvas.getBoundingClientRect();
    const sx = r.width / canvas.width;
    const sy = r.height / canvas.height;
    const zoom = cam.zoom;
    const toScreen = (wx, wy) => ({
      x: r.x + ((wx - cam.worldView.x) * zoom) * sx,
      y: r.y + ((wy - cam.worldView.y) * zoom) * sy,
    });
    const texts = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.visible === false || (o.alpha != null && o.alpha <= 0.05)) continue;
        if (o.type === 'Container' && o.list) { walk(o.list); continue; }
        if (o.type !== 'Text' || !String(o.text || '').trim()) continue;
        const b = o.getBounds();
        const tl = toScreen(b.x, b.y);
        texts.push({
          text: String(o.text).trim().replace(/\n/g, ' '),
          x: tl.x, y: tl.y, w: b.width * zoom * sx, h: b.height * zoom * sy,
        });
      }
    };
    walk(scene.children.list);
    const field = scene.layout.field;
    const ftl = toScreen(field.x, field.y);
    const water = { x: ftl.x, y: ftl.y, w: field.w * zoom * sx, h: field.h * zoom * sy };
    const choices = [0, 1, 2].map((i) => {
      const box = scene.layout[`choice_${i}`];
      const tl = toScreen(box.x - box.w / 2, box.y - box.h / 2);
      return {
        name: `choice ${i + 1}`,
        x: tl.x, y: tl.y, w: box.w * zoom * sx, h: box.h * zoom * sy,
      };
    });
    const leaveEl = document.querySelector('[data-testid="leave-scene"]');
    const lb = leaveEl?.getBoundingClientRect();
    const leave = lb ? {
      name: (leaveEl.innerText || leaveEl.getAttribute('aria-label') || 'Back').trim(),
      x: lb.x, y: lb.y, w: lb.width, h: lb.height,
    } : null;
    const panel = scene.layout.panel;
    const ptl = toScreen(panel.x, panel.y);
    return {
      texts, water, choices, leave, zoom,
      panel: { name: 'panel', x: ptl.x, y: ptl.y, w: panel.w * zoom * sx, h: panel.h * zoom * sy },
    };
  });
}

async function measureBatteryScreenText(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('BatteryPackScene');
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const r = canvas.getBoundingClientRect();
    const sx = r.width / canvas.width;
    const sy = r.height / canvas.height;
    const zoom = cam.zoom;
    const toScreen = (wx, wy) => ({
      x: r.x + ((wx - cam.worldView.x) * zoom) * sx,
      y: r.y + ((wy - cam.worldView.y) * zoom) * sy,
    });
    const texts = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.visible === false || (o.alpha != null && o.alpha <= 0.05)) continue;
        if (o.type === 'Container' && o.list) { walk(o.list); continue; }
        if (o.type !== 'Text' || !String(o.text || '').trim()) continue;
        const b = o.getBounds();
        const tl = toScreen(b.x, b.y);
        texts.push({
          text: String(o.text).trim().slice(0, 48).replace(/\n/g, ' '),
          x: tl.x, y: tl.y, w: b.width * zoom * sx, h: b.height * zoom * sy,
          css: parseFloat(o.style?.fontSize || '0') * zoom * sx,
        });
      }
    };
    walk(scene.children.list);
    return { texts, zoom };
  });
}

async function measureHudNav(page) {
  return page.evaluate(() => [...document.querySelectorAll('button')].map((el) => {
    const b = el.getBoundingClientRect();
    const name = (el.getAttribute('aria-label') || el.textContent || '').trim();
    return { name, x: b.x, y: b.y, w: b.width, h: b.height };
  }).filter((b) => b.w >= 8 && b.h >= 8 && /^(Home|Back)$/.test(b.name)));
}

async function measureBatteryChrome(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('BatteryPackScene');
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const r = canvas.getBoundingClientRect();
    const sx = r.width / canvas.width;
    const sy = r.height / canvas.height;
    const zoom = cam.zoom;
    const toScreen = (wx, wy) => ({
      x: r.x + ((wx - cam.worldView.x) * zoom) * sx,
      y: r.y + ((wy - cam.worldView.y) * zoom) * sy,
    });
    const rect = (x, y, w, h) => {
      const tl = toScreen(x, y);
      return { x: tl.x, y: tl.y, w: w * zoom * sx, h: h * zoom * sy };
    };
    const L = scene.layout;
    const t = L.tabs;
    const tw = t.w / 5;
    const tabs = [0, 1, 2, 3, 4].map((i) => ({
      name: ['1 Series', '2 Parallel', '3 Both', '4 Bike', 'Compare'][i],
      ...rect(t.x + i * tw + t.gap, t.y, tw - 2 * t.gap, t.h),
    }));
    const close = {
      name: 'close',
      ...rect(L.close.x - L.close.r, L.close.y - L.close.r, L.close.r * 2, L.close.r * 2),
    };
    const meters = rect(L.meters.x, L.meters.y, L.meters.w, L.meters.h);
    const controls = (scene.debugControls() || [])
      .filter((c) => ['undo', 'clear', 'primary'].includes(c.id))
      .map((c) => ({ name: c.id, x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h }));
    return {
      tabs, close, meters, controls, zoom,
      rows: L.meters.rows,
      rowCss: {
        big: L.meters.rows.big * zoom * sy,
        small: L.meters.rows.small * zoom * sy,
      },
    };
  });
}

function assertNoOverlap(a, b, label, failures) {
  if (boxesOverlap(a, b, 0)) {
    failures.push(`"${a.name}" overlaps "${b.name}"`);
  }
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

test.describe(`phone landscape ${LANDSCAPE.width}x${LANDSCAPE.height}`, () => {
  test.use({
    viewport: { width: LANDSCAPE.width, height: LANDSCAPE.height },
    hasTouch: LANDSCAPE.touch,
  });

  test('Boat Quest Back clears choices and the prompt clears the water box', async ({ page }) => {
    test.setTimeout(120_000);
    const problems = watchErrors(page);
    await boot(page, LANDSCAPE);
    await openScene(page, 'BoatQuestScene', { questId: 'hull', returnSceneKey: 'VehicleLabScene' });

    const boat = await measureBoatLandscape(page);
    expect(boat.leave, 'Boat Quest Back to Vehicle Lab').toBeTruthy();
    expect(boat.choices).toHaveLength(3);

    const kisses = [];
    for (const choice of boat.choices) {
      if (boxesOverlap(boat.leave, choice, 0)) {
        kisses.push(`"${boat.leave.name}" overlaps ${choice.name}`);
        continue;
      }
      if (verticalOverlap(boat.leave, choice) > 0) {
        const gap = choice.x - (boat.leave.x + boat.leave.w);
        if (gap + 0.05 < MIN_GAP) {
          kisses.push(`"${boat.leave.name}" is ${gap.toFixed(1)} px from ${choice.name} (need ≥${MIN_GAP})`);
        }
      }
    }
    expect(kisses, 'Boat Quest Back vs choices').toEqual([]);

    const prompt = boat.texts.find((t) => /dhow has to stay up/i.test(t.text));
    expect(prompt, 'Boat Quest prompt').toBeTruthy();
    const promptGap = boat.water.y - (prompt.y + prompt.h);
    expect(promptGap, `Boat Quest prompt vs water box gap ${promptGap.toFixed(1)}`).toBeGreaterThanOrEqual(MIN_GAP);

    const found = await measureControls(page, 'BoatQuestScene');
    expect(found.error).toBeUndefined();
    assertTapTargets(found.controls, found.vw, found.vh, 'Boat Quest phone landscape');

    const nav = await measureHudNav(page);
    expect(nav.map((b) => b.name).sort()).toEqual(['Back', 'Home']);
    const panelHits = [];
    for (const btn of nav) assertNoOverlap(boat.panel, btn, 'Boat Quest panel', panelHits);
    expect(panelHits, 'Boat Quest panel vs Home/Back').toEqual([]);

    expect(problems).toEqual([]);
  });

  test('Battery Pack play meter labels and text stay unstacked', async ({ page }) => {
    test.setTimeout(120_000);
    const problems = watchErrors(page);
    await boot(page, LANDSCAPE);
    await openBattery(page);

    const tapControl = async (id) => {
      const c = await page.evaluate((want) => {
        const s = window.__phaserGame.scene.getScene('BatteryPackScene');
        return (s.debugControls() || []).find((x) => x.id === want) || null;
      }, id);
      expect(c, `Battery Pack control ${id}`).toBeTruthy();
      await page.touchscreen.tap(c.x, c.y);
      await page.waitForTimeout(250);
    };
    await tapControl('pred_v_14_8');
    await tapControl('primary');
    await expect.poll(async () => page.evaluate(() => (
      window.__phaserGame.scene.getScene('BatteryPackScene').debugState().phase
    ))).toBe('play');

    const { texts } = await measureBatteryScreenText(page);
    expect(texts.length, 'Battery Pack play drew text').toBeGreaterThan(5);
    const tiny = texts
      .filter((t) => t.css + 0.05 < MIN_TEXT)
      .map((t) => `"${t.text}" ${t.css.toFixed(1)} CSS px`);
    expect(tiny, 'Battery Pack phone landscape text under 12 CSS px').toEqual([]);

    const overlaps = [];
    for (let i = 0; i < texts.length; i += 1) {
      for (let j = i + 1; j < texts.length; j += 1) {
        const a = texts[i];
        const b = texts[j];
        if (boxesOverlap(a, b, 1)) {
          overlaps.push(`"${a.text}" overlaps "${b.text}"`);
        }
      }
    }
    expect(overlaps, 'Battery Pack phone landscape overlapping text').toEqual([]);

    const chrome = await measureBatteryChrome(page);
    const nav = await measureHudNav(page);
    expect(nav.map((b) => b.name).sort()).toEqual(['Back', 'Home']);
    const chromeHits = [];
    for (const tab of chrome.tabs) {
      for (const btn of nav) assertNoOverlap(tab, btn, 'Battery tab', chromeHits);
      assertNoOverlap(tab, chrome.close, 'Battery tab', chromeHits);
    }
    expect(chromeHits, 'Battery Pack tabs vs Home/Back/close').toEqual([]);

    expect(chrome.rowCss.big, 'Battery Pack landscape big meter row').toBeGreaterThanOrEqual(54);
    expect(chrome.rowCss.small, 'Battery Pack landscape small meter row').toBeGreaterThanOrEqual(32);
    expect(chrome.meters.h, 'Battery Pack landscape meters panel').toBeGreaterThanOrEqual(150);

    const meterTexts = texts.filter((t) => /^(VOLTAGE|CAPACITY|ENERGY Wh|MAX AMPS|PACK|V = the push|Ah = stamina|\d+(\.\d+)? V|\d+(\.\d+)? Ah|-)$/.test(t.text));
    expect(meterTexts.length, 'Battery Pack meter labels').toBeGreaterThanOrEqual(6);
    const escaped = meterTexts
      .filter((t) => t.x < chrome.meters.x - 1 || t.y < chrome.meters.y - 1
        || t.x + t.w > chrome.meters.x + chrome.meters.w + 1
        || t.y + t.h > chrome.meters.y + chrome.meters.h + 1)
      .map((t) => `"${t.text}" leaves the meters panel`);
    expect(escaped, 'Battery Pack meter text inside meters').toEqual([]);

    const shortFooter = chrome.controls
      .filter((c) => c.w + 0.5 < MIN_TAP || c.h + 0.5 < MIN_TAP)
      .map((c) => `"${c.name}" ${c.w.toFixed(1)}x${c.h.toFixed(1)}`);
    expect(shortFooter, 'Battery Pack landscape footer under 44 CSS px').toEqual([]);

    expect(problems).toEqual([]);
  });
});
