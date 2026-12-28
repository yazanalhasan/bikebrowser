import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';
import { BOAT_QUEST_IDS, getBoatQuest, SETTING_MIN, SETTING_MAX } from '../../src/renderer/game/systems/boatModel.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720, touch: false },
  { name: 'phone', width: 390, height: 844, touch: true },
];
const TRY_AGAIN = 'Not that one. Try again.';
const SETTINGS = Array.from({ length: SETTING_MAX - SETTING_MIN + 1 }, (_, i) => SETTING_MIN + i);

function lesson(id, named) {
  const quest = getBoatQuest(id);
  const runs = quest.needs.map((outcome) => SETTINGS.find((s) => quest.run(s).outcome === outcome));
  return { prediction: quest.predictions[0], runs, named: named ? quest.name : null };
}

function saveFor(questId) {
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
    boatBuild: { quests: Object.fromEntries(BOAT_QUEST_IDS.map((id) => [id, lesson(id, id !== questId)])) },
  };
}

async function press(page, vp, name) {
  const pt = await page.evaluate((box) => {
    const scene = window.__phaserGame.scene.getScene('BoatQuestScene');
    const at = scene.layout[box];
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas.getBoundingClientRect();
    return {
      x: canvas.left + (at.x - cam.worldView.x) * cam.zoom * (canvas.width / scene.scale.width),
      y: canvas.top + (at.y - cam.worldView.y) * cam.zoom * (canvas.height / scene.scale.height),
    };
  }, name);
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

const retryLine = (page) => page.evaluate((words) => {
  const scene = window.__phaserGame.scene.getScene('BoatQuestScene');
  const texts = scene.children.list.filter((o) => o.type === 'Text' && o.visible).map((o) => o.text);
  const line = scene.children.list.find((o) => o.type === 'Text' && o.visible && o.text.includes(words));
  if (!line) return { found: false, texts };
  const b = line.getBounds();
  const view = scene.cameras.main.worldView;
  return { found: true, onScreen: b.left >= view.x && b.right <= view.right && b.top >= view.y && b.bottom <= view.bottom, texts };
}, TRY_AGAIN);

for (const vp of VIEWPORTS) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });
    for (const questId of ['hull', 'sail', 'cargo', 'navigate']) {
      test(questId + ' wrong name says try again', async ({ page }) => {
        await page.addInitScript((save) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(save)), saveFor(questId));
        await waitForGameBoot(page);
        await page.waitForTimeout(800);
        await dismissDialogs(page);
        await openBench(page, questId);
        const quest = getBoatQuest(questId);
        const before = await retryLine(page);
        expect(before.found, JSON.stringify(before.texts)).toBe(false);
        const wrong = quest.names.findIndex((n) => n !== quest.name);
        await press(page, vp, 'choice_' + wrong);
        const after = await retryLine(page);
        expect(after.found, JSON.stringify(after)).toBe(true);
        expect(after.onScreen).toBe(true);
        const named = await page.evaluate((id) => JSON.parse(localStorage.getItem('bikebrowser_game_save')).boatBuild.quests[id].named, questId);
        expect(named).toBeNull();
        const right = quest.names.indexOf(quest.name);
        await press(page, vp, 'choice_' + right);
        const done = await retryLine(page);
        expect(done.found).toBe(false);
        const named2 = await page.evaluate((id) => JSON.parse(localStorage.getItem('bikebrowser_game_save')).boatBuild.quests[id].named, questId);
        expect(named2).toBe(quest.name);
      });
    }
  });
}
