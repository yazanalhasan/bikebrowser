/** Spaceship quest 6, launch window (card #604), on the preview page. */
import { test, expect } from '../quietTest.js';
import { playShipBench } from './helpers/shipBench.js';

playShipBench(test, {
  quest: 'launchWindow',
  sceneKey: 'ShipLaunchWindowScene',
  guess: 'go_tomorrow',
  settings: [1, 9, 5],
  wrongName: 'any_day',
  name: 'aim_ahead',
  check: (state, value) => {
    expect(state.reading.reaches).toBe(value === 5);
    expect(state.key).toEqual(['Our ship', 'Our path']);
    if (value === 1) expect(state.message).toContain('Tomorrow is still the wrong spot');
  },
});

test('the picture moves, and the paths meet only inside the window', async ({ page }) => {
  await page.goto('/ship-preview.html?quest=launchWindow');
  const read = () => page.evaluate(
    () => window.__shipPreview.scene.getScene('ShipLaunchWindowScene').debugState(),
  );
  await page.waitForFunction(
    () => window.__shipPreview?.scene.getScene('ShipLaunchWindowScene')?.debugControls().length > 2,
  );
  await page.keyboard.press('Enter'); // shows the ring
  await page.keyboard.press('Enter'); // the first guess
  for (let day = 0; day <= 10; day += 1) {
    if (day > 0) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(80);
    const { marsStart: waiting } = await read();
    await page.keyboard.press('Enter');
    expect((await read()).marsStart).toEqual(waiting); // no jump at launch
    if (day === 0) expect((await read()).flight).toBeLessThan(1);
    await expect.poll(async () => (await read()).flight).toBe(1);
    const { ship, mars, reading } = await read();
    const apart = Math.hypot(ship.x - mars.x, ship.y - mars.y);
    if (reading.reaches) expect(apart).toBeLessThan(1);
    else expect(apart).toBeGreaterThan(20);
  }
});
