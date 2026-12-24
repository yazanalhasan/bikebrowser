// One boat and one label at the Raft Test Dock.
//
// Owner playtest, 2026-11-29: "Double boat at the Raft Test Dock. The
// rowboat is drawn twice: addProp(ART.rowboat) at interact_fishing_spot
// y-10 AND addInteractable(icon: ART.rowboat) at the same spot. The
// 'Raft Test Dock' label is also doubled (an add.text plus the
// interactable's label), over an orange box."
import { expect, test } from '../quietTest.js';

import { boot, dismissDialogs, goToScene } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
];

for (const vp of SIZES) {
  test(`the raft dock shows one rowboat and one label at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await boot(page);
    await dismissDialogs(page);
    // The raft-dock mode: the boat puzzle, at the step that sends him
    // to the pier.
    await page.evaluate(() => {
      const game = window.__phaserGame;
      const state = game.registry.get('gameState') || {};
      game.registry.set('gameState', {
        ...state,
        activeQuest: { id: 'boat_puzzle', stepIndex: 3, stepId: 'test_raft' },
        observations: (state.observations || []).filter((o) => o !== 'buoyancy_test_passed'),
      });
    });
    await goToScene(page, 'LakeEdgeScene');
    await dismissDialogs(page);
    // Stand him on the pier, where the dock names itself.
    await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'LakeEdgeScene');
      const spot = sc.layout.interact_fishing_spot;
      sc.player.sprite.setPosition(spot.x, spot.y + 70);
      sc.player.container?.setPosition(spot.x, spot.y + 70);
    });
    await page.waitForTimeout(600);

    const seen = await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'LakeEdgeScene');
      const boats = []; const labels = []; const boxes = []; let shown = 0;
      const spot = sc.layout.interact_fishing_spot;
      const walk = (list) => {
        for (const o of list) {
          if (o.list) walk(o.list);
          // Every label object, shown or not: the interactable shows its
          // name when Zuzu is near, and a second one waiting to appear
          // is still a second one.
          if (o.type === 'Text' && /Raft Test Dock/.test(o.text || '')) {
            labels.push(`${o.text} at ${Math.round(o.x)},${Math.round(o.y)}`);
            if (o.visible && o.alpha > 0) shown += 1;
          }
          if (!o.visible || o.alpha === 0) continue;
          if (o.texture?.key === 'act1.props.rowboat') boats.push({ x: Math.round(o.x), y: Math.round(o.y) });
          // A big flat-coloured shape under the boat: the barrier's
          // orange box (300x50), not the pier's own narrow posts.
          if (o.type === 'Rectangle' && o.isFilled && o.fillAlpha > 0 && o.width >= 100
            && Math.abs(o.x - spot.x) < o.width / 2 + 20 && Math.abs(o.y - spot.y) < 80) {
            boxes.push({ fill: o.fillColor.toString(16), w: o.width, h: o.height });
          }
        }
      };
      walk(sc.children.list);
      return { boats, labels, boxes, shown, mode: sc._interactables.map((i) => i.label) };
    });
    await page.screenshot({ path: `test-results/raft-dock-${vp.name}.png` });

    expect(seen.mode, 'the dock is in raft-test mode').toContain('Raft Test Dock');
    expect(seen.boats, 'exactly one rowboat is drawn').toHaveLength(1);
    expect(seen.labels, 'exactly one "Raft Test Dock" label').toHaveLength(1);
    expect(seen.shown, 'and it is on screen when he stands on the pier').toBe(1);
    expect(seen.boxes, 'no coloured box stands behind the boat').toEqual([]);
  });
}
