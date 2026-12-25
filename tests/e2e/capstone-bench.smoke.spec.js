/**
 * CAP-B1 (#378): the design-life bench on /preview/capstone at three sizes,
 * with real clicks: read a world, guess, pick modules, run ten generations, see
 * the score, name the idea. Checks targets >= 44px, no sideways scroll, no new
 * or changed save key, no figure outside game counts, and 0 console/page/HTTP
 * errors. Screenshots go to BB_SHOT_DIR. Nothing here makes a sound.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

test.use({ launchOptions: { args: ['--mute-audio'] } });

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'capstone-bench');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'desktop', width: 1280, height: 720 },
];

/** The only places a digit may show: game counts, never a real-world figure. */
const GAME_NUMBERS = /Generations run: \d+|\b(10|30|60) generations|\b\d+ points/g;

async function checkPage(page, where) {
  const found = await page.getByTestId('design-life-bench').evaluate((root) => ({
    small: [...root.querySelectorAll('button')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.height < 44 || r.width < 44)
      .map(({ el, r }) => `${el.textContent.trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`),
    text: root.innerText,
    sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    covered: [...root.querySelectorAll('[data-real]')].filter((line) => {
      const a = line.getBoundingClientRect();
      return [...root.querySelectorAll('button')].some((button) => {
        const b = button.getBoundingClientRect();
        return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      });
    }).map((line) => line.textContent),
  }));
  expect(found.covered, `real lines overlapping a button at ${where}`).toEqual([]);
  expect(found.small, `small targets at ${where}`).toEqual([]);
  expect(found.sideways, `sideways scroll at ${where}`).toBe(false);
  expect(found.text.replace(GAME_NUMBERS, ''), `a figure at ${where}`).not.toMatch(/\d/);
}

for (const size of SIZES) {
  test(`design a culture and score it at ${size.name} ${size.width}x${size.height}`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
    await page.setViewportSize({ width: size.width, height: size.height });
    // From the top, so the app's sticky header is not drawn across a full-page shot.
    const shot = async (n) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(SHOT_DIR, `${size.name}_${n}.png`), fullPage: true });
    };
    const bench = page.getByTestId('design-life-bench');

    await page.goto('/preview/capstone', { waitUntil: 'networkidle' });
    await expect(bench).toHaveAttribute('data-step', 'world');
    const saved = () => page.evaluate(() => JSON.stringify(Object.entries(window.localStorage).sort()));
    const before = await saved();
    await checkPage(page, 'world');
    await shot('1_world');

    await page.getByTestId('world-ember_basin').click();
    await expect(bench).toHaveAttribute('data-step', 'predict');
    await expect(page.getByTestId('step-heading')).toBeFocused();
    await checkPage(page, 'predict');
    await shot('2_predict');

    await page.getByTestId('guess-thin_air').click();
    await expect(bench).toHaveAttribute('data-step', 'design');
    for (const id of ['slow_burner', 'thin_air_leaf', 'salt_shield']) await page.getByTestId(`module-${id}`).click();
    await expect(page.getByTestId('slots')).toHaveAttribute('data-used', '3');
    await expect(page.getByTestId('module-repair_crew')).toBeDisabled();
    await checkPage(page, 'design');
    await shot('3_design');

    await page.getByTestId('run').click();
    await expect(bench).toHaveAttribute('data-step', 'result');
    await expect(page.getByTestId('generations')).toHaveText('Generations run: 10');
    await expect(page.getByTestId('score')).toHaveText(/^[1-9]\d* points$/);
    await checkPage(page, 'result');
    await page.getByTestId('name-wishing').click();
    await expect(page.getByTestId('name-feedback')).toHaveText(/Not that one/);
    await page.getByTestId('name-selection').click();
    await expect(page.getByTestId('name-feedback')).toHaveText('Yes. That is selection.');
    await checkPage(page, 'named');
    await shot('4_result');

    expect(await saved(), 'the preview writes no save').toBe(before);
    expect(problems, 'console/page/HTTP errors').toEqual([]);
  });
}
