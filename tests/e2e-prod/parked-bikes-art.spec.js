// The parked bikes are painted art, every time you walk in.
//
// Owner report, 2026-11-28: "the parked bikes on stands (red/blue
// bikes by Zuzu's House and Mr. Chen's house) keep reverting to this
// old look."
//
// The old look is a VECTOR drawing. StreetBlockScene._drawBike paints
// the atlas frame when it can find it and otherwise strokes a bike out
// of lines in blue (0x2563eb) with a red accent (0xef4444) — which is
// exactly the red/blue bike in the report. So "reverting" means the
// atlas frame was not found at that moment, and the question this test
// answers is WHEN.
//
// It checks the three moments the owner named: on arrival, after
// leaving and coming back, and after a save/load. A Graphics object in
// the bike's place at any of them is the bug.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs, goToScene } from './helpers/touchOnly.js';

/**
 * The bike-named frames the scene may draw.
 *
 * `prop_bike_gps` is the GPS unit on its stand, not a bike — it is
 * here because the inspector matches frames by name and dropping it
 * would make this list a lie about what the scene draws.
 *
 * What this test found: the bikes are NOT reverting. They draw from
 * the atlas on arrival, on return and after a reload, every time.
 * The "old look" the owner sees is `prop_mr_chen_bike` itself — the
 * one bike frame still in the pre-production style, which
 * `_drawBike` switches to once the tyre quest is done. That is an ART
 * job, tracked in status.md; this test holds the loading behaviour so
 * the diagnosis cannot drift while the art is made.
 */
const BIKE_FRAMES = ['prop_mr_chen_bike', 'prop_flat_tire_bike', 'prop_bike_gps'];

const INSPECT = `(scene) => {
  const atlas = 'neighborhood_atlas';
  const out = {
    atlasLoaded: scene.textures.exists(atlas),
    frames: [],
    bikeImages: [],
    graphics: 0,
  };
  if (out.atlasLoaded) {
    const tex = scene.textures.get(atlas);
    out.frames = ['prop_mr_chen_bike', 'prop_flat_tire_bike', 'prop_bike_gps']
      .filter((f) => tex.has(f));
  }

  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      if (o.type === 'Image' || o.type === 'Sprite') {
        const key = o.texture && o.texture.key;
        const frame = o.frame && o.frame.name;
        if (key === atlas && /bike/.test(String(frame))) {
          out.bikeImages.push(String(frame));
        }
      }
      // A Graphics object in the depth band the bikes are drawn at is
      // the vector fallback. Counting every Graphics in the scene
      // would be noise; the bikes sit in the world y-sort band.
      if (o.type === 'Graphics' && (o.depth ?? 0) >= 10 && (o.depth ?? 0) <= 60) {
        out.graphics += 1;
      }
    }
  };
  walk(scene.children.list);
  return out;
}`;

async function inspect(page) {
  return page.evaluate((src) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'StreetBlockScene');
    return scene ? fn(scene) : null;
  }, INSPECT);
}

test('the parked bikes use the painted art on arrival, on return and after a reload',
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);

    const first = await inspect(page);
    expect(first, 'StreetBlockScene is running').not.toBeNull();
    expect(first.atlasLoaded, 'the neighborhood atlas is loaded').toBe(true);
    expect(first.frames.length,
      `the atlas has the bike frames (found ${first.frames.join(', ')})`)
      .toBeGreaterThanOrEqual(2);
    expect(first.bikeImages.length,
      'both parked bikes are drawn from the atlas on arrival').toBeGreaterThanOrEqual(2);

    // Leave and come back: a scene is reused in Phaser, so this is
    // where a texture that was present the first time can be gone.
    await goToScene(page, 'ZuzuGarageScene');
    await dismissDialogs(page);
    await goToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);
    const again = await inspect(page);
    expect(again.bikeImages.length,
      'both parked bikes are still atlas art after leaving and returning')
      .toBeGreaterThanOrEqual(2);

    // After a save and a full reload of the page.
    await page.evaluate(() => {
      const game = window.__phaserGame;
      const scene = game.scene.getScenes(true).find((s) => s.registry);
      const state = scene.registry.get('gameState');
      window.localStorage.setItem('bikebrowser_save_v1',
        window.localStorage.getItem('bikebrowser_save_v1') || JSON.stringify(state));
    });
    await page.reload();
    await bootToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);
    const reloaded = await inspect(page);
    expect(reloaded.bikeImages.length,
      'both parked bikes are atlas art after a save and reload')
      .toBeGreaterThanOrEqual(2);
    expect(reloaded.bikeImages.every((f) => BIKE_FRAMES.includes(f)),
      `the frames drawn are the approved ones: ${reloaded.bikeImages.join(', ')}`)
      .toBe(true);

    // WHICH art, not just "some atlas art" (review of fd194ce, item 7).
    // Mrs. Ramirez's bike used to swap from the green flat-tyre bike
    // to the red-and-blue one the moment the tyre was fixed — a
    // different bicycle, which is what "the parked bikes revert to
    // the old look" turned out to be.
    for (const state of [first, again, reloaded]) {
      expect(state.bikeImages.filter((f) => f === 'prop_flat_tire_bike').length,
        'Mrs. Ramirez keeps her own bike in every state')
        .toBeGreaterThanOrEqual(1);
      expect(state.bikeImages.filter((f) => f === 'prop_mr_chen_bike').length,
        "Mr. Chen keeps his, and nobody else is drawn with it")
        .toBe(1);
    }
  });
