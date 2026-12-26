// RC checks: Act 1 hides late-tier stands, Bio Lab art loads, Vehicle Lab opens.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: [],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};

async function bootGarage(page, size) {
  await page.setViewportSize(size);
  await page.addInitScript((v) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(v)), SAVE);
  await waitForGameBoot(page);
  await page.waitForTimeout(1200);
  await dismissDialogs(page);
}

test('Act 1 garage hides spacecraft and later vehicle stands', async ({ page }) => {
  await bootGarage(page, { width: 1280, height: 720 });
  const labels = await page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('ZuzuGarageScene');
    return s.children.list.map((o) => o.text).filter(Boolean);
  });
  expect(labels).toContain('Practice Stand');
  for (const hidden of ['E-bike Stand', 'Motorcycle Stand', 'Car Stand', 'Dhow Stand', 'Boat Stand', 'Plane Stand', 'Ship Stand']) {
    expect(labels, hidden).not.toContain(hidden);
  }
});

test('Bio Lab loads its gallery art without a 404', async ({ page }) => {
  const missing = [];
  page.on('response', (res) => {
    if (res.status() === 404 && /lab_/.test(res.url())) missing.push(res.url());
  });
  await bootGarage(page, { width: 1280, height: 720 });
  await page.evaluate(() => {
    const g = window.__phaserGame;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('BioLabScene');
  });
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('BioLabScene'));
  await page.waitForTimeout(800);
  const keys = await page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('BioLabScene');
    return ['lab_gallery', 'lab_life_needs', 'lab_alpine', 'lab_folding', 'lab_cell',
      'lab_membrane', 'lab_reef', 'lab_thin_air', 'lab_locked']
      .map((slot) => ({ slot, has: s.textures.exists(`act1.grounds.${slot}`) || s.textures.exists(`act1.props.${slot}`) || s.textures.exists(`act1.ui.${slot}`) }));
  });
  expect(missing).toEqual([]);
  expect(keys.filter((k) => k.slot === 'lab_gallery' || k.slot === 'lab_life_needs' || k.slot === 'lab_locked').every((k) => k.has)).toBe(true);
});

test('Vehicle Lab opens from the garage scene list', async ({ page }) => {
  await bootGarage(page, { width: 390, height: 844 });
  await page.evaluate(() => {
    const g = window.__phaserGame;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('VehicleLabScene', { returnSceneKey: 'ZuzuGarageScene' });
  });
  await page.waitForFunction(() => window.__phaserGame.scene.isActive('VehicleLabScene'));
  const text = await page.evaluate(() => {
    const s = window.__phaserGame.scene.getScene('VehicleLabScene');
    return s.children.list.map((o) => o.text).filter(Boolean).join('\n');
  });
  expect(text).toMatch(/Vehicle Lab/);
  expect(text).toMatch(/Bike/);
  expect(text).toMatch(/Spacecraft/);
  expect(text).toMatch(/Locked/);
});
