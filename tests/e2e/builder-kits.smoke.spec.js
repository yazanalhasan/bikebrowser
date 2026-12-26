/**
 * Bike Builder + Upgrade Kits smoke.
 * Desktop 1280×720, tablet 1024×768, phone 390×844.
 * 0 console, page, or HTTP ≥400 errors.
 */
import { test, expect } from '../quietTest.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'phone', width: 390, height: 844 },
];

for (const size of SIZES) {
  test(`builder kits work at ${size.name} ${size.width}x${size.height}`, async ({ page }) => {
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
    await expect(page.getByRole('heading', { name: 'Bike Builder' })).toBeVisible();
    await expect(page.getByText('Seed prices are estimates, not live shop prices.')).toBeVisible();

    await page.getByTestId('bucket-cheapest').click();
    await expect(page.getByTestId('bucket-cheapest')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('bucket-most_available').click();
    await page.getByTestId('bucket-most_popular').click();
    await page.getByTestId('bucket-all').click();

    await page.getByTestId('start-mx650').click();
    await expect(page.getByText('These parts do not fit yet')).toHaveCount(0);

    await page.getByTestId('tab-upgrade-kits').click();
    await expect(page.getByTestId('upgrade-kits-panel')).toBeVisible();
    await page.getByTestId('base-bike-razor-mx650').click();
    await expect(page.getByTestId('selected-bike-note')).toContainText('Razor MX650');

    await page.getByTestId('kit-card-kit-mx650-35-chain').click();
    await expect(page.getByTestId('kit-detail')).toBeVisible();
    await expect(page.getByTestId('kit-status')).not.toHaveText('Incompatible');

    await page.getByTestId('kit-card-kit-mx650-brushless-power').click();
    await expect(page.getByTestId('kit-detail')).toBeVisible();
    await expect(page.getByTestId('kit-status')).toHaveText(/Needs Verification|Incompatible|Verified Compatible/);
    await expect(page.getByTestId('kit-mods')).toContainText(/bend battery tray tabs/i);
    await expect(page.getByTestId('kit-mods')).toContainText(/trim heat sink/i);

    if (size.name === 'phone') {
      const kits = [
        ['razor-mx650', 'kit-mx650-35-chain'],
        ['razor-mx650', 'kit-mx650-brushless-power'],
        ['zuzu-bike', 'kit-bicycle-1x'],
        ['mid-drive-48', 'kit-ebike-48-mid-drive'],
        ['e-dirt-light-bee', 'kit-surron-power-brake'],
        ['dirt-ktm-sx-125', 'kit-ktm-sx-125'],
        ['razor-mx650', 'kit-mx650-electro-motor-brakes'],
        ['ozark-trail-ridge-29', 'kit-29er-mid-drive-bbs02'],
        ['ozark-trail-ridge-pro', 'kit-29er-mid-drive-bbshd'],
        ['gravity-zilla-29', 'kit-29er-hub-135-qr'],
      ];
      for (const [bikeId, kitId] of kits) {
        await page.getByTestId(`base-bike-${bikeId}`).click();
        await page.getByTestId(`kit-card-${kitId}`).click();
        await expect(page.getByTestId('kit-detail')).toBeVisible();
        await expect(page.getByTestId('kit-provenance')).toBeVisible();
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
        }));
        expect(overflow.scrollWidth, `${kitId} phone overflow`).toBeLessThanOrEqual(overflow.viewportWidth);
        expect(overflow.viewportWidth).toBe(390);
      }
      await page.getByTestId('base-bike-razor-mx650').click();
      await page.getByTestId('kit-card-kit-mx650-brushless-power').click();
    }

    await page.getByTestId('load-kit-into-builder').click();
    await expect(page.getByTestId('tab-builder')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('KR5V brushless motor, updated 15 mm shaft')).toBeVisible();

    expect(problems, 'console/page/HTTP errors').toEqual([]);
  });
}
