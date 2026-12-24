// The Dry Wash ground in the running game: one baked painting, loose
// pieces that are sprites, and damp patches only where the layout
// marks low ground.
//
// Review of 51c6d36, item 1. The unit tests measure the art and the
// plan; this checks that what the scene actually builds is that plan
// and not a fallback, and takes the pictures.
import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs, shot } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844 },
];

const CENSUS = `() => {
  const sc = window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === 'DryWashScene');
  if (!sc) return null;
  const list = sc.children.list;
  const bake = list.find((o) => o.name === 'ground:drywash-bake');
  const named = (p) => list.filter((o) => (o.name || '').startsWith(p));
  const cam = sc.cameras.main;
  const view = cam.worldView;
  const inView = (o) => o.x >= view.x && o.x <= view.right && o.y >= view.y && o.y <= view.bottom;
  const loose = [...named('prop:'), ...named('decal:')];
  return {
    bake: bake ? {
      type: bake.type, key: bake.texture.key, x: bake.x, y: bake.y,
      w: bake.displayWidth, filter: bake.texture.source[0].scaleMode,
    } : null,
    tileSprites: list.filter((o) => o.type === 'TileSprite').length,
    looseTypes: [...new Set(loose.map((o) => o.type))],
    loose: loose.length,
    looseInView: loose.filter(inView).length,
    puddles: list.filter((o) => /^decal:dw_puddle/.test(o.name || ''))
      .map((o) => ({ x: o.x, y: o.y, alpha: o.alpha })),
    lowspots: (sc.layout.lowspots || []).map((s) => ({ x: s.x, y: s.y })),
    onHalfPixel: loose.filter((o) => o.x !== Math.round(o.x) || o.y !== Math.round(o.y)).length,
  };
}`;

for (const vp of SIZES) {
  test(`the Dry Wash ground is one baked painting with sprite props at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'DryWashScene');
    await dismissDialogs(page);
    await page.waitForTimeout(600);

    const c = await page.evaluate((src) => new Function(`return (${src});`)()(), CENSUS);
    expect(c, 'DryWashScene is running').not.toBeNull();

    expect(c.bake, 'the baked ground is in the scene (not the fallback texture)').not.toBeNull();
    expect(c.bake.type).toBe('Image');
    expect(c.bake.key).toBe('drywash_ground_bake');
    expect(c.bake.filter, 'NEAREST on the bake').toBe(1);
    expect(c.bake.w).toBeGreaterThanOrEqual(900);
    expect(c.tileSprites, 'nothing tiles at runtime').toBe(0);

    expect(c.loose, 'the scatter ran').toBeGreaterThan(15);
    expect(c.looseTypes, 'every loose piece is a sprite, not a Graphics shape').toEqual(['Image']);
    expect(c.looseInView, 'no more than about 40 props in view').toBeLessThanOrEqual(40);
    expect(c.onHalfPixel, 'props sit on whole pixels').toBe(0);

    expect(c.puddles.length, 'between two and four damp patches').toBeGreaterThanOrEqual(2);
    expect(c.puddles.length).toBeLessThanOrEqual(4);
    expect(c.puddles.map((p) => ({ x: p.x, y: p.y })), 'puddles only at the lowspots')
      .toEqual(c.lowspots);
    for (const p of c.puddles) expect(p.alpha, 'muted').toBeLessThanOrEqual(0.6);

    await shot(page, 'DryWashScene', vp.name, 80, 'ground');
  });
}
