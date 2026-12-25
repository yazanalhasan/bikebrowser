// Card #400: the Names Book in a real browser at three sizes.
import { test, expect } from '../quietTest.js';
import { assertBikeBrowser } from './helpers/gameBoot.js';
import { buildNameCodex } from '../../src/renderer/game/data/nameCodex.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: true },
  { name: 'phone', width: 390, height: 844, touch: true },
];

for (const vp of VIEWPORTS) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch });

    test(`Names Book from the menu and the pause screen (${vp.name})`, async ({ page }, testInfo) => {
      test.setTimeout(120_000);
      const problems = [];
      page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
      page.on('pageerror', (e) => problems.push(`page: ${e.message}`));
      page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });

      const press = (locator) => (vp.touch ? locator.tap() : locator.click());
      const shot = (label) => page.screenshot({ path: testInfo.outputPath(`${vp.name}-${label}.png`) });
      const codex = page.getByTestId('name-codex');
      const bigEnough = async () => {
        const small = await codex.locator('button').evaluateAll((all) => all
          .map((b) => ({ text: b.textContent, ...b.getBoundingClientRect().toJSON() }))
          .filter((b) => b.width < 44 || b.height < 44)
          .map((b) => `${b.text} ${b.width}x${b.height}`));
        expect(small).toEqual([]);
        const wide = await page.getByTestId('name-codex-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(wide).toBe(0);
      };

      const tabLabelsCut = () => codex.locator('[data-jump] span').evaluateAll((all) => all
        .filter((s) => {
          const label = s.getBoundingClientRect();
          const tab = s.parentElement.getBoundingClientRect();
          return label.left < tab.left || label.right > tab.right;
        })
        .map((s) => s.textContent));

      await page.goto('/play');
      await assertBikeBrowser(page);
      await expect(page.getByRole('button', { name: /Names Book/ })).toBeVisible();
      await shot('00-start-menu');
      await press(page.getByRole('button', { name: /Names Book/ }));
      await expect(codex).toBeVisible();
      await bigEnough();
      await shot('01-regions');

      for (const region of buildNameCodex()) {
        await press(codex.locator(`[data-region-id="${region.id}"]`));
        await expect(codex.locator('li[data-name-id]')).toHaveCount(region.count);
        for (const entry of region.groups.flatMap((g) => g.entries)) {
          await expect(codex.locator(`li[data-name-id="${entry.id}"] > p`).first()).toHaveText(entry.localName);
        }
        await bigEnough();
        const cut = await codex.getByRole('heading', { level: 1 }).evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(cut, 'the screen title is not cut off').toBeLessThanOrEqual(0);
        await shot(`02-${region.id}-top`);
        const scroller = page.getByTestId('name-codex-scroll');
        const { total, view } = await scroller.evaluate((el) => ({ total: el.scrollHeight, view: el.clientHeight }));
        for (let i = 1, y = view - 40; y < total - 40; i += 1, y += view - 40) {
          await scroller.evaluate((el, top) => { el.scrollTop = top; }, y);
          await shot(`02-${region.id}-more${i}`);
        }
        await press(codex.getByRole('button', { name: /Back to regions/ }));
      }

      // The book uses a wide screen, and every category is one press away (art review).
      const book = await page.getByTestId('name-codex-book').boundingBox();
      expect(book.width).toBeGreaterThanOrEqual(vp.width * 0.85);
      await press(codex.locator('[data-region-id="palestine"]'));
      const palestine = buildNameCodex().find((r) => r.id === 'palestine');
      // Last group first, so each jump has to move.
      for (const { kind } of [...palestine.groups].reverse()) {
        await press(codex.locator(`[data-jump="${kind}"]`));
        const heading = codex.locator(`section[data-kind="${kind}"] h3`);
        await expect(heading).toBeInViewport({ ratio: 1 });
        // Not merely on screen: nothing (the sticky tabs) may cover it.
        expect(await heading.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + 8, r.y + r.height / 2));
        }), `${kind} heading is not covered`).toBe(true);
        for (const tab of await codex.locator('[data-jump]').all()) {
          await expect(tab).toBeInViewport({ ratio: 1 });
        }
        expect(await tabLabelsCut(), 'tab labels fit their tabs').toEqual([]);
        await shot(`02-jump-${kind}`);
      }
      await press(codex.getByRole('button', { name: /Back to regions/ }));

      // A finger can scroll a long region (the game root sets touch-action: none).
      if (vp.touch) {
        await press(codex.locator('[data-region-id="palestine"]'));
        const cdp = await page.context().newCDPSession(page);
        // Raw touch events: synthesizeScrollGesture sends none in headless.
        const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', {
          type, touchPoints: y === undefined ? [] : [{ x: vp.width / 2, y }],
        });
        await touch('touchStart', vp.height * 0.7);
        for (let i = 1; i <= 15; i += 1) await touch('touchMove', vp.height * 0.7 - i * 20);
        await touch('touchEnd');
        await expect.poll(() => page.getByTestId('name-codex-scroll').evaluate((el) => el.scrollTop))
          .toBeGreaterThan(100);
        // Headless Chromium swallows the first tap after a synthetic drag (a
        // plain page does the same), so spend one on the title.
        await press(codex.getByRole('heading', { name: /Names Book/ }));
      }
      await press(codex.getByRole('button', { name: 'Close' }));
      await expect(codex).toHaveCount(0);

      // From the pause screen; Escape closes the book and leaves the game paused.
      await press(page.getByRole('button', { name: 'Start Adventure!' }));
      await page.waitForFunction(() => window.__phaserGame?.scene.scenes.some((s) => s.scene.isActive()));
      const unlock = page.getByText(/Tap to Start/);
      if (await unlock.isVisible().catch(() => false)) await press(unlock);
      await press(page.getByTitle('Pause'));
      await shot('03-paused');
      await press(page.getByRole('button', { name: /Names Book/ }));
      await expect(codex).toBeVisible();
      await shot('04-from-pause');
      await page.keyboard.press('Escape');
      await expect(codex).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Resume/ }).first()).toBeVisible();

      expect(problems).toEqual([]);
    });
  });
}
