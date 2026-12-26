// flat-tire-phone-layout.smoke.spec.js — card #765 art review: on a phone the
// part labels must be whole and clear of the title, wheel, each other and the
// repair controls.

import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

async function openExplainer(page) {
  await page.addInitScript(() => {
    localStorage.setItem('bikebrowser_game_save', JSON.stringify({
      version: 6,
      player: { x: 400, y: 350, scene: 'StreetBlockScene' },
      activeQuest: { id: 'flat_tire_repair', stepIndex: 1 },
      hasSeenOnboarding: true,
      gameSettings: { speechEnabled: false, autoSpeak: false },
    }));
  });
  await waitForGameBoot(page);
  await page.evaluate(() => window.__phaserGame.scene.start('StreetBlockScene'));
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('StreetBlockScene'));
  await page.evaluate(() => {
    window.__phaserGame.scene.getScene('StreetBlockScene').scene.launch('ExplainerScene', {
      explainerId: 'flat_tire', returnSceneKey: 'StreetBlockScene',
    });
  });
  await page.waitForFunction(() => window.__phaserGame.scene.getScene('ExplainerScene')?.patch?.active);
  await page.waitForTimeout(300);
}

/** Boxes, in design px, of everything that must not collide on the phone. */
const boxes = (page) => page.evaluate(() => {
  const scene = window.__phaserGame.scene.getScene('ExplainerScene');
  const { title, wheel, patch, step_pips: pips, panel } = scene.layout;
  const box = (name, x, y, w, h) => ({ name, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 });
  const labels = scene.explainer.elements.map((element) => {
    scene._showElement(element);
    const { label } = scene._elementLabels.get(element.id);
    const at = scene.layout[element.labelLayoutKey];
    const b = label.getBounds();
    // The drawn card is at.w + 18 wide and at least at.h (58) tall.
    return box(element.id, at.x, at.y,
      Math.max(at.w + 18, b.width), Math.max(at.h || 58, b.height));
  });
  const wheelR = wheel.outerR + 11; // tread
  return {
    labels,
    fixed: [
      box('title', title.x, title.y, 310, 46),
      box('wheel', wheel.x, wheel.y, wheelR * 2, wheelR * 2),
      box('patch', patch.x, patch.y, patch.w * 1.1, patch.h * 1.1),
      box('pips', pips[1].x, pips[1].y, pips[2].x - pips[0].x + 18, 18),
    ],
    panel: box('panel', panel.x, panel.y, panel.w, panel.h),
  };
});

const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

test.describe('390x844 touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('part labels are whole and overlap nothing', async ({ page }) => {
    await openExplainer(page);
    const { labels, fixed, panel } = await boxes(page);
    const hits = [];
    labels.forEach((a, i) => {
      [...fixed, ...labels.slice(i + 1)].forEach((b) => {
        if (overlaps(a, b)) hits.push(`${a.name} x ${b.name}`);
      });
      if (a.l < panel.l || a.r > panel.r) hits.push(`${a.name} leaves the panel`);
    });
    expect(hits).toEqual([]);
  });
});

test.describe('390x844 touch, ambient toast', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  const alert = (page, id, severity) => page.evaluate((value) => {
    window.__phaserGame.registry.set('mcpAlert', { ...value, message: value.id });
  }, { id, severity });

  test('a heat warning does not cover the repair', async ({ page }) => {
    await openExplainer(page);
    // The HUD reads overlayOpen on a 400ms poll.
    await page.waitForTimeout(600);
    await alert(page, 'heat_probe', 'warning');
    // A success notice still shows: it answers something the player did, and
    // it proves the toast stack is alive when the warning is absent.
    await page.waitForTimeout(300);
    await expect(page.locator('.game-toast')).toHaveCount(0);
    await alert(page, 'done_probe', 'success');
    await expect(page.locator('.game-toast')).toContainText('done_probe');
  });
});
