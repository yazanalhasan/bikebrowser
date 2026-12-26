/**
 * A place name on the Neighborhood map belongs to its pin (card #1061).
 *
 * The map scrolls under a DOM HUD. Names were pulled left of the icon
 * rail even when their pin was off the right edge, so "Desert Trail" sat
 * on open grass with no place anywhere near it.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport, placePlayer, dismissDialogs } from './helpers/overlapAudit.js';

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

/** The default spawn, plus stops that scroll the camera to every side. */
const STOPS = {
  crossroads: { x: 640, y: 480 },
  'east end': { x: 1300, y: 480 },
  'south east': { x: 1300, y: 780 },
  north: { x: 800, y: 220 },
  'west end': { x: 250, y: 480 },
};

/** Screen-space pins and names, plus whatever breaks the rule. */
function readPins(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('OverworldScene');
    const cam = scene.cameras.main;
    const sx = (x) => (x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
    const sy = (y) => (y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
    return scene._locationMarkers.map((loc) => {
      const pin = { x: Math.round(sx(loc.x)), y: Math.round(sy(loc.y)) };
      const name = { x: Math.round(sx(loc.label.x)), y: Math.round(sy(loc.label.y)) };
      return {
        place: loc.sceneDef.name,
        pin,
        name,
        shown: loc.label.visible,
        onScreen: pin.x >= 0 && pin.x <= cam.width && pin.y >= 0 && pin.y <= cam.height,
        // The name spans its pin's x, and is no further up or down than
        // the 30px the layout puts it.
        attached: Math.abs(loc.label.x - loc.x) <= loc.label.displayWidth / 2
          && Math.abs(loc.label.y - loc.y) <= 31,
        // Well inside the screen and left of the rail: nothing excuses
        // a missing name here.
        inTheOpen: pin.x > 200 && pin.x < cam.width - 130 && pin.y > 140 && pin.y < cam.height - 260,
      };
    });
  });
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
]) {
  const size = `${viewport.width}x${viewport.height}`;

  test(`every place name on the map sits on an on-screen pin at ${size}`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
      localStorage.setItem('bikebrowser_onboarded', '1');
    }, SAVE);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize(viewport);
    await waitForGameBoot(page);
    await setViewport(page, viewport);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const game = window.__phaserGame;
      game.scene.scenes.find((s) => s.scene.isActive()).scene.start('OverworldScene');
    });
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('OverworldScene')?.player);
    await dismissDialogs(page);

    const stray = [];
    const missing = [];
    for (const [stop, pos] of Object.entries(STOPS)) {
      await placePlayer(page, 'OverworldScene', pos);
      // The camera eases after him.
      await page.waitForTimeout(1500);
      for (const p of await readPins(page)) {
        const where = `${stop}: ${p.place} pin ${p.pin.x},${p.pin.y} name ${p.name.x},${p.name.y}`;
        if (p.shown && !(p.onScreen && p.attached)) stray.push(where);
        if (!p.shown && p.inTheOpen) missing.push(where);
      }
      await page.screenshot({ path: testInfo.outputPath(`${size}-${stop.replace(' ', '-')}.png`) });
    }
    expect(stray, 'names with no pin under them').toEqual([]);
    expect(missing, 'pins in plain view without their name').toEqual([]);
    expect(errors).toEqual([]);
  });
}
