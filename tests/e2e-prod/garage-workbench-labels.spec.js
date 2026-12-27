// 'Workbench' and the 'Steel bracket' marker never print over each other.
//
// QA57-m4: the bench's caption and the quest marker shared one patch of the
// screen. Checked standing at the bench, which is when the caption shows,
// including after the HUD dodge has moved it (1024x768).
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs, goToScene, shot } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '390x844', width: 390, height: 844 },
];

/** The step's place in bridge_collapse, read by id so it may move. */
function stepIndex(id) {
  const src = readFileSync(path.resolve('src/renderer/game/data/quests.js'), 'utf8')
    .split(String.fromCharCode(13)).join('');
  const from = src.indexOf("id: 'bridge_collapse'");
  const at = [...src.slice(from).matchAll(/^ {8}id: '(\w+)'/gm)].map((m) => m[1]).indexOf(id);
  if (from === -1 || at === -1) throw new Error(`bridge_collapse step ${id} not found`);
  return at;
}

const read = (page) => page.evaluate(() => {
  const sc = window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === 'ZuzuGarageScene');
  const box = (o) => {
    const b = o.getBounds();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  };
  const bench = sc._interactables.find((i) => i.label === 'Workbench');
  return {
    captionShown: bench.nameLabel.visible,
    workbench: box(bench.nameLabel),
    marker: sc._steelMarker ? box(sc._steelMarker.caption) : null,
    badge: sc._steelMarker ? box(sc._steelMarker.badge) : null,
  };
});

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w
  && a.y < b.y + b.h && b.y < a.y + a.h;

for (const vp of SIZES) {
  test(`Workbench and Steel bracket labels stay apart at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'ZuzuGarageScene');
    await page.evaluate((index) => {
      const game = window.__phaserGame;
      game.registry.set('gameState', {
        ...(game.registry.get('gameState') || {}),
        activeQuest: { id: 'bridge_collapse', stepIndex: index },
        inventory: ['mesquite_wood_sample', 'copper_ore_sample'],
      });
    }, stepIndex('collect_steel'));
    await goToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);
    await goToScene(page, 'ZuzuGarageScene');
    await dismissDialogs(page);

    await page.evaluate(() => {
      const sc = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'ZuzuGarageScene');
      const at = sc.layout.interact_workbench;
      sc.player.sprite.setPosition(at.x, at.y + 30);
    });
    await page.waitForTimeout(800);
    await shot(page, 'ZuzuGarageScene', vp.name, 42, 'workbench-labels');

    const seen = await read(page);
    expect(seen.captionShown, 'standing at the bench names it').toBe(true);
    expect(seen.marker, 'the quest marks the bracket').not.toBeNull();
    expect(overlaps(seen.workbench, seen.marker),
      `labels overlap: ${JSON.stringify(seen)}`).toBe(false);
    expect(overlaps(seen.workbench, seen.badge),
      `the badge covers the caption: ${JSON.stringify(seen)}`).toBe(false);
  });
}
