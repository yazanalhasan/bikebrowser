/** Spaceship quest 2, oxidizer (card #600), on the preview page. */
import { test, expect } from '../quietTest.js';
import { playShipBench } from './helpers/shipBench.js';

test('the story says what oxidizer is, on a sideways phone too', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/ship-preview.html?quest=oxidizer');
  const read = () => page.evaluate(
    () => window.__shipPreview.scene.getScene('ShipOxidizerScene').debugState(),
  );
  await page.waitForFunction(
    () => window.__shipPreview?.scene.getScene('ShipOxidizerScene')?.debugControls().length > 2,
  );
  expect((await read()).message).toContain('Oxidizer is the oxygen the rocket carries.');
});

playShipBench(test, {
  quest: 'oxidizer',
  sceneKey: 'ShipOxidizerScene',
  guess: 'nothing_burns',
  settings: [0, 10, 6],
  wrongName: 'more_is_better',
  name: 'own_supply',
  check: (state, value) => {
    expect(state.reading.thrust > 0).toBe(value > 0);
    expect(state.tanks).toEqual({ fuel: 1, oxidizer: value / 10 }); // fuel stays full
    // "I put oxidizer in the tank, and it burns" waits until it does burn.
    if (value === 0) expect(state.message).not.toContain('it burns');
    if (value === 10) expect(state.message).toContain('it burns');
  },
});
