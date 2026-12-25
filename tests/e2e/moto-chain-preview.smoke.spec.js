/** Chain and swingarm bench preview (#583): guess, try three hinges, name it. */
import { test, expect } from '../quietTest.js';
import { VIEWS, openBench, saveNow } from './helpers/motoBench.js';

const SCENE = 'MotoChainScene';

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, try the hinge, name it', async ({ page }) => {
      const b = await openBench(page, 'swingarm', SCENE, view);
      const saveBefore = await saveNow(page);

      await b.shot('1-guess');
      await b.story();
      await b.press('guess_higher_better');
      await b.press('track_start');
      await b.press('test');
      await b.shot('2-low');
      await b.press('track_end');
      await b.press('test');
      await b.shot('3-high');
      expect((await b.read('debugState')).step).toBe('test');
      await b.press('track_mid');
      await b.press('test');
      expect((await b.read('debugState')).step).toBe('name');
      await b.shot('4-name');
      await b.press('name_higher_better');
      expect((await b.read('debugState')).step).toBe('name');
      await b.press('name_best_between');
      expect((await b.read('debugState')).step).toBe('done');
      // The finished bench rests on the setting that worked, not on the last test.
      expect((await b.read('debugState')).tones).toEqual(['good', 'good']);
      await b.shot('5-done');

      expect(await saveNow(page)).toBe(saveBefore);
      expect(b.problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the chain bench', async ({ page }) => {
  const b = await openBench(page, 'swingarm', SCENE);
  await b.story(b.choose);
  await b.choose('guess_middle_best');
  await b.choose('test'); // the middle
  for (let i = 0; i < 5; i += 1) await b.key('ArrowLeft');
  await b.key('Enter');
  for (let i = 0; i < 10; i += 1) await b.key('ArrowRight');
  await b.key('Enter');
  await b.choose('name_best_between');
  expect((await b.read('debugState')).step).toBe('done');
});
