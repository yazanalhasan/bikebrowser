// The Dry Wash backdrop is painted, layered, and moves like distance.
//
// Bridge-test brief §3.8: "a test pans the camera in steps and asserts
// each layer's screen offset equals -f * scrollX within 1 px, in order
// L0 < L1 < L2 < L3 < L4", plus: no tileSprite, no mesa triangles, no
// squashed world-map sky, and no empty edge at either world edge on
// either size.
//
// What this replaces: three fillTriangle "mesas", the world map's
// daytime sky PNG stretched into this scene, and a canyon wall drawn
// as a repeating tileSprite. The owner could see all three.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
  // Review of 537f25b, MUST 3: the layers were only ever checked at
  // the two sizes above, and stopped short at every other one - 182
  // world px of bare sky beside the peaks at 1920x1080, gaps on all
  // four layers at 2560x1440, a strip down the left at 844x390.
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '2560x1440', width: 2560, height: 1440 },
  { name: '844x390', width: 844, height: 390 },
  { name: '1024x486', width: 1024, height: 486 },
  { name: '768x1024', width: 768, height: 1024 },
];

/** Back to front, with the factors the brief set. */
const EXPECTED = [
  { slot: 'drywash_sky', f: 0.10 },
  { slot: 'drywash_peaks', f: 0.25 },
  { slot: 'drywash_foothills', f: 0.50 },
  { slot: 'drywash_flat', f: 0.75 },
];

const READ = `(scene) => {
  const cam = scene.cameras.main;
  const layers = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      const name = String(o.name || '');
      if (!name.startsWith('parallax:')) continue;
      layers.push({
        slot: name.slice('parallax:'.length),
        type: o.type,
        x: o.x,
        y: o.y,
        width: o.displayWidth,
        height: o.displayHeight,
        depth: o.depth,
        factorX: o.scrollFactorX,
        factorY: o.scrollFactorY,
        // Where the layer's left edge lands on the screen right now.
        screenX: (o.x - cam.scrollX * o.scrollFactorX),
        // Where its two ends are in the WORLD as this camera sees it.
        // A layer that scrolls slower than the world is displaced by
        // the camera's scroll, and a zoomed camera has a negative
        // scroll even when it is showing the world from x 0.
        worldLeft: o.x + cam.scrollX * (1 - o.scrollFactorX),
        worldRight: o.x + cam.scrollX * (1 - o.scrollFactorX) + o.displayWidth,
      });
    }
  };
  walk(scene.children.list);

  let graphics = 0;
  let tileSprites = 0;
  const walk2 = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk2(o.list); continue; }
      if (o.type === 'Graphics' && (o.depth ?? 0) < 0) graphics += 1;
      // Only the BACKDROP band. The playable ground is still tiled
      // and that is section 4's job, which has its own tests; a
      // blanket count here would fail for the wrong reason.
      if (o.type === 'TileSprite' && (o.depth ?? 0) < 0) tileSprites += 1;
    }
  };
  walk2(scene.children.list);

  return {
    layers,
    graphics,
    tileSprites,
    scrollX: cam.scrollX,
    viewLeft: cam.worldView.x,
    viewRight: cam.worldView.right,
    camWidth: cam.width,
    zoom: cam.zoom,
    worldWidth: scene.physics?.world?.bounds?.width ?? 0,
  };
}`;

async function read(page) {
  return page.evaluate((src) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'DryWashScene');
    return scene ? fn(scene) : null;
  }, READ);
}

for (const vp of SIZES) {
  test(`the Dry Wash backdrop is four painted layers at ${vp.name}`,
    async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, 'DryWashScene');
      await dismissDialogs(page);

      const now = await read(page);
      expect(now, 'DryWashScene is running').not.toBeNull();
      // For a person to look at: the numbers below cannot see a layer
      // that covers the view and looks wrong.
      await page.screenshot({ path: `test-results/drywash-parallax-${vp.name}.png` });

      const slots = now.layers.map((l) => l.slot);
      for (const want of EXPECTED) {
        expect(slots, `${want.slot} is on screen`).toContain(want.slot);
      }
      expect(now.tileSprites,
        'no tileSprite behind the play area: a repeated strip is visible the '
        + 'moment the camera moves').toBe(0);
      expect(now.graphics,
        'no Graphics in the backdrop band: the three fillTriangle mesas are gone')
        .toBe(0);

      // Every layer is an Image of the authored size, not a stretch.
      for (const want of EXPECTED) {
        const layer = now.layers.find((l) => l.slot === want.slot);
        expect(layer.type, `${want.slot} is one Image`).toBe('Image');
        expect(layer.factorX, `${want.slot} scroll factor`)
          .toBeCloseTo(want.f, 3);
        // The VISIBLE world width, not the viewport in pixels: at
        // 1280x720 this scene fits its whole 900px world on screen at
        // zoom 1.42, so the camera shows 900 world units and pans by
        // none of them. Measuring in device pixels asked every layer
        // to be 400px wider than any camera could ever show.
        const visible = now.camWidth / now.zoom;
        const pan = Math.max(0, now.worldWidth - visible);
        expect(layer.width, `${want.slot} is wide enough to cover the pan`)
          .toBeGreaterThanOrEqual(Math.round(visible + want.f * pan));
      }

      // And it actually covers what the camera is showing. The width
      // check above passed for years of a peaks layer whose right-hand
      // end stood in the middle of the sky at 1280x720: 946 px is wider
      // than the 900 the camera shows, but the zoomed camera's scroll
      // is -189, the layer follows a quarter of that, and so it sat
      // 142 px to the left of the world it was meant to cover.
      for (const layer of now.layers) {
        expect(layer.worldLeft, `${layer.slot} starts at or left of the view`)
          .toBeLessThanOrEqual(now.viewLeft + 0.5);
        expect(layer.worldRight,
          `${layer.slot} ends at world x ${layer.worldRight.toFixed(0)}, and the camera `
          + `shows as far as ${now.viewRight.toFixed(0)}`)
          .toBeGreaterThanOrEqual(now.viewRight - 0.5);
      }

      // Depth order back to front.
      const depths = EXPECTED.map((w) => now.layers
        .find((l) => l.slot === w.slot).depth);
      for (let i = 1; i < depths.length; i += 1) {
        expect(depths[i], 'layers are ordered back to front')
          .toBeGreaterThan(depths[i - 1]);
      }
    });

  test(`panning the camera moves each layer by its own factor at ${vp.name}`,
    async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, 'DryWashScene');
      await dismissDialogs(page);

      const steps = [0, 120, 260, 420];
      const seen = [];
      for (const scrollX of steps) {
        // eslint-disable-next-line no-await-in-loop
        await page.evaluate((x) => {
          const scene = window.__phaserGame.scene.getScenes(true)
            .find((s) => s.scene.key === 'DryWashScene');
          scene.cameras.main.stopFollow();
          scene.cameras.main.setScroll(x, scene.cameras.main.scrollY);
        }, scrollX);
        // eslint-disable-next-line no-await-in-loop
        await page.waitForTimeout(120);
        // eslint-disable-next-line no-await-in-loop
        const state = await read(page);
        // The camera's REAL scroll, not what was asked for: the
        // camera clamps to the world bounds, and the first run of
        // this test compared a 120px request against a camera that
        // had not moved at all.
        seen.push({ scrollX: state.scrollX, state });
      }

      for (const { state } of seen) {
        for (const layer of state.layers) {
          expect(layer.worldLeft, `${layer.slot} covers the left of the view at scrollX ${state.scrollX}`)
            .toBeLessThanOrEqual(state.viewLeft + 0.5);
          expect(layer.worldRight, `${layer.slot} covers the right of the view at scrollX ${state.scrollX}`)
            .toBeGreaterThanOrEqual(state.viewRight - 0.5);
        }
      }

      const base = seen[0].state;
      for (const { scrollX, state } of seen.slice(1)) {
        for (const want of EXPECTED) {
          const then = base.layers.find((l) => l.slot === want.slot);
          const now = state.layers.find((l) => l.slot === want.slot);
          const moved = now.screenX - then.screenX;
          const expected = -want.f * (scrollX - base.scrollX);
          expect(Math.abs(moved - expected),
            `${want.slot} moved ${moved.toFixed(1)}px at scrollX ${scrollX}, `
            + `expected ${expected.toFixed(1)}px`).toBeLessThanOrEqual(1);
        }
        // And the order holds: nearer layers move further.
        const shifts = EXPECTED.map((w) => Math.abs(
          state.layers.find((l) => l.slot === w.slot).screenX
          - base.layers.find((l) => l.slot === w.slot).screenX,
        ));
        for (let i = 1; i < shifts.length; i += 1) {
          expect(shifts[i], 'a nearer layer moves further').toBeGreaterThan(
            shifts[i - 1] - 0.01,
          );
        }
      }
    });
}
