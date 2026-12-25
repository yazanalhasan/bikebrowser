/**
 * Fixes from the 2026-12-25 preview review of the airplane quests, checked on
 * a desktop and on a phone held both ways.
 */
import { test, expect } from '../quietTest.js';

const SIZES = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] };

const open = async (page, id, save) => {
  if (save) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem('seeded')) localStorage.setItem('bikebrowser_plane_preview', s);
      sessionStorage.setItem('seeded', '1');
    }, JSON.stringify(save));
  }
  await page.goto(`/preview-plane?quest=${id}`);
};

const key = (id) => `Plane${id[0].toUpperCase()}${id.slice(1)}Scene`;

const ready = (page, id) => page.waitForFunction((k) => {
  const s = window.__planeGame?.scene.getScene(k);
  return Boolean(s?.sys.isActive() && s._controls?.length && !s._dirty && !s._anim && !s._roll);
}, key(id));

const read = (page, id, field) => page.evaluate(([k, f]) => window.__planeGame.scene.getScene(k)[f], [key(id), field]);

const press = async (page, id, name) => {
  await page.keyboard.press(name);
  await ready(page, id);
};

for (const [size, [width, height]] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport: { width, height }, hasTouch: size !== 'desktop' });

    for (const id of ['runway', 'stall', 'balance', 'drag', 'engine', 'controls']) {
      test(`${id}: no answer looks chosen until a key is pressed`, async ({ page }) => {
        await open(page, id, { plane: { [id]: { introSeen: true } } });
        await ready(page, id);
        expect(await read(page, id, '_ring')).toBeNull();
        await press(page, id, 'ArrowDown');
        expect(await read(page, id, '_ring')).toMatch(/^predict_/);
      });
    }

    test('reading the intro by keyboard does not leave an answer ringed', async ({ page }) => {
      await open(page, 'stall');
      await ready(page, 'stall');
      // Show the ring, then turn every page of the intro.
      await press(page, 'stall', 'Enter');
      const onIntro = () => page.evaluate(() => window.__planeGame.scene.getScene('PlaneStallScene')
        ._controls.some((c) => c.id === 'next' || c.id === 'last'));
      while (await onIntro()) await press(page, 'stall', 'Enter');
      expect(await read(page, 'stall', '_ring')).toBeNull();
    });
  });
}
