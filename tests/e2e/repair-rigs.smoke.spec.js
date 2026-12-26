// The repair demo scenes, played the way a child plays it: from the
// garage, with a mouse, a finger and a keyboard. Muted by quietTest.js.
//
// BB_RIG_SHOTS=<dir> saves screenshots to look at.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { REPAIR_BUILDS } from '../../src/renderer/game/data/repairRigs.js';

const SHOTS = process.env.BB_RIG_SHOTS || '';
// Every build that has a demo scene.
const DEMOS = [
  { build: 'bicycle', scene: 'BicycleDemoScene', stand: 'interact_practice' },
  { build: 'ebike', scene: 'EbikeDemoScene', stand: 'interact_ebike_stand' },
  { build: 'car', scene: 'CarDemoScene', stand: 'interact_car_stand' },
  { build: 'motorcycle', scene: 'MotorcycleDemoScene', stand: 'interact_motorcycle_stand' },
  { build: 'dhow', scene: 'DhowDemoScene', stand: 'interact_dhow_stand' },
  { build: 'motorboat', scene: 'MotorboatDemoScene', stand: 'interact_motorboat_stand' },
  { build: 'airplane', scene: 'AirplaneDemoScene', stand: 'interact_airplane_stand' },
  { build: 'spaceship', scene: 'SpaceshipDemoScene', stand: 'interact_spaceship_stand' },
];
/** The scene under test; each describe block sets it. */
let SCENE = DEMOS[0].scene;
const rigs = REPAIR_BUILDS.bicycle.rigs;

const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  phone: { width: 390, height: 844 },
  sideways: { width: 844, height: 390 },
};

async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

const activeScenes = (page) => page.evaluate(
  () => window.__phaserGame.scene.getScenes(true).map((s) => s.scene.key),
);

/** Boot to a garage that has finished loading. */
async function boot(page) {
  await waitForGameBoot(page);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.player);
}

/** Start the demo scene directly: no quest, no save set up. */
async function openScene(page, data = {}) {
  await page.evaluate(([key, d]) => {
    const g = window.__phaserGame;
    g.registry.set('dialogEvent', null);
    for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
    g.scene.start(key, d);
  }, [SCENE, data]);
  await page.waitForFunction(([key, id]) => {
    const s = window.__phaserGame.scene.getScene(key);
    return s.scene.isActive() && (s._rigId || null) === id && s._focusables.length > 0;
  }, [SCENE, data.rigId || null]);
  // Let React drop the garage's dialog and d-pad.
  await page.waitForTimeout(600);
}

/** Where a design-space point is on the page. */
function toPage(page, x, y) {
  return page.evaluate(([key, wx, wy]) => {
    const g = window.__phaserGame;
    const cam = g.scene.getScene(key).cameras.main;
    const r = g.canvas.getBoundingClientRect();
    return {
      x: r.x + ((wx - cam.midPoint.x) * cam.zoom + cam.width / 2) * (r.width / cam.width),
      y: r.y + ((wy - cam.midPoint.y) * cam.zoom + cam.height / 2) * (r.height / cam.height),
    };
  }, [SCENE, x, y]);
}

async function tileAt(page, stepId) {
  const p = await page.evaluate(([key, id]) => {
    const t = window.__phaserGame.scene.getScene(key)._tiles.get(id);
    return { x: t.home.x, y: t.home.y };
  }, [SCENE, stepId]);
  return toPage(page, p.x, p.y);
}

async function benchAt(page) {
  const p = await page.evaluate((key) => {
    const b = window.__phaserGame.scene.getScene(key)._bench;
    return { x: b.centerX, y: b.centerY };
  }, SCENE);
  return toPage(page, p.x, p.y);
}

const read = (page) => page.evaluate((key) => {
  const s = window.__phaserGame.scene.getScene(key);
  return {
    done: s.run?.done.length ?? 0,
    complete: Boolean(s.run?.complete),
    hint: s._hint?.text || '',
    concept: s._conceptText?.scene ? s._conceptText.text : '',
  };
}, SCENE);

const doneCount = (page, n) => expect.poll(async () => (await read(page)).done).toBe(n);

/** One step with a mouse. */
async function mouseStep(page, step) {
  const from = await tileAt(page, step.id);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  if (step.action === 'drag') {
    const to = await benchAt(page);
    await page.mouse.move(to.x, to.y, { steps: 8 });
  }
  if (step.action === 'hold') await page.waitForTimeout(1200);
  await page.mouse.up();
}

/** One step with a finger, through the browser's own touch events. */
async function touchStep(page, cdp, step) {
  const from = await tileAt(page, step.id);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: p ? [{ x: p.x, y: p.y }] : [],
  });
  await touch('touchStart', from);
  await page.waitForTimeout(60);
  if (step.action === 'drag') {
    const to = await benchAt(page);
    for (let i = 1; i <= 8; i += 1) {
      await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 });
      await page.waitForTimeout(30);
    }
  }
  if (step.action === 'hold') await page.waitForTimeout(1200);
  await touch('touchEnd');
}

/** One step with the keyboard alone. */
async function keyStep(page, step) {
  const index = await page.evaluate(([key, id]) => window.__phaserGame.scene.getScene(key)
    ._focusables.findIndex((f) => f.stepId === id), [SCENE, step.id]);
  const focus = () => page.evaluate((key) => window.__phaserGame.scene.getScene(key)._focus, SCENE);
  for (let guard = 0; guard < 30 && (await focus()) !== index; guard += 1) {
    await page.keyboard.press('ArrowRight');
  }
  if (step.action === 'hold') {
    await page.keyboard.down('Enter');
    await page.waitForTimeout(1200);
    await page.keyboard.up('Enter');
    return;
  }
  await page.keyboard.press('Enter');
  if (step.action === 'drag') await page.keyboard.press('Enter');
}

test.describe('Bike Practice Corner', () => {
  test.setTimeout(120_000);

  test('a new child finds station one open and the others locked', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await boot(page);
    await openScene(page);
    await shot(page, 'bicycle-desktop-1-stations');
    const open = await page.evaluate((key) => window.__phaserGame.scene.getScene(key)
      ._stations.map((s) => s.open), SCENE);
    expect(open).toEqual([true, false, false]);
  });

  test('wrong order gives a hint and keeps the work; the save is not touched', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await boot(page);
    await openScene(page, { rigId: 'flat_tire' });
    const saved = () => page.evaluate(() => localStorage.getItem('bikebrowser_game_save'));
    const before = await saved();
    const [first, second] = rigs[0].steps;
    const last = rigs[0].steps.at(-1);
    const hold = rigs[0].steps.find((s) => s.action === 'hold');
    await mouseStep(page, first);
    await doneCount(page, 1);
    await mouseStep(page, last);
    await expect.poll(async () => (await read(page)).hint).toBe(second.hint);
    expect((await read(page)).done).toBe(1);
    // A hold let go early does nothing but say so.
    const at = await tileAt(page, hold.id);
    await page.mouse.click(at.x, at.y);
    await expect.poll(async () => (await read(page)).hint).toContain('Keep holding');
    await shot(page, 'bicycle-desktop-3-hint');
    expect(await saved()).toBe(before);
  });

  test('a second go at a rig finishes with its concept too', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await boot(page);
    const rig = rigs[2];
    await openScene(page, { rigId: rig.id });
    for (let go = 0; go < 2; go += 1) {
      for (const [i, step] of rig.steps.entries()) {
        await mouseStep(page, step);
        await doneCount(page, i + 1);
      }
      expect((await read(page)).concept).toBe(rig.concept);
      if (go === 0) {
        // "Practice again", pressed from the keyboard.
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        await shot(page, 'bicycle-desktop-5-focus-ring');
        await page.keyboard.press('Enter', { delay: 60 });
        await doneCount(page, 0);
      }
    }
  });

  // A last step that is "press and hold" puts the finish panel under the finger.
  test('letting go over a finish button does not press it', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await boot(page);
    const rig = rigs[2];
    await openScene(page, { rigId: rig.id });
    for (const [i, step] of rig.steps.entries()) {
      await mouseStep(page, step);
      await doneCount(page, i + 1);
    }
    // "More stations" is the right-hand button of the panel.
    const spot = await page.evaluate((key) => {
      const p = window.__phaserGame.scene.getScene(key).layout.panel;
      return { x: p.x + p.w * 0.75, y: p.y + p.h - 32 };
    }, SCENE);
    const button = await toPage(page, spot.x, spot.y);
    await page.mouse.move(5, 300);
    await page.mouse.down();
    await page.mouse.move(button.x, button.y, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    expect((await read(page)).concept).toBe(rig.concept);
    // A press on the button itself still works.
    await page.mouse.click(button.x, button.y);
    await expect.poll(async () => (await read(page)).concept).toBe('');
  });

  test('turning the phone keeps the work done', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await boot(page);
    await openScene(page, { rigId: rigs[0].id });
    await mouseStep(page, rigs[0].steps[0]);
    await doneCount(page, 1);
    await page.setViewportSize(VIEWPORTS.sideways);
    await expect.poll(() => page.evaluate((key) => window.__phaserGame.scene.getScene(key)._shape, SCENE))
      .toBe('800x380');
    await doneCount(page, 1);
    await mouseStep(page, rigs[0].steps[1]);
    await doneCount(page, 2);
  });
});

for (const demo of DEMOS) {
  test.describe(`${demo.build} demo scene`, () => {
    test.setTimeout(120_000);
    const rigs = REPAIR_BUILDS[demo.build].rigs;
    test.beforeEach(() => { SCENE = demo.scene; });
    test.afterEach(() => { SCENE = DEMOS[0].scene; });

    test('the garage stand opens it, and leaving comes back', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      // Later stands stay hidden until their ladder tier is finished.
      await page.addInitScript(() => {
        const named = (prediction, runs, named) => ({ prediction, runs, named });
        localStorage.setItem('bikebrowser_game_save', JSON.stringify({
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
            steering: named('turns_slower', [0, 10], 'stable_slower'),
            clutch: named('ease_out', [0, 5, 10], 'little_at_a_time'),
            balancer: named('bigger_smoother', [0, 5, 10], 'calm_but_heavy'),
            swingarm: named('middle_best', [0, 5, 10], 'best_between'),
            countersteer: named('push_left', [{ push: 'left', speed: 'road' }, { push: 'right', speed: 'road' }], 'push_left_go_left'),
          },
          carBuild: {
            frame: 'buildable',
            shape: 1,
            quests: Object.fromEntries(['cooling', 'braking', 'suspension', 'stiffness', 'voltage'].map((id) => [id, { named: true }])),
          },
          boatBuild: {
            quests: {
              hull: named('wider_steadier', [1, 5, 9], 'steady_slower'),
              sail: named('bigger_until_gust', [1, 5, 9], 'tradeoff'),
              cargo: named('enough_then_low', [1, 5, 9], 'load_tradeoff'),
              navigate: named('aim_upstream', [1, 6, 10], 'lead_the_current'),
            },
          },
          plane: {
            quests: Object.fromEntries(['runway', 'stall', 'balance', 'drag', 'engine', 'controls'].map((id) => [id, { done: true }])),
          },
          shipBuild: {
            quests: Object.fromEntries(['propellant', 'oxidizer', 'staging', 'heatShield', 'launchWindow'].map((id) => [id, { named: true }])),
          },
        }));
      });
      await boot(page);
      // The welcome, closed the way a child closes it.
      const welcome = page.getByRole('button', { name: /^(Close|Go Outside|Continue)$/ }).first();
      if (await welcome.isVisible().catch(() => false)) await welcome.click();
      await page.evaluate((stand) => {
        const g = window.__phaserGame;
        const garage = g.scene.getScene('ZuzuGarageScene');
        const spot = garage.layout[stand];
        garage.player.sprite.setPosition(spot.x, spot.y);
      }, demo.stand);
      await page.waitForTimeout(900);
      await shot(page, `${demo.build}-desktop-0-garage`);
      await page.keyboard.press('e', { delay: 120 });
      await expect.poll(() => activeScenes(page)).toContain(SCENE);
      await page.waitForTimeout(600);
      await shot(page, `${demo.build}-desktop-1-stations`);
      await expect(page.getByTestId('leave-scene')).toBeVisible();
      await page.getByTestId('leave-scene').click();
      await expect.poll(() => activeScenes(page)).toContain('ZuzuGarageScene');
    });

    for (const [name, viewport] of Object.entries({
      ...VIEWPORTS,
      'small-phone': { width: 375, height: 667 },
      tablet: { width: 820, height: 1180 },
      'tablet-wide': { width: 1180, height: 820 },
    })) {
      test(`every tile is on screen and clear of the leave button at ${name}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await boot(page);
        // The rig with the most tiles of the three.
        for (const rig of rigs) {
          await openScene(page, { rigId: rig.id });
          await shot(page, `${demo.build}-fit-${name}-${rig.id}`);
          const leave = await page.getByTestId('leave-scene').boundingBox();
          for (const step of rig.steps) {
            const corners = await page.evaluate(([key, id]) => {
              const b = window.__phaserGame.scene.getScene(key)._tiles.get(id).tile.getBounds();
              return [b.x, b.y, b.right, b.bottom];
            }, [SCENE, step.id]);
            const a = await toPage(page, corners[0], corners[1]);
            const z = await toPage(page, corners[2], corners[3]);
            expect(a.x, step.id).toBeGreaterThanOrEqual(0);
            expect(z.x, step.id).toBeLessThanOrEqual(viewport.width + 1);
            expect(z.y, step.id).toBeLessThanOrEqual(viewport.height + 1);
            const overlaps = a.x < leave.x + leave.width && z.x > leave.x
              && a.y < leave.y + leave.height && z.y > leave.y;
            expect(overlaps, `${step.id} under the leave button`).toBe(false);
          }
        }
      });
    }

    for (const rig of rigs) {
      test(`${rig.id}: completes with a mouse on a desktop and shows its concept`, async ({ page }) => {
        await page.setViewportSize(VIEWPORTS.desktop);
        await boot(page);
        await openScene(page, { rigId: rig.id });
        await shot(page, `${demo.build}-desktop-2-${rig.id}`);
        if (rig.cardNumber) {
          const bench = await page.evaluate((key) => window.__phaserGame.scene.getScene(key)._doneText.text, SCENE);
          expect(bench).toContain(`Card number: ${rig.cardNumber}`);
        }
        for (const [i, step] of rig.steps.entries()) {
          await mouseStep(page, step);
          await doneCount(page, i + 1);
        }
        const end = await read(page);
        expect(end.complete).toBe(true);
        expect(end.concept).toBe(rig.concept);
        await shot(page, `${demo.build}-desktop-4-${rig.id}-complete`);
      });

      test(`${rig.id}: completes with the keyboard alone`, async ({ page }) => {
        await page.setViewportSize(VIEWPORTS.desktop);
        await boot(page);
        await openScene(page, { rigId: rig.id });
        for (const [i, step] of rig.steps.entries()) {
          await keyStep(page, step);
          await doneCount(page, i + 1);
        }
        expect((await read(page)).concept).toBe(rig.concept);
      });
    }

    for (const size of ['phone', 'sideways']) {
      test.describe(`${size} touch`, () => {
        test.use({ hasTouch: true, isMobile: true, viewport: VIEWPORTS[size] });

        for (const rig of rigs) {
          test(`${rig.id}: completes by finger`, async ({ page, context }) => {
            await boot(page);
            await openScene(page);
            if (rig === rigs[0]) await shot(page, `${demo.build}-${size}-1-stations`);
            await openScene(page, { rigId: rig.id });
            await shot(page, `${demo.build}-${size}-2-${rig.id}`);
            const cdp = await context.newCDPSession(page);
            for (const [i, step] of rig.steps.entries()) {
              await touchStep(page, cdp, step);
              await doneCount(page, i + 1);
            }
            expect((await read(page)).concept).toBe(rig.concept);
            await shot(page, `${demo.build}-${size}-4-${rig.id}-complete`);
          });
        }
      });
    }
  });
}
