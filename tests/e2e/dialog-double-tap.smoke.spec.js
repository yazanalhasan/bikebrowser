/**
 * A second tap already on its way must not press the button of the next
 * quest dialog (card #278, playtest PT25 and #712). Real touches and
 * clicks at the spot the previous button was, about 55 ms apart.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 720, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: true },
  { name: 'phone', width: 390, height: 844, touch: true },
];

// Different seeds shuffle the answers differently.
const SEEDS = [1, 7, 12345];

const save = (questId, stepIndex, seed) => ({
  version: 7,
  player: { x: 400, y: 350, scene: 'StreetBlockScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
  completedQuests: [],
  activeQuest: { id: questId, stepIndex },
  zuzubucks: 0,
  hasSeenOnboarding: true,
  saveId: `double-tap-${seed}`,
  gameSettings: { speechEnabled: false, autoSpeak: false },
});

async function openStreet(page, size, state) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript((s) => {
    localStorage.setItem('bikebrowser_game_save', JSON.stringify(s));
  }, state);
  await page.setViewportSize(size);
  await waitForGameBoot(page);
  await page.waitForTimeout(1500);
  await dismissDialogs(page);
  return errors;
}

const gameState = (page) => page.evaluate(() => window.__phaserGame.registry.get('gameState'));

async function talkTo(page, npcId, questId) {
  await page.evaluate(([n, q]) => {
    window.__phaserGame.scene.getScene('StreetBlockScene')._handleNpcInteract(n, q);
  }, [npcId, questId]);
}

// Two presses at one spot, the second while the next dialog is brand new.
async function doubleTap(page, size, locator) {
  await expect(locator).toBeEnabled();
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const press = () => (size.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await press();
  await page.waitForTimeout(55);
  await press();
  await page.waitForTimeout(400);
}

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ hasTouch: size.touch });

    for (const seed of SEEDS) {
      test(`double-tapping Use wrench leaves the quiz unanswered (seed ${seed})`, async ({ page }, info) => {
        // Step index 3 is "Use your wrench"; the quiz follows it.
        const errors = await openStreet(page, size, save('chain_repair', 3, seed));
        await talkTo(page, 'mr_chen', 'chain_repair');
        const box = page.getByTestId('dialog-box');
        await doubleTap(page, size, box.getByRole('button', { name: /use wrench/i }));

        await expect(box).toContainText('What does the chain do');
        await expect(page.getByTestId('quiz-feedback')).toHaveCount(0);
        expect((await gameState(page)).activeQuest.stepIndex).toBe(4);
        await page.screenshot({ path: info.outputPath(`${size.name}-${seed}-quiz.png`) });

        // A deliberate tap on the right answer still counts.
        const answer = box.getByRole('button', { name: /connects the pedals/ });
        await expect(answer).toBeEnabled();
        await (size.touch ? answer.tap() : answer.click());
        await expect.poll(async () => (await gameState(page)).activeQuest.stepIndex).toBe(5);
        expect(errors).toEqual([]);
      });
    }

    test('a rejected second tap leaves no answer looking selected', async ({ page }, info) => {
      const errors = await openStreet(page, size, save('chain_repair', 3, 1));
      await talkTo(page, 'mr_chen', 'chain_repair');
      const box = page.getByTestId('dialog-box');
      const use = box.getByRole('button', { name: /use wrench/i });
      await expect(use).toBeEnabled();
      const { x, y, width, height } = await use.boundingBox();
      const at = [x + width / 2, y + height / 2];
      const press = () => (size.touch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
      await press();
      await page.waitForTimeout(55);
      await press();

      const look = () => page.evaluate(([px, py]) => {
        const under = document.elementFromPoint(px, py)?.closest('button');
        const answers = [...document.querySelectorAll('[data-testid="dialog-box"] button.text-left')];
        return {
          onAnswer: answers.includes(under),
          waiting: under?.getAttribute('aria-disabled') === 'true',
          colours: new Set(answers.map((b) => getComputedStyle(b).backgroundColor)).size,
        };
      }, at);
      expect(await look()).toEqual({ onAnswer: true, waiting: true, colours: 1 });
      await page.screenshot({ path: info.outputPath(`${size.name}-rejected.png`) });

      // Once ready, a finger leaves no highlight behind; a mouse still hovers.
      await expect.poll(async () => (await look()).waiting).toBe(false);
      expect((await look()).colours).toBe(size.touch ? 1 : 2);
      await page.screenshot({ path: info.outputPath(`${size.name}-ready.png`) });
      expect(errors).toEqual([]);
    });

    test('tapping on and on at Use wrench never answers the quiz', async ({ page }) => {
      const errors = await openStreet(page, size, save('chain_repair', 3, 1));
      await talkTo(page, 'mr_chen', 'chain_repair');
      const box = page.getByTestId('dialog-box');
      const use = box.getByRole('button', { name: /use wrench/i });
      await expect(use).toBeEnabled();
      const { x, y, width, height } = await use.boundingBox();
      const at = [x + width / 2, y + height / 2];
      for (let i = 0; i < 16; i += 1) {
        await (size.touch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
        await page.waitForTimeout(60);
      }
      await expect(box).toContainText('What does the chain do');
      await expect(page.getByTestId('quiz-feedback')).toHaveCount(0);
      expect((await gameState(page)).activeQuest.stepIndex).toBe(4);
      expect(errors).toEqual([]);
    });

    test('a press begun during the wait does nothing when released later', async ({ page }) => {
      const errors = await openStreet(page, size, save('chain_repair', 3, 1));
      await talkTo(page, 'mr_chen', 'chain_repair');
      const use = page.getByTestId('dialog-box').getByRole('button', { name: /use wrench/i });
      const { x, y, width, height } = await use.boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await expect(use).toBeEnabled();
      await page.mouse.up();
      await page.waitForTimeout(400);
      await expect(use).toBeVisible();
      expect((await gameState(page)).activeQuest.stepIndex).toBe(3);
      expect(errors).toEqual([]);
    });

    test('double-tapping Use patch kit keeps the thank-you on screen', async ({ page }, info) => {
      const errors = await openStreet(page, size, save('flat_tire_repair', 5, 1));
      await talkTo(page, 'mrs_ramirez', 'flat_tire_repair');
      const box = page.getByTestId('dialog-box');
      await doubleTap(page, size, box.getByRole('button', { name: /use patch kit/i }));

      await expect(box).toContainText('pump');
      await page.screenshot({ path: info.outputPath(`${size.name}-thanks.png`) });
      expect(errors).toEqual([]);
    });

    test('Enter carries on to the next dialog without tabbing back', async ({ page }) => {
      const errors = await openStreet(page, size, save('chain_repair', 0, 1));
      await talkTo(page, 'mr_chen', 'chain_repair');
      const primary = page.getByTestId('dialog-box').getByRole('button').filter({ hasNotText: /^(Close|🔊|🗣️|🔇)$/ });
      await expect(primary).toBeEnabled();
      await primary.focus();
      for (let step = 1; step <= 3; step += 1) {
        await page.keyboard.press('Enter');
        await expect.poll(async () => (await gameState(page)).activeQuest.stepIndex).toBe(step);
        await expect(primary).toBeEnabled();
        await expect(primary).toBeFocused();
      }
      expect(errors).toEqual([]);
    });

    test('holding Enter on Use patch kit keeps the thank-you on screen', async ({ page }) => {
      const errors = await openStreet(page, size, save('flat_tire_repair', 5, 1));
      await talkTo(page, 'mrs_ramirez', 'flat_tire_repair');
      const box = page.getByTestId('dialog-box');
      const use = box.getByRole('button', { name: /use patch kit/i });
      await expect(use).toBeEnabled();
      await use.focus();
      // A held key repeats, and each repeat clicks the focused button.
      for (let i = 0; i < 30; i += 1) {
        await page.keyboard.down('Enter');
        await page.waitForTimeout(40);
      }
      await page.keyboard.up('Enter');
      await expect(box).toContainText('pump');
      expect(errors).toEqual([]);
    });
  });
}
