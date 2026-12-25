// Real-input helpers for the flat tire quest: the E key, clicks on the game
// canvas, and the dialog's own buttons. Nothing here calls a quest handler.

export const questState = (page) => page.evaluate(() => {
  const s = window.__phaserGame.registry.get('gameState');
  return {
    step: s.activeQuest?.stepIndex ?? null,
    completed: s.completedQuests || [],
    inventory: s.inventory || [],
  };
});

/** Stand beside a world point. Walking there is not what these specs test. */
export async function standAt(page, x, y) {
  await page.evaluate(([px, py]) => {
    const p = window.__phaserGame.scene.getScene('StreetBlockScene').player;
    p.sprite.body.reset(px, py);
  }, [x, y]);
  await page.waitForTimeout(500); // nearby flags and the post-dialog grace
}

/** Where a world point of an active scene sits on the page. */
export function worldToPage(page, sceneKey, x, y) {
  return page.evaluate(([key, wx, wy]) => {
    const game = window.__phaserGame;
    const cam = game.scene.getScene(key).cameras.main;
    const rect = game.canvas.getBoundingClientRect();
    const sx = (wx - cam.worldView.x) * cam.zoom + cam.x;
    const sy = (wy - cam.worldView.y) * cam.zoom + cam.y;
    return {
      x: rect.left + sx * (rect.width / game.scale.width),
      y: rect.top + sy * (rect.height / game.scale.height),
    };
  }, [sceneKey, x, y]);
}

/** Click a world point of an active scene, through the real canvas. */
export async function clickWorld(page, sceneKey, x, y) {
  const at = await worldToPage(page, sceneKey, x, y);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
}

export async function waitForScene(page, key) {
  await page.waitForFunction(
    (k) => window.__phaserGame.scene.getScene(k)?.scene?.isActive(),
    key,
  );
  await page.waitForTimeout(400);
}

/** Press a dialog button by its visible label. */
export async function press(page, name) {
  await page.getByRole('button', { name, exact: true }).click();
}
