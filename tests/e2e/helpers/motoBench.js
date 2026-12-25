/**
 * Drives a motorcycle bench on /moto-preview.html with a real mouse or finger.
 * The Phaser handle is only used to READ where a control is and what the scene
 * says. Screenshots go to BB_SHOT_DIR (default test-results/moto).
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '../../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'moto');

export const VIEWS = [
  { name: 'desktop', viewport: { width: 1280, height: 720 }, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
  { name: 'phone-sideways', viewport: { width: 844, height: 390 }, hasTouch: true },
];

export const saveNow = (page) => page.evaluate(() => localStorage.getItem('bikebrowser_game_save'));

export async function openBench(page, bench, sceneKey, view = VIEWS[0]) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });

  await page.goto(`/moto-preview.html?bench=${bench}`);
  await page.waitForFunction((key) => window.__motoPreview?.scene.getScene(key)?.debugControls?.().length > 2, sceneKey);

  const read = (fn) => page.evaluate(
    ([key, name]) => window.__motoPreview.scene.getScene(key)[name](), [sceneKey, fn],
  );
  const press = async (id) => {
    await expect.poll(async () => (await read('debugControls')).some((c) => c.id === id && !c.disabled)).toBe(true);
    const c = (await read('debugControls')).find((k) => k.id === id);
    if (view.hasTouch) await page.touchscreen.tap(c.x, c.y);
    else await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(150);
  };
  const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(100); };
  /** Walk the focus ring to a control and press Enter. */
  const choose = async (id) => {
    // The first key only shows the ring.
    if (!(await read('debugState')).ring) await key('ArrowDown');
    for (let i = 0; i < 12; i += 1) {
      const focused = await page.evaluate((s) => window.__motoPreview.scene.getScene(s)._focusId, sceneKey);
      if (focused === id) break;
      await key('ArrowDown');
    }
    await key('Enter');
  };
  /** Press Next until the story has been read. */
  const story = async (by = press) => {
    for (let i = 0; i < 8 && (await read('debugState')).unread; i += 1) await by('next');
  };
  // Every screenshot is also a check that no sentence collides or spills.
  const shot = async (n) => {
    await page.screenshot({ path: path.join(SHOT_DIR, `${bench}-${view.name}-${n}.png`) });
    expect.soft(await read('debugTextProblems'), `${view.name} ${n}`).toEqual([]);
  };
  return { read, press, key, choose, story, shot, problems };
}
