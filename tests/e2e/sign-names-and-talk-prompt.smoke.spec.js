/**
 * Card #1949 (playtest #1859):
 *  - "Dog Park" and "Neighborhood Map" were on screen twice, in the HUD
 *    pill and painted into the world;
 *  - on Home Street the Talk prompt sat under the "Back to Garage" sign.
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

/** The Talk chips and the garage sign on Home Street, in world pixels. */
function readStreet(page) {
  return page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('StreetBlockScene');
    const sign = s.children.list.find(
      (o) => o.type === 'Container' && o.list.some((c) => c.text === 'Back to Garage'),
    );
    const boxes = sign.list.filter((c) => c.getBounds).map((c) => c.getBounds());
    const signRect = {
      // The caption's pill is Graphics (no bounds): 108 x 22 round the words.
      left: Math.min(sign.x - 54, ...boxes.map((b) => b.x)),
      right: Math.max(sign.x + 54, ...boxes.map((b) => b.right)),
      top: Math.min(sign.y - 104, ...boxes.map((b) => b.y)),
      bottom: Math.max(...boxes.map((b) => b.bottom)),
    };
    const chips = [...s._companions, ...Object.values(s._npcs)]
      .map((c) => c.prompt)
      .filter((p) => p.visible)
      .map((p) => {
        const b = p.getBounds();
        return { left: b.x, right: b.right, top: b.y, bottom: b.bottom };
      });
    return { signRect, chips };
  });
}

const overlaps = (a, b) => a.left < b.right && b.left < a.right
  && a.top < b.bottom && b.top < a.bottom;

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

    test('Home Street Talk prompt is clear of the garage sign', async ({ page }, testInfo) => {
      await open(page, size, 'StreetBlockScene');
      // Where the garage door puts them, then Jamilla at spots round the
      // sign, with Zuzu a talking distance away.
      const spots = [
        null,
        { jx: 40, jy: 324, zx: 130, zy: 324 },
        { jx: 80, jy: 300, zx: 160, zy: 320 },
        { jx: 60, jy: 370, zx: 140, zy: 370 },
        { jx: 100, jy: 250, zx: 180, zy: 260 },
      ];
      for (const [i, spot] of spots.entries()) {
        await page.evaluate((at) => {
          const s = window.__phaserGame.scene.getScene('StreetBlockScene');
          const [jamilla] = s._companions;
          const zuzu = at ? { x: at.zx, y: at.zy } : { x: 120, y: 300 };
          s.player.sprite.body.reset(zuzu.x, zuzu.y);
          jamilla.sprite.setPosition(at ? at.jx : 40, at ? at.jy : 324);
        }, spot);
        await page.waitForTimeout(300);
        await page.screenshot({ path: testInfo.outputPath(`street-${size.name}-${i}.png`) });
        const { signRect, chips } = await readStreet(page);
        expect(chips.length, `spot ${i}: a Talk prompt shows`).toBeGreaterThan(0);
        for (const chip of chips) {
          expect(overlaps(chip, signRect), `spot ${i}: ${JSON.stringify({ chip, signRect })}`).toBe(false);
          expect(chip.left, `spot ${i}: prompt inside the street`).toBeGreaterThanOrEqual(0);
        }
      }
    });
  });
}
