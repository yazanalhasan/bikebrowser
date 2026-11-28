// A control answers at both ends, not just in the middle.
//
// Review item 1, a regression I introduced. expandSmallTapTargets
// grows a small control's hit area, and it built the enlarged
// rectangle around the object's ORIGIN rather than its centre. The
// hit area is in local space, where (0,0) is the top-left of what the
// object draws, so for the World Map's back button (origin 0, 0.5)
// the rect landed half a width to the left: the button got bigger and
// its own right half stopped answering.
//
// Measuring the hit area's SIZE could not see that — it was 44px, it
// was just in the wrong place. So this presses each control at both
// ends and insists the game hears it.
import { expect, test } from 'playwright/test';

import { SCENE_KEYS } from './helpers/sceneKeys.js';
import { bootToScene, dismissDialogs, tapAt } from './helpers/touchOnly.js';

const PHONES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

/**
 * Every enlarged control, with the page points at its two ends.
 *
 * "Enlarged" means the hit area is bigger than what the object draws
 * — those are the ones expandSmallTapTargets touched, and the ones
 * where a placement mistake hides.
 */
const PROBE = `(scene) => {
  const cam = scene.cameras.main;
  const canvas = window.__phaserGame.canvas;
  const r = canvas.getBoundingClientRect();
  const kx = (r.width / canvas.width) * cam.zoom;
  const ky = (r.height / canvas.height) * cam.zoom;
  const toPage = (wx, wy, sfx, sfy) => ({
    x: r.x + (((wx - cam.scrollX * sfx - cam.width / 2) * cam.zoom)
      + cam.x + cam.width / 2) * (r.width / canvas.width),
    y: r.y + (((wy - cam.scrollY * sfy - cam.height / 2) * cam.zoom)
      + cam.y + cam.height / 2) * (r.height / canvas.height),
  });

  const out = [];
  let probeId = 0;
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      if (o.visible === false || !o.input?.enabled) continue;
      // Invisible triggers are not controls a child aims at. The
      // walk-in exit zone is a transparent rectangle under the d-pad
      // in most rooms; what a child presses is the SIGN, and that is
      // what has to answer. (isFilled/isStroked, not the alphas: a
      // Phaser Shape keeps strokeAlpha at 1 with no stroke at all.)
      const painted = o.type !== 'Rectangle'
        || (o.isFilled && (o.fillAlpha ?? 1) > 0.05)
        || (o.isStroked && (o.strokeAlpha ?? 1) > 0.05);
      if (!painted) continue;
      const hit = o.input.hitArea;
      if (!hit || hit.width == null) continue;
      const dw = o.displayWidth || 0;
      const dh = o.displayHeight || 0;
      if (hit.width <= dw + 1 && hit.height <= dh + 1) continue;  // not grown

      // The object's top-left in world space, from its own bounds.
      const b = o.getBounds();
      const sfx = o.scrollFactorX ?? 1;
      const sfy = o.scrollFactorY ?? 1;
      // Two points 35% in from each end of what the object DRAWS.
      const leftW = b.x + b.width * 0.15;
      const rightW = b.x + b.width * 0.85;
      const midH = b.y + b.height / 2;
      // Tag it, so a press can be checked against THIS control rather
      // than against "something was under the finger". The first
      // version of this spec accepted any object and so passed the
      // very regression it was written for: on the World Map a
      // background panel sits under the back button.
      probeId += 1;
      o.__probeId = probeId;
      // Does the enlarged rectangle still cover what the object
      // DRAWS? In local space the drawn area is 0..dw by 0..dh, so a
      // rect that starts at -82 has given up the right half of a
      // 164-wide button. This is the exact shape of the regression,
      // asserted directly rather than inferred from a press.
      const covers = hit.x <= 0.5 && hit.y <= 0.5
        && hit.x + hit.width >= dw - 0.5
        && hit.y + hit.height >= dh - 0.5;
      out.push({
        id: probeId,
        covers,
        hit: {
          x: Math.round(hit.x), y: Math.round(hit.y),
          w: Math.round(hit.width), h: Math.round(hit.height),
        },
        drawnLocal: { w: Math.round(dw), h: Math.round(dh) },
        label: (o.text || o.texture?.key || o.type).toString().slice(0, 36),
        left: toPage(leftW, midH, sfx, sfy),
        right: toPage(rightW, midH, sfx, sfy),
        drawn: { w: Math.round(dw * kx), h: Math.round(dh * ky) },
      });
    }
  };
  walk(scene.children.list);
  return out;
}`;

async function enlargedControls(page, key) {
  return page.evaluate(([k, src]) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    return scene ? fn(scene) : null;
  }, [key, PROBE]);
}

/** Does a press at this point reach the object Phaser thinks is there? */
async function pressReaches(page, key, point, id) {
  const armed = await page.evaluate((k) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    if (!scene) return false;
    scene.__hitProbe = [];
    if (!scene.__hitProbeWired) {
      scene.__hitProbeWired = true;
      scene.input.on('pointerdown', (_p, over) => {
        scene.__hitProbe = (over || []).map((o) => o.__probeId ?? 0);
      });
      // Phaser hears every press on the canvas, whether or not it
      // lands on an interactive object; this records that it arrived.
      scene.input.on('pointerdown', () => { scene.__sawPointer = true; });
    }
    return true;
  }, key);
  if (!armed) return 'gone';

  await tapAt(page, point.x, point.y);
  await page.waitForTimeout(150);
  return page.evaluate(([k, want]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    // The press took us somewhere else, which means it was heard.
    if (!scene) return 'left';
    // "Something answered", not "this exact object answered". Phaser's
    // input is topOnly by default, so a press on a control with
    // anything stacked over it reports only the top one — the slate's
    // board hides its frame. What this press is for is the other
    // failure: a point where the DOM HUD swallows the touch and the
    // game hears nothing at all. The geometry assertion above is what
    // holds each control's own hit area to its own shape.
    return (scene.__hitProbe || []).length > 0 ? 'hit' : 'miss';
  }, [key, id]);
}

for (const vp of PHONES) {
  for (const key of SCENE_KEYS) {
    test(`${key}: enlarged controls answer at both ends at ${vp.name}`,
      async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await bootToScene(page, key);
        await dismissDialogs(page);

        const controls = await enlargedControls(page, key);
        expect(controls, `${key} is running`).not.toBeNull();
        test.skip(controls.length === 0, 'no enlarged controls in this scene');

        // First, the geometry: an enlarged hit area must still cover
        // the whole of what its object draws.
        const uncovered = controls.filter((c) => !c.covers).map(
          (c) => `"${c.label}" draws ${c.drawnLocal.w}x${c.drawnLocal.h} but `
            + `its hit area is at (${c.hit.x},${c.hit.y}) ${c.hit.w}x${c.hit.h}`,
        );
        expect(uncovered, `${key}: enlarged hit areas that miss their own control`)
          .toEqual([]);

        // Then the real thing: press both ends and see if the game hears.
        const dead = [];
        for (const c of controls) {
          // Only points that are on the screen can be pressed at all.
          for (const [end, pt] of [['left', c.left], ['right', c.right]]) {
            if (pt.x < 0 || pt.y < 0 || pt.x > vp.width || pt.y > vp.height) continue;
            // eslint-disable-next-line no-await-in-loop
            const reached = await pressReaches(page, key, pt, c.id);
            if (reached === 'miss') dead.push(`"${c.label}" ${end} end`);
            // A press may have opened a dialog, or taken us out of the
            // scene entirely — several of these controls are exits.
            // eslint-disable-next-line no-await-in-loop
            await dismissDialogs(page, { settle: 300 });
            if (reached === 'left' || reached === 'gone') {
              // eslint-disable-next-line no-await-in-loop
              await bootToScene(page, key);
              // eslint-disable-next-line no-await-in-loop
              await dismissDialogs(page, { settle: 300 });
            }
          }
        }

        expect(dead, `${key}: enlarged controls with a dead end`).toEqual([]);
      });
  }
}
