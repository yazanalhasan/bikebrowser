// No dialog speech survives Continue, a scene change or leaving the game
// (card #529, owner playtest: the garage welcome is still heard).
//
// speechSynthesis is replaced by a stand-in that, like a long line on a
// real voice, is still speaking until somebody cancels it.
import { test, expect } from '../quietTest.js';
import { boot, goToScene, waitForScene, tapElement } from './helpers/touchOnly.js';

const WELCOME = /Welcome to my garage/i;

async function stubSpeech(page) {
  await page.addInitScript(() => {
    window.__cancels = 0;
    window.__cut = []; // lines that were cancelled mid-sentence
    let current = null;
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
      speak(u) { current = String(u.text); synth.speaking = true; },
      cancel() {
        window.__cancels += 1;
        if (current) window.__cut.push(current);
        current = null;
        synth.speaking = false;
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
  });
}

const speaking = (page) => page.evaluate(() => window.speechSynthesis.speaking);
const cutWelcome = (page) => page.evaluate(
  () => window.__cut.some((t) => /Welcome to my garage/i.test(t)),
);
const dialog = (page) => page.locator('[data-testid="dialog-box"]').first();

async function welcomeBeingSpoken(page) {
  await stubSpeech(page);
  await boot(page);
  await waitForScene(page, 'ZuzuGarageScene');
  await expect(dialog(page)).toContainText(WELCOME, { timeout: 5000 });
  await expect.poll(() => speaking(page)).toBe(true);
  expect(await cutWelcome(page), 'not cut while it is on screen').toBe(false);
}

test('Continue stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  await tapElement(page, dialog(page).getByRole('button', { name: /^(Got it|Continue|OK|Next)\b/i }));
  await expect(page.locator('[data-testid="dialog-box"]')).toHaveCount(0);
  await expect.poll(() => speaking(page)).toBe(false);
  expect(await cutWelcome(page)).toBe(true);
});

test('a dialog cleared by the game stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  await page.evaluate(() => window.__phaserGame.registry.set('dialogEvent', null));
  await expect.poll(() => speaking(page)).toBe(false);
  expect(await cutWelcome(page)).toBe(true);
});

test('a scene change stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  await goToScene(page, 'StreetBlockScene', 'fromGarage');
  await expect.poll(() => cutWelcome(page)).toBe(true);
});

test('Exit Game stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  // By keyboard: the dialog's strip lies over the pause button.
  await page.getByTitle('Pause').press('Enter');
  await page.getByRole('button', { name: /Exit Game/ }).press('Enter');
  await expect(page).not.toHaveURL(/\/play/);
  await expect.poll(() => speaking(page)).toBe(false);
  expect(await cutWelcome(page)).toBe(true);
});

test('the Home button stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  await tapElement(page, page.getByRole('button', { name: 'Home', exact: true }));
  await expect(page).not.toHaveURL(/\/play/);
  await expect.poll(() => speaking(page)).toBe(false);
  expect(await cutWelcome(page)).toBe(true);
});

test('closing or reloading the page stops the voice', async ({ page }) => {
  await welcomeBeingSpoken(page);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await speaking(page)).toBe(false);
});
