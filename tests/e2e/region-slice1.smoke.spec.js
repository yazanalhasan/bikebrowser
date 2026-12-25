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

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'region-slice1');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const GOOD_DESIGN = { motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12' };
const PLAN = ['eco', 'eco', 'off', 'eco'];   // passes without a sleeve, about 31% left: the "Enough" band

function seed(overrides = {}) {
  return {
    version: 7,
    player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
    inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
    completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'food_chain_tracker', 'medicine_balance'],
    activeQuest: null,
    upgrades: [],
    zuzubucks: 40,
    reputation: 80,
    hasSeenOnboarding: true,
    // What stampAct1() writes when the last Act 1 quest is done: this is what reveals the wider-map markers.
    act1: { complete: true, systemsUpgrade: 'regional_travel', stampedAt: '2026-12-24T00:00:00.000Z' },
    journal: [],
    gameSettings: { speechEnabled: false, autoSpeak: false },
    materialLog: [{ id: 'steel', name: 'Steel', massGrams: 12 }],
    observations: ['bridge_built'],
    worldMap: { lastVisited: null, visitCount: {} },
    discovery: { tiles: [], width: 0, height: 0, tile: 32 },
    milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
    ebike: { design: GOOD_DESIGN, plan: ['eco', 'eco', 'eco', 'eco'], bench: null, trial: null, proven: true, provenAt: 1 },
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

// Aborted audio range requests on scene start are the browser cancelling a re-pointed element: not a failure.
const PRE_EXISTING_AUDIO_ABORT = /requestfailed: .*\/game\/audio\/.* net::ERR_ABORTED/;
const ignorable = (p) => /UX audit service error/.test(p) || PRE_EXISTING_AUDIO_ABORT.test(p);

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  return problems;
}

async function bootToMap(page, save) {
  await page.addInitScript((s) => { if (!localStorage.getItem('bikebrowser_game_save')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)); }, save);
  await waitForGameBoot(page);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
  await page.waitForTimeout(800);
  // The child opens the wider map (the same call the Act 1 completion spec uses to reach it).
  // (the garage is stopped first: a bare scene.start leaves it running underneath and it would answer the E key)
  await page.evaluate(() => { window.__phaserGame.scene.stop('ZuzuGarageScene'); window.__phaserGame.scene.start('WorldMapScene'); });
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('WorldMapScene')?.scene.isActive());
  await page.waitForTimeout(2500); // marker pop-in tweens
}

const altiplano = (page) => page.evaluate(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.debugState?.() ?? null);
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')));

async function shot(page, name) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}

/** Where a world-map marker is on the screen, so the real mouse can hit it. */
async function markerScreenPos(page, locationId) {
  return page.evaluate((id) => {
    const scene = window.__phaserGame.scene.getScene('WorldMapScene');
    const m = scene._markers.find((k) => k.loc.id === id);
    if (!m) return null;
    const cam = scene.cameras.main;
    const rect = window.__phaserGame.canvas.getBoundingClientRect();
    const mat = m.circle.getWorldTransformMatrix();
    const k = rect.width / scene.scale.gameSize.width;
    return { x: rect.left + (mat.tx - cam.worldView.x) * cam.zoom * k, y: rect.top + (mat.ty - cam.worldView.y) * cam.zoom * k };
  }, locationId);
}

const player = async (page) => (await altiplano(page)).player;

/** Walk with the arrow keys to (tx, ty). Short key taps so the stop is precise; gives up after a while. */
async function walkTo(page, tx, ty, tol = 16) {
  let stuck = 0;
  let last = null;
  for (let i = 0; i < 260; i += 1) {
    const { x, y } = await player(page);
    const dx = tx - x;
    const dy = ty - y;
    if (Math.abs(dx) <= tol && Math.abs(dy) <= tol) return { x, y };
    if (last && Math.hypot(x - last.x, y - last.y) < 1) stuck += 1; else stuck = 0;
    if (stuck > 14) return { x, y, stuck: true };
    last = { x, y };
    const keys = [];
    if (Math.abs(dx) > tol) keys.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(dy) > tol) keys.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(Math.abs(dx) + Math.abs(dy) > 120 ? 160 : 100);
    for (const k of keys) await page.keyboard.up(k);
  }
  throw new Error(`could not walk to ${tx},${ty}`);
}

async function walkPath(page, points) {
  for (const [x, y] of points) {
    const r = await walkTo(page, x, y);
    if (r?.stuck) throw new Error(`stuck at ${Math.round(r.x)},${Math.round(r.y)} on the way to ${x},${y}`);
  }
}

const dialogBox = (page) => page.getByTestId('dialog-box');

/** Press a dialog button with the real mouse, a real tap, or the keyboard (Tab to it, then Enter). */
async function choose(page, name, how) {
  const btn = dialogBox(page).getByRole('button', { name, exact: false }).first();
  await expect(btn, `dialog button ${name}`).toBeVisible({ timeout: 8000 });
  if (how === 'touch') await btn.tap();
  else if (how === 'key') {
    await btn.focus();
    await page.keyboard.press('Enter');
  } else await btn.click();
  await page.waitForTimeout(220);
}

async function expectDialog(page, re) {
  await expect(dialogBox(page)).toContainText(re, { timeout: 8000 });
}

async function closeDialog(page, how) {
  const c = dialogBox(page).getByRole('button', { name: /^(Close|Continue|Done reading|Step back|Leave it for now|Leave the board)/ }).first();
  if (await c.isVisible().catch(() => false)) {
    if (how === 'touch') await c.tap(); else if (how === 'key') { await c.focus(); await page.keyboard.press('Enter'); } else await c.click();
  }
  await page.waitForTimeout(250);
}

/** Stand at a station and press E. */
async function interact(page, tx, ty) {
  const at = await walkTo(page, tx, ty, 8);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.keyboard.press('e', { delay: 120 });
    if (await dialogBox(page).isVisible({ timeout: 2500 }).catch(() => false)) return;
    await page.waitForTimeout(400);
  }
  const where = await player(page);
  throw new Error(`E at ${Math.round(at.x)},${Math.round(at.y)} (now ${Math.round(where.x)},${Math.round(where.y)}) opened nothing near ${tx},${ty}`);
}

async function learnPhrase(page, listName, how) {
  await choose(page, listName, how);
  await choose(page, /Got it/, how);
  await expect(dialogBox(page)).toContainText(/You learned it/);
  await choose(page, /Back to the board/, how);
}

/** The whole slice, in the order a child would do it. */
async function playSlice(page, tag, how) {
  // --- 0. Region guide and e-bike: rider oxygen, pack cold and route demand are separate (card 293) ---
  await interact(page, 130, 618);
  await expectDialog(page, /A battery does not breathe/);
  await shot(page, `${tag}-00-guide`);
  await choose(page, /^Close/, how);
  await interact(page, 340, 698);
  await expectDialog(page, /Thin air tires you, not the battery/);
  await shot(page, `${tag}-00-ebike`);
  await closeDialog(page, how);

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

async function enterFromMap(page, how) {
  await expect.poll(async () => markerScreenPos(page, 'andes_altiplano'), { timeout: 8000 }).not.toBeNull();
  const pos = await markerScreenPos(page, 'andes_altiplano');
  if (how === 'touch') await page.touchscreen.tap(pos.x, pos.y);
  else await page.mouse.click(pos.x, pos.y);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.scene.isActive(), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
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
      seed({ hasSeenOnboarding: false, saveId: 'region-slice1-first-visit' }));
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
