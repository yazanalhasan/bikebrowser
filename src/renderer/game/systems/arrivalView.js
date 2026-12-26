/**
 * The first view of a scrolling map: no place under a HUD control.
 *
 * Card #949. The HUD is DOM on top of the canvas, so a pin that lands
 * under the chat button, the d-pad or the icon rail is simply hidden.
 * The map scrolls, so the lever is the camera: on arrival, pick the
 * scroll nearest the ordinary one at which every place is either wholly
 * clear of the HUD or wholly off screen.
 *
 * Pure geometry, no Phaser and no DOM.
 */

/** Search granularity, px. */
const STEP = 4;
/** Clear air wanted between a place and a control, px. */
const GAP = 4;

const overlapArea = (a, b) => (
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)));

/** Every value from min to max, STEP apart, including max and `home`. */
function steps(min, max, home) {
  const out = new Set([min, max, home]);
  for (let v = min + STEP; v < max; v += STEP) out.add(v);
  return [...out];
}

/**
 * @param {object} p
 * @param {{x:number,y:number,w:number,h:number}} p.bounds camera bounds
 * @param {{width:number,height:number}} p.view camera size, px
 * @param {Array<{x,y,w,h}>} p.places world rects of pins and their words
 * @param {Array<{x,y,w,h}>} p.hud screen rects of the controls
 * @param {{x,y,w,h}} p.player world rect; must stay wholly on screen
 * @param {{x:number,y:number}} p.home the scroll the follow camera would take
 * @returns {{x:number,y:number,covered:number}} scroll; `covered` is the
 *   place area still under a control (0 when a clear view exists)
 */
export function arrivalScroll({
  bounds, view, places, hud, player, home,
}) {
  const minX = bounds.x;
  const minY = bounds.y;
  const maxX = Math.max(minX, bounds.x + bounds.w - view.width);
  const maxY = Math.max(minY, bounds.y + bounds.h - view.height);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));
  const hx = clamp(home.x, minX, maxX);
  const hy = clamp(home.y, minY, maxY);
  const controls = hud.map((r) => ({
    x: r.x - GAP, y: r.y - GAP, w: r.w + GAP * 2, h: r.h + GAP * 2,
  }));
  const screen = { x: 0, y: 0, w: view.width, h: view.height };

  const candidates = [];
  for (const x of steps(minX, maxX, hx)) {
    for (const y of steps(minY, maxY, hy)) {
      candidates.push({ x, y, d: (x - hx) ** 2 + (y - hy) ** 2 });
    }
  }
  candidates.sort((a, b) => a.d - b.d);

  let best = { x: hx, y: hy, covered: Infinity };
  for (const c of candidates) {
    const px = player.x - c.x;
    const py = player.y - c.y;
    if (px < 0 || py < 0 || px + player.w > view.width || py + player.h > view.height) continue;

    let covered = 0;
    for (const place of places) {
      const shown = {
        x: place.x - c.x, y: place.y - c.y, w: place.w, h: place.h,
      };
      if (!overlapArea(shown, screen)) continue;
      for (const r of controls) covered += overlapArea(shown, r);
      if (covered >= best.covered) break;
    }
    if (covered < best.covered) best = { x: c.x, y: c.y, covered };
    if (covered === 0) break;
  }
  if (best.covered === Infinity) best.covered = 0;
  return best;
}
