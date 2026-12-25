/**
 * Card #535 (SCN-1): the Heat/Water pill must not sit on an exit label.
 *
 * Bounds only: the pill's DOM box against the exit sign's screen box (same
 * camera maths as helpers/overlapAudit.js), and against every HUD button.
 * A screenshot per scene and size is written to the test output folder.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport, dismissDialogs, placePlayer } from './helpers/overlapAudit.js';

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  // Short landscape: the quest card reaches far down the left side.
  { width: 844, height: 390 },
  { width: 667, height: 375 },
];

/** An active quest, so the top-left quest card is up and can be checked. */
const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: [],
  activeQuest: { id: 'flat_tire_repair', stepIndex: 1 },
  upgrades: [],
  journal: [],
  hasSeenOnboarding: true,
  zuzubucks: 5,
};

const SCENES = {
  DogParkScene: 'Leave Park',
  LakeEdgeScene: 'Leave Lake',
  SportsFieldsScene: 'Leave Fields',
  SaltRiverScene: 'Return to Map',
  DesertForagingScene: 'Return to Map',
};

async function goTo(page, sceneKey) {
  await page.waitForFunction(() => window.__phaserGame?.scene?.scenes
    ?.some((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key)), null, { timeout: 20_000 });
  await page.evaluate((key) => {
    const game = window.__phaserGame;
    const live = game.scene.scenes.find((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key));
    if (live) live.scene.start(key);
    else game.scene.start(key);
  }, sceneKey);
  await page.waitForTimeout(2500);
  await dismissDialogs(page);
}

/** Screen boxes, in page pixels, of the exit sign and the HUD buttons. */
function measure(page, { sceneKey, label }) {
  return page.evaluate(({ key, text }) => {
    const game = window.__phaserGame;
    const scene = game.scene.getScene(key);
    const sign = scene.children.list.find((o) => o.type === 'Text' && o.text.includes(text));
    const cam = scene.cameras.main;
    const canvas = game.canvas.getBoundingClientRect();
    const b = sign.getBounds();
    const sx = (wx) => (wx - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2 + cam.x + canvas.left;
    const sy = (wy) => (wy - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2 + cam.y + canvas.top;
    const box = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    // The innermost elements holding the quest card's step line and the
    // money chip, widened to their card.
    const cards = [...document.querySelectorAll('div')]
      .filter((el) => el.children.length <= 3
        && /^(Step \d+\/\d+|\d+\s*Zuzubucks)$/.test(el.innerText.trim()))
      .map((el) => ({ name: el.innerText.trim(), ...box(el.getBoundingClientRect()) }));
    return {
      cards,
      sign: { left: sx(b.x), top: sy(b.y), right: sx(b.x + b.width), bottom: sy(b.y + b.height) },
      pill: box(document.querySelector('[data-testid="heat-hydration-pill"]').getBoundingClientRect()),
      buttons: [...document.querySelectorAll('button')]
        .filter((el) => !el.closest('[data-dev-only]'))
        .map((el) => ({ name: el.getAttribute('aria-label') || el.innerText, ...box(el.getBoundingClientRect()) }))
        .filter((r) => r.right > r.left && r.bottom > r.top),
    };
  }, { key: sceneKey, text: label });
}

const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`;

  test(`heat pill leaves the exit signs readable at ${name}`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
      localStorage.setItem('bikebrowser_onboarded', '1');
    }, SAVE);
    await waitForGameBoot(page);
    await setViewport(page, size);

    const violations = [];
    for (const [sceneKey, label] of Object.entries(SCENES)) {
      await goTo(page, sceneKey);
      // In a view shorter than the map (Foraging, and every scene on short
      // landscape) the camera at the spawn has not scrolled to the south sign.
      // Walk toward it, stopping short of the exit zone.
      if (sceneKey === 'DesertForagingScene' || size.height < 500) {
        const near = await page.evaluate(({ key, text }) => {
          const sign = window.__phaserGame.scene.getScene(key).children.list
            .find((o) => o.type === 'Text' && o.text.includes(text));
          return { x: sign.x, y: sign.y - 90 };
        }, { key: sceneKey, text: label });
        await placePlayer(page, sceneKey, near);
        await page.waitForTimeout(1500);
        await dismissDialogs(page);
      }
      await page.evaluate(() => window.__phaserGame.registry.set('heatHud', {
        temperature: 0.9, hydration: 0.4, waterPct: 40, outdoor: true, warning: true,
      }));
      await expect(page.getByTestId('heat-hydration-pill')).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`${sceneKey}-${name}.png`) });

      const { sign, pill, buttons, cards } = await measure(page, { sceneKey, label });
      const where = `${name} ${sceneKey}`;
      if (sign.left < 0 || sign.top < 0 || sign.right > size.width || sign.bottom > size.height) {
        violations.push(`${where}: "${label}" is off screen`);
      }
      if (hits(pill, sign)) violations.push(`${where}: pill covers "${label}"`);
      if (pill.left < 0 || pill.right > size.width || pill.top < 0 || pill.bottom > size.height) {
        violations.push(`${where}: pill is off screen`);
      }
      expect(cards.length, `${where}: quest card and money chip not found`).toBeGreaterThanOrEqual(2);
      for (const card of cards) {
        if (hits(pill, card)) violations.push(`${where}: pill overlaps "${card.name}"`);
      }
      for (const button of buttons) {
        if (hits(pill, button)) violations.push(`${where}: pill overlaps button "${button.name}"`);
        if (hits(sign, button)) violations.push(`${where}: button "${button.name}" covers "${label}"`);
      }
    }
    expect(violations).toEqual([]);
  });
}
