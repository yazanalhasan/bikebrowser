// A child can solve the Dirty Spring.
//
// Owner playtest, 2026-11-29, item 2:
//   a. the hint "You need something antimicrobial..." never names
//      creosote or where to find it;
//   b. it only accepts creosote_leaves, but the desert gives
//      creosote_resin;
//   c. nothing says the item was used.
// And the Dog Park brief (D): yerba mansa root is antimicrobial and
// grows by water, so it cleans the spring too.
import { expect, test } from 'playwright/test';

import { boot, dismissDialogs, goToScene } from './helpers/touchOnly.js';

/** Put Zuzu at the spring with this in his bag, spring unsolved. */
async function atSpring(page, inventory) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await boot(page);
  await dismissDialogs(page);
  await page.evaluate((inv) => {
    const game = window.__phaserGame;
    const state = game.registry.get('gameState') || {};
    game.registry.set('gameState', {
      ...state,
      inventory: inv,
      solvedObstacles: (state.solvedObstacles || []).filter((id) => id !== 'contaminated_spring'),
    });
  }, inventory);
  await goToScene(page, 'LakeEdgeScene');
  await dismissDialogs(page);
}

/** Use the spring the way the action button does, and read what was said. */
async function useSpring(page) {
  const said = await page.evaluate(() => {
    const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === 'LakeEdgeScene');
    const spring = sc._interactables.find((i) => i.label === 'Dirty Spring');
    if (!spring) return { missing: true };
    sc.player.sprite.setPosition(spring.x, spring.y + 40);
    sc.player.container?.setPosition(spring.x, spring.y + 40);
    sc.registry.set('dialogEvent', null);
    spring.onInteract();
    const state = sc.registry.get('gameState');
    return {
      text: sc.registry.get('dialogEvent')?.text || '',
      solved: (state.solvedObstacles || []).includes('contaminated_spring'),
      inventory: state.inventory || [],
    };
  });
  await page.waitForTimeout(200);
  await dismissDialogs(page, { settle: 400 });
  return said;
}

const WAYS = [
  { item: 'creosote_leaves', says: /You used your creosote leaves/i },
  { item: 'creosote_resin', says: /You used your creosote resin/i },
  { item: 'yerba_mansa_root', says: /You used your yerba mansa root/i },
];

for (const way of WAYS) {
  test(`the Dirty Spring is cleaned with ${way.item}, and says so`, async ({ page }) => {
    await atSpring(page, ['wrench', way.item]);
    const said = await useSpring(page);
    expect(said.missing, 'the spring is there to use').toBeUndefined();
    expect(said.solved, `${way.item} cleans the spring`).toBe(true);
    expect(said.text, 'the line names the thing that was used').toMatch(way.says);
    expect(said.inventory, 'and it is used up').not.toContain(way.item);
    expect(said.inventory, 'nothing else is taken').toContain('wrench');
  });
}

test('with nothing that works, the second try says what to fetch and where', async ({ page }) => {
  await atSpring(page, ['wrench']);
  const first = await useSpring(page);
  expect(first.solved).toBe(false);
  const second = await useSpring(page);
  expect(second.solved).toBe(false);
  expect(second.text, 'the hint names the plant').toMatch(/creosote/i);
  expect(second.text, 'and where it grows').toMatch(/Dog Park/);
});

test('if he carries two things that work, only one is used', async ({ page }) => {
  await atSpring(page, ['creosote_resin', 'creosote_leaves']);
  const said = await useSpring(page);
  expect(said.solved).toBe(true);
  expect(said.inventory).toHaveLength(1);
});
