/**
 * On a phone, nothing is drawn too small to read or too small to tap.
 *
 * Plan 0.5. The lab rigs are laid out in a design space and the camera
 * fits that space to the screen, so the size a child actually sees is
 * `fontSize * zoom` — and in portrait that zoom is just under 1. Every
 * 9, 10 and 11px label in the rig and its stations therefore landed
 * between 8.8 and 10.7 CSS px, under the plan's floor of 10 for labels
 * and 12 for anything that reads as a sentence. The slow-replay toggle
 * is 160x24 and the beaker is 30x36: fine under a mouse, a miss under
 * a finger.
 *
 * Rather than edit thirty call sites across five files (and miss the
 * next one), the scene raises its own floor: while a rig is in
 * portrait its text factory bumps any size that would land under the
 * floor, and a sweep after the world is built grows the hit area of
 * any control a finger would miss.
 *
 * It only ever makes things bigger. No art is resized, nothing moves,
 * and in landscape none of it runs.
 */
import Phaser from 'phaser';

// The text floors live in a Phaser-free module so they can be unit
// tested with a fake scene; re-exported here because every caller
// imports them from this file.
export {
  MIN_LABEL_PX, MIN_BODY_PX, MIN_TAP_PX, floorFor, enforceReadableText,
} from './readableText.js';
import { MIN_TAP_PX } from './readableText.js';

/**
 * Grow the hit area of every control a finger would miss.
 *
 * Run after the world is built. The drawn object keeps its size; only
 * the area that answers a tap grows, centred on the object, so the
 * layout is untouched.
 *
 * @param {Phaser.Scene} scene
 * @param {number} zoom
 * @returns {number} how many controls were grown
 */
export function expandSmallTapTargets(scene, zoom) {
  if (!zoom || zoom <= 0) return 0;
  const need = MIN_TAP_PX / zoom;
  let grown = 0;

  const visit = (list) => {
    for (const obj of list) {
      if (obj.type === 'Container') { visit(obj.list || []); continue; }
      if (!obj.input || !obj.setInteractive) continue;
      const dw = obj.displayWidth || 0;
      const dh = obj.displayHeight || 0;
      if (dw < 4 || dh < 4) continue;          // a decorative hit area
      if (dw >= need && dh >= need) continue;

      const w = Math.max(dw, need);
      const h = Math.max(dh, need);
      // The hit rectangle is in the object's own local space, so it is
      // offset by the origin it was drawn with.
      // The hit area is in the object's LOCAL space, where (0,0) is the
      // top-left of what it draws — so its centre is (dw/2, dh/2)
      // whatever the origin is. Using originX*dw instead put the
      // enlarged rect around the ORIGIN: on the World Map's back
      // button (origin 0, 0.5) that pushed the rect half a width to
      // the left and left the button's own right half dead. A control
      // that got BIGGER and stopped answering is worse than the small
      // one it replaced (review item 1, a regression I introduced).
      const ox = dw / 2;
      const oy = dh / 2;
      const rect = new Phaser.Geom.Rectangle(ox - w / 2, oy - h / 2, w, h);

      // Mutate the live hit area. Two tidier-looking routes do nothing
      // on an object that is already interactive, and both were tried
      // here first: `setInteractive(rect, …)` goes through
      // `InputPlugin.enable`, which only re-enables the object and
      // drops the new hit area, and `input.setHitArea(obj, rect, …)`
      // left `input.hitArea` untouched as well. Both reported success.
      const area = obj.input.hitArea;
      if (area?.setTo) {
        area.setTo(rect.x, rect.y, rect.width, rect.height);
      } else {
        continue;
      }
      grown += 1;
    }
  };
  visit(scene.children.list);
  return grown;
}
