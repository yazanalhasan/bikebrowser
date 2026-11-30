// A character does not change clothes when it speaks.
//
// Review MUST 7. The talk sheets were separate renders of the same
// prompt, so Pete gained teal blotches and Nita's shirt changed
// colour. They are derived from the idle sheets now — every pixel
// copied, with a one-pixel lift on columns 1 and 3 for a speech bob —
// and tests/act1-npc-sheets.test.mjs holds that at the pixel level.
//
// This is the other half: that the GAME shows it. A derived sheet's
// frame 0 is identical to idle on purpose, so a static texture swap
// would now be invisible; speaking has to play the row, and stopping
// has to put the still frame back.
import { expect, test } from '../quietTest.js';

import {
  VIEWPORTS, bootToScene, dismissDialogs, shot, tapElement, touchInteractAt,
} from './helpers/touchOnly.js';

const CHARACTERS = [
  { scene: 'StreetBlockScene', name: 'Mrs. Ramirez', sheet: 'ramirez' },
  { scene: 'StreetBlockScene', name: 'Mariam', sheet: 'mariam' },
  { scene: 'CopperMineScene', name: 'Pete', sheet: 'pete' },
  { scene: 'SaltRiverScene', name: 'Dr. Maya', sheet: 'maya' },
  { scene: 'DesertForagingScene', name: 'Nita', sheet: 'nita' },
];

/** What the NPC's sprite is showing right now. */
async function npcState(page, sceneKey, name) {
  return page.evaluate(([key, who]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === key);
    // Scenes keep their NPCs in a map keyed by id, not an array.
    const all = Object.values(scene?._npcs || {});
    const npc = all.find((n) => n.name === who
      || n.name?.includes(who) || who.includes(n.name));
    if (!npc?.sprite) return null;
    return {
      texture: npc.sprite.texture?.key || null,
      frame: npc.sprite.frame?.name ?? null,
      playing: Boolean(npc.sprite.anims?.isPlaying),
      anim: npc.sprite.anims?.currentAnim?.key || null,
      names: all.map((n) => n.name),
    };
  }, [sceneKey, name]);
}

for (const who of CHARACTERS) {
  for (const vp of VIEWPORTS) {
  test(`${who.name} keeps the same art while speaking at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, who.scene);

    const before = await npcState(page, who.scene, who.name);
    expect(before, `found ${who.name} in ${who.scene} `
      + `(scene has: ${JSON.stringify(before?.names ?? 'none')})`).not.toBeNull();
    expect(before.playing, 'standing still before anyone speaks').toBe(false);

    // Talk to them the way a child does: stand next to them and press
    // the 💬 button with a finger. This used to write dialogEvent
    // straight onto the registry, which proves the swap but not that
    // anybody can reach it (review item 5).
    const where = await page.evaluate(([key, name]) => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === key);
      const npc = Object.values(scene._npcs || {}).find((n) => n.name === name
        || n.name?.includes(name) || name.includes(n.name));
      // The NPC's position lives on its container; `sprite` is the
      // child inside it and reads (0, 22).
      return npc ? { x: npc.container.x, y: npc.container.y } : null;
    }, [who.scene, who.name]);
    expect(where, `found ${who.name} to stand next to`).not.toBeNull();
    await touchInteractAt(page, who.scene, where.x, where.y);

    const dialog = page.locator('[data-testid="dialog-box"]');
    await expect(dialog, 'pressing the button opened a dialog').toBeVisible();
    await expect(dialog, 'and it is this character speaking')
      .toContainText(who.name.split(' ').pop());

    const talking = await npcState(page, who.scene, who.name);
    expect(talking.texture, 'swapped to the talk sheet')
      .toMatch(new RegExp(`${who.sheet}.*talk|talk.*${who.sheet}`, 'i'));
    expect(talking.playing, 'and it animates — a derived sheet\'s frame 0 is '
      + 'identical to idle, so a static swap would show nothing').toBe(true);

    await shot(page, who.scene, '1280x720', 50, `${who.sheet}-talking`);

    // Close it by touch too.
    await dismissDialogs(page);
    await page.waitForTimeout(400);

    const after = await npcState(page, who.scene, who.name);
    expect(after.texture, 'back to the idle sheet').toEqual(before.texture);
    expect(after.playing, 'and standing still again').toBe(false);
    expect(after.frame, 'on the same frame it started on').toEqual(before.frame);
  });
  }
}
