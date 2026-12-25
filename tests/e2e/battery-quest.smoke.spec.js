/**
 * Battery workshop, played for real (Act 2 Build 2: series vs parallel).
 *
 * Drives the actual game with the keyboard and the mouse (touch on the
 * phone): walk to the battery station with the arrow keys, press E, predict,
 * tap terminals to wire cells in series, in parallel and both, log each stage,
 * then open the e-bike bench and choose the pack that was built. Nothing here
 * calls a scene method to make progress; the Phaser handle is only used to
 * READ where a control is on screen (so the real mouse can click it) and to
 * read the result back.
 *
 * Three viewports (1440x900, 1024x768, 390x844 touch) plus a keyboard-only
 * path. Each must finish with 0 console errors, 0 page errors, 0 failed
 * requests. Screenshots go to BB_SHOT_DIR (default test-results/battery).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'battery');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};

// Same pre-existing, branch-independent audio abort the e-bike spec tolerates.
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

async function boot(page) {
  await page.addInitScript((s) => { if (!localStorage.getItem('bikebrowser_game_save')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)); }, SAVE);
  await waitForGameBoot(page);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
  await page.waitForFunction(() => Boolean(window.__phaserGame.scene.getScene('ZuzuGarageScene')?.player?.sprite?.body));
  await dismissDialogs(page);
  await page.waitForFunction(() => !window.__phaserGame.scene.getScene('ZuzuGarageScene').scene.isPaused());
}

const garage = (page) => page.evaluate(() => {
  const s = window.__phaserGame.scene.getScene('ZuzuGarageScene');
  const p = s.player.sprite;
  return { x: p.x, y: p.y, paused: s.scene.isPaused() };
});

async function walkTo(page, tx, ty, tol = 14) {
  for (let i = 0; i < 200; i += 1) {
    const { x, y } = await garage(page);
    const dx = tx - x;
    const dy = ty - y;
    if (Math.abs(dx) <= tol && Math.abs(dy) <= tol) return;
    const keys = [];
    if (Math.abs(dx) > tol) keys.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(dy) > tol) keys.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(90);
    for (const k of keys) await page.keyboard.up(k);
  }
  throw new Error(`could not walk to ${tx},${ty}`);
}

const SCENE = 'BatteryPackScene';

// Positions come from the garage layout JSON, never from constants that go stale when the room is re-laid.
const GARAGE = JSON.parse(fs.readFileSync(path.join('public', 'layouts', 'ebike-garage.layout.json'), 'utf8')).objects;
// within the interactable's radius (70) even at the loosest walking tolerance: worst case hypot(36 + 12, 20 + 12) = 58
const STATION_STAND = { x: GARAGE.interact_battery.x - 36, y: GARAGE.interact_battery.y + 20 };
const BENCH_STAND = { x: GARAGE.interact_ebike.x, y: GARAGE.interact_ebike.y };
const WEST_WAYPOINT = { x: 430, y: STATION_STAND.y };

/** Put Zuzu next to something, through the game handle (setup only; the walk-and-press-E tests use real keys). */
async function teleport(page, at) {
  await page.evaluate(({ x, y }) => {
    const p = window.__phaserGame.scene.getScene('ZuzuGarageScene').player.sprite;
    if (p.body?.reset) p.body.reset(x, y); else p.setPosition(x, y);
    p.body?.setVelocity?.(0, 0);
  }, at);
  await page.waitForFunction(({ x, y }) => {
    const p = window.__phaserGame.scene.getScene('ZuzuGarageScene').player.sprite;
    return Math.hypot(p.x - x, p.y - y) < 4;
  }, at, { timeout: 5000 });
}

/** Press E until `isOpen` holds: one press can be swallowed by a closing dialog or a frame boundary. */
async function pressEUntil(page, isOpen, arg) {
  for (let i = 0; i < 5; i += 1) {
    const skip = page.getByText('Skip this one');
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.keyboard.press('e', { delay: 150 });
    try { await page.waitForFunction(isOpen, arg, { timeout: 2500 }); return; } catch { /* press again */ }
  }
  throw new Error('E never opened the scene');
}
const controls = (page) => page.evaluate((k) => {
  const s = window.__phaserGame.scene.getScene(k);
  return s?.scene.isActive() ? s.debugControls() : null;
}, SCENE);
const state = (page) => page.evaluate((k) => window.__phaserGame.scene.getScene(k).debugState(), SCENE);
const textRects = (page) => page.evaluate((k) => {
  const sc = window.__phaserGame.scene.getScene(k);
  return { rects: sc.debugTextRects(), panel: sc.debugPanel() };
}, SCENE);

/** No two texts on the panel may overlap, and none may sit outside the panel: the phone-readability guard. */
async function expectNoOverlap(page, where) {
  const { rects, panel } = await textRects(page);
  const bad = [];
  rects.forEach((r, i) => {
    if (r.x < panel.x - 1 || r.y < panel.y - 1 || r.x + r.w > panel.x + panel.w + 1 || r.y + r.h > panel.y + panel.h + 1) bad.push(`outside: ${r.text}`);
    for (let j = i + 1; j < rects.length; j += 1) {
      const q = rects[j];
      const ox = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x);
      const oy = Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y);
      if (ox > 3 && oy > 3) bad.push(`overlap: "${r.text}" x "${q.text}" (${ox}x${oy})`);
    }
  });
  expect(bad, `${where}: text overlaps`).toEqual([]);
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')));

async function control(page, id) {
  await expect.poll(async () => (await controls(page))?.some((c) => c.id === id), { timeout: 8000, message: `control ${id}` }).toBe(true);
  return (await controls(page)).find((c) => c.id === id);
}

/** Click a control with the real mouse (or a real touch on the phone). */
async function press(page, id, touch = false) {
  const c = await control(page, id);
  expect(c.disabled, `${id} disabled`).toBeFalsy();
  if (touch) await page.touchscreen.tap(c.x, c.y);
  else await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(220);
}

async function shot(page, name) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}

const sceneActive = (k) => window.__phaserGame.scene.getScene(k)?.scene.isActive();

/** Setup: teleport beside the station, press E (retrying), wait until the workshop has drawn its controls. */
async function openWorkshop(page, { walk = false } = {}) {
  if (walk) {
    await walkTo(page, WEST_WAYPOINT.x, WEST_WAYPOINT.y, 24);
    await walkTo(page, STATION_STAND.x, STATION_STAND.y, 12);
  } else {
    await teleport(page, STATION_STAND);
  }
  await pressEUntil(page, sceneActive, SCENE);
  await expect.poll(async () => (await garage(page)).paused).toBe(true);
  await expect.poll(async () => (await controls(page))?.length ?? 0).toBeGreaterThan(3);
}

/** Wire a list of [terminalControlSuffixA, suffixB] pairs by tapping terminal after terminal. */
async function wire(page, pairs, touch) {
  for (const [a, b] of pairs) {
    await press(page, `term_${a}`, touch);
    await press(page, `term_${b}`, touch);
  }
}
const t = (unit, sign) => `${unit}_${sign}`; // c1 + 'p' -> c1_p
const LEAD_N = 'PACK_m';
const LEAD_P = 'PACK_p';

function chain(ids) {
  const out = [];
  for (let i = 0; i < ids.length - 1; i += 1) out.push([t(ids[i], 'p'), t(ids[i + 1], 'm')]);
  out.push([LEAD_N, t(ids[0], 'm')], [LEAD_P, t(ids[ids.length - 1], 'p')]);
  return out;
}
function side(ids) {
  const out = [];
  for (let i = 0; i < ids.length - 1; i += 1) out.push([t(ids[i], 'p'), t(ids[i + 1], 'p')], [t(ids[i], 'm'), t(ids[i + 1], 'm')]);
  out.push([LEAD_N, t(ids[0], 'm')], [LEAD_P, t(ids[0], 'p')]);
  return out;
}

async function predictAndLock(page, answers, touch) {
  for (const id of answers) await press(page, id, touch);
  await press(page, 'primary', touch);
  await expect.poll(async () => (await state(page)).phase).toBe('play');
}

async function playAll(page, tag, touch) {
  await openWorkshop(page);
  // a locked tab is readable, pressable, and says why: it is the next lesson
  const lockedTab = await control(page, 'tab_parallel');
  expect(lockedTab.locked).toBe(true);
  await press(page, 'tab_parallel', touch);
  expect((await state(page)).message).toMatch(/Next lesson/);
  await shot(page, `${tag}-01-predict`);

  // ── 1 Series. The meters are hidden until the prediction is locked.
  await predictAndLock(page, ['pred_v_14_8'], touch);
  await expectNoOverlap(page, `${tag} series empty`);
  await shot(page, `${tag}-02-series-empty`);
  // Naive wiring, left to right. Cell 3 was put in backwards, so this reads wrong.
  await wire(page, [['c1_p', 'c2_m'], ['c2_p', 'c3_p'], ['c3_m', 'c4_m'], [LEAD_N, 'c1_m'], [LEAD_P, 'c4_p']], touch);
  let st = await state(page);
  expect(st.analysis.voltage).toBe(7.4);
  expect(st.analysis.issues).toContain('reversed');
  expect((await control(page, 'primary')).disabled).toBe(true);
  await shot(page, `${tag}-03-series-reversed`);
  // Turn the cell round, wire it properly.
  await press(page, 'clear', touch);
  await press(page, 'flip_c3', touch);
  expect((await state(page)).flipped.c3).toBe(false);
  await wire(page, chain(['c1', 'c2', 'c3', 'c4']), touch);
  st = await state(page);
  expect(st.analysis.voltage).toBe(14.8);
  expect(st.analysis.ah).toBe(2.5);
  // every made connection stays drawn: 5 leads (3 between cells, 2 to the pack leads), clamped on, no open socket left
  // (the last lead takes a moment to run out and clamp on)
  await expect.poll(async () => (await state(page)).drawn).toMatchObject({ leads: 5, clamps: 8, open: 0 });
  await expectNoOverlap(page, `${tag} 04-series-ok`);
  await shot(page, `${tag}-04-series-ok`);
  await press(page, 'primary', touch);
  await expect.poll(async () => (await saved(page)).batteryPack?.done).toContain('series');
  await shot(page, `${tag}-05-series-logged`);

  // ── 2 Parallel, with the odd cell tried first.
  await press(page, 'primary', touch); // Next stage
  await predictAndLock(page, ['pred_ah_10'], touch);
  await wire(page, [['c1_p', 'd1_p'], ['c1_m', 'd1_m'], [LEAD_N, 'c1_m'], [LEAD_P, 'c1_p']], touch);
  st = await state(page);
  expect(st.analysis.issues).toContain('parallel_mismatch');
  // a mismatched parallel pack is a switched-off fault: no output numbers, lamp dark, Log disabled
  expect(st.analysis).toMatchObject({ fighting: true, output: null, lamp: 'off' });
  expect((await control(page, 'primary')).disabled).toBe(true);
  const fightTexts = (await textRects(page)).rects.map((r) => r.text);
  expect(fightTexts.filter((x) => x === '--').length).toBeGreaterThanOrEqual(4);
  expect(fightTexts.some((x) => /3\.4 V|4\.00 Ah|full brightness/.test(x))).toBe(false);
  await expectNoOverlap(page, `${tag} parallel fault`);
  await shot(page, `${tag}-06-parallel-fight`);
  await press(page, 'clear', touch);
  await wire(page, side(['c1', 'c2', 'c3', 'c4']), touch);
  st = await state(page);
  expect(st.analysis.ah).toBe(10);
  expect(st.analysis.voltage).toBe(3.7);
  await expectNoOverlap(page, `${tag} 07-parallel-ok`);
  await shot(page, `${tag}-07-parallel-ok`);
  await press(page, 'primary', touch);
  await expect.poll(async () => (await saved(page)).batteryPack?.done).toContain('parallel');

  // ── 3 Both: 4S2P.
  await press(page, 'primary', touch);
  await predictAndLock(page, ['pred_v_14_8', 'pred_ah_5'], touch);
  const both = [
    ...['a', 'b'].flatMap((r) => [1, 2, 3].map((i) => [t(`${r}${i}`, 'p'), t(`${r}${i + 1}`, 'm')])),
    ['a1_m', 'b1_m'], ['a4_p', 'b4_p'], [LEAD_N, 'a1_m'], [LEAD_P, 'a4_p'],
  ];
  await wire(page, both, touch);
  st = await state(page);
  expect(st.analysis.config).toBe('4S2P');
  expect([st.analysis.voltage, st.analysis.ah]).toEqual([14.8, 5]);
  await expectNoOverlap(page, `${tag} 08-both-ok`);
  await shot(page, `${tag}-08-both-ok`);
  await press(page, 'primary', touch);
  await expect.poll(async () => (await saved(page)).milestones.completed).toContain('ms_battery_pack_built');
  await shot(page, `${tag}-09-both-logged`);

  // ── 4 Bike pack.
  await press(page, 'primary', touch);
  await predictAndLock(page, ['pred_v_44_4'], touch);
  await wire(page, chain(['m1', 'm2', 'm3']), touch);
  st = await state(page);
  expect(st.analysis.voltage).toBe(44.4);
  await expectNoOverlap(page, `${tag} 10-bike-ok`);
  await shot(page, `${tag}-10-bike-ok`);
  await press(page, 'primary', touch);
  await expect.poll(async () => (await saved(page)).batteryPack?.bike?.series).toBe(12);
  await shot(page, `${tag}-11-bike-logged`);
  const s = await saved(page);
  expect(s.batteryPack.ledger.length).toBe(4);
  expect(s.batteryPack.ledger[0]).toMatchObject({ stage: 'series', predicted: { v: 14.8 }, actual: { v: 14.8 } });
  expect(s.journal.some((l) => l.includes('Battery workshop'))).toBe(true);

  // The last stage's button opens the series-vs-parallel comparison; the same lamp shows both packs.
  await press(page, 'primary', touch);
  await expect.poll(async () => (await state(page)).view).toBe('compare');
  await expectNoOverlap(page, `${tag} compare`);
  await shot(page, `${tag}-12-compare-series`);
  await press(page, 'cmp_parallel', touch);
  await expect.poll(async () => (await state(page)).compare).toBe('parallel');
  await shot(page, `${tag}-13-compare-parallel`);
  // Leave (the X) and the garage resumes.
  await press(page, 'close', touch);
  await expect.poll(async () => (await garage(page)).paused).toBe(false);
}

for (const vp of [
  { tag: 'desktop', width: 1440, height: 900, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: false },
  { tag: 'phone', width: 390, height: 844, touch: true },
]) {
  test.describe(`battery workshop @ ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('walk to the battery station with the arrow keys and press E (real walk, waypoints from the layout)', async ({ page }) => {
      test.setTimeout(120_000);
      const problems = watchErrors(page);
      await boot(page);
      await openWorkshop(page, { walk: true });
      await press(page, 'close', vp.touch);
      await expect.poll(async () => (await garage(page)).paused).toBe(false);
      expect(problems.filter((p) => !ignorable(p))).toEqual([]);
    });

    test('predict, wire series / parallel / both, log, then use the pack on the e-bike bench - real input, no errors', async ({ page }) => {
      test.setTimeout(300_000);
      const problems = watchErrors(page);
      await boot(page);
      await shot(page, `${vp.tag}-00-garage`);
      await playAll(page, vp.tag, vp.touch);

      // The built pack feeds the e-bike bench: walk there, open it, choose "My pack".
      await teleport(page, BENCH_STAND);
      await pressEUntil(page, sceneActive, 'EbikeBenchScene');
      await expect.poll(async () => (await page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugControls())).length).toBeGreaterThan(3);
      const benchControls = () => page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugControls());
      const c = (await benchControls()).find((x) => x.id === 'opt_pack_built');
      expect(c, 'My pack option').toBeTruthy();
      if (vp.touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await expect.poll(async () => (await saved(page)).ebike?.design?.pack).toBe('built');
      expect((await saved(page)).ebike.design.built).toEqual({ series: 12, parallel: 2, chemistry: 'nmc' });
      await shot(page, `${vp.tag}-14-bench-my-pack`);

      // My pack is too small for the Proving Run: the bench says so, and why, on every stage.
      const bench = () => page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugState());
      const tap = async (id) => {
        await expect.poll(async () => (await benchControls()).some((x) => x.id === id)).toBe(true);
        const hit = (await benchControls()).find((x) => x.id === id);
        if (vp.touch) await page.touchscreen.tap(hit.x, hit.y); else await page.mouse.click(hit.x, hit.y);
        await page.waitForTimeout(250);
      };
      const SHORT = /My pack cannot pass the Proving Run: a ride takes over 250 Wh, but 222 Wh less the 20% reserve is 177/;
      const footer = () => page.evaluate((src) => window.__phaserGame.scene.getScene('EbikeBenchScene')
        ._layer.list.some((o) => new RegExp(src).test(o.text || '')), SHORT.source);
      await expect.poll(footer).toBe(true);
      await tap('opt_controller_c48');
      await tap('tab_bench');
      await tap('primary');
      expect((await bench()).bench.passed).toBe(true);
      expect((await bench()).message).toMatch(SHORT);
      await shot(page, `${vp.tag}-15-my-pack-bench`);
      await tap('tab_ride');
      await expect.poll(footer).toBe(true);
      await tap('primary');
      expect((await bench()).trial.passed).toBe(false);
      expect((await bench()).message).toMatch(SHORT);
      await shot(page, `${vp.tag}-16-my-pack-ride`);
      await page.keyboard.press('Escape');

      expect(problems.filter((p) => !ignorable(p))).toEqual([]);
    });
  });
}

test.describe('battery workshop: keyboard only', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  async function focusTo(page, id) {
    for (let i = 0; i < 90; i += 1) {
      const cs = await controls(page);
      const cur = cs.find((c) => c.focused);
      const tgt = cs.find((c) => c.id === id);
      if (cur?.id === id) return;
      // Arrow keys move to the nearest control in that direction; where that lands somewhere odd, Tab walks the list.
      if (i >= 12) { await page.keyboard.press('Tab'); await page.waitForTimeout(80); continue; }
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;
      const order = Math.abs(dy) > Math.abs(dx) * 0.5
        ? [dy > 0 ? 'ArrowDown' : 'ArrowUp', dx > 0 ? 'ArrowRight' : 'ArrowLeft']
        : [dx > 0 ? 'ArrowRight' : 'ArrowLeft', dy > 0 ? 'ArrowDown' : 'ArrowUp'];
      for (const key of order) {
        await page.keyboard.press(key);
        await page.waitForTimeout(100);
        const now = (await controls(page)).find((c) => c.focused);
        if (now?.id !== cur.id) break;
      }
    }
    throw new Error('focus never reached ' + id);
  }
  async function pick(page, id) { await focusTo(page, id); await page.keyboard.press('Enter'); await page.waitForTimeout(200); }

  test('the whole series stage with the keyboard alone: arrows move focus, Enter presses, Esc leaves', async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watchErrors(page);
    await boot(page);
    await openWorkshop(page);
    await shot(page, 'keyboard-00-open');
    await pick(page, 'pred_v_14_8');
    await pick(page, 'primary');
    expect((await state(page)).phase).toBe('play');
    // Enter on a cell body turns it round (cell 3 starts backwards).
    await pick(page, 'flip_c3');
    expect((await state(page)).flipped.c3).toBe(false);
    for (const [a, b] of chain(['c1', 'c2', 'c3', 'c4'])) {
      await pick(page, `term_${a}`);
      await pick(page, `term_${b}`);
    }
    await shot(page, 'keyboard-01-wired');
    expect((await state(page)).analysis.voltage).toBe(14.8);
    await pick(page, 'primary');
    await expect.poll(async () => (await saved(page)).batteryPack?.done).toContain('series');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await garage(page)).paused).toBe(false);
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });
});
