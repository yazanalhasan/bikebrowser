// What the dialog box reads aloud (cards #531, #532).
//
// speechSynthesis is replaced by a stand-in that records each line and makes
// no sound.
import { test, expect } from '../quietTest.js';
import { bootToScene, tapElement } from './helpers/touchOnly.js';

async function stubSpeech(page) {
  await page.addInitScript(() => {
    window.__said = [];
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
      speak(u) { window.__said.push(String(u.text)); },
      cancel() {},
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
  });
}

const said = (page) => page.evaluate(() => window.__said);
const clearSaid = (page) => page.evaluate(() => { window.__said.length = 0; });
const dialog = (page) => page.locator('[data-testid="dialog-box"]').first();
const choose = (page, name) => tapElement(page, dialog(page).getByRole('button', { name }));

/** Mr. Chen's chain quiz, on screen, as the game writes it. */
async function atChainQuiz(page) {
  await stubSpeech(page);
  await bootToScene(page, 'StreetBlockScene');
  await clearSaid(page);
  await page.evaluate(() => {
    const { registry } = window.__phaserGame;
    registry.set('gameState', {
      ...registry.get('gameState'),
      activeQuest: { id: 'chain_repair', stepIndex: 4 },
      inventory: ['wrench', 'chain_lube'],
    });
    registry.set('dialogEvent', {
      speaker: 'Zuzu (thinking)',
      text: 'What does the chain do on a bicycle?',
      choices: [
        { label: 'It makes the brakes work' },
        { label: 'It connects the pedals to the rear wheel to make it spin' },
        { label: 'It holds the handlebars in place' },
      ],
      step: { id: 'quiz', type: 'quiz' },
    });
  });
  await expect.poll(async () => (await said(page)).length).toBe(1);
  await clearSaid(page);
}

test('wrong and right answers are read aloud once each', async ({ page }) => {
  await atChainQuiz(page);

  await choose(page, /brakes work/);
  await expect(page.getByTestId('quiz-feedback')).toBeVisible();
  await page.waitForTimeout(400);
  const first = await said(page);
  expect(first).toHaveLength(1);
  expect(first[0]).toMatch(/not quite/i);
  await clearSaid(page);

  await choose(page, /handlebars/);
  await expect(page.getByTestId('quiz-hint')).toBeVisible();
  const hint = await page.getByTestId('quiz-hint').innerText();
  await page.waitForTimeout(400);
  const second = await said(page);
  expect(second).toHaveLength(1);
  expect(second[0]).toContain(hint.trim().slice(-20));
  await clearSaid(page);

  await choose(page, /rear wheel/);
  await expect(page.getByTestId('quiz-feedback')).toContainText('Correct!');
  await page.waitForTimeout(400);
  const right = await said(page);
  expect(right).toHaveLength(1);
  expect(right[0]).toMatch(/^Correct!/);
});

test('the physics question says whether the answer was right', async ({ page }) => {
  await stubSpeech(page);
  await bootToScene(page, 'ZuzuGarageScene');
  const label = await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScenes(true).find((s) => s.registry);
    const q = scene.registry.get('mcp').getSystem('physics_education').generateQuestion();
    scene.registry.set('physicsQuestion', q);
    return q.choices.find((c) => c.correct).label;
  });
  const answer = page.locator('button', { hasText: label }).first();
  await expect(answer).toBeVisible();
  await clearSaid(page);
  await tapElement(page, answer);
  await expect.poll(async () => (await said(page)).filter((t) => /^Correct!/.test(t)).length).toBe(1);
});

test('the read-aloud button reads the line on screen', async ({ page }) => {
  await stubSpeech(page);
  await bootToScene(page, 'StreetBlockScene');
  // Auto-read off, the way a parent turns it off. By keyboard: a dialog
  // strip can lie over the pause button.
  await page.getByTitle('Pause').press('Enter');
  await page.getByRole('button', { name: /NPC & Dialogue/ }).press('Enter');
  const toggle = page.getByText('Auto-read dialogue').locator('..').getByRole('button');
  // A save without the setting needs one press to write it before it flips.
  await toggle.press('Enter');
  if ((await toggle.innerText()).trim() !== 'OFF') await toggle.press('Enter');
  await expect(toggle).toHaveText('OFF');
  await page.getByRole('button', { name: '✕' }).press('Enter');
  await clearSaid(page);
  const show = (text) => page.evaluate((line) => window.__phaserGame.registry.set(
    'dialogEvent', { speaker: 'Mr. Chen', text: line, choices: null, step: null },
  ), text);
  const read = async () => {
    await clearSaid(page);
    await tapElement(page, dialog(page).getByTitle('Read aloud'));
    return said(page);
  };

  await show('The first thing I said.');
  await expect(dialog(page)).toContainText('first thing');
  expect(await said(page), 'auto-read is off').toEqual([]);
  expect(await read()).toEqual(['The first thing I said.']);

  await show('The second thing I said.');
  await expect(dialog(page)).toContainText('second thing');
  expect(await read()).toEqual(['The second thing I said.']);
});
