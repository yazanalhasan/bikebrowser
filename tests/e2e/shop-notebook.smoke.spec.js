/**
 * The notebook names a shop purchase as the shop does (QA #229): bought now,
 * or already saved as an id or as the id's words. Real mouse clicks.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { setViewport, dismissDialogs } from './helpers/overlapAudit.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'phone', width: 390, height: 844 },
];

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: ['flat_tire_repair'],
  activeQuest: null,
  hasSeenOnboarding: true,
  zuzubucks: 200,
  journal: [
    'Purchased: work_light for 15 Zuzubucks',
    'Purchased: extra patch kit for 10 Zuzubucks',
  ],
};

// In buying order: the Repair Stand needs the Tool Rack first.
const BUY = ['Tool Rack', 'Work Light', 'Repair Stand', 'Extra Patch Kit'];
const COST = { 'Tool Rack': 20, 'Work Light': 15, 'Repair Stand': 40, 'Extra Patch Kit': 10 };

for (const size of SIZES) {
  test(`${size.name}: the notebook writes shop purchases by the shop name`, async ({ page }, info) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
    }, SAVE);
    await page.setViewportSize(size);
    await waitForGameBoot(page);
    await setViewport(page, size);
    await page.waitForTimeout(1500);
    await dismissDialogs(page);

    await page.getByTitle('Shop', { exact: true }).click();
    for (const name of BUY) {
      const card = page.locator('div.rounded-lg.border')
        .filter({ has: page.getByText(name, { exact: true }) });
      await card.getByRole('button', { name: 'Buy' }).click();
    }
    await page.screenshot({ path: info.outputPath(`${size.name}-shop.png`) });

    await page.getByTitle('Notebook', { exact: true }).click();
    for (const name of BUY) {
      await expect(page.getByText(`Purchased: ${name} for ${COST[name]} Zuzubucks`).last()).toBeVisible();
    }
    // The two older lines read the same as the new ones.
    await expect(page.getByText('Purchased: Work Light for 15 Zuzubucks')).toHaveCount(2);
    await expect(page.getByText('Purchased: Extra Patch Kit for 10 Zuzubucks')).toHaveCount(2);
    await page.getByText('Purchased: Extra Patch Kit for 10 Zuzubucks').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`${size.name}-notebook.png`) });
    expect(errors).toEqual([]);
  });
}
