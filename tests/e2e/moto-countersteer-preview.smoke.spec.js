/**
 * Countersteering preview (#584): guess, push the wrong grip, ride the left
 * bend, ride the right bend, name it.
 */
import { test, expect } from '../quietTest.js';
import { VIEWS, openBench, saveNow } from './helpers/motoBench.js';

const SCENE = 'MotoCountersteerScene';

const settled = (b) => expect.poll(async () => (await b.read('debugState')).busy).toBe(false);

for (const view of VIEWS) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: view.hasTouch });

    test('guess, ride both bends, name it', async ({ page }) => {
      test.setTimeout(60_000);
      const b = await openBench(page, 'countersteer', SCENE, view);
      const saveBefore = await saveNow(page);

      await b.shot('1-guess');
      await b.story();
      await b.press('guess_push_right');
      await b.press('push_right');
      await settled(b);
      expect((await b.read('debugState')).round).toBe(1);
      expect((await b.read('debugState')).message).toContain('I went right');
      // The bike is still shown gone right while the child reads why.
      expect((await b.read('debugState')).turned).toBe('right');
      await b.shot('2-wrong-way');

      await b.story();
      await b.press('push_left');
      await page.waitForTimeout(1200);
      await b.shot('3-slow-motion');
      await settled(b);
      // Both directions have been seen, but the right bend is still to ride.
      expect((await b.read('debugState')).round).toBe(2);
      expect((await b.read('debugState')).step).toBe('test');
      expect((await b.read('debugState')).turned).toBe('left');
      await b.shot('4-right-bend');

      await b.story();
      // Read through: the right bend is next and the bike is upright again.
      expect((await b.read('debugState')).turned).toBeNull();
      await b.press('push_right');
      await settled(b);
      expect((await b.read('debugState')).step).toBe('name');
      await b.shot('5-name');
      await b.press('name_push_right_go_left');
      expect((await b.read('debugState')).step).toBe('name');
      await b.press('name_push_left_go_left');
      expect((await b.read('debugState')).step).toBe('done');
      await b.shot('6-done');

      expect(await saveNow(page)).toBe(saveBefore);
      expect(b.problems).toEqual([]);
    });
  });
}

test('keyboard alone finishes the countersteering challenge', async ({ page }) => {
  test.setTimeout(60_000);
  const b = await openBench(page, 'countersteer', SCENE);
  await b.story(b.choose);
  await b.choose('guess_push_left');
  await b.choose('push_left');
  await settled(b);
  await b.story(b.choose);
  await b.choose('push_right');
  await settled(b);
  await b.choose('name_push_left_go_left');
  expect((await b.read('debugState')).step).toBe('done');
});
