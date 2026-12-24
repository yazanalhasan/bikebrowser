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
const NEAREST_FILTER = 1;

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
  // FilterMode.NEAREST by value (1 in Phaser 3 and 4). This module has no
  // Phaser import, and Phaser 4 no longer leaves a global of that name: the
  // line used to read it from the global and crashed the Dry Wash on entry.
  img.texture.setFilter(NEAREST_FILTER);
  img.setName(`parallax:${slot}`);
  return img;
}

/**
 * Where a layer has to sit, and how big it has to be, to cover what a
 * camera is showing. Pure arithmetic, so it can be tested without a
 * renderer.
 *
 * A layer with scroll factor f is drawn at world x
 *     left = x + scrollX * (1 - f)
 * and a zoomed camera's scroll is not where its view starts: the view
 * starts at scrollX + c, with c = width * (1 - 1/zoom) / 2. The layers
 * used to be parked at x = 0, which is right only when c is 0 - a
 * phone at zoom 1. At 1280x720 c is 189 and the peaks sat 142 px to
 * the left; at 1920x1080 it is 510 and they ended 182 px short of the
 * right-hand edge, with bare sky beyond a vertical cut; at 844x390 c
 * is negative and every layer started 7 to 25 px in from the left
 * (review of 537f25b, MUST 3).
 *
 * So x is chosen from the camera: the layer's left edge is on the
 * view's left edge when the camera is as far left as it goes, and it
 * slides by f from there. If the view is wider than the art can cover
 * (a 2560-wide window shows more world than any layer is long), every
 * layer grows by the same factor rather than leave a gap.
 *
 * @param {{camWidth:number, zoom:number, scrollX:number, worldWidth:number}} cam
 * @param {Array<{f:number, width:number}>} layers
 * @returns {{scale:number, x:number[]}}
 */
export function seatLayers(cam, layers) {
  const view = cam.camWidth / cam.zoom;
  const c = (cam.camWidth * (1 - 1 / cam.zoom)) / 2;
  const here = cam.scrollX + c;                       // where the view starts now
  // How far left and right the view can start. A view wider than the
  // world is centred on it and does not pan.
  const spare = cam.worldWidth - view;
  const lo = Math.min(spare > 0 ? 0 : spare / 2, here);
  const hi = Math.max(spare > 0 ? spare : spare / 2, here);
  let scale = 1;
  const k = [];
  for (const layer of layers) {
    // left = p * (1 - f) + k, for a view starting at p. Covering the
    // left edge at every p needs k <= lo * f.
    k.push(lo * layer.f);
    const need = hi * layer.f + view - lo * layer.f;
    scale = Math.max(scale, need / layer.width);
  }
  // In steps, so the art is not rescaled by a hair on every resize.
  scale = Math.ceil(scale * 20 - 1e-9) / 20;
  return { scale, x: layers.map((layer, i) => k[i] + c * (1 - layer.f)) };
}

/** The sky row that sits behind the summits; the sky grows about it. */
const SKY_HORIZON_ROW = 408;

/**
 * Put the Dry Wash layers where this camera needs them. Called after
 * every update, because the camera is re-framed in update and the
 * window can be resized at any time.
 *
 * @param {Phaser.Scene} scene
 * @param {Array<Phaser.GameObjects.Image>} images
 */
export function seatDryWashBackdrop(scene, images) {
  const cam = scene.cameras?.main;
  if (!cam || !images?.length) return;
  const specs = images.map((img) => DRYWASH_LAYERS.find((l) => `parallax:${l.slot}` === img.name));
  const worldWidth = scene.physics?.world?.bounds?.width || cam.width;
  const seat = seatLayers(
    { camWidth: cam.width, zoom: cam.zoom, scrollX: cam.scrollX, worldWidth },
    images.map((img, i) => ({ f: specs[i].scrollFactorX, width: img.width })),
  );
  const peaks = specs.find((l) => l.slot === 'drywash_peaks');
  images.forEach((img, i) => {
    const spec = specs[i];
    img.setScale(seat.scale);
    img.x = Math.round(seat.x[i]);
    if (spec.base !== undefined) {
      // Grown from its base: that is the edge the next layer hides.
      img.y = Math.round(spec.base - spec.height * seat.scale);
    } else if (peaks) {
      // The sky keeps its horizon row behind the summits, so the
      // violet band stays just above them at any size.
      const summits = peaks.base - peaks.height * seat.scale;
      img.y = Math.round(summits + 12 - SKY_HORIZON_ROW * seat.scale);
    }
  });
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
  const seat = () => seatDryWashBackdrop(scene, made);
  seat();
  scene.events.on('postupdate', seat);
  scene.events.once('shutdown', () => scene.events.off('postupdate', seat));
  return made;
}
