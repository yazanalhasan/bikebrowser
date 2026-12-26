// What the dialog box reads aloud (cards #531, #532).
//
// speechSynthesis is replaced by a stand-in that records each line and makes
// no sound.
import { test, expect } from '../quietTest.js';
import { bootToScene, tapElement } from './helpers/touchOnly.js';

const NARRATOR = "Zuzu's notebook";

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

/** Put Mr. Chen's chain job at `stepIndex` and tap his bike. */
async function tapChenBike(page, stepIndex) {
  await stubSpeech(page);
  await bootToScene(page, 'StreetBlockScene');
  await clearSaid(page);
  await page.evaluate((index) => {
    const game = window.__phaserGame;
    game.registry.set('gameState', {
      ...game.registry.get('gameState'),
      activeQuest: { id: 'chain_repair', stepIndex: index },
      completedQuests: [],
      inventory: ['wrench', 'chain_lube'],
    });
    game.scene.getScene('StreetBlockScene')._handleChenBikeInteract();
  }, stepIndex);
}

/** The chain quiz, on screen, as the game writes it (choices shuffled). */
async function atChainQuiz(page) {
  await tapChenBike(page, 4);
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
  await toggle.press('Enter');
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

test('the chain repair result stays until Continue', async ({ page }) => {
  await tapChenBike(page, 3);
  await expect(dialog(page)).toContainText('eases the derailleur');
  await page.waitForTimeout(2000);
  await expect(dialog(page)).toContainText('eases the derailleur');
  expect(await said(page)).toEqual(['The wrench eases the derailleur straight again.']);
  await expect(dialog(page)).toContainText(NARRATOR);
  await expect(dialog(page)).not.toContainText('Mr. Chen');

  await choose(page, /^Continue/);
  await expect(dialog(page)).toContainText('What does the chain do');
});

for (const [stepId, stepIndex, result] of [
  ['use_lever', 3, 'tire lever slips'],
  ['use_patch', 5, 'patch seals'],
]) {
  test(`the flat repair result for ${stepId} stays until Continue`, async ({ page }) => {
    await stubSpeech(page);
    await bootToScene(page, 'StreetBlockScene');
    await clearSaid(page);
    await page.evaluate((index) => {
      const game = window.__phaserGame;
      game.registry.set('gameState', {
        ...game.registry.get('gameState'),
        activeQuest: { id: 'flat_tire_repair', stepIndex: index },
        completedQuests: [],
        inventory: ['tire_lever', 'patch_kit'],
      });
      game.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract();
    }, stepIndex);

    await expect(dialog(page)).toContainText(result);
    await page.waitForTimeout(2000);
    await expect(dialog(page)).toContainText(result);
    expect(await said(page)).toHaveLength(1);
    await expect(dialog(page)).toContainText(NARRATOR);
    await expect(dialog(page)).not.toContainText('Mrs. Ramirez🔊');
    await choose(page, /^Continue/);
    await expect(dialog(page)).not.toContainText(result);
    await expect.poll(async () => (await said(page)).length).toBe(2);
  });
}

// Card #639: each voice toggle changes on the first press.
async function openVoiceSettings(page) {
  await page.getByTitle('Pause').press('Enter');
  await page.getByRole('button', { name: /NPC & Dialogue/ }).press('Enter');
}
const autoRead = (page) => page.getByText('Auto-read dialogue').locator('..').getByRole('button');

/** A save written before the voice settings existed. */
const dropVoiceSettings = (page) => page.evaluate(() => {
  const { registry } = window.__phaserGame;
  const { speechEnabled, autoSpeak, ...rest } = registry.get('gameState').gameSettings || {};
  registry.set('gameState', { ...registry.get('gameState'), gameSettings: rest });
});

test('the voice settings turn off on the first press', async ({ page }) => {
  await stubSpeech(page);
  await bootToScene(page, 'StreetBlockScene');
  await dropVoiceSettings(page);
  await openVoiceSettings(page);

  await page.getByRole('button', { name: 'NPC Voice ON' }).press('Enter');
  await expect(page.getByRole('button', { name: 'NPC Voice OFF' })).toBeVisible();
  await expect(autoRead(page)).toHaveText('ON');
  await autoRead(page).press('Enter');
  await expect(autoRead(page)).toHaveText('OFF');
});

test('the settings panel follows the dialog voice button', async ({ page }) => {
  await stubSpeech(page);
  await bootToScene(page, 'StreetBlockScene');
  await page.evaluate(() => window.__phaserGame.registry.set(
    'dialogEvent', { speaker: 'Mr. Chen', text: 'Hello there.', choices: null, step: null },
  ));
  await tapElement(page, dialog(page).getByTitle('Voice on'));
  await openVoiceSettings(page);

  // One press turns the voice back on.
  await page.getByRole('button', { name: 'NPC Voice OFF' }).press('Enter');
  await expect(page.getByRole('button', { name: 'NPC Voice ON' })).toBeVisible();
  await expect(dialog(page).getByTitle('Voice on')).toBeVisible();
});
