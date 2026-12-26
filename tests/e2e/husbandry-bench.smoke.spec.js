/**
 * HUS-D3 (#299): the shared trade-off bench, opened for one species at three sizes.
 *
 * Real input only: guess by click or Enter, the slider moved with the arrow keys, buttons
 * pressed. It plays predict -> adjust -> run -> compare -> retry (no restart) -> run again ->
 * name (one wrong, then right) -> finish, and checks on every step that each control is
 * >= 44 px, the page does not scroll sideways, and there were 0 console/page/HTTP errors.
 * Screenshots go to BB_SHOT_DIR.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'husbandry-bench');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'desktop', width: 1280, height: 720 },
];

async function checkLayout(page, where) {
  const bad = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('[data-testid="tradeoff-bench"] button, [data-testid="tradeoff-bench"] input')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const cs = getComputedStyle(el);
      // The range input is a 48px-tall track whose thumb is 44px; measure the input box.
      if (r.height < 44 || r.width < 44) out.push(`${el.tagName} ${el.textContent.trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (cs.display === 'none') continue;
    }
    const sideways = document.documentElement.scrollWidth > window.innerWidth + 1;
    return { out, sideways };
  });
  expect(bad.out, `small targets at ${where}`).toEqual([]);
  expect(bad.sideways, `sideways scroll at ${where}`).toBe(false);
}

for (const size of SIZES) {
  test(`bench for one species works at ${size.name} ${size.width}x${size.height}`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
    await page.setViewportSize({ width: size.width, height: size.height });
    const shot = (n) => page.screenshot({ path: path.join(SHOT_DIR, `${size.name}_${n}.png`), fullPage: true });

    await page.goto('/lab/bench/fruit_fly', { waitUntil: 'domcontentloaded' });
    const bench = page.getByTestId('tradeoff-bench');
    await expect(bench).toHaveAttribute('data-species', 'fruit_fly');
    await expect(bench).toHaveAttribute('data-step', 'predict');
    await expect(page.getByText('Everything here is a game')).toBeVisible();
    await checkLayout(page, 'predict');
    await shot('1_predict');

    // PREDICT FIRST: there is no run button until a guess is made.
    await expect(page.getByTestId('run-test')).toHaveCount(0);

    // Keyboard: Tab to the first guess, press Enter.
    await page.getByTestId('guess-drops').focus();
    await page.keyboard.press('Enter');
    await expect(bench).toHaveAttribute('data-step', 'adjust');
    await expect(page.getByTestId('bench-heading')).toBeFocused();
    await checkLayout(page, 'adjust');

    // Slider by keyboard: ArrowRight x4 from the middle (5) reaches 9.
    const slider = page.getByTestId('bench-slider');
    await slider.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('slider-readout')).toContainText('9 game units');
    await shot('2_adjust');

    await page.getByTestId('run-test').click();
    await expect(bench).toHaveAttribute('data-step', 'compare');
    await expect(page.getByTestId('guess-verdict')).toHaveAttribute('data-correct', 'true');
    const a1 = Number(await page.getByTestId('bar-a').getAttribute('data-value'));
    const b1 = Number(await page.getByTestId('bar-b').getAttribute('data-value'));
    expect(a1).toBeGreaterThan(50);
    expect(b1).toBeLessThan(50);
    await checkLayout(page, 'compare');
    await shot('3_compare');

    // RETRY without a restart: same page, back to predict, slider value kept.
    await page.getByTestId('retry').click();
    await expect(bench).toHaveAttribute('data-step', 'predict');
    await page.getByTestId('guess-rises').click();
    await expect(page.getByTestId('bench-slider')).toHaveValue('9');
    await page.keyboard.press('Tab'); // leave heading focus without effect
    await slider.focus();
    for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft');
    await expect(page.getByTestId('slider-readout')).toContainText('0 game units');
    await page.getByTestId('run-test').click();
    await expect(page.getByTestId('guess-verdict')).toHaveAttribute('data-correct', 'false');
    const a2 = Number(await page.getByTestId('bar-a').getAttribute('data-value'));
    expect(a2).toBeLessThan(a1);

    // NAME: one wrong pick keeps us here, then the right one finishes.
    await page.getByTestId('to-name').click();
    await expect(bench).toHaveAttribute('data-step', 'name');
    await checkLayout(page, 'name');
    await page.locator('[data-concept="other"]').first().click();
    await expect(page.getByTestId('name-hint')).toBeVisible();
    await expect(bench).toHaveAttribute('data-step', 'name');
    await shot('4_name');
    await page.locator('[data-concept="right"]').focus();
    await page.keyboard.press('Enter');
    await expect(bench).toHaveAttribute('data-step', 'done');
    await expect(page.getByTestId('concept-named')).toHaveText('Temperature sets the pace of development.');
    await checkLayout(page, 'done');
    await shot('5_done');

    // Placeholder art slots exist for the art cards to fill, and are not filled yet.
    for (const slot of ['bench_stage', 'name_badge']) {
      await expect(page.locator(`[data-art-slot="${slot}"]`)).toHaveAttribute('data-art-filled', 'false');
    }
    // Nothing real-world is claimed for an unverified record.
    await expect(bench).not.toContainText('origin story');

    expect(problems, 'console/page/HTTP errors').toEqual([]);
  });
}

test('an unknown species id shows a friendly message, not a crash', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/lab/bench/not_a_species', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('does not know that animal')).toBeVisible();
  expect(problems).toEqual([]);
});
