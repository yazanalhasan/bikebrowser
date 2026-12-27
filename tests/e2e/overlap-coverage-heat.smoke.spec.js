/**
 * Card 756: the same coverage rule with "Heat: High" on screen.
 *
 * overlap-coverage.smoke only sees the cue when the simulated temperature
 * happens to be high enough, so it can pass without ever drawing it. Here
 * the cue is held on in every outdoor scene, through the registry key
 * MCPSystem publishes, and asserted present before each audit.
 */
import { test, expect } from '../quietTest.js';

import { isOutdoorScene } from '../../src/renderer/game/systems/sceneAmbience.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { auditCoverage, setViewport, dismissDialogs } from './helpers/overlapAudit.js';

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube', 'mesquite_wood', 'copper_ore'],
  completedQuests: ['flat_tire_repair', 'bridge_collapse'],
  activeQuest: null,
  upgrades: [],
  zuzubucks: 355,
  reputation: 10,
  hasSeenOnboarding: true,
  journal: [],
  chapter: 'bike_phase',
  materials: { mesquite_wood: 3, copper_ore: 2, steel_scrap: 1 },
  milestones: { 'act1.complete': true },
  discovery: {},
};

const SCENES = [
  'StreetBlockScene', 'OverworldScene', 'WorldMapScene', 'DogParkScene',
  'LakeEdgeScene', 'SportsFieldsScene', 'CommunityPoolScene', 'DesertTrailScene',
  'MountainScene', 'DesertEdgeScene', 'DesertForagingScene', 'SaltRiverScene',
  'DryWashScene',
].filter(isOutdoorScene);

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
]) {
  const size = `${viewport.width}x${viewport.height}`;

  test(`nothing is covered with Heat: High showing at ${size}`, async ({ page }, testInfo) => {
    test.setTimeout(360_000);
    await page.addInitScript((save) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(save));
      localStorage.setItem('bikebrowser_onboarded', '1');
    }, SAVE);
    await waitForGameBoot(page);
    await setViewport(page, viewport);
    await page.evaluate(() => {
      setInterval(() => window.__phaserGame.registry.set('heatHud', {
        temperature: 0.9, hydration: 0.8, waterPct: 80, outdoor: true, warning: true,
      }), 100);
    });

    const violations = [];
    for (const key of SCENES) {
      await test.step(key, async () => {
        await page.waitForFunction(() => window.__phaserGame.scene.scenes
          .some((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key)));
        await page.evaluate((next) => {
          const live = window.__phaserGame.scene.scenes
            .find((s) => s.scene.isActive() && !/Overlay/.test(s.scene.key));
          live.scene.start(next);
        }, key);
        await page.waitForTimeout(2500);
        await dismissDialogs(page);

        const pill = page.getByTestId('heat-hydration-pill');
        await expect(pill, `${key}: no heat cue to audit`).toContainText('Heat: High');
        await testInfo.attach(`${size}-${key}`, {
          body: await page.screenshot({ path: testInfo.outputPath(`${size}-${key}.png`) }),
          contentType: 'image/png',
        });
        violations.push(...await auditCoverage(page, { label: `${size} ${key}` }));

        // The audit measures what the HUD covers, not what covers the cue.
        const clash = await pill.evaluate((el) => {
          const a = el.getBoundingClientRect();
          const out = [];
          if (a.left < 0 || a.right > window.innerWidth) out.push('off screen');
          for (const other of document.querySelectorAll('button, [data-hud], [data-hud-card]')) {
            if (other === el) continue;
            const b = other.getBoundingClientRect();
            if (other !== el && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
              out.push((other.innerText || other.getAttribute('aria-label') || '?').slice(0, 30));
            }
          }
          return out;
        });
        violations.push(...clash.map((c) => `[${size} ${key}] heat cue overlaps ${c}`));
      });
    }
    expect(violations).toEqual([]);
  });
}
