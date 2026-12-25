// flat-tire-playthrough.smoke.spec.js — a new player finishes the flat tire
// quest using only the E key, canvas clicks and the dialog's buttons.

import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import {
  questState, standAt, clickWorld, worldToPage, waitForScene, press,
} from './helpers/flatTirePlayer.js';

test('a new player can finish the flat tire quest', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await waitForGameBoot(page);
  await page.evaluate(() => window.__phaserGame.scene.getScenes(true)[0]
    .scene.start('StreetBlockScene'));
  await waitForScene(page, 'StreetBlockScene');

  const spots = await page.evaluate(() => {
    const l = window.__phaserGame.scene.getScene('StreetBlockScene').layout;
    return { npc: l.npc_mrs_ramirez, bike: l.ramirez_bike_icon };
  });
  const step = async () => (await questState(page)).step;

  // Meet Mrs. Ramirez and take the job.
  await standAt(page, spots.npc.x, spots.npc.y + 30);
  await page.keyboard.press('e', { delay: 120 });
  await press(page, "Yes, let's go");
  await expect.poll(step).toBe(0);
  await press(page, 'Continue');
  await expect.poll(step).toBe(1);
  const close = page.getByRole('button', { name: 'Close', exact: true });
  if (await close.isVisible()) await close.click();

  // Inspect the bike: finds the nail and opens the explainer.
  await standAt(page, spots.bike.x, spots.bike.y + 50);
  await page.keyboard.press('e', { delay: 120 });
  await waitForScene(page, 'ExplainerScene');

  const ex = await page.evaluate(() => window.__phaserGame.scene
    .getScene('ExplainerScene').layout);
  await clickWorld(page, 'ExplainerScene', ex.zone_hole.x, ex.zone_hole.y);
  await page.waitForTimeout(1200);
  // A spot on the tube ring, away from the puncture's smaller zone.
  await clickWorld(page, 'ExplainerScene', ex.zone_tube.x - 82, ex.zone_tube.y);
  await page.waitForTimeout(1200);
  const at = await page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('ExplainerScene');
    return { patch: { x: s.patch.x, y: s.patch.y }, hole: s.layout.hole };
  });
  const from = await worldToPage(page, 'ExplainerScene', at.patch.x, at.patch.y);
  const to = await worldToPage(page, 'ExplainerScene', at.hole.x, at.hole.y);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();

  // The "what caused it" puzzle.
  await waitForScene(page, 'CognitiveQuestScene');
  const card = await page.evaluate(() => {
    const c = window.__phaserGame.scene.getScene('CognitiveQuestScene')
      .optionCards.get('nail').card;
    return { x: c.x, y: c.y };
  });
  await clickWorld(page, 'CognitiveQuestScene', card.x, card.y);
  const cont = await page.evaluate(() => window.__phaserGame.scene
    .getScene('CognitiveQuestScene').layout.continue);
  await page.waitForTimeout(400);
  await clickWorld(page, 'CognitiveQuestScene', cont.x, cont.y);

  // Tire lever, quiz, patch, thank-you.
  await expect.poll(step).toBe(3);
  await press(page, 'Use tire lever');
  await expect.poll(step).toBe(4);
  await press(page, 'A hole lets the air out');
  await expect.poll(step).toBe(5);
  await press(page, 'Use patch kit');
  await expect.poll(step).toBe(6);

  // The thank-you needs Mrs. Ramirez there: dismiss the note and go to her.
  await page.waitForTimeout(1000); // the follow-on dialog arrives after 650ms
  const dismiss = page.getByRole('button', { name: /^(Continue|Close)$/ }).last();
  if (await dismiss.isVisible()) await dismiss.click();
  expect((await questState(page)).completed).toEqual([]);
  await standAt(page, spots.npc.x, spots.npc.y + 30);
  await page.keyboard.press('e', { delay: 120 });
  await expect(page.getByText('The tire is fixed!')).toBeVisible();
  await press(page, 'Continue');

  await expect.poll(async () => (await questState(page)).completed)
    .toContain('flat_tire_repair');
  expect((await questState(page)).inventory).toContain('basic_pump');
  expect(errors).toEqual([]);
});
