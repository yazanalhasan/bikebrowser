/**
 * A badge that stays on screen and leads to a thing in the world.
 *
 * The steel bracket had a marker: a circle, a triangle and a word, all
 * drawn where the bracket is. On arrival in the garage the bracket is
 * not on the screen - the camera follows the child, and at 390x844 the
 * workbench is 50 px off the left edge, at 1280x720 it is 100 px above
 * the top - so the marker was drawn faithfully where nobody could see
 * it (review of 838f1fe and 51c6d36, item 2).
 *
 * This keeps one painted badge and its caption INSIDE the part of the
 * screen the HUD leaves free. While the target is in view the badge
 * sits over it. While it is not, the badge waits at the nearest point
 * of that free area, on the side the target is on, so walking toward
 * the badge is walking toward the thing.
 *
 * No scene imports; the caller hands in the scene, the art key and the
 * target. World-model primitives (arc.md §8.1): consults none and
 * updates none - it reads a position and a camera. Nothing act-
 * specific: any scene can point at anything.
 */

/**
 * Screen px kept clear at each edge: the HUD's own footprint.
 * Top-left chips and the scene heading above, the icon rail on the
 * right, the d-pad and the chat button below.
 */
export const POINTER_INSETS = { top: 132, right: 72, bottom: 216, left: 24 };

/**
 * Where the badge goes, in screen px.
 *
 * Pure. On a short landscape screen the full insets would leave no
 * room at all, so each pair is capped at a third of that dimension.
 *
 * @param {{x:number, y:number}} target screen position of the thing
 * @param {{width:number, height:number}} screen
 * @param {{top:number,right:number,bottom:number,left:number}} [insets]
 * @param {Array<{x:number,y:number,w:number,h:number}>} [blocked] HUD
 *   rectangles, in the same screen px
 * @param {{left:number,right:number,up:number,down:number}} [box] how far
 *   the badge and its caption reach from the spot
 * @returns {{x:number, y:number, clamped:boolean}}
 */
export function pointerSpot(target, screen, insets = POINTER_INSETS, blocked = [], box = null) {
  const capX = screen.width / 3;
  const capY = screen.height / 3;
  const left = Math.min(insets.left, capX);
  const right = screen.width - Math.min(insets.right, capX);
  const top = Math.min(insets.top, capY);
  const bottom = screen.height - Math.min(insets.bottom, capY);
  const clampX = (v) => Math.max(left, Math.min(right, v));
  const clampY = (v) => Math.max(top, Math.min(bottom, v));
  let x = clampX(target.x);
  let y = clampY(target.y);

  // The insets are a guess at where the HUD is. `blocked` is where it
  // actually is - buttons and cards, measured - and a badge that lands
  // under one of them is as lost as a badge off the screen. Step out
  // by the shortest way that stays inside the insets and clear of
  // everything else.
  if (box && blocked.length) {
    const hits = (px, py) => blocked.filter((r) => (
      px - box.left < r.x + r.w && px + box.right > r.x
      && py - box.up < r.y + r.h && py + box.down > r.y));
    if (hits(x, y).length) {
      const tries = [];
      for (const r of blocked) {
        tries.push([clampX(r.x + r.w + box.left + 4), y]);   // to its right
        tries.push([clampX(r.x - box.right - 4), y]);        // to its left
        tries.push([x, clampY(r.y + r.h + box.up + 4)]);     // below it
        tries.push([x, clampY(r.y - box.down - 4)]);         // above it
        tries.push([clampX(r.x + r.w + box.left + 4), clampY(r.y + r.h + box.up + 4)]);
      }
      const free = tries.filter(([px, py]) => !hits(px, py).length)
        .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
      if (free.length) [x, y] = free[0];
    }
  }
  return { x: Math.round(x), y: Math.round(y), clamped: x !== target.x || y !== target.y };
}

/**
 * @param {Phaser.Scene} scene
 * @param {object} cfg
 * @param {number} cfg.x world x of the thing
 * @param {number} cfg.y world y of the thing
 * @param {string} cfg.art texture key of the badge (production art)
 * @param {string} cfg.label what it is, in words
 * @param {number} cfg.depth
 * @param {number} [cfg.size] badge size in world px
 * @param {function} [cfg.blocked] (camera) => HUD rectangles in screen
 *   px. The scene passes the HUD's own measurement; this module does
 *   not know what a HUD is.
 * @returns {{update:function, destroy:function, badge:object, caption:object}|null}
 */
export function createTargetPointer(scene, cfg) {
  if (!scene.textures?.exists?.(cfg.art)) return null;
  const size = cfg.size || 22;
  const badge = scene.add.image(cfg.x, cfg.y, cfg.art)
    .setOrigin(0.5, 1).setDepth(cfg.depth).setName('pointer:badge');
  badge.setScale(size / Math.max(badge.width, badge.height));
  const caption = scene.add.text(cfg.x, cfg.y, cfg.label, {
    fontSize: '11px',
    fontFamily: 'sans-serif',
    fontStyle: 'bold',
    color: '#92400e',
    stroke: '#fffbeb',
    strokeThickness: 3,
  }).setOrigin(0.5, 0).setDepth(cfg.depth).setName('pointer:caption');

  let alive = true;
  let bob = 0;

  const update = (delta = 16) => {
    if (!alive) return;
    const cam = scene.cameras.main;
    const view = cam.worldView;
    const toScreen = (wx, wy) => ({
      x: (wx - view.x) * cam.zoom, y: (wy - view.y) * cam.zoom,
    });
    // The caption is wider than the badge and centred on it, so the
    // side insets have to leave room for half of it - or the badge is
    // on screen and its name runs off the edge.
    const half = Math.ceil((caption.width * cam.zoom) / 2) + 6;
    const blocked = cfg.blocked ? cfg.blocked(cam) : [];
    const spot = pointerSpot(toScreen(cfg.x, cfg.y),
      { width: cam.width, height: cam.height },
      {
        ...POINTER_INSETS,
        left: Math.max(POINTER_INSETS.left, half),
        right: Math.max(POINTER_INSETS.right, half),
      },
      blocked,
      {
        left: half, right: half,
        up: Math.ceil(badge.displayHeight * cam.zoom) + 6,
        down: Math.ceil(caption.height * cam.zoom) + 8,
      });
    // A small bob, so it reads as "look here" and not as scenery.
    bob = (bob + delta / 700) % (Math.PI * 2);
    const wx = view.x + spot.x / cam.zoom;
    const wy = view.y + spot.y / cam.zoom;
    badge.setPosition(Math.round(wx), Math.round(wy + Math.sin(bob) * 2));
    caption.setPosition(Math.round(wx), Math.round(wy + 2));
    badge.setData('clamped', spot.clamped);
  };

  const destroy = () => {
    if (!alive) return;
    alive = false;
    badge.destroy();
    caption.destroy();
  };

  update(0);
  return { update, destroy, badge, caption };
}

/**
 * A world sign that is never seen in pieces. While the whole sign is on screen it shows where it is
 * painted; otherwise it hides and the badge above leads to it (phone garage: the two stations sit
 * off to the right on arrival and only a stray letter showed, review of 70e3c29b).
 *
 * @param {Phaser.Scene} scene
 * @param {Phaser.GameObjects.Text} sign
 * @param {object} cfg as createTargetPointer, without x, y and label
 * @returns {{update:function}|null}
 */
export function createOffscreenSign(scene, sign, cfg) {
  const pointer = createTargetPointer(scene, { ...cfg, x: sign.x, y: sign.y, label: sign.text });
  if (!pointer) return null;
  const update = (delta) => {
    const view = scene.cameras.main.worldView;
    const b = sign.getBounds();
    const whole = b.x >= view.x && b.right <= view.right && b.y >= view.y && b.bottom <= view.bottom;
    sign.setVisible(whole);
    pointer.badge.setVisible(!whole);
    pointer.caption.setVisible(!whole);
    if (!whole) pointer.update(delta);
  };
  update(0);
  return { update };
}
