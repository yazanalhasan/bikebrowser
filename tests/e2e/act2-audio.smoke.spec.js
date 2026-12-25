/**
 * Act 2 sound cues, heard in the real game (card #45).
 *
 * Real mouse and keyboard on the battery workshop, the e-bike bench, the audio
 * panel and the pause menu. Two read-only probes: the audio manager's play calls
 * are recorded by key, and every WebAudio buffer source that actually starts is
 * recorded by duration. Zuzu is teleported beside each station (setup only).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'act2-audio');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const GARAGE = JSON.parse(fs.readFileSync(path.join('public', 'layouts', 'ebike-garage.layout.json'), 'utf8')).objects;
const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  gameSettings: { speechEnabled: false, autoSpeak: false },
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};
// The browser cancelling a re-pointed media element on a music crossfade is not a failure.
const ignorable = (p) => /UX audit service error/.test(p) || /requestfailed: .*\/game\/audio\/.* net::ERR_ABORTED/.test(p);

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  return problems;
}

async function boot(page, save = SAVE) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('bikebrowser_game_save')) localStorage.setItem('bikebrowser_game_save', JSON.stringify(s));
    window.__started = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function patched(...a) {
      window.__started.push(this.buffer);
      return start.apply(this, a);
    };
  }, save);
  await waitForGameBoot(page);
  await page.waitForFunction(() => Boolean(window.__phaserGame.registry.get('audioManager')));
  await page.evaluate(() => {
    const mgr = window.__phaserGame.registry.get('audioManager');
    window.__cues = [];
    for (const name of ['playSfx', 'playStinger']) {
      const real = mgr[name].bind(mgr);
      mgr[name] = (key, ...rest) => { window.__cues.push(key); return real(key, ...rest); };
    }
  });
}

const cues = (page) => page.evaluate(() => window.__cues.splice(0));
// True once a source playing the decoded file of `key` has really started. The
// buffer itself is compared: decoded lengths carry codec padding.
const started = (page, key) => page.evaluate((k) => {
  const buf = window.__phaserGame.registry.get('audioManager')._buffers.get(k);
  return Boolean(buf) && window.__started.includes(buf);
}, key);
const mix = (page) => page.evaluate(() => {
  const m = window.__phaserGame.registry.get('audioManager');
  return { ctx: m.ctx.state, master: m.masterGain.gain.value, sfx: m.sfxGain.gain.value, music: m._currentMusicKey, ambient: m._currentAmbientKey };
});

async function garageReady(page) {
  await page.waitForFunction(() => Boolean(window.__phaserGame.scene.getScene('ZuzuGarageScene')?.player?.sprite?.body));
  await dismissDialogs(page);
  await page.waitForFunction(() => !window.__phaserGame.scene.getScene('ZuzuGarageScene').scene.isPaused());
}

async function openStation(page, at, sceneKey) {
  await page.evaluate(({ x, y }) => window.__phaserGame.scene.getScene('ZuzuGarageScene').player.sprite.body.reset(x, y), at);
  await page.waitForTimeout(400);
  await cues(page);
  for (let i = 0; i < 5; i += 1) {
    const skip = page.getByText('Skip this one');
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.keyboard.press('e', { delay: 150 });
    try {
      await page.waitForFunction((k) => window.__phaserGame.scene.getScene(k)?.scene.isActive(), sceneKey, { timeout: 2500 });
      await page.waitForTimeout(700);
      return;
    } catch { /* press again */ }
  }
  throw new Error(`E never opened ${sceneKey}`);
}

async function press(page, sceneKey, id) {
  const find = () => page.evaluate(({ k, i }) => window.__phaserGame.scene.getScene(k).debugControls().find((c) => c.id === i) || null, { k: sceneKey, i: id });
  await expect.poll(async () => Boolean(await find()), { message: `control ${id}` }).toBe(true);
  const c = await find();
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(250);
}

const shot = async (page, name) => { await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };

for (const vp of [{ name: 'desktop', width: 1280, height: 720 }, { name: 'tablet', width: 1024, height: 768 }, { name: 'phone', width: 390, height: 844 }]) {
  test(`${vp.name}: battery workshop and e-bike bench are heard`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const problems = watchErrors(page);
    await boot(page);
    await garageReady(page);

    const B = 'BatteryPackScene';
    await openStation(page, { x: GARAGE.interact_battery.x - 36, y: GARAGE.interact_battery.y + 20 }, B);
    expect(await cues(page)).toContain('ui_panel_open');
    await shot(page, `${vp.name}-01-battery`);
    // Keyboard: stage 2 is still locked, and says so out loud.
    await page.keyboard.press('2');
    await expect.poll(() => page.evaluate(() => window.__cues.includes('ui_error'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(async () => cues(page)).toContain('ui_panel_close');

    const E = 'EbikeBenchScene';
    await openStation(page, { x: GARAGE.interact_ebike.x, y: GARAGE.interact_ebike.y }, E);
    expect(await cues(page)).toContain('ui_panel_open');
    await press(page, E, 'opt_motor_m500');
    expect(await cues(page)).toContain('ratchet_click');
    await page.keyboard.press('2');
    await page.waitForTimeout(250);
    expect(await cues(page)).toContain('ui_tap');
    await press(page, E, 'primary');
    const bench = await cues(page);
    expect(bench).toContain('ebike_motor_whirr');
    expect(bench.some((k) => k === 'ui_success' || k === 'ui_error')).toBe(true);
    await expect.poll(() => started(page, 'ebike_motor_whirr'), { message: 'the motor file really started' }).toBe(true);
    await shot(page, `${vp.name}-02-bench`);
    await page.keyboard.press('Escape');
    await expect.poll(async () => cues(page)).toContain('ui_panel_close');
    expect(problems.filter((p) => !ignorable(p))).toEqual([]);
  });
}

test('a wired lead clips, a short circuit warns once', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchErrors(page);
  await boot(page);
  await garageReady(page);
  const B = 'BatteryPackScene';
  await openStation(page, { x: GARAGE.interact_battery.x - 36, y: GARAGE.interact_battery.y + 20 }, B);
  const ids = () => page.evaluate((k) => window.__phaserGame.scene.getScene(k).debugControls().map((c) => c.id), B);
  // Answer every prediction question with its first option, then lock it in.
  const asked = new Set();
  for (const id of await ids()) {
    if (!id.startsWith('pred_')) continue;
    const q = id.split('_')[1];
    if (!asked.has(q)) { asked.add(q); await press(page, B, id); }
  }
  await press(page, B, 'primary');
  await cues(page);
  const terms = (await ids()).filter((i) => i.startsWith('term_'));
  const unit = terms.find((i) => !i.startsWith('term_PACK')).split('_')[1];
  // Both ends of one cell joined together: a short.
  await press(page, B, `term_${unit}_p`);
  await press(page, B, `term_${unit}_m`);
  await page.waitForTimeout(400);
  const heard = await cues(page);
  expect(heard).toContain('battery_lead_clip');
  expect(heard.filter((k) => k === 'ui_error')).toHaveLength(1);
  await expect.poll(() => started(page, 'battery_lead_clip'), { message: 'the clip file really started' }).toBe(true);
  await shot(page, 'desktop-03-battery-short');
  await press(page, B, 'undo');
  expect(await cues(page)).toContain('ui_tap');
  expect(problems.filter((p) => !ignorable(p))).toEqual([]);
});

test('mute is obeyed and remembered; a paused game stays quiet when the tab returns', async ({ page }) => {
  const problems = watchErrors(page);
  await boot(page);
  await garageReady(page);
  await expect.poll(async () => (await mix(page)).master).toBeGreaterThan(0.9);

  await page.getByRole('button', { name: /audio|sound|🔊/i }).first().click();
  await page.getByRole('button', { name: 'Sound ON' }).click();
  await expect.poll(async () => (await mix(page)).master).toBeLessThan(0.02);
  await shot(page, 'desktop-04-muted');
  // boot() navigates again, which is the reload. Let the first load finish so
  // the navigation does not cut its requests off.
  await page.waitForLoadState('networkidle');
  await boot(page);
  await expect.poll(async () => (await mix(page)).master).toBeLessThan(0.02);
  await page.evaluate(() => window.__phaserGame.registry.get('audioManager').setSetting('masterMute', false));

  // Hide the tab and bring it back: the game pauses itself, so it must stay silent.
  const setHidden = (hidden) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await setHidden(true);
  await expect.poll(async () => (await mix(page)).ctx).toBe('suspended');
  await setHidden(false);
  await page.waitForTimeout(800);
  expect((await mix(page)).ctx).toBe('suspended');
  await shot(page, 'desktop-05-paused-after-return');
  expect(problems.filter((p) => !ignorable(p))).toEqual([]);
});

test('the Altiplano replaces the garage ambience with its own wind and loop', async ({ page }) => {
  const problems = watchErrors(page);
  await boot(page);
  await garageReady(page);
  await expect.poll(async () => (await mix(page)).ambient).toBe('garage_ambience');
  await page.evaluate(() => { window.__phaserGame.scene.stop('ZuzuGarageScene'); window.__phaserGame.scene.start('AltiplanoScene'); });
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.scene.isActive());
  await expect.poll(async () => (await mix(page)).music, { timeout: 15_000 }).toBe('altiplano_loop');
  await expect.poll(async () => (await mix(page)).ambient, { timeout: 15_000 }).toBe('desert_wind');
  await shot(page, 'desktop-06-altiplano');
  expect(problems.filter((p) => !ignorable(p))).toEqual([]);
});
