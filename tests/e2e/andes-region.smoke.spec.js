/**
 * Mexico & Andes (#257 to #263, #509) in a real browser, real input only: the
 * first-visit legend, the three landmark zones, the three guides' quests,
 * Jamilla's herd job (#303, #304), the upgrade tab on the garage bench, and Anatolia shown locked on the map.
 * Three viewports, each with 0 console, page and HTTP errors.
 * Run with VITE_E2E_HANDLE=true. Screenshots go to BB_SHOT_DIR.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import {
  seed, watchErrors, ignorable, bootToMap, altiplano, saved, walkPath, dialogBox, choose, expectDialog,
  closeDialog, interact, learnPhrase, enterFromMap, shot as shotTo,
} from './helpers/altiplanoPlay.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'andes-region');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page, name) => shotTo(page, name, SHOT_DIR);

/** The cooperative's records and the proven ride, as the slice spec plays them. */
async function rideTheRoute(page, how) {
  await interact(page, 250, 598);
  for (const word of [/Buenos días/, /Con permiso/, /Por favor/, /Gracias/]) await learnPhrase(page, word, how);
  await choose(page, /Done reading/, how);
  await interact(page, 440, 540);
  await choose(page, /Buenos días/, how);
  await closeDialog(page, how);
  await expect.poll(async () => (await altiplano(page)).gateOpen).toBe(true);
  await walkPath(page, [[440, 500], [440, 412], [540, 412]]);
  await interact(page, 540, 412);
  await choose(page, /Con permiso/, how);
  await closeDialog(page, how);
  await walkPath(page, [[640, 412], [905, 400]]);
  await interact(page, 905, 384);
  await choose(page, /Por favor/, how);
  await closeDialog(page, how);
  await interact(page, 905, 384);
  for (const card of [/Read Record A/, /Read Record B/]) {
    await choose(page, card, how);
    await choose(page, /Back to the window/, how);
  }
  await closeDialog(page, how);
  await walkPath(page, [[540, 412], [300, 405]]);
  await interact(page, 300, 425);
  await choose(page, /Plan the ride/, how);
  await choose(page, /^Enough/, how);
  for (const assist of [/^Eco/, /^Eco/, /^Off/, /^Eco/]) await choose(page, assist, how);
  await expectDialog(page, /You made it home/);
  await closeDialog(page, how);
  // Back through the gate to the plaza.
  await walkPath(page, [[440, 405], [440, 500], [440, 560]]);
}

async function zonesAndQuests(page, tag, how) {
  // Lake Titicaca, then the legend guide beside it.
  await walkPath(page, [[440, 690], [440, 900], [130, 915]]);
  await interact(page, 130, 920);
  await expectDialog(page, /Titiqaqa/);
  await shot(page, `${tag}-03-titicaca`);
  await choose(page, /Write it in my journal/, how);
  await closeDialog(page, how);

  // Machu Picchu is closed before the three jobs.
  await walkPath(page, [[440, 900], [540, 865]]);
  await interact(page, 540, 865);
  await expectDialog(page, /0 of 3/);
  await closeDialog(page, how);

  // Qhapaq Nan: the cracked rack.
  await walkPath(page, [[340, 920]]);
  await interact(page, 340, 920);
  await expectDialog(page, /royal road/);
  await choose(page, /Look at the cracked rack/, how);
  await choose(page, /^Pull test: 2 strands, side by side/, how);
  await choose(page, /Change strands to 4/, how);
  await choose(page, /^Pull test: 4 strands, side by side/, how);
  await choose(page, /Lay them twisted together/, how);
  await choose(page, /^Pull test: 4 strands, twisted/, how);
  await shot(page, `${tag}-04-rope-tests`);
  await choose(page, /Tie the rack/, how);
  await expectDialog(page, /frayed/);
  await choose(page, /Change strands to 8/, how);
  await choose(page, /^Pull test: 8 strands, twisted/, how);
  await choose(page, /Tie the rack/, how);
  await expectDialog(page, /crate sits still/);
  await shot(page, `${tag}-05-rack-tied`);
  await closeDialog(page, how);

  // Counting guide.
  await walkPath(page, [[440, 900], [440, 690], [520, 615]]);
  await interact(page, 520, 610);
  await expectDialog(page, /allillanchu/);
  await shot(page, `${tag}-06-counting-guide`);
  await choose(page, /Count the trays/, how);
  await shot(page, `${tag}-07-first-tray`);
  for (const word of ['iskay', 'huk', 'kinsa', 'pisqa', 'tawa', 'qanchis', 'soqta', 'chunka', 'pusaq', 'isqon']) {
    await choose(page, new RegExp(`^${word}`), how);
  }
  await expectDialog(page, /You counted every tray/);
  await shot(page, `${tag}-08-counted`);
  await closeDialog(page, how);

  // Altitude guide: three questions.
  await walkPath(page, [[440, 690], [200, 720], [125, 745]]);
  await interact(page, 120, 745);
  await choose(page, /Three questions about range/, how);
  await shot(page, `${tag}-09-range-question`);
  await choose(page, /Not as far as on a warm day/, how);
  await choose(page, /It empties faster/, how);
  await choose(page, /Do more of the work/, how);
  await expectDialog(page, /All three answered/);
  await closeDialog(page, how);

  // Zuzu's three jobs alone do not open Machu Picchu.
  await walkPath(page, [[200, 760], [440, 760], [440, 865], [540, 865]]);
  await interact(page, 540, 865);
  await expectDialog(page, /herd job is still waiting/);
  await closeDialog(page, how);

  await herdJob(page, tag, how);

  // Machu Picchu opens.
  await walkPath(page, [[440, 790], [440, 865], [540, 865]]);
  await interact(page, 540, 865);
  await expectDialog(page, /Machu Pikchu/);
  await shot(page, `${tag}-10-machu-picchu`);
  await choose(page, /Write it in my journal/, how);
  await closeDialog(page, how);
}

/** Press a bench control with the real mouse or a real tap. */
async function press(page, id, how) {
  const el = page.getByTestId(id);
  if (how === 'touch') await el.tap(); else await el.click();
  await page.waitForTimeout(250);
}

async function herdJob(page, tag, how) {
  await walkPath(page, [[440, 790], [310, 790]]);
  await interact(page, 310, 790);
  await expectDialog(page, /herd bench/);
  await shot(page, `${tag}-14-herd-post`);
  await choose(page, /Open the herd bench/, how);
  const bench = page.getByTestId('tradeoff-bench');
  await expect(bench).toBeVisible();
  await shot(page, `${tag}-15-bench-guess`);
  await press(page, 'guess-drops', how);
  // The arrow keys reach the slider (the paused scene has let go of them).
  const slider = page.getByTestId('bench-slider');
  await slider.focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('8');
  await shot(page, `${tag}-16-bench-slider`);
  await press(page, 'run-test', how);
  const bar = async (id) => Number(await page.getByTestId(id).getAttribute('data-value'));
  expect(await bar('bar-a')).toBeLessThan(100);
  expect(await bar('bar-b')).toBe(await bar('bar-a'));
  await shot(page, `${tag}-17-bench-bars`);
  await press(page, 'to-name', how);
  const right = page.locator('[data-testid^="name-"][data-concept="right"]');
  if (how === 'touch') await right.tap(); else await right.click();
  await shot(page, `${tag}-18-bench-named`);
  await press(page, 'finish', how);
  await expect(bench).toBeHidden();
  await expectDialog(page, /less push up high/);
  await shot(page, `${tag}-19-herd-done`);
  await closeDialog(page, how);
}

for (const vp of [
  { tag: 'desktop', width: 1440, height: 900, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: false },
  { tag: 'phone', width: 390, height: 844, touch: true },
]) {
  test.describe(`Andes region @ ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('legend, zones, three jobs and the herd job, upgrades, Anatolia locked', async ({ page }) => {
      test.setTimeout(420_000);
      const problems = watchErrors(page);
      const how = vp.touch ? 'touch' : 'mouse';
      await bootToMap(page, seed());

      await enterWithLegend(page, vp, how);

      await rideTheRoute(page, how);
      await zonesAndQuests(page, vp.tag, how);

      const s = await saved(page);
      expect(s.regionProgress.regions.andes.quests.map((q) => q.id).sort()).toEqual(['andes_altitude', 'andes_counting', 'andes_repair', 'husbandry_andes_llama']);
      expect(s.husbandry.done.llama).toBeTruthy();
      expect(s.regionProgress.regions.andes.landmarks.sort()).toEqual(['lake_titicaca', 'machu_picchu']);
      expect(s.regionProgress.regions.andes.completed).toBe(true);

      // The map: Anatolia is there and locked.
      await page.evaluate(() => { window.__phaserGame.scene.stop('AltiplanoScene'); window.__phaserGame.scene.start('WorldMapScene'); });
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('WorldMapScene')?.scene.isActive());
      await page.waitForTimeout(2500);
      expect(await page.evaluate(() => Boolean(window.__phaserGame.scene.getScene('WorldMapScene')._nextRegion))).toBe(true);
      await shot(page, `${vp.tag}-11-map-anatolia`);

      await fitUpgrades(page, vp);
      expect((await saved(page)).vehicles.mountain_ebike.upgrades).toEqual(PARTS);

      expect(problems.filter((p) => !ignorable(p))).toEqual([]);

      // The save survives a reload.
      await page.reload();
      await waitForGameBoot(page);
      expect((await saved(page)).regionProgress.regions.andes.completed).toBe(true);
      expect((await saved(page)).husbandry.done.llama).toBeTruthy();
      expect((await saved(page)).vehicles.mountain_ebike.upgrades).toEqual(PARTS);
    });
  });
}

const PARTS = ['suspension', 'cargo_rack', 'altitude_battery', 'spoke_reinforcement'];

/** Back in the garage: the existing bench, its fourth tab, four real presses. */
async function fitUpgrades(page, vp) {
  // The garage and the bench are opened by scene call (the ebike spec covers walking there); the presses are real.
  await page.evaluate(() => { window.__phaserGame.scene.stop('WorldMapScene'); window.__phaserGame.scene.start('ZuzuGarageScene'); });
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const game = window.__phaserGame;
    game.registry.set('dialogEvent', null);
    game.scene.getScene('ZuzuGarageScene').scene.launch('EbikeBenchScene', { returnSceneKey: 'ZuzuGarageScene' });
    game.scene.pause('ZuzuGarageScene');
  });
  const press = async (id) => {
    const find = () => page.evaluate((wanted) => window.__phaserGame.scene.getScene('EbikeBenchScene')?.debugControls?.().find((c) => c.id === wanted) || null, id);
    await expect.poll(find, { message: id }).not.toBeNull();
    const c = await find();
    if (vp.touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(350);
  };
  await press('tab_upgrades');
  await shot(page, `${vp.tag}-12-upgrades-open`);
  for (const id of PARTS) await press(`up_${id}`);
  await shot(page, `${vp.tag}-13-upgrades-fitted`);
}

/** First arrival: the legend is on screen, then the child closes it. */
async function enterWithLegend(page, vp, how) {
  await enterFromMap(page, how, { keepDialog: true });
  await expectDialog(page, /Manco/);
  await shot(page, `${vp.tag}-01-legend`);
  await closeDialog(page, how);
  await expect(dialogBox(page)).toBeHidden();
  await shot(page, `${vp.tag}-02-arrived`);
}
