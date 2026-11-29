// Zuzu's welcome to the garage is shown once and spoken once.
//
// Owner playtest, 2026-11-28: "Welcome to my garage! I'm Zuzu..." kept
// repeating. This plays the first minutes of a new adventure on the built
// game and counts how often the line is shown and how often it is handed
// to the speech engine: while it sits open, after it is closed, after
// leaving the garage and coming back, after a save that has LOST the flag
// comes back to the garage, and after a reload.
import { test, expect } from '../quietTest.js';
import { boot, goToScene, waitForScene } from './helpers/touchOnly.js';

const WELCOME = /Welcome to my garage/i;

async function countSpeech(page) {
  await page.addInitScript(() => {
    window.__spoken = [];
    window.__utterances = [];
    const synth = window.speechSynthesis;
    if (!synth) return;
    const real = synth.speak.bind(synth);
    synth.speak = (utterance) => {
      window.__spoken.push(String(utterance.text));
      window.__utterances.push(utterance);
      try { real(utterance); } catch { /* no voices in a headless browser */ }
    };
  });
}

const welcomesSpoken = (page) => page.evaluate(
  () => window.__spoken.filter((t) => /Welcome to my garage/i.test(t)).length,
);
const dialog = (page) => page.locator('[data-testid="dialog-box"]');
const welcomeShowing = async (page) => (await dialog(page).count())
  && WELCOME.test(await dialog(page).first().innerText());

async function closeEveryDialog(page) {
  for (let i = 0; i < 8 && await dialog(page).count(); i += 1) {
    const close = page.getByRole('button', { name: /^(Close|Got it|Continue|OK|Next)$/i });
    // eslint-disable-next-line no-await-in-loop
    if (await close.count()) await close.first().tap(); else await dialog(page).first().tap();
    // eslint-disable-next-line no-await-in-loop
    await page.waitForTimeout(350);
  }
}

test('the garage welcome is shown once and spoken once', async ({ page }) => {
  await countSpeech(page);
  await boot(page);
  await waitForScene(page, 'ZuzuGarageScene');

  // It arrives, and it is there for a child to read.
  await expect(dialog(page).first()).toContainText(WELCOME, { timeout: 5000 });
  expect(await welcomesSpoken(page), 'spoken when it appears').toBe(1);

  // And not out loud on the machine running this: the suite's silencer
  // (tests/quietTest.js) has turned every utterance down to nothing. The
  // "repeating welcome" the owner heard was this suite, 650 times.
  const volumes = await page.evaluate(() => window.__utterances.map((u) => u.volume));
  expect(volumes.length, 'something was spoken').toBeGreaterThan(0);
  expect(volumes.every((v) => v === 0), `utterance volumes ${volumes.join(', ')}`).toBe(true);

  // The flag is already saved while the line is still on screen.
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('bikebrowser_game_save')).hasSeenOnboarding,
  );
  expect(saved, 'hasSeenOnboarding is saved before the dialog is closed').toBe(true);

  // Left open, it is not spoken again.
  await page.waitForTimeout(4000);
  expect(await welcomesSpoken(page), 'spoken while it sits open').toBe(1);

  // Closed, it stays closed.
  await closeEveryDialog(page);
  await page.waitForTimeout(2500);
  expect(await welcomeShowing(page), 'back after being closed').toBeFalsy();
  expect(await welcomesSpoken(page), 'spoken after being closed').toBe(1);

  // Out to the street and back in.
  await goToScene(page, 'StreetBlockScene', 'fromGarage');
  await page.waitForTimeout(1500);
  await closeEveryDialog(page);
  await goToScene(page, 'ZuzuGarageScene');
  await page.waitForTimeout(2500);
  expect(await welcomeShowing(page), 'shown on coming back to the garage').toBeFalsy();

  // The worst case: something wrote an older copy of the save over the
  // flag. The same child, in the same sitting, is still not welcomed twice.
  await goToScene(page, 'StreetBlockScene', 'fromGarage');
  await page.waitForTimeout(1200);
  await closeEveryDialog(page);
  await page.evaluate(() => {
    const registry = window.__phaserGame.registry;
    registry.set('gameState', { ...registry.get('gameState'), hasSeenOnboarding: false });
  });
  await goToScene(page, 'ZuzuGarageScene');
  await page.waitForTimeout(2500);
  expect(await welcomeShowing(page), 'shown again after the flag was lost').toBeFalsy();
  expect(await welcomesSpoken(page), 'spoken in the whole sitting').toBe(1);
});

test('a returning child is not welcomed again after a reload', async ({ page }) => {
  await countSpeech(page);
  await boot(page);
  await waitForScene(page, 'ZuzuGarageScene');
  await expect(dialog(page).first()).toContainText(WELCOME, { timeout: 5000 });
  await closeEveryDialog(page);

  await boot(page); // reload, "Continue Adventure"
  await waitForScene(page, 'ZuzuGarageScene');
  await page.waitForTimeout(3000);
  expect(await welcomeShowing(page), 'shown after a reload').toBeFalsy();
  expect(await welcomesSpoken(page), 'spoken after a reload').toBe(0);
});
