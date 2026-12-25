/** Engine balance bench preview (#582): guess, try three weights, name it. */
import { test, expect } from '../quietTest.js';
import { VIEWS, openBench, saveNow } from './helpers/motoBench.js';

const SCENE = 'MotoBalancerScene';

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, try the weights, name it', async ({ page }) => {
      const b = await openBench(page, 'balancer', SCENE, view);
      const saveBefore = await saveNow(page);

      await b.shot('1-guess');
      await b.story();
      await b.press('guess_bigger_smoother');
      for (const spot of ['track_start', 'track_end']) {
        await b.press(spot);
        await b.press('test');
      }
      // Both ends are not enough: the best weight is in the middle.
      expect((await b.read('debugState')).step).toBe('test');
      await b.press('track_mid');
      await b.press('test');
      expect((await b.read('debugState')).step).toBe('name');
      await b.shot('2-name');
      await b.press('name_bigger_smoother');
      expect((await b.read('debugState')).step).toBe('name');
      await b.press('name_calm_but_heavy');
      expect((await b.read('debugState')).step).toBe('done');
      // The finished bench rests on the setting that worked, not on the last test.
      expect((await b.read('debugState')).tones).toEqual(['good', 'good']);
      await b.shot('3-done');

      expect(await saveNow(page)).toBe(saveBefore);
      expect(b.problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the engine balance bench', async ({ page }) => {
  const b = await openBench(page, 'balancer', SCENE);
  await b.story(b.choose);
  await b.choose('guess_big_shakes_again');
  await b.choose('test'); // the middle
  for (let i = 0; i < 5; i += 1) await b.key('ArrowLeft');
  await b.key('Enter');
  for (let i = 0; i < 10; i += 1) await b.key('ArrowRight');
  await b.key('Enter');
  await b.choose('name_calm_but_heavy');
  expect((await b.read('debugState')).step).toBe('done');
});
