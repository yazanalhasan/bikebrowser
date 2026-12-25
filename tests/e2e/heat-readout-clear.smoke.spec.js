/**
 * The heat/water chip covers nothing, and nothing covers it.
 *
 * It sat bottom-centre, where the scenes put their way out, and hid
 * "Leave Park", "Return to Map" and "Irrigation Math". Phone landscape is
 * here because overlap-coverage.smoke does not audit it.
 */
import { test, expect } from '../quietTest.js';

import { waitForGameBoot } from './helpers/gameBoot.js';
import { auditCoverage, dismissDialogs } from './helpers/overlapAudit.js';

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: ['flat_tire_repair', 'bridge_collapse'],
  activeQuest: null,
  upgrades: [],
  zuzubucks: 355,
  reputation: 10,
  hasSeenOnboarding: true,
  journal: [],
  chapter: 'bike_phase',
  materials: {},
  milestones: { 'act1.complete': true },
  discovery: {},
};

// The scenes whose exits or captions the chip was measured covering. An
// outdoor scene goes first to produce a reading; the world map comes after
// one because it would inherit it.
const SCENES = [
  'StreetBlockScene', 'DogParkScene', 'WorldMapScene', 'LakeEdgeScene', 'SportsFieldsScene',
  'CommunityPoolScene', 'SaltRiverScene', 'DryWashScene',
];

for (const viewport of [
  { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 720 },
]) {
  const size = `${viewport.width}x${viewport.height}`;

  test(`the heat chip is clear of canvas text and HUD at ${size}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
      localStorage.setItem('bikebrowser_onboarded', '1');
    }, SAVE);
    await waitForGameBoot(page);
    // Let the garage publish its first reading before walking outside, as a
    // child would: leave sooner and the chip waits for the next change.
    await page.waitForTimeout(1500);

    const violations = [];
    for (const key of SCENES) {
      await page.waitForFunction(() => window.__phaserGame?.scene?.scenes
        ?.some((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key)));
      await page.evaluate((k) => {
        const live = window.__phaserGame.scene.scenes
          .find((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key));
        live.scene.start(k);
      }, key);
      await page.waitForTimeout(2500);
      await dismissDialogs(page);

      const pill = page.getByTestId('heat-hydration-pill');
      // The map's header fills the top band, so no chip there.
      if (key === 'WorldMapScene') {
        await expect.soft(pill).toHaveCount(0);
        continue;
      }
      // No chip, no test: an absent chip would pass every check below.
      await expect(pill, `${key}: chip not shown`).toBeVisible();

      violations.push(...(await auditCoverage(page, { label: `${size} ${key}` }))
        .filter((v) => v.includes('HUD Heat')));
      violations.push(...await pill.evaluate((el, scene) => {
        const a = el.getBoundingClientRect();
        const out = [];
        if (a.left < 0 || a.right > window.innerWidth) out.push(`${scene}: chip leaves the screen`);
        document.querySelectorAll('button, [data-hud-card]').forEach((other) => {
          if (other === el) return;
          const b = other.getBoundingClientRect();
          if (b.width < 8 || b.height < 8) return;
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
            out.push(`${scene}: chip overlaps HUD "${(other.getAttribute('aria-label') || other.textContent).slice(0, 30)}"`);
          }
        });
        return out;
      }, `${size} ${key}`));
    }
    expect(violations).toEqual([]);
  });
}
