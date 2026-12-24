/**
 * The name of the place you are in, printed where nothing can cover it.
 *
 * Plan 0.12. Every scene drew its own title as a world object — centred
 * on the world's width, at depth 5. That is fine on a desktop window
 * showing the whole room and wrong everywhere else: on a 390px phone the
 * camera shows a slice, so "🏟️ Sports Fields" ended up 83% behind a
 * cottonwood, "🏜️ Desert Trail" ran under the HUD's icon rail, and a
 * child walking past could stand on the name of the place.
 *
 * A title is a heading, not scenery. This pins it to the screen, in the
 * band between the top-left buttons and the right-hand rail, in the
 * reserved UI depth band, and re-places it when the window changes.
 *
 * No scene imports; takes the scene it is given.
 */
import { liveHudRects } from './safeZones.js';
import { HUD_RAIL_WIDTH, PANEL_TEXT_DEPTH } from '../systems/labelLayout.js';

/** Home and Back, plus a margin. Measured on the running HUD. */
export const HUD_TOP_LEFT_WIDTH = 110;

/** How far down the screen the heading sits. */
const TITLE_SCREEN_Y = 26;

/** Shrink rather than collide: the smallest the heading may go. */
// CSS pixels, not world units. A 13px floor renders at 11.1 CSS px
// once a landscape phone's camera zoom is applied, which is under the
// 12px body floor the rest of the game holds (review item 10).
const MIN_FONT_PX = 13;
const MAX_FONT_PX = 20;
const MIN_FONT_CSS_PX = 12;

/**
 * The smallest font the heading may use at a given camera zoom.
 *
 * A world font of 13 renders at 11.1 CSS px once a 390px phone fits
 * its design space at 0.855, which is under the owner's 12px floor —
 * so the floor has to be divided by the zoom, not asserted against
 * the design value. Exported because reverting that division used to
 * fail exactly one test at one viewport; now it also fails a unit
 * test at every zoom the game actually uses.
 *
 * @param {number} zoom
 * @returns {number} font size in design pixels
 */
export function titleFloorPx(zoom) {
  const z = Number(zoom);
  if (!Number.isFinite(z) || z <= 0) return MIN_FONT_PX;
  return Math.max(MIN_FONT_PX, Math.ceil(MIN_FONT_CSS_PX / z));
}

/**
 * Add a screen-fixed scene heading.
 *
 * @param {Phaser.Scene} scene
 * @param {string} text  e.g. '🏜️ Dry Wash'
 * @param {{color?: string, stroke?: string}} [style]
 * @returns {Phaser.GameObjects.Text}
 */
export function addSceneTitle(scene, text, style = {}) {
  // The crisp React HUD zone badge ([data-testid="zone-label"]) owns the
  // single top-center title slot across every scene so there is never a
  // duplicate canvas title overlapping it. Keep the Phaser Text object at
  // alpha 0 so sizing/layout helpers and tests remain intact.
  const label = scene.add.text(0, 0, text, {
    fontSize: `${MAX_FONT_PX}px`,
    fontFamily: 'sans-serif',
    fontStyle: 'bold',
    color: style.color || '#1f2937',
    stroke: style.stroke || '#ffffff',
    strokeThickness: 3,
  })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(PANEL_TEXT_DEPTH)
    .setAlpha(0);

  const place = () => {
    const cam = scene.cameras.main;
    if (!cam) return;
    const ox = cam.width / 2;
    const oy = cam.height / 2;

    // The band the heading may use, in screen pixels. The left edge
    // is measured off the real HUD rather than assumed: the constant
    // below describes Home and Back, and a scene that also shows a
    // Leave button has 180 more pixels of HUD that the heading used
    // to be centred straight through.
    const live = liveHudRects(scene.game?.canvas) || [];
    const inTheTopBand = live.filter((r) => r.y < TITLE_SCREEN_Y + 20);
    const left = inTheTopBand.reduce(
      (acc, r) => Math.max(acc, r.x + r.w + 6), HUD_TOP_LEFT_WIDTH,
    );
    const right = cam.width - HUD_RAIL_WIDTH;
    const band = Math.max(80, right - left);

    // Fit, then centre in the band.
    // The floor is whichever is larger: the design minimum, or what
    // it takes to render MIN_FONT_CSS_PX after the camera's zoom.
    const zoom = scene.cameras?.main?.zoom || 1;
    const floor = titleFloorPx(zoom);
    let size = Math.max(MAX_FONT_PX, floor);
    label.setFontSize(`${size}px`);
    while (label.width > band && size > floor) {
      size -= 1;
      label.setFontSize(`${size}px`);
    }

    const screenX = left + band / 2;
    // scrollFactor 0 is not screen space: the camera still scales by
    // zoom about its own centre, so the screen position has to be
    // converted back into the coordinates Phaser will transform.
    label.setPosition(
      (screenX - ox) / cam.zoom + ox,
      (TITLE_SCREEN_Y - oy) / cam.zoom + oy,
    );
  };

  place();
  scene.scale.on('resize', place);
  scene.events.once('shutdown', () => scene.scale.off('resize', place));
  // The camera's zoom is set after create() in some scenes.
  scene.time.delayedCall(0, place);

  return label;
}
