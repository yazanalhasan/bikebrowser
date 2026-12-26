/**
 * Shared real-input helpers for the Altiplano scene specs: a proven-e-bike
 * save, the walk by arrow keys, E, and the dialog buttons.
 */
import path from 'node:path';
import { expect } from '../../quietTest.js';
import { waitForGameBoot } from './gameBoot.js';

export const GOOD_DESIGN = { motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12' };

export function seed(overrides = {}) {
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
export const PRE_EXISTING_AUDIO_ABORT = /requestfailed: .*\/game\/audio\/.* net::ERR_ABORTED/;
export const ignorable = (p) => /UX audit service error/.test(p) || PRE_EXISTING_AUDIO_ABORT.test(p);

export function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  return problems;
}

export async function bootToMap(page, save) {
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

export const altiplano = (page) => page.evaluate(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.debugState?.() ?? null);
export const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')));

export async function shot(page, name, dir) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

/** Where a world-map marker is on the screen, so the real mouse can hit it. */
export async function markerScreenPos(page, locationId) {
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

export const player = async (page) => (await altiplano(page)).player;

/** Walk with the arrow keys to (tx, ty). Short key taps so the stop is precise; gives up after a while. */
export async function walkTo(page, tx, ty, tol = 16) {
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

export async function walkPath(page, points) {
  for (const [x, y] of points) {
    const r = await walkTo(page, x, y);
    if (r?.stuck) throw new Error(`stuck at ${Math.round(r.x)},${Math.round(r.y)} on the way to ${x},${y}`);
  }
}

export const dialogBox = (page) => page.getByTestId('dialog-box');

/** Press a dialog button with the real mouse, a real tap, or the keyboard (Tab to it, then Enter). */
export async function choose(page, name, how) {
  const btn = dialogBox(page).getByRole('button', { name, exact: false }).first();
  await expect(btn, `dialog button ${name}`).toBeVisible({ timeout: 8000 });
  if (how === 'touch') await btn.tap();
  else if (how === 'key') {
    await btn.focus();
    await page.keyboard.press('Enter');
  } else await btn.click();
  await page.waitForTimeout(220);
}

export async function expectDialog(page, re) {
  await expect(dialogBox(page)).toContainText(re, { timeout: 8000 });
}

export async function closeDialog(page, how) {
  const c = dialogBox(page).getByRole('button', { name: /^(Close|Continue|Done reading|Step back|Leave it for now|Leave the board)/ }).first();
  if (await c.isVisible().catch(() => false)) {
    if (how === 'touch') await c.tap(); else if (how === 'key') { await c.focus(); await page.keyboard.press('Enter'); } else await c.click();
  }
  await page.waitForTimeout(250);
}

/** Stand at a station and press E. */
export async function interact(page, tx, ty) {
  const at = await walkTo(page, tx, ty, 8);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.keyboard.press('e', { delay: 120 });
    if (await dialogBox(page).isVisible({ timeout: 2500 }).catch(() => false)) return;
    await page.waitForTimeout(400);
  }
  const where = await player(page);
  throw new Error(`E at ${Math.round(at.x)},${Math.round(at.y)} (now ${Math.round(where.x)},${Math.round(where.y)}) opened nothing near ${tx},${ty}`);
}

export async function learnPhrase(page, listName, how) {
  await choose(page, listName, how);
  await choose(page, /Got it/, how);
  await expect(dialogBox(page)).toContainText(/You learned it/);
  await choose(page, /Back to the board/, how);
}

export async function enterFromMap(page, how, { keepDialog = false } = {}) {
  await expect.poll(async () => markerScreenPos(page, 'andes_altiplano'), { timeout: 8000 }).not.toBeNull();
  const pos = await markerScreenPos(page, 'andes_altiplano');
  if (how === 'touch') await page.touchscreen.tap(pos.x, pos.y);
  else await page.mouse.click(pos.x, pos.y);
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('AltiplanoScene')?.scene.isActive(), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  // A first visit opens with the region's legend (#258): the child reads it and closes it.
  if (!keepDialog && await dialogBox(page).isVisible().catch(() => false)) await closeDialog(page, how);
}

