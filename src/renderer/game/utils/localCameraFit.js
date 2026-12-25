/**
 * Decide how a local scene camera should frame its room.
 *
 * **The room always fills the screen width.** That is the whole rule, and it
 * is what the owner asked for (2026-11-26): no dark or brown side bands on a
 * landscape window, and a phone that shows the whole room across rather than
 * a zoomed-in slice of it.
 *
 * What used to happen, and why it was wrong:
 *
 * - The old fit was a *contain* fit — `min(w/worldW, h/worldH)` — so a
 *   1280x720 window showed the 800x600 garage at zoom 1.2, which is 960px
 *   wide, leaving 320px of empty band. Home Street left 251px.
 * - Below zoom 1 it gave up entirely and pinned zoom to 1, so a 390px-wide
 *   phone showed 390px of an 800px-wide room: the workbench, both labs, the
 *   notebook and the door were all off-screen, with a dead band under the
 *   room behind the D-pad.
 *
 * Filling the width means the vertical axis is whatever is left over:
 *
 * - If the room is taller than the view (`followY`), the camera follows Zuzu
 *   vertically, clamped to the world so it never shows past the walls.
 * - If the room is shorter than the view, it is centred and nothing moves.
 *
 * @param {{ camWidth: number, camHeight: number, worldWidth: number,
 *           worldHeight: number, mode?: 'cover'|'contain' }} size
 * @returns {{ zoom: number, followY: boolean, viewWidth: number, viewHeight: number,
 *             fillsWidth: boolean }}
 */

import { INTEGER_ZOOM } from '../../../game/art/artConfig.js';

/**
 * Upper bound on zoom. Only bites on very large displays — a 4K window would
 * otherwise blow an 800px room up past 4x. When it bites, the room is centred
 * horizontally and thin side bands come back; that is the one case where
 * bands are preferable to the alternative.
 */
export const MAX_FIT_ZOOM = 3;

/**
 * Aspect ratio at or below which a screen counts as a phone held upright.
 * A 390x844 phone is 0.46; a 1024x484 laptop is 2.1; a tablet in portrait is
 * about 0.75. 0.85 keeps tablets and square-ish windows on the landscape
 * path, which is what the owner asked for.
 */
export const PORTRAIT_ASPECT = 0.85;

/**
 * Smallest zoom a portrait phone may use.
 *
 * Fitting a 1000px room into 390px needs zoom 0.39, which leaves Zuzu about
 * 15px tall and two thirds of a tall screen empty. The owner's decision
 * (2026-11-27, recorded in the review handoff) is that a portrait phone
 * zooms in and follows Zuzu instead, and only larger screens show the whole
 * room width. 1 keeps sprites at their drawn size.
 */
export const MIN_PORTRAIT_ZOOM = 1;

/** True when this viewport is a phone held upright. */
export function isPortrait(camWidth, camHeight) {
  return Math.max(1, camWidth) / Math.max(1, camHeight) <= PORTRAIT_ASPECT;
}

/**
 * The largest whole zoom at or below `zoom`, and never below 1.
 *
 * Below 1 there is no whole zoom to pick, and 1 is the drawn size: the
 * camera then follows instead of shrinking the room.
 */
export function wholeZoom(zoom) {
  return Math.max(1, Math.floor(zoom + 1e-9));
}

export function localCameraFit({
  camWidth, camHeight, worldWidth, worldHeight, mode = 'cover',
  integerZoom = INTEGER_ZOOM,
}) {
  const width = Math.max(1, camWidth);
  const height = Math.max(1, camHeight);
  const worldW = Math.max(1, worldWidth);
  const worldH = Math.max(1, worldHeight);

  const widthZoom = width / worldW;
  const portrait = isPortrait(width, height);

  // `contain` is for rooms that are really a control panel — the Materials
  // Lab and the Thermal Lab. Filling the width there crops the room
  // vertically and makes the camera chase Zuzu, so the material list and the
  // START TEST button are never on screen at the same time and the child has
  // to walk the room to reach a button. Those scenes show everything at once
  // and never follow.
  //
  // On a portrait phone a contain fit is still the right call for a rig —
  // the controls have to stay reachable — but the width fit used elsewhere
  // would shrink a walking room to a stamp, so portrait takes the zoom-in
  // branch below instead.
  let zoom;
  if (mode === 'contain') {
    zoom = Math.min(Math.min(widthZoom, height / worldH), MAX_FIT_ZOOM);
    // A rig has to be all on screen, so below 1 it keeps the exact fit (a
    // phone shows the bench at 0.78). From 1 up it snaps down to a whole
    // zoom like every other room.
    if (integerZoom && zoom >= 1) zoom = wholeZoom(zoom);
  } else if (integerZoom) {
    // Whole zooms only (see INTEGER_ZOOM in artConfig). The largest at
    // which the whole width fits; 1 when even that does not fit, and the
    // camera follows. A portrait phone was already at 1.
    zoom = Math.min(wholeZoom(widthZoom), MAX_FIT_ZOOM);
  } else if (portrait) {
    // Zoom in and follow. Never below MIN_PORTRAIT_ZOOM, so sprites stay
    // their drawn size however narrow the phone is.
    zoom = Math.min(Math.max(widthZoom, MIN_PORTRAIT_ZOOM), MAX_FIT_ZOOM);
  } else {
    zoom = Math.min(widthZoom, MAX_FIT_ZOOM);
  }

  const viewWidth = width / zoom;
  const viewHeight = height / zoom;

  return {
    mode,
    portrait,
    zoom,
    // Follow on whichever axis the room overflows. Never in contain mode —
    // there the whole room is on screen by construction.
    followY: mode !== 'contain' && viewHeight < worldH,
    followX: mode !== 'contain' && viewWidth < worldW,
    viewWidth,
    viewHeight,
    // Landscape still fills the width exactly; portrait deliberately does not.
    fillsWidth: mode !== 'contain' && !portrait && zoom === widthZoom,
    // Window left over beside and above the room, in world pixels per
    // side. The room's ground apron has to cover this much.
    leftoverX: Math.max(0, (viewWidth - worldW) / 2),
    leftoverY: Math.max(0, (viewHeight - worldH) / 2),
    integerZoom: Number.isInteger(zoom),
    // True when the entire room is visible on both axes.
    showsWholeRoom: viewWidth >= worldW - 1e-9 && viewHeight >= worldH - 1e-9,
  };
}

/**
 * Camera centre Y that keeps a room's north gate out from under the HUD.
 *
 * On an upright screen the HUD cards cover the top third, so the view has to
 * reach above the room's north edge. North of `holdY` the camera holds with
 * `topY` (the highest thing that must be seen) `gap` below the HUD; walking
 * south it follows one for one until the room's south edge is in view.
 *
 * All values are world pixels; `hudBottom` is measured from the view's top.
 *
 * @returns {number} world-space view centre Y
 */
export function northGateCenterY({
  playerY, holdY, viewHeight, worldHeight, hudBottom, topY, gap = 0,
}) {
  const atGate = topY - hudBottom - gap + viewHeight / 2;
  const atSouth = Math.max(atGate, worldHeight - viewHeight / 2);
  return Math.min(atGate + Math.max(0, playerY - holdY), atSouth);
}

/**
 * The nearest x to `x` at which something `width` wide, centred there, is
 * wholly inside the view with `margin` to spare. World pixels.
 */
export function keepInViewX({
  x, width, centerX, viewWidth, margin = 0,
}) {
  const reach = Math.max(0, (viewWidth - width) / 2 - margin);
  return Math.min(Math.max(x, centerX - reach), centerX + reach);
}

/**
 * Where the camera should be CENTRED for a given fit.
 *
 * Centre, not scroll, on purpose. Phaser's `camera.scrollX` is the left edge
 * of the *unzoomed* viewport, and zoom pivots about the viewport midpoint —
 * so at zoom 1.92 `setScroll(0, …)` does not put world x=0 at the left edge,
 * it puts the room 883px off the left of a 1920px canvas. (That is exactly
 * the bug this helper was written to fix: the room was scaled correctly and
 * positioned wrongly, so only ~1038px of it landed on screen.) `centerOn`
 * does the conversion for us, so the camera is driven by the one number that
 * means the same thing at every zoom.
 *
 * `focusX` / `focusY` are the player's position; pass the room centre when
 * there is no player yet.
 *
 * @returns {{ centerX: number, centerY: number }} world-space view centre
 */
export function localCameraCenter({
  fit, worldWidth, worldHeight, focusX, focusY,
}) {
  const worldW = Math.max(1, worldWidth);
  const worldH = Math.max(1, worldHeight);
  const clamp = (v, lo, hi) => (hi < lo ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));

  const halfW = fit.viewWidth / 2;
  const halfH = fit.viewHeight / 2;

  // When the view is at least as big as the room on an axis, centre the room
  // on that axis. Otherwise track the player, stopping at the walls.
  const centerX = fit.viewWidth >= worldW
    ? worldW / 2
    : clamp(focusX, halfW, worldW - halfW);
  const centerY = fit.viewHeight >= worldH
    ? worldH / 2
    : clamp(focusY, halfH, worldH - halfH);

  return { centerX, centerY };
}
