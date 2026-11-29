/**
 * Parallax backdrop layers.
 *
 * Bridge-test brief §3.8: "Build with a small helper
 * addParallaxLayer(scene, key, {scrollFactorX, scrollFactorY, depth, y})
 * (one Image, setOrigin(0,0), NEAREST filter, integer positions)."
 *
 * One Image per layer, never a tileSprite: a repeated strip is what
 * the Dry Wash had, and a repeat is visible the moment the camera
 * moves. Integer positions, because a layer parked on a half pixel is
 * where the seams and the shimmering come from at fractional zoom.
 */
import { ART } from '../../../game/assets/act1ArtRegistry.js';

/** The slot each layer uses, back to front, with its scroll factor. */
// The y values place each layer's BASE, not its top, because that is
// what has to be hidden: a parallax layer ends in a straight edge and
// the layer in front covers the join.
//
// 240 is this scene's own horizon — the bottom of the sky rectangle
// the old backdrop used — measured off the running scene rather than
// taken from the brief's example numbers, which assumed a 1800-wide
// world. This one is 900x600. The bases step down from there and the
// far bank (y 300+) covers the last join.
const HORIZON = 240;

/** The near flat's bottom edge, tucked under the baked far bank. */
const FLAT_BASE = 350;

// scrollFactorY is 1, not 0. With 0 a layer is pinned to the CAMERA
// and still scaled by its zoom, so at 1280x720 (zoom 1.42) a 420px
// layer rendered 597px tall and the near flat covered the sky, the
// peaks and the foothills. In world space the horizon lands where it
// is put, at either size, and the brief allows (f, f_y).
//
// The y values place each layer's BASE, because that is the edge that
// has to be hidden: a parallax layer ends in a straight line and the
// layer in front covers the join. 240 is this scene's own horizon,
// measured off the running scene — the brief's example numbers assume
// an 1800-wide world and this one is 900x600.
export const DRYWASH_LAYERS = [
  {
    slot: 'drywash_sky', scrollFactorX: 0.10, depth: -50, height: 720,
    // High enough that a tall portrait camera, which can see above
    // the world's top edge, never shows background through it: a
    // 412x915 phone sees 158 px above y 0, and -260 leaves room for a
    // taller one. The bottom of the image (y 460) is still far below
    // the near flat's horizon (y 296), which is all that has to hide.
    y: -260,
  },
  {
    // The v2 range (owner decision 2026-11-28): 136 rows at the near
    // flat's pixel size, summits about y 150. The old layer was 208
    // rows of pixels three times as big and reached nearly to the top
    // of a desktop screen, which left almost no sky to see.
    slot: 'drywash_peaks', scrollFactorX: 0.25, depth: -40, height: 136,
    base: HORIZON + 44,
  },
  {
    // 138 rows: hills in the top half, their sunlit plain below. The
    // base is under the near flat's ground (its horizon is y 296), so
    // the hilltops stand about y 205 and the plain meets the flat.
    slot: 'drywash_foothills', scrollFactorX: 0.50, depth: -30, height: 138,
    base: HORIZON + 90,
  },
  {
    // Stitched from three panels at half the old pixel size: 1088x106,
    // its own horizon 52 rows down. Its base sits under the top of the
    // baked far bank (y 344), which covers the straight bottom edge;
    // that puts its horizon at y 296, so the two layers behind it step
    // down to meet it.
    slot: 'drywash_flat', scrollFactorX: 0.75, depth: -20, height: 106,
    base: FLAT_BASE,
  },
].map((l) => ({ ...l, y: l.y ?? (l.base - l.height), scrollFactorY: 1 }));

/**
 * Add one parallax layer and return the Image (or null if the art is
 * not loaded, which a test asserts never happens in production).
 *
 * @param {Phaser.Scene} scene
 * @param {string} slot an ART registry slot
 * @param {{scrollFactorX:number, scrollFactorY?:number, depth:number, y:number}} opts
 * @returns {Phaser.GameObjects.Image|null}
 */
export function addParallaxLayer(scene, slot, opts) {
  // ART maps a slot to its TEXTURE KEY as a string ("drywash_sky" ->
  // "act1.backdrop.drywash_sky"). Reading `.key` off a string gives
  // undefined, which fell back to the slot name, which is not a
  // texture - so every layer silently failed to appear.
  const entry = ART[slot];
  const key = typeof entry === 'string' ? entry : (entry?.key || slot);
  if (!scene.textures?.exists?.(key)) return null;

  const img = scene.add.image(0, Math.round(opts.y || 0), key)
    .setOrigin(0, 0)
    .setScrollFactor(opts.scrollFactorX, opts.scrollFactorY ?? 1)
    .setDepth(opts.depth);
  img.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  img.setName(`parallax:${slot}`);
  return img;
}

/**
 * The whole Dry Wash backdrop, back to front.
 *
 * @param {Phaser.Scene} scene
 * @returns {Array<Phaser.GameObjects.Image>}
 */
export function addDryWashBackdrop(scene) {
  const made = [];
  for (const layer of DRYWASH_LAYERS) {
    const img = addParallaxLayer(scene, layer.slot, layer);
    if (img) made.push(img);
  }
  return made;
}
