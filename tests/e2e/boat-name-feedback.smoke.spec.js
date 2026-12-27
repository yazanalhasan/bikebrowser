// Board #2044: a wrong "name what the runs showed" answer on a boat bench says
// so, as a region job does, on all eight lessons at the three sizes.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';
import { BOAT_BUILDS, getBoatQuest, SETTING_MIN, SETTING_MAX } from '../../src/renderer/game/systems/boatModel.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: false },
  { name: 'phone', width: 390, height: 844, touch: true },
];
const SHOTS = process.env.BB_SHOTS || 'test-results/boat-name';
const DHOW = BOAT_BUILDS.coastal_dhow;
const REEF = BOAT_BUILDS.reef_boat;
const TRY_AGAIN = 'Not that one. Try again.';
const PROMPT = 'Name what the runs showed.';

const SETTINGS = Array.from({ length: SETTING_MAX - SETTING_MIN + 1 }, (_, i) => SETTING_MIN + i);

/** A lesson guessed and tested, waiting for its name (or already named). */
function lesson(id, named) {
  const quest = getBoatQuest(id);
  const runs = quest.needs.map((outcome) => SETTINGS.find((s) => quest.run(s).outcome === outcome));
  return { prediction: quest.predictions[0], runs, named: named ? quest.name : null };
}

/** A save in which `questId` is at the naming step, with its boat's tier open. */
function saveFor(questId) {
  const lessons = (ids) => Object.fromEntries(ids.map((id) => [id, lesson(id, id !== questId)]));
  return {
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
    boatBuild: { quests: lessons(DHOW.questIds) },
    reefBoatBuild: { quests: REEF.questIds.includes(questId) ? lessons(REEF.questIds) : {} },
  };
}

/** A real click or tap on a layout box of a scene; `along` (0..1) picks a spot on the slider. */
async function press(page, vp, name, { scene: key = 'BoatQuestScene', along = null } = {}) {
  const pt = await page.evaluate(([sceneKey, box, t]) => {
    const scene = window.__phaserGame.scene.getScene(sceneKey);
    const at = scene.layout[box];
    // Just inside the track's ends: a press on the edge pixel itself can miss.
    const world = t === null ? at : { x: at.x + Math.min(0.98, Math.max(0.02, t)) * at.w, y: at.y + at.h / 2 };
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    return {
      x: canvas.left + (world.x - cam.worldView.x) * cam.zoom * (canvas.width / scene.scale.width),
      y: canvas.top + (world.y - cam.worldView.y) * cam.zoom * (canvas.height / scene.scale.height),
    };
  }, [key, name, along]);
  if (vp.touch) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(300);
}

async function openBench(page, questId) {
  await page.evaluate((id) => {
    const g = window.__phaserGame;
    g.registry.set('dialogEvent', null);
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('BoatQuestScene', { questId: id, returnSceneKey: 'VehicleLabScene' });
  }, questId);
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('BoatQuestScene'));
  await page.waitForTimeout(700);
}

/** The try-again line if drawn, with whether it is on screen and clear of the answers. */
const retryLine = (page) => page.evaluate((words) => {
  const scene = window.__phaserGame.scene.getScene('BoatQuestScene');
  const line = scene.children.list.find((o) => o.type === 'Text' && o.visible && o.text.includes(words));
  if (!line) return null;
  const b = line.getBounds();
  const view = scene.cameras.main.worldView;
  const clear = [0, 1, 2].every((i) => {
    const c = scene.layout[`choice_${i}`];
    return b.bottom <= c.y - c.h / 2 || b.top >= c.y + c.h / 2 || b.right <= c.x - c.w / 2 || b.left >= c.x + c.w / 2;
  });
  return { clear, onScreen: b.left >= view.x && b.right <= view.right && b.top >= view.y && b.bottom <= view.bottom };
}, TRY_AGAIN);

const savedLesson = (page, build, questId) => page.evaluate(
  ([key, id]) => JSON.parse(localStorage.getItem('bikebrowser_game_save'))[key].quests[id],
  [build.stateKey, questId],
);

for (const vp of VIEWPORTS) {
  test.describe(`boat bench naming @ ${vp.name} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('by the card steps from the Vehicle Lab: a wrong name says try again', async ({ page }) => {
      const save = saveFor('hull');
      save.boatBuild = { quests: {} };
      await page.addInitScript((s) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)), save);
      await waitForGameBoot(page);
      await page.waitForTimeout(800);
      await dismissDialogs(page);
      await page.evaluate(() => {
        const g = window.__phaserGame;
        g.registry.set('dialogEvent', null);
        g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
        g.scene.start('VehicleLabScene');
      });
      await page.waitForFunction(() => window.__phaserGame.scene.isActive('VehicleLabScene'));
      await page.waitForTimeout(700);

      // Row 4 of the ladder is the coastal dhow.
      await press(page, vp, 'row_4', { scene: 'VehicleLabScene' });
      await page.waitForFunction(() => window.__phaserGame.scene.isActive('BoatQuestScene'));
      await page.waitForTimeout(700);
      await press(page, vp, 'choice_0');
      const quest = getBoatQuest('hull');
      for (const setting of lesson('hull', false).runs) {
        await press(page, vp, 'slider', { along: (setting - SETTING_MIN) / (SETTING_MAX - SETTING_MIN) });
        await press(page, vp, 'action');
      }
      expect(await retryLine(page)).toBeNull();
      await page.screenshot({ path: `${SHOTS}/${vp.name}-steps-1-asked.png` });

      // 'no_change' is 'The hull shape does not matter.', the answer the card tapped.
      await press(page, vp, `choice_${quest.names.indexOf('no_change')}`);
      expect(await retryLine(page)).toEqual({ clear: true, onScreen: true });
      await page.screenshot({ path: `${SHOTS}/${vp.name}-steps-2-wrong.png` });
    });

    for (const build of [DHOW, REEF]) {
      for (const questId of build.questIds) {
        test(`${questId}: a wrong name says try again, the right one is taken`, async ({ page }) => {
          const problems = [];
          page.on('pageerror', (e) => problems.push(e.message));
          page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
          page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
          await page.addInitScript((save) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(save)), saveFor(questId));
          await waitForGameBoot(page);
          await page.waitForTimeout(800);
          await dismissDialogs(page);
          await openBench(page, questId);

          const quest = getBoatQuest(questId);
          const right = quest.names.indexOf(quest.name);
          expect(await retryLine(page)).toBeNull();
          await page.screenshot({ path: `${SHOTS}/${vp.name}-${questId}-before.png` });

          for (const [i, name] of quest.names.entries()) {
            if (name === quest.name) continue;
            await press(page, vp, `choice_${i}`);
            expect(await retryLine(page)).toEqual({ clear: true, onScreen: true });
            expect((await savedLesson(page, build, questId)).named).toBeNull();
          }
          await page.screenshot({ path: `${SHOTS}/${vp.name}-${questId}-wrong.png` });

          // Opening the bench again starts clean.
          await openBench(page, questId);
          expect(await retryLine(page)).toBeNull();

          await press(page, vp, `choice_${(right + 1) % quest.names.length}`);
          await press(page, vp, `choice_${right}`);
          expect(await retryLine(page)).toBeNull();
          expect((await savedLesson(page, build, questId)).named).toBe(quest.name);
          const stillAsking = await page.evaluate((words) => window.__phaserGame.scene.getScene('BoatQuestScene')
            .children.list.some((o) => o.type === 'Text' && o.text.includes(words)), PROMPT);
          expect(stillAsking).toBe(false);
          expect(problems).toEqual([]);
        });
      }
    }
  });
}
