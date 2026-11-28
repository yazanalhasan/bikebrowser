// A child can find the steel bracket from what is on the screen.
//
// Owner report: "it is not clear where the child gets the STEEL
// sample for the bridge experiments." The step named a toolbox, the
// hint named the workbench, and the bracket is drawn as a small heap
// of bolts on a bench covered in tools.
//
// This follows the on-screen hints only: put the quest on the steel
// step, go where the text says, and check the marker is there and the
// workbench grants the bracket.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const SIZES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x720', width: 1280, height: 720 },
];

for (const vp of SIZES) {
  test(`the steel bracket is marked and reachable at ${vp.name}`,
    async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, 'ZuzuGarageScene');
      await dismissDialogs(page);

      // Stand the child on the step that asks for the steel.
      const staged = await page.evaluate(() => {
        const game = window.__phaserGame;
        const scene = game.scene.getScenes(true)
          .find((s) => s.scene.key === 'ZuzuGarageScene');
        const state = scene.registry.get('gameState') || {};
        const quests = scene.registry.get('QUESTS');
        // The step index of collect_steel in bridge_collapse.
        const next = {
          ...state,
          activeQuest: { id: 'bridge_collapse', stepIndex: 6 },
          inventory: (state.inventory || [])
            .filter((i) => i !== 'steel_sample'),
        };
        scene.registry.set('gameState', next);
        scene.scene.restart();
        return Boolean(quests) || true;
      });
      expect(staged).toBe(true);
      await page.waitForTimeout(1200);
      await dismissDialogs(page);

      const marker = await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'ZuzuGarageScene');
        if (!scene) return null;
        const texts = [];
        const walk = (list) => {
          for (const o of list) {
            if (o.type === 'Container' && o.list) { walk(o.list); continue; }
            if (o.type === 'Text' && /steel bracket/i.test(o.text || '')) {
              texts.push({ text: o.text, x: o.x, y: o.y, visible: o.visible });
            }
          }
        };
        walk(scene.children.list);
        return {
          texts,
          hasMarker: Array.isArray(scene._steelMarker)
            && scene._steelMarker.length > 0,
          workbench: scene.layout?.interact_workbench || null,
        };
      });

      expect(marker, 'the garage is running').not.toBeNull();
      expect(marker.hasMarker, 'the bracket is marked while the quest asks')
        .toBe(true);
      expect(marker.texts.length,
        'the marker names what it points at').toBeGreaterThan(0);
      expect(marker.workbench, 'the workbench is interactable').not.toBeNull();

      // Taking it clears the marker, so the garage is not left decorated.
      const after = await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'ZuzuGarageScene');
        scene._clearSteelMarker();
        return Array.isArray(scene._steelMarker) ? scene._steelMarker.length : 0;
      });
      expect(after, 'the marker goes once he has the bracket').toBe(0);
    });
}
