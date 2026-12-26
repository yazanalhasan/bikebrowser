/**
 * Auto-Assemble Kit + Order Kit drawer.
 * Desktop 1280×800, iPad 1024×768, phone 390×844 and 844×390.
 */
import { test, expect } from '../quietTest.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'ipad', width: 1024, height: 768 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'phone-landscape', width: 844, height: 390 },
];

for (const size of SIZES) {
  test(`auto-assemble and order kit work at ${size.name} ${size.width}x${size.height}`, async ({ page }) => {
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
    await expect(page.getByTestId('builder-page')).toBeVisible();
    await expect(page.getByTestId('order-kit')).toBeVisible();

    await page.getByTestId('tab-auto-assemble').click();
    await expect(page.getByTestId('auto-assemble-panel')).toBeVisible();
    await page.getByTestId('assemble-donor-hub-motor-48').click();
    await page.getByTestId('assemble-goal-budget_hub').click();
    await page.getByTestId('assemble-kit').click();
    await expect(page.getByTestId('assemble-result')).toBeVisible();
    await expect(page.getByTestId('order-kit-drawer')).toBeVisible();
    await expect(page.getByTestId('order-kit-summary')).toBeVisible();
    await expect(page.locator('[data-testid^="order-kit-row-"]').first()).toBeVisible();
    await page.screenshot({ path: `test-results/order-kit-${size.name}.png` });
    await expect(page.getByRole('button', { name: 'Copy BOM (Markdown)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print BOM' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy Shareable Kit Link' })).toBeVisible();

    const list = page.getByTestId('order-kit-list');
    await list.evaluate((node) => { node.scrollTop = 0; });
    const firstOrdered = page.locator('[data-testid="order-kit-drawer"] input[type="checkbox"]').first();
    await firstOrdered.check();
    await expect(page.getByTestId('order-kit-summary')).toContainText('Already ordered');
    await expect(page.getByRole('heading', { name: 'Order Kit' })).toBeVisible();
    const close = page.getByTestId('order-kit-close');
    await expect(close).toBeVisible();
    const closeBox = await close.boundingBox();
    expect(closeBox, 'Close button box').toBeTruthy();
    expect(closeBox.x).toBeGreaterThanOrEqual(0);
    expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(size.width);
    await expect(page.getByTestId('order-kit-summary')).not.toContainText('Checked');
    await expect(page.getByTestId('order-kit-summary')).toContainText(/Can’t check yet|Compatible|warnings|problems/);
    await expect(page.getByTestId('order-kit-summary')).not.toContainText('cannot_verify');
    if (size.height > 500) {
      await expect(page.getByTestId('order-kit-fit-label')).toHaveText(/Can’t check yet|Compatible|^\d+ warnings$|^\d+ problems$/);
      const fitOverflow = await page.getByTestId('order-kit-fit-label').evaluate((node) => node.scrollWidth > node.clientWidth + 1);
      expect(fitOverflow, 'fit check label overflow').toBe(false);
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth, `${size.name} overflow`).toBeLessThanOrEqual(overflow.viewportWidth + 1);

    await close.click();
    await expect(page.getByTestId('order-kit-drawer')).toHaveCount(0);

    await page.getByTestId('tab-builder').click();
    await page.getByTestId('start-mx650').click();
    await page.getByTestId('order-kit').click();
    await expect(page.getByTestId('order-kit-drawer')).toBeVisible();

    expect(problems, 'console/page/HTTP errors').toEqual([]);
  });
}
