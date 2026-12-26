/**
 * Interactive QA playthrough for assembler + Order Kit.
 * Uses click on desktop and tap on phone.
 */
import { test, expect } from '../quietTest.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 800, tap: false },
  { name: 'tablet', width: 1024, height: 768, tap: true },
  { name: 'phone', width: 390, height: 844, tap: true },
  { name: 'phone-landscape', width: 844, height: 390, tap: true },
];

async function press(locator, tap) {
  if (tap) await locator.click({ force: false });
  else await locator.click();
}

for (const size of SIZES) {
  test(`QA playthrough at ${size.name}`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`http ${response.status()}: ${response.url()}`);
    });

    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/builder', { waitUntil: 'domcontentloaded' });
    await press(page.getByTestId('tab-auto-assemble'), size.tap);
    await press(page.getByTestId('assemble-category-bicycle'), size.tap);
    await press(page.getByTestId('assemble-donor-mid-drive-48'), size.tap);
    await press(page.getByTestId('assemble-goal-cheapest_complete'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-verdict')).not.toContainText('incompatible');
    await expect(page.getByTestId('order-kit-drawer')).toBeVisible();
    await expect(page.getByTestId('order-kit-summary')).not.toContainText('2 problems');
    const close = page.getByTestId('order-kit-close');
    const box = await close.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    await press(close, size.tap);

    await press(page.getByTestId('assemble-donor-hub-motor-48'), size.tap);
    await press(page.getByTestId('assemble-goal-ready_upgrade_kit'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-verdict')).not.toContainText('incompatible');
    await expect(page.getByTestId('order-kit-drawer')).toBeVisible();
    await press(page.getByTestId('order-kit-close'), size.tap);

    await press(page.getByTestId('assemble-donor-gravity-zilla-29'), size.tap);
    await press(page.getByTestId('assemble-goal-budget_hub'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-verdict')).not.toContainText('incompatible');
    if (await page.getByTestId('order-kit-drawer').count()) {
      await press(page.getByTestId('order-kit-close'), size.tap);
    }

    await press(page.getByTestId('assemble-donor-specialized-rockhopper-sport-29'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-verdict')).not.toContainText('incompatible');
    if (await page.getByTestId('order-kit-drawer').count()) {
      await press(page.getByTestId('order-kit-close'), size.tap);
    }

    await press(page.getByTestId('assemble-category-e-bike'), size.tap);
    await press(page.getByTestId('assemble-donor-zuzu-bike'), size.tap);
    await press(page.getByTestId('assemble-goal-budget_hub'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-result')).toContainText('No compatible motor was found for this frame');
    await expect(page.getByTestId('order-kit-drawer')).toHaveCount(0);

    await press(page.getByTestId('assemble-donor-eskute-mini-nova'), size.tap);
    await press(page.getByTestId('assemble-kit'), size.tap);
    await expect(page.getByTestId('assemble-verdict')).not.toContainText('incompatible');
    await expect(page.getByTestId('order-kit-drawer')).toBeVisible();
    await expect(page.getByTestId('order-kit-summary')).toContainText(/Can’t check yet|Compatible|warnings|problems/);
    await expect(page.getByTestId('order-kit-summary')).not.toContainText('cannot_verify');

    expect(problems, 'console/page/HTTP errors').toEqual([]);
  });
}
