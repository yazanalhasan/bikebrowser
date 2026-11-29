// "Zuzu" stays over Zuzu while he walks.
//
// Regression from ba882ad5: the HUD dodge was moved to the end of the
// tick so the name tag could not be put back under a button after it.
// But the dodge remembered the FIRST x it saw for every label and
// restored it each frame, so from then on the tag hung over the spawn
// point while the child walked away from it.
//
// hud-over-labels could not see this: it reads a scene at rest, and at
// rest the tag is where it was first seen. This one walks.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

// Rooms with open floor either side of the spawn.
const SCENES = ['StreetBlockScene', 'ZuzuGarageScene', 'CopperMineScene'];

const START = `(key) => {
  const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === key);
  if (!sc || !sc.player || !sc.player.label) return false;
  window.__tagSamples = [];
  // postupdate fires after the scene's own update, so after the dodge:
  // this is the frame as it is about to be drawn.
  window.__tagProbe = () => {
    const p = sc.player;
    // Measured against the DRAWN Zuzu (the art container), not the
    // physics sprite: arcade physics writes the sprite's new position
    // during postupdate, a frame ahead of the art and the tag, which
    // both follow it together on the next tick.
    window.__tagSamples.push({
      sx: p.container.x, lx: p.label.x,
      home: p.label.getData('hudHomeX'),
      visible: p.label.visible,
    });
  };
  sc.events.on('postupdate', window.__tagProbe);
  return true;
}`;

const STOP = `(key) => {
  const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === key);
  if (sc) sc.events.off('postupdate', window.__tagProbe);
  return window.__tagSamples;
}`;

async function run(page, src, key) {
  return page.evaluate(([k, s]) => {
    // eslint-disable-next-line no-new-func
    return new Function(`return (${s});`)()(k);
  }, [key, src]);
}

for (const vp of SIZES) {
  for (const key of SCENES) {
    test(`${key}: the name tag walks with Zuzu at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, key);
      await dismissDialogs(page);
      await page.waitForTimeout(500);

      expect(await run(page, START, key), 'the scene has a player with a tag').toBe(true);
      for (const dir of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) {
        await page.keyboard.down(dir);
        await page.waitForTimeout(700);
        await page.keyboard.up(dir);
      }
      await page.waitForTimeout(150);
      const samples = await run(page, STOP, key);

      expect(samples.length, 'frames were sampled').toBeGreaterThan(30);
      const xs = samples.map((s) => s.sx);
      const travelled = Math.max(...xs) - Math.min(...xs);
      expect(travelled, `Zuzu actually walked (moved ${travelled.toFixed(0)}px)`)
        .toBeGreaterThan(40);

      // Where the tag WANTS to be is over the sprite on every frame,
      // dodged or not.
      const lost = samples.filter((s) => Math.abs(s.home - s.sx) > 2);
      expect(lost.length, `${key} @ ${vp.name}: on ${lost.length}/${samples.length} frames `
        + `the tag's home was not over Zuzu, worst ${
          Math.max(0, ...lost.map((s) => Math.abs(s.home - s.sx))).toFixed(0)}px`).toBe(0);

      // And where it IS is over the sprite whenever the HUD has not
      // pushed it aside.
      const undodged = samples.filter((s) => s.lx === s.home);
      expect(undodged.length, 'the tag was at home on some frames, so this measured something')
        .toBeGreaterThan(10);
      const off = undodged.filter((s) => Math.abs(s.lx - s.sx) > 2);
      expect(off.length, `${off.length} undodged frames with the tag away from Zuzu`).toBe(0);
    });
  }
}
