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

const GARAGE_PIN = { x: 250, y: 230 };

/** The default spawn, plus stops that scroll the camera to every side. */
const STOPS = {
  crossroads: { x: 640, y: 480 },
  'east end': { x: 1300, y: 480 },
  'south east': { x: 1300, y: 780 },
  north: { x: 800, y: 220 },
  'west end': { x: 250, y: 480 },
  // Standing on a place, so he is where its name is.
  'at sports fields': { x: 1280, y: 450 },
  // Where coming back from a place puts him: feet on its pin.
  'back from sports fields': { x: 1280, y: 380 },
  'back from dog park': { x: 270, y: 700 },
  // Pins and names part way over the left and top edges.
  'left edge': { x: 900, y: 700 },
};

/** Boot on a fresh save and open the map. Returns the page errors. */
async function openMap(page, viewport) {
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
  return errors;
}

/** Screen-space pins and names, plus whatever breaks the rule. */
function readPins(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('OverworldScene');
    const cam = scene.cameras.main;
    const sx = (x) => (x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
    const sy = (y) => (y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
    // Zuzu's drawn art: 46 x 92 world px standing on his feet.
    const him = scene.player.container;
    const zuzu = { l: sx(him.x - 23), r: sx(him.x + 23), t: sy(him.y - 92), b: sy(him.y) };
    const inView = (l, t, r, b) => l >= 0 && t >= 0 && r <= cam.width && b <= cam.height;
    return scene._locationMarkers.map((loc) => {
      const box = loc.label.getBounds();
      const n = { l: sx(box.x), r: sx(box.x + box.width), t: sy(box.y), b: sy(box.y + box.height) };
      const pin = { x: Math.round(sx(loc.x)), y: Math.round(sy(loc.y)) };
      const name = { x: Math.round(sx(loc.label.x)), y: Math.round(sy(loc.label.y)) };
      const crosses = (obj) => {
        const b = obj.getBounds();
        return sx(b.x) < zuzu.r && zuzu.l < sx(b.x + b.width)
          && sy(b.y) < zuzu.b && zuzu.t < sy(b.y + b.height);
      };
      // Everything else the pin draws: ring, icon, progress bar, quest mark.
      const art = [loc.marker, loc.icon, ...(loc.bar || []), loc.questMarker].filter(Boolean);
      const ring = loc.marker.getBounds();
      return {
        place: loc.sceneDef.name,
        pin,
        name,
        shown: loc.label.visible,
        // The whole pin and the whole name, not just their centres.
        onScreen: inView(pin.x - 23, pin.y - 23, pin.x + 23, pin.y + 23),
        whole: inView(n.l, n.t, n.r, n.b),
        onZuzu: n.l < zuzu.r && zuzu.l < n.r && n.t < zuzu.b && zuzu.t < n.b,
        artOnZuzu: art.some((o) => o.visible && crosses(o)),
        pinShown: loc.marker.visible,
        pinCrossesZuzu: sx(ring.x) < zuzu.r && zuzu.l < sx(ring.x + ring.width)
          && sy(ring.y) < zuzu.b && zuzu.t < sy(ring.y + ring.height),
        promptShown: loc.prompt.visible,
        promptOnZuzu: loc.prompt.visible && crosses(loc.prompt),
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
    const errors = await openMap(page, viewport);

    const stray = [];
    const missing = [];
    const clipped = [];
    const covering = [];
    const gone = [];
    let prompts = 0;
    for (const [stop, pos] of Object.entries(STOPS)) {
      await placePlayer(page, 'OverworldScene', pos);
      // The camera eases after him.
      await page.waitForTimeout(1500);
      for (const p of await readPins(page)) {
        const where = `${stop}: ${p.place} pin ${p.pin.x},${p.pin.y} name ${p.name.x},${p.name.y}`;
        if (p.shown && !(p.onScreen && p.attached)) stray.push(where);
        if (p.shown && !p.whole) clipped.push(where);
        if (p.shown && p.onZuzu) covering.push(where);
        if (p.artOnZuzu) covering.push(`${where} (pin art)`);
        if (p.promptOnZuzu) covering.push(`${where} (prompt)`);
        if (p.promptShown) prompts += 1;
        // A pin he is clear of is drawn again.
        if (!p.pinShown && !p.pinCrossesZuzu) gone.push(where);
        if (!p.shown && p.inTheOpen && !p.onZuzu && !p.pinCrossesZuzu) missing.push(where);
      }
      await page.screenshot({ path: testInfo.outputPath(`${size}-${stop.replaceAll(' ', '-')}.png`) });
    }
    expect(stray, 'names with no pin under them').toEqual([]);
    expect(missing, 'pins in plain view without their name').toEqual([]);
    expect(clipped, 'names cut by the screen edge').toEqual([]);
    expect(covering, 'names, pins or prompts drawn across Zuzu').toEqual([]);
    expect(gone, 'pins left hidden after he moved away').toEqual([]);
    // Lifting a prompt off him must not lose it.
    expect(prompts, 'prompts shown while standing at places').toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
}

// The prompt moves above his head when he stands on a pin, far from the
// pin it used to sit beside, so it has to take the press itself.
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
]) {
  const size = `${viewport.width}x${viewport.height}`;

  test(`pressing the lifted Enter prompt enters the place at ${size}`, async ({ page }) => {
    test.setTimeout(120_000);
    await openMap(page, viewport);
    await placePlayer(page, 'OverworldScene', GARAGE_PIN);
    await page.waitForTimeout(1500);

    const press = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScene('OverworldScene');
      const cam = scene.cameras.main;
      const loc = scene._locationMarkers.find((l) => l.sceneDef.key === 'ZuzuGarageScene');
      const canvas = scene.game.canvas.getBoundingClientRect();
      const k = canvas.width / cam.width;
      return {
        shown: loc.prompt.visible,
        lift: loc.y - loc.prompt.y,
        x: canvas.x + ((loc.prompt.x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2) * k,
        y: canvas.y + ((loc.prompt.y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2) * k,
      };
    });
    expect(press.shown).toBe(true);
    // Further off the pin than a press on the pin reaches.
    expect(press.lift).toBeGreaterThan(40);

    await page.mouse.click(press.x, press.y);
    await page.waitForFunction(
      () => window.__phaserGame.scene.isActive('ZuzuGarageScene'),
      null,
      { timeout: 10_000 },
    );
  });
}

test('the lifted Enter prompt steps out from under the heat cue on a phone', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await openMap(page, { width: 390, height: 844 });
  const pill = page.getByTestId('heat-hydration-pill');
  await expect(pill).toBeVisible({ timeout: 15_000 });
  // Up and left of the Garage, where the lift put the prompt behind it.
  await placePlayer(page, 'OverworldScene', { x: GARAGE_PIN.x - 40, y: GARAGE_PIN.y - 40 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: testInfo.outputPath('heat-cue.png') });

  const prompt = await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('OverworldScene');
    const cam = scene.cameras.main;
    const loc = scene._locationMarkers.find((l) => l.sceneDef.key === 'ZuzuGarageScene');
    const canvas = scene.game.canvas.getBoundingClientRect();
    const k = canvas.width / cam.width;
    const b = loc.prompt.getBounds();
    const sx = (x) => canvas.x + ((x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2) * k;
    const sy = (y) => canvas.y + ((y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2) * k;
    const him = scene.player.container;
    return {
      shown: loc.prompt.visible,
      onZuzu: sx(b.x) < sx(him.x + 23) && sx(him.x - 23) < sx(b.x + b.width)
        && sy(b.y) < sy(him.y) && sy(him.y - 92) < sy(b.y + b.height),
      l: sx(b.x), r: sx(b.x + b.width), t: sy(b.y), b: sy(b.y + b.height),
    };
  });
  const cue = await pill.boundingBox();
  expect(prompt.shown).toBe(true);
  const under = prompt.l < cue.x + cue.width && cue.x < prompt.r
    && prompt.t < cue.y + cue.height && cue.y < prompt.b;
  expect(under, `prompt ${JSON.stringify(prompt)} under cue ${JSON.stringify(cue)}`).toBe(false);
  expect(prompt.onZuzu, 'prompt across Zuzu').toBe(false);
});

// The alert card says the same words as the lock prompt and is drawn over
// the canvas, so a prompt under it showed only as a sliver.
test('the lock prompt never shows from under the alert card on a phone', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await openMap(page, { width: 390, height: 844 });
  // Walked up from the south, so the camera's deadzone leaves him high on
  // the screen, where the card is.
  await placePlayer(page, 'OverworldScene', { x: 1280, y: 800 });
  await page.waitForTimeout(1500);
  await placePlayer(page, 'OverworldScene', { x: 1280, y: 430 });

  const readLock = () => page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('OverworldScene');
    const cam = scene.cameras.main;
    const loc = scene._locationMarkers.find((l) => l.sceneDef.key === 'SportsFieldsScene');
    const canvas = scene.game.canvas.getBoundingClientRect();
    const k = canvas.width / cam.width;
    const sx = (x) => canvas.x + ((x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2) * k;
    const sy = (y) => canvas.y + ((y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2) * k;
    const b = loc.prompt.getBounds();
    const card = document.querySelector('.game-toast-stack')?.getBoundingClientRect();
    return {
      shown: loc.prompt.visible,
      card: Boolean(card),
      under: Boolean(card) && sx(b.x) < card.right && card.left < sx(b.x + b.width)
        && sy(b.y) < card.bottom && card.top < sy(b.y + b.height),
    };
  });

  const toast = page.locator('.game-toast-stack');
  await expect(toast).toContainText('Sports Fields is locked', { timeout: 10_000 });
  // The camera eases after him.
  await page.waitForTimeout(1500);
  await page.screenshot({ path: testInfo.outputPath('lock-alert.png') });
  const during = await readLock();
  expect(during.card, 'alert card still up').toBe(true);
  expect(during.shown && during.under, `lock prompt showing under the card ${JSON.stringify(during)}`).toBe(false);

  // Once the card goes, the prompt is there to read.
  await expect(toast).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await readLock()).shown).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('lock-prompt.png') });
});
