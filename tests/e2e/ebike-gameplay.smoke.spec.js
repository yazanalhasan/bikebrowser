/**
 * E-bike bench, played for real (Act 2 Build 2).
 *
 * Drives the actual game with the keyboard and the mouse (touch on the
 * phone): walk to the bench with the arrow keys, press E, click parts,
 * run the bench test, ride the proving route, read the telemetry, log the
 * segment. Nothing here calls a scene method to make progress; the
 * Phaser handle is only used to READ where a control is on screen (so the
 * real mouse can click it) and to read the result back.
 *
 * Three viewports: 1440x900 desktop, 1024x768 tablet, 390x844 phone. Each
 * must finish with 0 console errors, 0 page errors, 0 failed requests.
 * Screenshots go to BB_SHOT_DIR (default test-results/ebike) for a human
 * to LOOK at.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'ebike');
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

// The garage's music and ambience elements are re-pointed at boot and the browser
// cancels the first range request. Reproduced on origin/main with none of this
// branch's code, so it is not a failure of the bench.
const PRE_EXISTING_AUDIO_ABORT = /requestfailed: .*\/game\/audio\/.* net::ERR_ABORTED/;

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
  await page.waitForTimeout(1200);
  await dismissDialogs(page);
}

const garage = (page) => page.evaluate(() => {
  const s = window.__phaserGame.scene.getScene('ZuzuGarageScene');
  const p = s.player.sprite;
  return { x: p.x, y: p.y, paused: s.scene.isPaused() };
});

/** Walk with the arrow keys until the child is at (tx, ty) (within tol). */
async function walkTo(page, tx, ty, tol = 14) {
  for (let i = 0; i < 160; i += 1) {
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

const benchControls = (page) => page.evaluate(() => {
  const s = window.__phaserGame.scene.getScene('EbikeBenchScene');
  return s?.scene.isActive() ? s.debugControls() : null;
});
const benchState = (page) => page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugState());
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')));

async function control(page, id) {
  await expect.poll(async () => (await benchControls(page))?.some((c) => c.id === id), { timeout: 8000, message: `control ${id}` }).toBe(true);
  const c = (await benchControls(page)).find((x) => x.id === id);
  return c;
}

/** Click a control with the real mouse (or a real touch on the phone). */
async function press(page, id, touch = false) {
  const c = await control(page, id);
  expect(c.disabled, `${id} disabled`).toBeFalsy();
  if (touch) await page.touchscreen.tap(c.x, c.y);
  else await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(250);
}

async function shot(page, name) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}

async function openBenchFromGarage(page) {
  // Walk from the spawn to the bench with the arrow keys, press E.
  await walkTo(page, 522, 478);
  // The garage's own idle quiz can pop up while a child stands still; a child skips it.
  const skip = page.getByText('Skip this one');
  if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForTimeout(400); }
  await page.keyboard.press('e', { delay: 150 });
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('EbikeBenchScene')?.scene.isActive(), null, { timeout: 8000 });
  await expect.poll(async () => (await garage(page)).paused).toBe(true);
  await page.waitForTimeout(600);
}

async function playFullBuild(page, tag, { touch = false } = {}) {
  await openBenchFromGarage(page);
  await shot(page, `${tag}-01-assemble-default`);

  // A tempting wrong build first: 500 W motor on a 48 V pack but the compact 36 V controller.
  await press(page, 'opt_motor_m500', touch);
  await press(page, 'opt_pack_v48', touch);
  await shot(page, `${tag}-02-assemble-mismatch`);

  // Bench test (keyboard for the stage switch, mouse for the button).
  await page.keyboard.press('2');
  await press(page, 'primary', touch);
  let st = await benchState(page);
  expect(st.bench.passed).toBe(false);
  expect(st.bench.faults).toContain('controller_overvoltage');
  await shot(page, `${tag}-03-bench-fault`);

  // Ride is refused without a passing bench test.
  await page.keyboard.press('3');
  await press(page, 'primary', touch);
  st = await benchState(page);
  expect(st.trial).toBeNull();
  expect((await saved(page)).ebike?.trial ?? null).toBeNull();

  // Fix the build: matching controller, more energy, thicker wiring.
  await page.keyboard.press('1');
  await press(page, 'opt_controller_c48', touch);
  await press(page, 'opt_capacity_ah12', touch);
  await press(page, 'opt_wiring_awg12', touch);
  await shot(page, `${tag}-04-assemble-fixed`);

  await page.keyboard.press('2');
  await press(page, 'primary', touch);
  st = await benchState(page);
  expect(st.bench.passed).toBe(true);
  await shot(page, `${tag}-05-bench-pass`);

  // First ride: boost both climbs in the heat -> the controller runs out of margin.
  await page.keyboard.press('3');
  await press(page, 'assist_1_boost', touch);
  await press(page, 'assist_3_boost', touch);
  await press(page, 'primary', touch);
  st = await benchState(page);
  expect(st.trial.passed).toBe(false);
  expect(st.trial.faults).toContain('thermal_cutback');
  expect((await benchControls(page)).some((c) => c.id.startsWith('log_'))).toBe(false);
  await shot(page, `${tag}-06-ride-failed`);

  // Re-plan: tour on every segment.
  await press(page, 'assist_1_tour', touch);
  await press(page, 'assist_3_tour', touch);
  await press(page, 'primary', touch);
  st = await benchState(page);
  expect(st.trial.passed).toBe(true);
  await shot(page, `${tag}-07-ride-passed`);

  // B2: every result line (Time included) is visible and none sits under a Log button.
  const logs = (await benchControls(page)).filter((c) => c.id.startsWith('log_'));
  expect(logs.length).toBe(4);
  const lines = await page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugResultRects());
  expect(lines.some((l) => /^Time /.test(l.text))).toBe(true);
  for (const l of lines) {
    for (const b of logs) {
      const bx0 = b.x - b.w / 2, bx1 = b.x + b.w / 2, by0 = b.y - b.h / 2, by1 = b.y + b.h / 2;
      const overlaps = l.x < bx1 && l.x + l.w > bx0 && l.y < by1 - 1 && l.y + l.h > by0 + 1;
      expect(overlaps, `result line "${l.text}" overlaps ${b.id}`).toBe(false);
    }
  }

  // B1: ride passed -> change one segment to Eco -> close and reopen: the old ride must
  // not be loggable for the new plan until it is ridden again.
  await press(page, 'assist_0_eco', touch);
  expect((await saved(page)).ebike.trial ?? null).toBeNull();
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await garage(page)).paused).toBe(false);
  await openBenchFromGarage(page);
  await page.keyboard.press('3');
  await page.waitForTimeout(300);
  expect((await benchControls(page)).some((c) => c.id.startsWith('log_'))).toBe(false);
  expect((await benchState(page)).trial).toBeNull();
  expect((await saved(page)).ebike.proven ?? false).toBe(false);
  await shot(page, `${tag}-07b-replan-needs-reride`);
  // Put the plan back and ride again; Log returns.
  await press(page, 'assist_0_tour', touch);
  await press(page, 'primary', touch);
  st = await benchState(page);
  expect(st.trial.passed).toBe(true);

  // Log the wrong segment: nothing completes.
  const wrong = (st.trial.limitingSegment + 1) % 4;
  await press(page, `log_${wrong}`, touch);
  expect((await benchState(page)).message).toMatch(/Not that one/);
  expect((await saved(page)).ebike?.proven ?? false).toBe(false);

  // Log the right one.
  await press(page, `log_${st.trial.limitingSegment}`, touch);
  await expect.poll(async () => (await saved(page)).ebike?.proven).toBe(true);
  await shot(page, `${tag}-08-logged`);
  const s = await saved(page);
  expect(s.milestones.completed).toContain('ms_ebike_proving_run');
  expect(s.builds.ebike.designKey).toBe('m500|v48|nmc|ah12|c48|awg12');

  // Leave with Esc: the garage resumes and the bench now shows the finished bike.
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await garage(page)).paused).toBe(false);
  await shot(page, `${tag}-09-garage-after`);
}

for (const vp of [
  { tag: 'desktop', width: 1440, height: 900, touch: false },
  { tag: 'tablet', width: 1024, height: 768, touch: false },
  { tag: 'phone', width: 390, height: 844, touch: true },
]) {
  test.describe(`e-bike bench @ ${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test('walk to the bench, build, test, ride and log - real input, no errors', async ({ page }) => {
      test.setTimeout(240_000);
      const problems = watchErrors(page);
      await boot(page);
      await shot(page, `${vp.tag}-00-garage`);
      await playFullBuild(page, vp.tag, { touch: vp.touch });

      // Everything up to here: strictly zero.
      const ignorable = (p) => /UX audit service error/.test(p) || PRE_EXISTING_AUDIO_ABORT.test(p);
      expect(problems.filter((p) => !ignorable(p))).toEqual([]);

      // The save survives a reload and the e-bike is still proven. A reload
      // aborts whatever was still downloading (that is the browser, not a
      // failed asset), so only aborted requests are tolerated after it;
      // console errors, page errors and HTTP errors stay at zero.
      const mark = problems.length;
      await page.reload();
      await waitForGameBoot(page);
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
      await page.waitForTimeout(800);
      const s = await saved(page);
      expect(s.ebike.proven).toBe(true);
      expect(s.milestones.completed).toContain('ms_ebike_proving_run');
      const after = problems.slice(mark).filter((p) => !ignorable(p) && !/^requestfailed: .* net::ERR_ABORTED$/.test(p));
      expect(after).toEqual([]);
    });
  });
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Card #174: the preview bike is at least life size and no part chip sits on it.
for (const vp of [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
]) {
  const tag = `${vp.width}x${vp.height}`;
  test.describe(`e-bike preview @ ${tag}`, () => {
    test.use({ viewport: vp, hasTouch: vp.width < 500 });

    test('bike drawn at >=1x with every part chip clear of it', async ({ page }) => {
      test.setTimeout(120_000);
      const problems = watchErrors(page);
      await boot(page);
      await openBenchFromGarage(page);

      const check = async (stage) => {
        await shot(page, `preview-${tag}-${stage}`);
        const p = await page.evaluate(() => window.__phaserGame.scene.getScene('EbikeBenchScene').debugPreview());
        if (!p) return false;
        console.log(`preview ${tag} ${stage}: scale ${p.scale.toFixed(3)}`);
        expect(p.scale, `${stage} bike scale`).toBeGreaterThanOrEqual(1);
        expect(p.chips.length).toBe(4);
        p.chips.forEach((c, i) => {
          expect(overlap(c, p.bike), `${stage} chip ${i} overlaps the bike`).toBe(false);
          p.chips.slice(i + 1).forEach((d) => expect(overlap(c, d), `${stage} chip ${i} overlaps another chip`).toBe(false));
        });
        return true;
      };

      expect(await check('assemble')).toBe(true);
      // The stand shows the same picture where there is room for it (not on the phone).
      await page.keyboard.press('2');
      await page.waitForTimeout(300);
      expect(await check('bench')).toBe(vp.width >= 500);

      expect(problems.filter((p) => !/UX audit service error/.test(p) && !PRE_EXISTING_AUDIO_ABORT.test(p))).toEqual([]);
    });
  });
}

test.describe('e-bike bench: keyboard only', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  /** Move the focus ring to a control using only the arrow keys. */
  async function focusTo(page, id) {
    for (let i = 0; i < 40; i += 1) {
      const cs = await benchControls(page);
      const cur = cs.find((c) => c.focused);
      const tgt = cs.find((c) => c.id === id);
      if (cur?.id === id) return;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;
      const order = Math.abs(dy) > Math.abs(dx) * 0.5
        ? [dy > 0 ? 'ArrowDown' : 'ArrowUp', dx > 0 ? 'ArrowRight' : 'ArrowLeft']
        : [dx > 0 ? 'ArrowRight' : 'ArrowLeft', dy > 0 ? 'ArrowDown' : 'ArrowUp'];
      for (const key of order) {
        await page.keyboard.press(key);
        await page.waitForTimeout(120);
        const now = (await benchControls(page)).find((c) => c.focused);
        if (now?.id !== cur.id) break;
      }
    }
    throw new Error('focus never reached ' + id);
  }
  async function pick(page, id) { await focusTo(page, id); await page.keyboard.press('Enter'); await page.waitForTimeout(250); }

  test('whole build with the keyboard alone: arrows move focus, Enter presses, 1/2/3 switch stage, Esc leaves', async ({ page }) => {
    test.setTimeout(150_000);
    const problems = watchErrors(page);
    await boot(page);
    await openBenchFromGarage(page);
    await shot(page, 'keyboard-00-open');

    for (const id of ['opt_motor_m500', 'opt_pack_v48', 'opt_controller_c48', 'opt_capacity_ah12', 'opt_wiring_awg12']) await pick(page, id);
    await shot(page, 'keyboard-01-focus-ring');
    await page.keyboard.press('2');
    await pick(page, 'primary');
    expect((await benchState(page)).bench.passed).toBe(true);
    await page.keyboard.press('3');
    await pick(page, 'primary');
    const st = await benchState(page);
    expect(st.trial.passed).toBe(true);
    await pick(page, `log_${st.trial.limitingSegment}`);
    await expect.poll(async () => (await saved(page)).ebike?.proven).toBe(true);
    await shot(page, 'keyboard-02-logged');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await garage(page)).paused).toBe(false);
    expect(problems.filter((p) => !/UX audit service error/.test(p) && !PRE_EXISTING_AUDIO_ABORT.test(p))).toEqual([]);
  });
});
