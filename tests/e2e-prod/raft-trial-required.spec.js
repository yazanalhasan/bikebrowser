// Card #288: the Floating Challenge credited a cargo test nobody performed.
// Pressing interact at the pier must ask for a hull material and a cargo
// placement, and credit nothing until the right pair has been tried.
import { expect, test } from '../quietTest.js';

import { boot, dismissDialogs, goToScene, tapElement } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '390x844', width: 390, height: 844 },
];

const progress = (page) => page.evaluate(() => {
  const s = window.__phaserGame.registry.get('gameState');
  return {
    step: s.activeQuest?.stepId,
    passed: (s.observations || []).includes('buoyancy_test_passed'),
  };
});

for (const vp of SIZES) {
  test(`the raft is credited only after hull and cargo are chosen at ${vp.name}`, async ({ page }, info) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await boot(page);
    await dismissDialogs(page);
    await page.evaluate(() => {
      const game = window.__phaserGame;
      const state = game.registry.get('gameState') || {};
      game.registry.set('gameState', {
        ...state,
        activeQuest: { id: 'boat_puzzle', stepIndex: 3, stepId: 'test_raft' },
        inventory: [...(state.inventory || []), 'mesquite_wood_sample'],
        observations: (state.observations || []).filter((o) => o !== 'buoyancy_test_passed'),
      });
    });
    await goToScene(page, 'LakeEdgeScene');
    await dismissDialogs(page);
    await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'LakeEdgeScene');
      sc._interactables.find((i) => i.label === 'Raft Test Dock').onInteract();
    });

    const pick = async (label) => {
      const button = page.getByRole('button', { name: label });
      await expect(button).toBeInViewport({ ratio: 1 });
      // The dialog ignores a tap that lands as it appears.
      await page.waitForTimeout(600);
      await tapElement(page, button);
    };
    const untouched = { step: 'test_raft', passed: false };

    await expect(page.getByText('part 1 of 2')).toBeVisible();
    expect(await progress(page)).toEqual(untouched);

    await pick(/Copper bar/);
    await expect(page.getByTestId('quiz-feedback')).toContainText('sinks');
    expect(await progress(page)).toEqual(untouched);

    await pick(/Mesquite wood/);
    await expect(page.getByText('part 2 of 2')).toBeVisible();
    expect(await progress(page)).toEqual(untouched);

    await pick('All on one side');
    await expect(page.getByTestId('quiz-feedback')).toContainText('tilts');
    await expect(page.getByTestId('quiz-feedback')).toHaveAttribute('data-feedback-tone', 'wrong');
    // Let the box finish fading from the last pick's colour before the picture.
    await page.waitForTimeout(600);
    await page.screenshot({ path: info.outputPath(`raft-tilt-${vp.name}.png`) });
    expect(await progress(page)).toEqual(untouched);

    await pick('Low in the middle');
    await expect(page.getByText('The raft test worked!')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`raft-passed-${vp.name}.png`) });
    expect(await progress(page)).toEqual({ step: 'learn_stability', passed: true });
    expect(errors).toEqual([]);
  });
}
