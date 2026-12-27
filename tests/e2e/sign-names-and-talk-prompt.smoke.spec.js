/**
 * Card #1949 (playtest #1859):
 *  - "Dog Park" and "Neighborhood Map" were on screen twice, in the HUD
 *    pill and painted into the world.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport, dismissDialogs } from './helpers/overlapAudit.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'phone', width: 390, height: 844 },
];

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: [],
  activeQuest: null,
  upgrades: [],
  zuzubucks: 0,
  reputation: 0,
  hasSeenOnboarding: true,
  journal: [],
  materials: {},
  milestones: {},
  discovery: {},
};

/** Boot, then open `scene` the way a walk through a door does. */
async function open(page, size, scene) {
  await page.addInitScript((save) => {
    localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    localStorage.setItem('bikebrowser_onboarded', '1');
  }, SAVE);
  await page.setViewportSize(size);
  await waitForGameBoot(page);
  await setViewport(page, size);
  await page.waitForTimeout(1200);
  await page.evaluate((key) => {
    const game = window.__phaserGame;
    game.scene.scenes.find((s) => s.scene.isActive()).scene.start(key);
  }, scene);
  await page.waitForFunction((key) => {
    const s = window.__phaserGame.scene.getScene(key);
    return s?.scene.isActive() && Boolean(s.player);
  }, scene);
  await dismissDialogs(page);
  await page.waitForTimeout(800);
}

/** How many visible places write `name`: world text plus DOM text. */
async function countName(page, scene, name) {
  const world = await page.evaluate(([key, text]) => {
    const s = window.__phaserGame.scene.getScene(key);
    return s.children.list.filter(
      (o) => o.type === 'Text' && o.visible && o.text.includes(text),
    ).length;
  }, [scene, name]);
  const dom = await page.getByText(name, { exact: true }).filter({ visible: true }).count();
  return { world, dom };
}

for (const size of SIZES) {
  test.describe(`${size.name} ${size.width}x${size.height}`, () => {
    for (const [scene, name] of [
      ['DogParkScene', 'Dog Park'],
      ['OverworldScene', 'Neighborhood Map'],
    ]) {
      test(`"${name}" is written once`, async ({ page }, testInfo) => {
        await open(page, size, scene);
        await page.screenshot({ path: testInfo.outputPath(`${scene}-${size.name}.png`) });
        const n = await countName(page, scene, name);
        expect(n, JSON.stringify(n)).toEqual({ world: 0, dom: 1 });
      });
    }
  });
}
