/**
 * The Silent Leak on a phone: the hint and the success line sit on their own
 * space. On a 390x844 screen the six-line hint printed across the bottom card
 * and its label, and the success line ran under Continue (board card #767).
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport } from './helpers/overlapAudit.js';

const PHONE = { width: 390, height: 844 };

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
};

async function openQuest(page, size) {
  await page.addInitScript((save) => {
    localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
  }, SAVE);
  await waitForGameBoot(page);
  await setViewport(page, size);
  await page.waitForFunction(() => window.__phaserGame.scene.scenes
    .some((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key)), null, { timeout: 30_000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const game = window.__phaserGame;
    const live = game.scene.scenes.find((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key));
    live.scene.launch('CognitiveQuestScene', {
      questId: 'flat_tire_reasoning',
      returnSceneKey: live.scene.key,
    });
    live.scene.pause();
  });
  await page.waitForFunction(() => window.__phaserGame.scene
    .getScene('CognitiveQuestScene')?.optionCards?.size === 3);
  await page.waitForTimeout(500);
}

/** Tap a card the way a child does: on the glass. */
async function tapOption(page, id) {
  const point = await page.evaluate((optionId) => {
    const scene = window.__phaserGame.scene.getScene('CognitiveQuestScene');
    const { card } = scene.optionCards.get(optionId);
    const cam = scene.cameras.main;
    const rect = window.__phaserGame.canvas.getBoundingClientRect();
    const k = rect.width / window.__phaserGame.scale.width;
    return {
      x: rect.x + (card.x - cam.worldView.x) * cam.zoom * k,
      y: rect.y + (card.y - cam.worldView.y) * cam.zoom * k,
    };
  }, id);
  await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(700);
}

/** What the feedback line lands on, in design units. */
async function collisions(page) {
  return page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScene('CognitiveQuestScene');
    const box = (o) => {
      const b = o.getBounds();
      return { l: b.x, r: b.x + b.width, t: b.y, b: b.y + b.height };
    };
    const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const cam = scene.cameras.main;
    const text = box(scene.feedbackText);
    const targets = [];
    for (const [id, { card, bg }] of scene.optionCards) {
      // The card's own face, and its label.
      targets.push([`card ${id}`, {
        l: card.x - bg.width / 2, r: card.x + bg.width / 2,
        t: card.y - bg.height / 2, b: card.y + bg.height / 2,
      }]);
      targets.push([`label ${id}`, box(card.list.find((o) => o.type === 'Text'))]);
    }
    if (scene.continueButton.visible) {
      const c = scene.continueButton;
      targets.push(['continue', {
        l: c.x - c.width / 2, r: c.x + c.width / 2,
        t: c.y - c.height / 2, b: c.y + c.height / 2,
      }]);
    }
    return {
      chars: scene.feedbackText.text.length,
      // Room must not be bought by shrinking the words below the phone floor.
      cssPx: parseFloat(scene.feedbackText.style.fontSize) * cam.zoom,
      hits: targets.filter(([, t]) => hit(text, t)).map(([name]) => name),
    };
  });
}

test('the wrong-answer hint covers no card, label or button on a phone', async ({ page }) => {
  test.setTimeout(90_000);
  await openQuest(page, PHONE);
  for (const id of ['valve', 'wear']) {
    await tapOption(page, id);
    const found = await collisions(page);
    expect(found.chars).toBeGreaterThan(0);
    expect(found.hits, `after ${id}`).toEqual([]);
    expect(found.cssPx).toBeGreaterThanOrEqual(12);
    await page.screenshot({ path: test.info().outputPath(`phone-wrong-${id}.png`) });
  }
});

test('the correct-answer line covers no card, label or Continue on a phone', async ({ page }) => {
  test.setTimeout(90_000);
  await openQuest(page, PHONE);
  await tapOption(page, 'nail');
  const found = await collisions(page);
  expect(found.chars).toBeGreaterThan(0);
  expect(found.hits).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('phone-right.png') });
});

test('a phone turned upright mid-quest still keeps the hint clear', async ({ page }) => {
  test.setTimeout(90_000);
  await openQuest(page, { width: PHONE.height, height: PHONE.width });
  await setViewport(page, PHONE);
  await page.waitForFunction(() => {
    const scene = window.__phaserGame.scene.getScene('CognitiveQuestScene');
    return scene._design?.portrait && scene.optionCards?.size === 3;
  });
  await page.waitForTimeout(500);
  await tapOption(page, 'valve');
  const found = await collisions(page);
  expect(found.chars).toBeGreaterThan(0);
  expect(found.hits).toEqual([]);
});

for (const size of [{ width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
  test(`evidence at ${size.width}x${size.height}`, async ({ page }) => {
    test.setTimeout(90_000);
    await openQuest(page, size);
    await tapOption(page, 'valve');
    await page.screenshot({ path: test.info().outputPath('wrong.png') });
    await tapOption(page, 'nail');
    await page.screenshot({ path: test.info().outputPath('right.png') });
  });
}
