// The Dog Park's plants give what they grow (owner brief, 2026-11-29).
//
// Yerba Mansa was a prop: tapping it only ever described it, because the
// park had its own plant handler that gave an item solely during a
// matching forage step, and no quest asks for the root. The creosote bush
// gave nothing while the Dirty Spring at Lake Edge waited for its leaves.
//
// Played on the built game, with real taps on the plants.
import { expect, test } from 'playwright/test';

import { boot, dismissDialogs, goToScene, touchInteractAt } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
];

const dialogText = async (page) => {
  const box = page.locator('[data-testid="dialog-box"]');
  await box.first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
  return (await box.count()) ? (await box.first().innerText()).replace(/\s+/g, ' ') : '';
};

const countOf = (page, item) => page.evaluate(
  (id) => (window.__phaserGame.registry.get('gameState').inventory || []).filter((i) => i === id).length,
  item,
);

/** Where a park plant is, from the running scene (not from the layout file). */
const plantAt = (page, species) => page.evaluate((sp) => {
  const scene = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === 'DogParkScene');
  const plant = (scene._ecologyPlants || []).find((p) => p.species === sp);
  return plant ? { x: plant.x, y: plant.y } : null;
}, species);

async function inThePark(page, size, { springSolved }) {
  await page.setViewportSize({ width: size.width, height: size.height });
  await boot(page);
  await dismissDialogs(page);
  await page.evaluate((solved) => {
    const game = window.__phaserGame;
    const state = game.registry.get('gameState') || {};
    const others = (state.solvedObstacles || []).filter((id) => id !== 'contaminated_spring');
    game.registry.set('gameState', {
      ...state,
      activeQuest: null,
      inventory: ['wrench'],
      solvedObstacles: solved ? [...others, 'contaminated_spring'] : others,
    });
  }, springSolved);
  await goToScene(page, 'DogParkScene');
  await dismissDialogs(page);
}

for (const size of SIZES) {
  test(`Yerba Mansa gives its root once, with no quest running, at ${size.name}`, async ({ page }, testInfo) => {
    await inThePark(page, size, { springSolved: true });
    await page.screenshot({ path: testInfo.outputPath(`dog-park-${size.name}.png`), animations: 'disabled' });

    const plant = await plantAt(page, 'yerba_mansa');
    expect(plant, 'Yerba Mansa is in the park').not.toBeNull();
    expect(await countOf(page, 'yerba_mansa_root')).toBe(0);

    await touchInteractAt(page, 'DogParkScene', plant.x, plant.y);
    expect(await dialogText(page)).toMatch(/You picked yerba mansa root! It fights germs\./);
    expect(await countOf(page, 'yerba_mansa_root'), 'one root in the bag').toBe(1);
    await page.screenshot({ path: testInfo.outputPath(`dog-park-picked-${size.name}.png`), animations: 'disabled' });
    await dismissDialogs(page, { settle: 400 });

    await touchInteractAt(page, 'DogParkScene', plant.x, plant.y);
    expect(await dialogText(page)).toMatch(/You already have some yerba mansa root/i);
    expect(await countOf(page, 'yerba_mansa_root'), 'no second root').toBe(1);
  });
}

test('one free pick per plant per visit, even if the root is used up', async ({ page }) => {
  await inThePark(page, SIZES[0], { springSolved: true });
  const plant = await plantAt(page, 'yerba_mansa');
  await touchInteractAt(page, 'DogParkScene', plant.x, plant.y);
  await dismissDialogs(page, { settle: 400 });
  expect(await countOf(page, 'yerba_mansa_root')).toBe(1);

  // The root goes (used somewhere else); the same plant does not refill the bag.
  await page.evaluate(() => {
    const registry = window.__phaserGame.registry;
    const state = registry.get('gameState');
    registry.set('gameState', { ...state, inventory: state.inventory.filter((i) => i !== 'yerba_mansa_root') });
  });
  await touchInteractAt(page, 'DogParkScene', plant.x, plant.y);
  expect(await dialogText(page)).toMatch(/already picked from this one/i);
  expect(await countOf(page, 'yerba_mansa_root')).toBe(0);
});

test('with the Dirty Spring unsolved, the park creosote gives the leaves that clean it', async ({ page }) => {
  await inThePark(page, SIZES[0], { springSolved: false });
  const bush = await plantAt(page, 'creosote');
  expect(bush, 'the creosote bush is in the park').not.toBeNull();

  await touchInteractAt(page, 'DogParkScene', bush.x, bush.y);
  expect(await dialogText(page)).toMatch(/You picked creosote leaves! Its leaves fight germs\./);
  expect(await countOf(page, 'creosote_leaves')).toBe(1);
  await dismissDialogs(page, { settle: 400 });

  // And they do clean it.
  await goToScene(page, 'LakeEdgeScene');
  await dismissDialogs(page);
  const result = await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === 'LakeEdgeScene');
    const spring = scene._interactables.find((i) => i.label === 'Dirty Spring');
    scene.player.sprite.setPosition(spring.x, spring.y + 40);
    scene.player.container?.setPosition(spring.x, spring.y + 40);
    spring.onInteract();
    const state = scene.registry.get('gameState');
    return {
      solved: (state.solvedObstacles || []).includes('contaminated_spring'),
      leaves: (state.inventory || []).filter((i) => i === 'creosote_leaves').length,
    };
  });
  expect(result.solved, 'the spring is clean').toBe(true);
  expect(result.leaves, 'the leaves were used').toBe(0);
});

test('the park plants that have painted art are drawn with it', async ({ page }) => {
  await inThePark(page, SIZES[0], { springSolved: true });
  const drawn = await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === 'DogParkScene');
    const keys = scene.children.list.filter((o) => o.type === 'Image' || o.type === 'Sprite').map((o) => o.texture?.key);
    return {
      ephedra: keys.includes('ecology.plant.ephedra'),
      creosote: keys.includes('ecology.plant.creosote'),
    };
  });
  // Yerba Mansa is still code-drawn: its PNG waits for the owner's approval.
  expect(drawn).toEqual({ ephedra: true, creosote: true });
});
