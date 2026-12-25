/**
 * Airplane quests 2-6 on the preview route, played with real clicks: read the
 * intro, predict, try the sliders, read what it means. Three viewports.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'plane-quests');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SIZES = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] };
const KEYS = {
  stall: 'PlaneStallScene',
  balance: 'PlaneBalanceScene',
  drag: 'PlaneDragScene',
  engine: 'PlaneEngineScene',
  controls: 'PlaneControlsScene',
};

const sceneReady = (page, key) => page.waitForFunction((k) => {
  const s = window.__planeGame?.scene.getScene(k);
  return Boolean(s?.sys.isActive() && s._controls?.length && !s._dirty && !s._anim);
}, key);

/** Where a control is on screen, read from the scene; then a real click. */
async function press(page, key, id) {
  const at = await page.waitForFunction(([k, wanted]) => {
    const game = window.__planeGame;
    const scene = game?.scene.getScene(k);
    const c = scene?._controls?.find((x) => x.id === wanted && !x.disabled);
    if (!c || scene._dirty) return null;
    const cam = scene.cameras.main;
    const box = game.canvas.getBoundingClientRect();
    return {
      x: box.left + (c.x + c.w / 2 - cam.worldView.x) * cam.zoom,
      y: box.top + (c.y + c.h / 2 - cam.worldView.y) * cam.zoom,
    };
  }, [key, id]).then((h) => h.jsonValue());
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.mouse.click(at.x, at.y);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

const has = (page, key, id) => page.evaluate(([k, wanted]) => window.__planeGame.scene.getScene(k)
  ._controls.some((c) => c.id === wanted), [key, id]);

async function readBox(page, key) {
  while (await has(page, key, 'next')) await press(page, key, 'next');
  await press(page, key, 'last');
}

const quest = (page, key) => page.evaluate((k) => {
  const s = window.__planeGame.scene.getScene(k);
  return s.quest.get(s.registry.get('gameState'));
}, key);

/** Move the slider to a value with its - and + buttons. */
async function slide(page, key, name, value) {
  for (;;) {
    const now = (await quest(page, key))[name];
    if (now === value) return;
    await press(page, key, now < value ? 'more' : 'less');
  }
}

const said = (page, key) => page.evaluate((k) => (window.__planeGame.scene.getScene(k)._lines || [])
  .map(([, line]) => line).join(' '), key);

async function fly(page, key) {
  await press(page, key, 'action');
  await sceneReady(page, key);
}

/** What each quest asks the child to try, after predicting. */
const PLAYS = {
  stall: async (page, key, shot) => {
    for (const angle of [1, 3, 6]) {
      await slide(page, key, 'angle', angle);
      await fly(page, key);
    }
    await shot('2-stalled');
    await slide(page, key, 'angle', 2);
    expect(await said(page, key)).toContain('Lower the nose');
    await shot('3-recovered');
  },
  balance: async (page, key, shot) => {
    for (const position of [0, 6, 3]) {
      await slide(page, key, 'position', position);
      await fly(page, key);
      await shot(`2-cargo-${position}`);
    }
  },
  drag: async (page, key, shot) => {
    for (const shape of [0, 4, 1]) {
      await slide(page, key, 'shape', shape);
      await fly(page, key);
      await shot(`2-shape-${shape}`);
    }
  },
  engine: async (page, key, shot) => {
    for (const [place, throttle] of [['low', 4], ['high', 1], ['high', 4]]) {
      await press(page, key, `place_${place}`);
      await slide(page, key, 'throttle', throttle);
      await fly(page, key);
    }
    await shot('2-weak');
    await press(page, key, 'plan');
    await press(page, key, 'plan_push');
    await shot('3-plan');
    await press(page, key, 'plan_lighter');
    await sceneReady(page, key);
    expect(await said(page, key)).toContain("we're over");
    await shot('3-cleared');
  },
  controls: async (page, key, shot) => {
    for (const [airspeed, deflection] of [['cruise', 1], ['cruise', 2], ['cruise', 4], ['slow', 4]]) {
      await press(page, key, `airspeed_${airspeed}`);
      await slide(page, key, 'deflection', deflection);
      await fly(page, key);
      await shot(`2-${airspeed}-${deflection}`);
    }
  },
};
const PREDICT = { stall: 'stall', balance: 'tip_up', drag: 'less_room', engine: 'less', controls: 'costs_speed' };

for (const [id, key] of Object.entries(KEYS)) {
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    test(`${id} quest plays through on ${size}`, async ({ page }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/UX audit service/.test(m.text())) problems.push(m.text());
      });
      await page.setViewportSize({ width, height });
      await page.addInitScript(() => localStorage.setItem('bikebrowser_game_save', 'PLAYER'));
      await page.goto(`/preview-plane?quest=${id}`);
      const shot = (label) => page.screenshot({ path: path.join(SHOT_DIR, `${id}-${size}-${label}.png`) });

      await sceneReady(page, key);
      await shot('0-intro');
      await readBox(page, key);
      await sceneReady(page, key);
      await shot('1-predict');
      await press(page, key, `predict_${PREDICT[id]}`);
      await PLAYS[id](page, key, shot);
      await press(page, key, 'name');
      await shot('4-name');
      await readBox(page, key);

      await expect.poll(async () => (await quest(page, key)).done).toBe(true);
      await shot('5-done');
      expect(await page.evaluate(() => localStorage.getItem('bikebrowser_game_save'))).toBe('PLAYER');
      expect(problems).toEqual([]);
    });
  }
}

test('the last quest ends the airplane segment, after all the others', async ({ page }) => {
  const key = KEYS.controls;
  await page.addInitScript(() => {
    const quests = Object.fromEntries(['runway', 'stall', 'balance', 'drag', 'engine']
      .map((id) => [id, { done: true, predictedRight: true }]));
    const controls = {
      introSeen: true, prediction: 'costs_speed', seen: { small: true, neat: true, big: true, slowStall: true },
    };
    localStorage.setItem('bikebrowser_plane_preview', JSON.stringify({ plane: { quests, controls } }));
  });
  await page.goto('/preview-plane?quest=controls');
  await sceneReady(page, key);
  await press(page, key, 'name');
  while (await has(page, key, 'next')) await press(page, key, 'next');
  await page.screenshot({ path: path.join(SHOT_DIR, 'complete-last-line.png') });
  await press(page, key, 'last');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_plane_preview'))
    .spaceship_thrust.complete)).toBe(true);
});

test('each finished quest offers the next one', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bikebrowser_plane_preview', JSON.stringify({
    plane: { quests: { runway: { done: true }, stall: { done: true } } },
  })));
  await page.goto('/preview-plane');
  await sceneReady(page, 'PlaneRunwayScene');
  await press(page, 'PlaneRunwayScene', 'lesson');
  await sceneReady(page, 'PlaneStallScene');
  await press(page, 'PlaneStallScene', 'lesson');
  await sceneReady(page, 'PlaneBalanceScene');
});
