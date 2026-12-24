// The biology quests are on the quest board as locked "Coming in Act 2",
// and nothing in the game will start them.
//
// Six steps in the chain that ends in the stated final goal wait for lab
// work no scene offers yet (scripts/audit-quest-observations.mjs). Owner
// decision, 2026-11-29: do not hide them - show them locked, keep the goal
// in view, and make sure nobody walks into a dead end.
import { expect, test } from '../quietTest.js';

import { boot, dismissDialogs } from './helpers/touchOnly.js';

const BIOLOGY = [
  'The Blueprint of Life',
  'From Code to Machine',
  'Engineer a Living Factory',
  'Biology Meets Engineering',
];

for (const size of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`the quest board lists them as locked at ${size.width}x${size.height}`, async ({ page }, testInfo) => {
    await page.setViewportSize(size);
    await boot(page);
    await dismissDialogs(page);

    // Far enough on that every one of them would be offered if it could be.
    await page.evaluate(() => {
      const registry = window.__phaserGame.registry;
      const state = registry.get('gameState');
      registry.set('gameState', {
        ...state,
        activeQuest: null,
        reputation: 500,
        completedQuests: [...new Set([...(state.completedQuests || []),
          'flat_tire_repair', 'chain_repair', 'desert_healer', 'food_chain_tracker',
          'toxic_knowledge', 'the_living_fluid', 'bridge_collapse', 'heat_failure',
          'perfect_composite', 'boat_puzzle'])],
      });
    });

    await page.getByTitle('Quest Board').tap();
    const section = page.getByTestId('quests-coming-later');
    await expect(section).toBeVisible();
    await expect(section).toContainText('Coming in Act 2');
    const cards = page.getByTestId('quest-coming-later');
    await expect(cards).toHaveCount(4);
    for (const title of BIOLOGY) {
      await expect(section).toContainText(title);
    }
    for (const card of await cards.all()) {
      await expect(card).toContainText('Locked');
      // A card is a notice, not a control: nothing in it can be pressed.
      expect(await card.locator('button, a, [role="button"]').count()).toBe(0);
    }
    await section.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`quests-coming-later-${size.width}x${size.height}.png`) });

    // Not in the lists a child can act on.
    const board = page.locator('div', { has: section }).last();
    const offered = await page.evaluate(() => [...document.querySelectorAll('.bg-green-50, .bg-green-50\\/50')]
      .map((el) => el.textContent));
    for (const text of offered) {
      expect(text).not.toMatch(/The Blueprint of Life|Biology Meets Engineering/);
    }
    expect(await board.count()).toBeGreaterThan(0);
  });
}

test('with its prerequisite done, the first one is listed as coming and looking at the board starts nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await boot(page);
  await dismissDialogs(page);
  const result = await page.evaluate(() => {
    const registry = window.__phaserGame.registry;
    const before = registry.get('gameState');
    registry.set('gameState', {
      ...before,
      activeQuest: null,
      completedQuests: [...new Set([...(before.completedQuests || []),
        'flat_tire_repair', 'chain_repair', 'desert_healer', 'food_chain_tracker'])],
    });
    // extract_dna's only prerequisite (food_chain_tracker) is done. Tap
    // through the quest board state the way the HUD reads it.
    return {
      active: registry.get('gameState').activeQuest,
    };
  });
  expect(result.active).toBeNull();

  await page.getByTitle('Quest Board').tap();
  await expect(page.getByTestId('quests-coming-later')).toContainText('The Blueprint of Life');
  // Still no active quest after looking at the board.
  const active = await page.evaluate(() => window.__phaserGame.registry.get('gameState').activeQuest);
  expect(active).toBeNull();
});
