// Enter and Space press Continue on the welcome and quest dialogs (card #1948).
// Keyboard only: nothing here clicks.
import { expect, test } from '../quietTest.js';

import { assertBikeBrowser } from './helpers/gameBoot.js';

const WELCOME = 'Welcome to my garage!';

async function bootByKeyboard(page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  await assertBikeBrowser(page);
  const start = page.getByRole('button', { name: 'Start Adventure!' });
  await expect(start).toBeVisible();
  for (let i = 0; i < 10 && !(await start.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(start).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText(WELCOME)).toBeVisible({ timeout: 20_000 });
}

const box = (page) => page.getByTestId('dialog-box');
const say = (page, dialog) => page.evaluate(
  (d) => window.__phaserGame.registry.set('dialogEvent', d), dialog,
);
const chain = {
  speaker: 'Zuzu',
  text: 'Line one.',
  followUp: { speaker: 'Zuzu', text: 'Line two.', followUp: { speaker: 'Zuzu', text: 'Line three.' } },
};

for (const [name, key] of [['Enter', 'Enter'], ['Space', ' ']]) {
  test(`${name} presses Continue on the welcome dialog`, async ({ page }, info) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await bootByKeyboard(page);

    const go = box(page).getByRole('button', { name: 'Continue', exact: true });
    await expect(go).toBeFocused();
    expect(await go.evaluate((el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle)).toBe('solid');
    await page.screenshot({ path: info.outputPath(`welcome-focus-${name}.png`) });

    await page.keyboard.press(key);
    await expect(page.getByText(WELCOME)).toBeHidden();
    expect(errors.filter((m) => !m.includes('UX audit service error'))).toEqual([]);
  });

  test(`one ${name} press advances one line, however long it is held`, async ({ page }) => {
    await bootByKeyboard(page);
    await say(page, chain);
    await expect(box(page)).toContainText('Line one.');
    await expect(box(page).getByRole('button', { name: 'Continue', exact: true })).toBeFocused();

    await page.keyboard.down(key);
    await page.keyboard.down(key); // a second down on a held key is an auto-repeat
    await page.keyboard.down(key);
    await page.keyboard.up(key);
    await expect(box(page)).toContainText('Line two.');
    await page.waitForTimeout(300);
    await expect(box(page)).toContainText('Line two.');

    await page.keyboard.press(key);
    await expect(box(page)).toContainText('Line three.');
  });
}

test('a question has no answer picked in advance, and Tab reaches the answers', async ({ page }) => {
  await bootByKeyboard(page);
  await say(page, { speaker: 'Zuzu', text: 'Which one?', choices: [{ label: 'First' }, { label: 'Second' }] });
  await expect(box(page)).toContainText('Which one?');
  await expect(box(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press(' ');
  await page.waitForTimeout(300);
  await expect(box(page)).toContainText('Which one?');

  const first = box(page).getByRole('button', { name: 'First' });
  for (let i = 0; i < 4 && !(await first.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(first).toBeFocused();
});

test('Enter and Space do nothing to the dialog behind the pause menu', async ({ page }) => {
  await bootByKeyboard(page);
  const go = box(page).getByRole('button', { name: 'Continue', exact: true });
  await expect(go).toBeFocused();

  const pause = page.getByTitle('Pause');
  await pause.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Paused', { exact: false }).first()).toBeVisible();

  // Even if Tab walks back onto the covered button.
  await go.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press(' ');
  await page.waitForTimeout(300);
  await expect(page.getByText(WELCOME)).toBeVisible();

  // Closing the menu gives the button its focus back.
  await page.keyboard.press('Escape');
  await expect(go).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText(WELCOME)).toBeHidden();
});
