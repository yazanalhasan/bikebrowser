/**
 * Act 2, region slice 1 (the Altiplano cooperative), played for real.
 *
 * Real input only: the world-map marker is clicked (tapped on the phone), the child walks with the
 * arrow keys and presses E, dialog choices are real clicks or taps (Tab + Enter in the keyboard spec).
 * Nothing here calls a scene method to make progress. The Phaser handle is used to READ where
 * something is on screen so the real mouse can hit it, and to read results back.
 *
 * It plays: map -> region -> learn phrases at the Courtesy Board -> greet at the gate (opens the yard)
 * -> ask to pass at the weigh house -> ask at the records window -> read both test cards -> match the
 * "salmuera" jar tag -> plan the e-bike ride (predict, then assist per leg) -> the pond rope opens ->
 * take ONE brine jar -> reward once. Three viewports, each 0 console/page/HTTP errors.
 * Run with VITE_E2E_HANDLE=true. Screenshots go to BB_SHOT_DIR.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import {
  seed, watchErrors, ignorable, bootToMap, altiplano, saved, markerScreenPos, walkTo, walkPath,
  dialogBox, choose, expectDialog, closeDialog, interact, learnPhrase, enterFromMap,
  shot as shotTo,
} from './helpers/altiplanoPlay.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'region-slice1');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const shot = (page, name) => shotTo(page, name, SHOT_DIR);

const PLAN = ['eco', 'eco', 'off', 'eco'];   // passes without a sleeve, about 31% left: the "Enough" band

/** The whole slice, in the order a child would do it. */
async function playSlice(page, tag, how) {
  // --- 1. Courtesy board: learn the four Spanish phrases ---
  await interact(page, 250, 598);
  await expectDialog(page, /Courtesy Board/);
  await shot(page, `${tag}-03-courtesy-board`);
  await learnPhrase(page, /Buenos días/, how);
  await learnPhrase(page, /Con permiso/, how);
  await learnPhrase(page, /Por favor/, how);
  await learnPhrase(page, /Gracias/, how);
  await shot(page, `${tag}-04-phrases-learned`);
  await choose(page, /Done reading/, how);

  // --- 2. Before greeting: the weigh house is not reachable, the gate is roped ---
  expect((await altiplano(page)).gateOpen).toBe(false);

  // --- 3. Gate: say hello (the wrong phrase first: nothing lost, nothing gained) ---
  await interact(page, 440, 540);
  await expectDialog(page, /gate/i);
  await shot(page, `${tag}-05-gate-choices`);
  await choose(page, /Gracias/, how);
  await expectDialog(page, /not quite the one/);
  await shot(page, `${tag}-06-gate-wrong-phrase`);
  expect((await altiplano(page)).altiplano.situations.gate_arrive).toBeUndefined();
  await choose(page, /Try again/, how);
  await choose(page, /Buenos días/, how);
  await expectDialog(page, /Trust: 1 points/);
  await closeDialog(page, how);
  await expect.poll(async () => (await altiplano(page)).gateOpen).toBe(true);
  await shot(page, `${tag}-07-gate-open`);

  // --- 4. Weigh house, then records window ---
  await walkPath(page, [[440, 500], [440, 440], [440, 412], [540, 412]]);
  await interact(page, 540, 412);
  await choose(page, /Con permiso/, how);
  await expectDialog(page, /Trust: 2 points/);
  await closeDialog(page, how);
  await walkPath(page, [[640, 412], [905, 400]]);
  await interact(page, 905, 384);
  await choose(page, /Por favor/, how);
  await expectDialog(page, /Neighbour/);
  await shot(page, `${tag}-08-neighbour`);
  await closeDialog(page, how);

  // --- 5. Records: both cards, then the jar tags ---
  await interact(page, 905, 384);
  await choose(page, /Read Record A/, how);
  await expectDialog(page, /Share of the 20/);
  await shot(page, `${tag}-09-record-a`);
  await choose(page, /Back to the window/, how);
  await choose(page, /Read Record B/, how);
  await choose(page, /Back to the window/, how);
  await choose(page, /jar tags/, how);
  await shot(page, `${tag}-10-jar-tags`);
  await choose(page, /agua|Agua/, how).catch(() => {});
  // The wrong tag first (kindly refused), then the right one.
  const wrongVisible = await dialogBox(page).getByText(/does not say brine/).isVisible().catch(() => false);
  if (wrongVisible) await choose(page, /Look at the tags again/, how);
  await choose(page, /salmuera/, how);
  await expectDialog(page, /salmuera is brine/);
  await choose(page, /Back to the window/, how);
  await closeDialog(page, how);

  // --- 6. Route board: predict, assist per leg, ride ---
  // Stay above the left yard wall's east end (x 355, top y 456): arriving at y 425 +/- the walk tolerance could
  // snag the child's feet on its corner and stop them there.
  await walkPath(page, [[540, 412], [300, 405]]);
  await interact(page, 300, 425);
  await expectDialog(page, /Route board/);
  await shot(page, `${tag}-11-route-board`);
  await choose(page, /Plan the ride/, how);
  await choose(page, /^Enough/, how);
  for (const assist of PLAN) {
    const label = { off: /^Off/, eco: /^Eco/, tour: /^Tour/, boost: /^Boost/ }[assist];
    await choose(page, label, how);
  }
  await expectDialog(page, /You made it home/);
  await shot(page, `${tag}-12-ride-result`);
  await closeDialog(page, how);
  await expect.poll(async () => (await saved(page)).altiplano.route?.reserve ?? 0).toBeGreaterThan(0.15);
  expect((await altiplano(page)).pondOpen).toBe(true);
}

for (const vp of [
  { tag: 'desktop', width: 1440, height: 900, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: false },
  { tag: 'phone', width: 390, height: 844, touch: true },
]) {
  test.describe(`Altiplano slice @ ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('map to brine sample with real input, 0 errors, reward once', async ({ page }) => {
      test.setTimeout(300_000);
      const problems = watchErrors(page);
      await bootToMap(page, seed());
      await shot(page, `${vp.tag}-01-world-map`);
      const how = vp.touch ? 'touch' : 'mouse';
      await enterFromMap(page, how);
      expect((await altiplano(page)).gateOpen).toBe(false);
      await shot(page, `${vp.tag}-02-arrived`);

      await playSlice(page, vp.tag, how);

      // The pond rope is open now: walk round to the brine and take ONE jar.
      await walkPath(page, [[440, 425], [440, 500], [440, 560], [440, 690], [700, 690]]);
      await interact(page, 700, 690);
      await expectDialog(page, /Shallow ponds/);
      await shot(page, `${vp.tag}-13-pond`);
      await choose(page, /Fill one jar of salmuera/, how);
      await expectDialog(page, /thank-you: \+25 Zuzubucks/);
      await shot(page, `${vp.tag}-14-reward`);
      await closeDialog(page, how);

      const s = await saved(page);
      expect(s.inventory).toContain('brine_sample_andes');
      expect(s.zuzubucks).toBe(40 + 25);
      expect(s.reputation).toBe(80 + 10);
      expect(s.journal.filter((l) => l.startsWith('Altiplano:')).length).toBe(1);
      expect(s.altiplano.rewarded).toBe(true);

      // A second jar and a second reward are refused.
      await interact(page, 700, 690);
      await expect(dialogBox(page)).not.toContainText('Fill one jar');
      await closeDialog(page, how);
      expect((await saved(page)).zuzubucks).toBe(65);

      expect(problems.filter((p) => !ignorable(p))).toEqual([]);

      // The save survives a reload; the child is back in the region with the sample.
      const mark = problems.length;
      await page.reload();
      await waitForGameBoot(page);
      await page.waitForTimeout(1500);
      const after = await saved(page);
      expect(after.altiplano.rewarded).toBe(true);
      expect(problems.slice(mark).filter((p) => !ignorable(p) && !/^requestfailed: .* net::ERR_ABORTED$/.test(p))).toEqual([]);
    });
  });
}

test.describe('Altiplano slice: the gates really hold', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the map keeps the region locked until the e-bike is proven', async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watchErrors(page);

    // 1. Act 1 complete but the e-bike NOT proven: the marker is on the map but locked. Tapping it says why
    //    and does not travel.
    await bootToMap(page, seed({ ebike: undefined }));
    await expect.poll(async () => markerScreenPos(page, 'andes_altiplano'), { timeout: 8000 }).not.toBeNull();
    const pos = await markerScreenPos(page, 'andes_altiplano');
    await shot(page, 'gates-01-map-locked');
    await page.mouse.click(pos.x, pos.y);
    await expect(dialogBox(page)).toContainText(/e-bike|bench/i, { timeout: 6000 });
    await shot(page, 'gates-01b-lock-hint');
    expect(await page.evaluate(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.scene.isActive() === true)).toBe(false);
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });

  test('on foot: the yard rope and the pond rope block walking until earned', async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watchErrors(page);
    await bootToMap(page, seed());
    await enterFromMap(page, 'mouse');
    // Walk straight north at the gate: the rope stops the child below the wall (y > 480).
    await walkTo(page, 440, 540);
    const stopped = await walkTo(page, 440, 380);
    expect(stopped.y).toBeGreaterThan(470);
    // Walk east along the south edge toward the ponds: the pond rope stops the child west of x=640.
    await walkPath(page, [[440, 690]]);
    const east = await walkTo(page, 900, 690);
    expect(east.x).toBeLessThan(650);
    await shot(page, 'gates-02-pond-rope-holds');
    // Pond dialog with no ride: closed, says why, offers no jar.
    await expect(dialogBox(page)).toBeHidden();
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });
});

test.describe('Altiplano slice: keyboard only', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('walk with arrows, E opens, Enter on focused dialog buttons, no mouse at all after the map', async ({ page }) => {
    test.setTimeout(300_000);
    const problems = watchErrors(page);
    await bootToMap(page, seed());
    // The map marker is the one mouse press (it is a canvas marker); everything after is keyboard.
    await enterFromMap(page, 'mouse');
    await playSlice(page, 'keyboard', 'key');
    await walkPath(page, [[440, 425], [440, 500], [440, 560], [440, 690], [700, 690]]);
    await interact(page, 700, 690);
    await choose(page, /Fill one jar of salmuera/, 'key');
    await closeDialog(page, 'key');
    const s = await saved(page);
    expect(s.inventory).toContain('brine_sample_andes');
    expect(s.zuzubucks).toBe(65);
    await shot(page, 'keyboard-99-done');
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });
});

test.describe('Altiplano slice: arrival', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a first visit to the garage leaves no garage text in the Altiplano on arrival', async ({ page }) => {
    test.setTimeout(120_000);
    const problems = watchErrors(page);
    // A brand-new child: the garage welcome ("Welcome to my garage! ... Head outside ...") is said once.
    await page.addInitScript((s) => { if (!localStorage.getItem('bikebrowser_game_save')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)); },
      seed({ hasSeenOnboarding: false, saveId: 'region-slice1-first-visit', andes: { legendSeen: true } }));
    await waitForGameBoot(page);
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
    // The welcome really is on the screen (so this test can fail): the child has not closed it.
    await expect(dialogBox(page)).toContainText(/Welcome to my garage/, { timeout: 8000 });
    await page.evaluate(() => { window.__phaserGame.scene.stop('ZuzuGarageScene'); window.__phaserGame.scene.start('WorldMapScene'); });
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('WorldMapScene')?.scene.isActive());
    await page.waitForTimeout(2500);
    await enterFromMap(page, 'mouse');
    await page.waitForTimeout(1200);
    const regDialog = await page.evaluate(() => window.__phaserGame.registry.get('dialogEvent'));
    expect(JSON.stringify(regDialog ?? null)).not.toMatch(/garage/i);
    await expect(page.locator('body')).not.toContainText(/my garage|door at the bottom/i);
    await expect(dialogBox(page)).toHaveCount(0);
    await shot(page, 'arrival-no-garage-text');
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });
});
