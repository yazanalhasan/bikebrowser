/**
 * The random "Physics Challenge!" card opens over the game whenever the
 * child stands still. A tap already on its way must not become an answer
 * (playtest 2026-12-24, finding 6). Real mouse events at three sizes.
 *
 * The card is opened by writing the registry key MCPSystem writes, because
 * waiting for the random timer would take minutes and pick random text.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport, dismissDialogs } from './helpers/overlapAudit.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'phone', width: 390, height: 844 },
];

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  hasSeenOnboarding: true,
};

const QUESTION = {
  question: 'Zuzu rides 10 metres in 2 seconds. How fast is that?',
  choices: [
    { label: '5 metres per second', correct: true },
    { label: '20 metres per second', correct: false },
  ],
};

for (const size of SIZES) {
  test(`${size.name}: a tap already on its way does not answer the challenge`, async ({ page }, info) => {
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    }, SAVE);
    await page.setViewportSize(size);
    await waitForGameBoot(page);
    await setViewport(page, size);
    await page.waitForTimeout(1500);
    await dismissDialogs(page);

    const title = page.getByText('Physics Challenge!');
    const answer = page.getByRole('button', { name: '5 metres per second' });
    const skip = page.getByRole('button', { name: 'Skip this one' });
    const open = async () => {
      // Take down the card from the step before, so this one is new.
      await page.evaluate(() => window.__phaserGame.registry.set('physicsQuestion', null));
      await expect(title).toBeHidden();
      await page.evaluate((q) => {
        const { registry } = window.__phaserGame;
        const physEd = registry.get('mcp').getSystem('physics_education');
        physEd.activeQuestion = { ...q, difficulty: 1, topic: 'speed', explanation: 'Ten over two.' };
        registry.set('physicsQuestion', { ...q });
      }, QUESTION);
      await expect(title).toBeVisible();
    };
    const centre = async (locator) => {
      const box = await locator.boundingBox();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };

    // A click that lands the moment the card appears.
    await open();
    await page.mouse.click(...await centre(answer));
    await page.waitForTimeout(150);
    await expect(title, 'an instant tap answered the question').toBeVisible();

    // A press that began before the card was ready and ends after.
    await open();
    await page.mouse.move(...await centre(answer));
    await page.mouse.down();
    await page.waitForTimeout(1200);
    await page.mouse.up();
    await page.waitForTimeout(150);
    await expect(title, 'a press begun early answered the question').toBeVisible();

    // The same for Skip.
    await open();
    await page.mouse.click(...await centre(skip));
    await page.waitForTimeout(150);
    await expect(title, 'an instant tap skipped the question').toBeVisible();

    // Another question in place of the one on screen waits again, even
    // when it reads the same.
    await open();
    await expect(answer).toBeEnabled();
    await page.evaluate((q) => {
      window.__phaserGame.registry.set('physicsQuestion', { ...q });
    }, QUESTION);
    await expect(answer).toBeDisabled({ timeout: 500 });

    // A deliberate tap still answers.
    await expect(answer).toBeEnabled();
    await page.screenshot({ path: info.outputPath(`${size.name}-challenge.png`) });
    await page.mouse.click(...await centre(answer));
    await expect(title).toBeHidden();
  });
}

for (const size of SIZES) {
  test(`${size.name}: keyboard answers the card, and milestones show names, with no errors`, async ({ page }, info) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    }, SAVE);
    await page.setViewportSize(size);
    await waitForGameBoot(page);
    await setViewport(page, size);
    await page.waitForTimeout(1500);
    await dismissDialogs(page);

    await page.evaluate((q) => {
      const { registry } = window.__phaserGame;
      const physEd = registry.get('mcp').getSystem('physics_education');
      physEd.activeQuestion = { ...q, difficulty: 1, topic: 'speed', explanation: 'Ten over two.' };
      registry.set('physicsQuestion', { ...q });
    }, QUESTION);
    const answer = page.getByRole('button', { name: '5 metres per second' });
    await expect(answer).toBeEnabled();
    await answer.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Physics Challenge!')).toBeHidden();

    await page.getByTitle(/Milestones/).click();
    await expect(page.getByText('Finish "', { exact: false }).first()).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${size.name}-milestones.png`) });
    expect(await page.locator('body').innerText()).not.toMatch(/[a-z]+_[a-z]+|boat puzzle|multi tool/);
    expect(errors).toEqual([]);
  });
}

test.describe('touch', () => {
  test.use({ hasTouch: true });

  test('phone: a finger tap is ignored while the card is new, then answers', async ({ page }) => {
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    }, SAVE);
    await page.setViewportSize({ width: 390, height: 844 });
    await waitForGameBoot(page);
    await page.waitForTimeout(1500);
    await dismissDialogs(page);
    await page.evaluate((q) => {
      const { registry } = window.__phaserGame;
      const physEd = registry.get('mcp').getSystem('physics_education');
      physEd.activeQuestion = { ...q, difficulty: 1, topic: 'speed', explanation: 'Ten over two.' };
      registry.set('physicsQuestion', { ...q });
    }, QUESTION);
    const title = page.getByText('Physics Challenge!');
    const answer = page.getByRole('button', { name: '5 metres per second' });
    await expect(title).toBeVisible();
    const box = await answer.boundingBox();
    const at = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(...at);
    await page.waitForTimeout(150);
    await expect(title, 'an instant finger tap answered the question').toBeVisible();
    await expect(answer).toBeEnabled();
    await page.touchscreen.tap(...at);
    await expect(title).toBeHidden();
  });
});
