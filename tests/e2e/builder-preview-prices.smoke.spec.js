/**
 * Production preview must serve /api/prices without HTTP 500.
 * Run with BB_E2E_PREVIEW=1 after npm run build.
 */
import { test, expect } from '../quietTest.js';

test('preview /api/prices returns estimated catalog quotes', async ({ request, page }) => {
  const response = await request.get('/api/prices?ids=motor-bbs02-48,battery-48-xt60');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  expect(body.prices['motor-bbs02-48'].status).toBe('estimated');
  expect(body.prices['motor-bbs02-48'].currency).toBe('USD');

  const problems = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(`http ${res.status()}: ${res.url()}`);
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/builder', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('start-mx650').click();
  await expect(page.getByTestId('part-price-motor')).toBeVisible();
  expect(problems, 'preview console/page/HTTP errors').toEqual([]);
});
