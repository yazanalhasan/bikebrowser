/** Clutch bench preview (#581): guess, try the lever three ways, name it. */
import { test, expect } from '../quietTest.js';
import { VIEWS, openBench, saveNow } from './helpers/motoBench.js';

const SCENE = 'MotoClutchScene';

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, try the lever, name it', async ({ page }) => {
      const b = await openBench(page, 'clutch', SCENE, view);
      const saveBefore = await saveNow(page);

      await b.shot('1-guess');
      await b.story();
      await b.press('guess_let_go_fast');
      for (const spot of ['track_start', 'track_mid', 'track_end']) {
        await b.press(spot);
        await b.press('test');
      }
      expect((await b.read('debugState')).step).toBe('name');
      await b.shot('2-name');
      await b.press('name_only_on_off');
      expect((await b.read('debugState')).step).toBe('name');
      await b.press('name_little_at_a_time');
      expect((await b.read('debugState')).step).toBe('done');
      // The finished bench rests on the setting that worked, not on the last test.
      expect((await b.read('debugState')).tones).toEqual(['good', 'good']);
      await b.shot('3-done');

      expect(await saveNow(page)).toBe(saveBefore);
      expect(b.problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the clutch bench', async ({ page }) => {
  const b = await openBench(page, 'clutch', SCENE);
  await b.story(b.choose);
  await b.choose('guess_ease_out');
  await b.choose('test'); // the middle
  for (let i = 0; i < 5; i += 1) await b.key('ArrowLeft');
  await b.key('Enter');
  for (let i = 0; i < 10; i += 1) await b.key('ArrowRight');
  await b.key('Enter');
  await b.choose('name_little_at_a_time');
  expect((await b.read('debugState')).step).toBe('done');
});
