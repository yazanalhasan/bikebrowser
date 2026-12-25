// Card #285: Desert Infection, played through by touch. No plant is picked
// or applied; the child tells a grown-up, and the doctor helps.
import { expect, test } from '../quietTest.js';

import { boot, dismissDialogs, goToScene, tapElement } from './helpers/touchOnly.js';

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];

/** Talk to someone on the street the way the action button does. */
async function talkTo(page, name) {
  await page.evaluate((who) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'StreetBlockScene');
    // Jamilla walks with Zuzu; everyone else stands where they are.
    const person = scene._companions.find((c) => c.id === who.toLowerCase())
      ?? scene._interactables.find((i) => i.label?.includes(who));
    if (person.x !== undefined) {
      scene.player.sprite.setPosition(person.x, person.y + 40);
      scene.player.container?.setPosition(person.x, person.y + 40);
    }
    scene.registry.set('dialogEvent', null);
    person.onInteract();
  }, name);
}

for (const size of SIZES) {
  test(`Desert Infection ends with a doctor, not a plant (${size.width}x${size.height})`, async ({ page }, info) => {
    test.setTimeout(120_000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

    await page.setViewportSize(size);
    await boot(page);
    await dismissDialogs(page);
    await page.evaluate(() => {
      const game = window.__phaserGame;
      const state = game.registry.get('gameState');
      game.registry.set('gameState', {
        ...state,
        completedQuests: ['flat_tire_repair', 'chain_repair'],
        companions: { ...state.companions, jamilla: { met: true } },
        activeQuest: { id: 'desert_infection', stepIndex: 0, stepId: 'talk_infection' },
        inventory: [],
      });
    });
    await goToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);

    const box = page.getByTestId('dialog-box').first();
    const button = (name) => page.getByRole('button', { name });
    const shot = (name) => page.screenshot({ path: info.outputPath(`${name}.png`) });
    const next = async () => {
      await tapElement(page, button(/^(Continue|Next|OK|Got it)/i).first());
      await page.waitForTimeout(500);
    };

    await talkTo(page, 'Jamilla');
    for (const [name, line] of [
      ['1-ill', /stomach hurts and she has a fever/],
      ['2-germs', /germs get on right away/],
    ]) {
      await expect(box).toContainText(line);
      await shot(name);
      await next();
    }

    await expect(box).toContainText('food contamination');
    await tapElement(page, button(/Storing food in a dry, cool place/));
    await page.waitForTimeout(2500);

    await expect(box).toContainText('not medicine for someone who is sick');
    await shot('3-no-wild-medicine');
    await next();

    await expect(box).toContainText('What should you do?');
    await shot('4-get-help');
    await tapElement(page, button(/leaves from a wild plant/));
    await expect(page.getByTestId('quiz-feedback')).toBeVisible();
    await shot('5-wrong-answer');
    await tapElement(page, button(/Tell a grown-up and call a doctor/));
    await page.waitForTimeout(2500);
    // Mrs. Ramirez is on this street, so the ending follows at once.
    if (await button(/^Continue/i).count() && !/called a doctor/.test(await box.innerText())) await next();
    await expect(box).toContainText('they called a doctor');
    await expect(box).not.toContainText(/creosote/i);
    await shot('6-recovered');
    await dismissDialogs(page);

    const state = await page.evaluate(() => window.__phaserGame.registry.get('gameState'));
    expect(state.completedQuests).toContain('desert_infection');
    expect(state.inventory).not.toContain('creosote_leaves');
    expect(errors).toEqual([]);
  });
}
