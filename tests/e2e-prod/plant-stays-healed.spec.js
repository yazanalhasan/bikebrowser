// What a child changes about the world stays changed.
//
// Review MUST 8: watering the wilted plant works — it goes green in
// front of them, the prompt and caption go. Then they walk out of the
// desert and back in and the plant has vanished entirely, because the
// spawn loop skips a solved puzzle and skipping the puzzle skipped
// its art.
//
// Four states, in the order a child would hit them:
//   1. arrive — a wilted plant, with a prompt
//   2. water it — a green plant, no prompt
//   3. leave and come back — still a green plant
//   4. reload the page and Continue — still a green plant
//
// Only state 2 was ever tested before, which is why this shipped.
import { expect, test } from '../quietTest.js';

import {
  VIEWPORTS, activeScenes, boot, bootToScene, dismissDialogs, goToScene, shot,
  touchInteractAt,
} from './helpers/touchOnly.js';

const SCENE = 'DesertEdgeScene';
const PUZZLE = 'wilted_plant';

/** What the plant looks like right now, and whether it invites a press. */
async function plantState(page) {
  return page.evaluate(([key, id]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === key);
    if (!scene) return null;
    const state = scene.registry.get('gameState') || {};
    const entry = (scene._obstacles?.puzzles || [])
      .find((p) => p.def?.id === id);
    const art = [];
    const walk = (list) => list.forEach((o) => {
      if (o.type === 'Container' && o.list) walk(o.list);
      else if (o.texture?.key && /plant/.test(o.texture.key)) {
        art.push({ key: o.texture.key, x: Math.round(o.x), y: Math.round(o.y),
          visible: o.visible });
      }
    });
    walk(scene.children.list);
    return {
      solved: (state.solvedObstacles || []).includes(id),
      inInventory: (state.inventory || []).includes('prickly_pear_fruit'),
      spawnedEntry: Boolean(entry),
      art,
      // The puzzle's own hotspot, by its label. The desert also has
      // foraging plants, which are a different thing and stay pressable.
      prompts: (scene._interactables || [])
        .filter((i) => /wilted/i.test(i.label || ''))
        .map((i) => i.label),
      allLabels: (scene._interactables || []).map((i) => i.label),
    };
  }, [SCENE, PUZZLE]);
}

for (const vp of VIEWPORTS) {
test(`the watered plant survives leaving, returning and reloading at ${vp.name}`, async ({ page }) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await bootToScene(page, SCENE);

  // 1. Arrive: a wilted plant that invites a press.
  const arrived = await plantState(page);
  expect(arrived, 'the desert has a plant').not.toBeNull();
  expect(arrived.solved, 'not solved yet').toBe(false);
  expect(arrived.art.some((a) => /wilted/.test(a.key)), 'the wilted art is drawn')
    .toBe(true);
  expect(arrived.prompts.length, 'and it can be pressed').toBeGreaterThan(0);
  await shot(page, SCENE, vp.name, 70, 'plant-wilted');

  // 2. Water it. The puzzle wants a prickly pear fruit; give the child
  // one the way the foraging system would, then solve it through the
  // game's own handler rather than writing "solved" into the save.
  // Give the child the fruit the foraging system would have given
  // them, then WATER IT BY TOUCH: stand at the plant and press the
  // HUD's action button. This used to call onInteract() directly,
  // which proves the puzzle works but not that a child can reach it
  // (review item 5).
  const where = await page.evaluate(([key, id]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === key);
    const state = scene.registry.get('gameState') || {};
    scene.registry.set('gameState', {
      ...state,
      inventory: [...(state.inventory || []), 'prickly_pear_fruit'],
    });
    const entry = (scene._obstacles?.puzzles || [])
      .find((p) => p.def?.id === id);
    return entry ? { x: entry.def.x, y: entry.def.y } : null;
  }, [SCENE, PUZZLE]);
  expect(where, 'found the plant').not.toBeNull();
  // Tap the PLANT, standing 30 px below it. This used to pass the point
  // 30 px below the plant as the thing to tap, and the helper then stood
  // Zuzu a further 36 px below that: 66 px from a plant whose reach is
  // 60. Nothing was in reach, the tap did nothing, and the test failed
  // at every size on a plant that works (found 2026-11-29; it fails the
  // same way on 537f25ba, so it was never a regression).
  await touchInteractAt(page, SCENE, where.x, where.y, { x: where.x, y: where.y + 30 });
  await dismissDialogs(page);

  const watered = await plantState(page);
  expect(watered.solved, 'the puzzle is solved').toBe(true);
  expect(watered.art.some((a) => /recovered/.test(a.key)), 'the plant is green')
    .toBe(true);
  expect(watered.prompts, 'the wilted-plant hotspot is gone '
    + `(scene has: ${JSON.stringify(watered.allLabels ?? [])})`).toEqual([]);
  await shot(page, SCENE, vp.name, 71, 'plant-watered');

  // 3. Leave and come back.
  await goToScene(page, 'StreetBlockScene');
  expect(await activeScenes(page)).toContain('StreetBlockScene');
  await goToScene(page, SCENE);
  await dismissDialogs(page);

  const returned = await plantState(page);
  expect(returned.solved, 'still solved').toBe(true);
  expect(
    returned.art.some((a) => /recovered/.test(a.key)),
    'the green plant is still there after leaving and coming back — it '
    + 'vanished entirely before this fix, because the spawn loop skipped '
    + 'solved puzzles and skipped their art with them',
  ).toBe(true);
  expect(returned.art.some((a) => /wilted/.test(a.key)), 'and it is not wilted again')
    .toBe(false);
  expect(returned.prompts, 'and still does not invite a press').toEqual([]);
  await shot(page, SCENE, vp.name, 72, 'plant-after-reentry');

  // 4. Reload the page and Continue.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await boot(page);
  await dismissDialogs(page);
  if (!(await activeScenes(page)).includes(SCENE)) {
    await goToScene(page, SCENE);
    await dismissDialogs(page);
  }

  const reloaded = await plantState(page);
  expect(reloaded.solved, 'the save remembers it').toBe(true);
  expect(reloaded.art.some((a) => /recovered/.test(a.key)),
    'and the green plant is drawn after a reload').toBe(true);
  await shot(page, SCENE, vp.name, 73, 'plant-after-reload');
});
}
