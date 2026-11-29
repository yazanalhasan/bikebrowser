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
import {
  VIEWPORTS, bootToScene, dismissDialogs, tapAt,
} from './helpers/touchOnly.js';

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
      // An unpainted exit zone is skipped when the room gives it a
      // sign, because the sign is what a child aims at. Desert Edge
      // and Street Block have exits with NO sign - there the zone is
      // the only thing to press, so it has to be checked (review
      // item 6: ten scenes were skipping).
      const isExit = /^exit:/.test(o.name || '');
      const signed = isExit && (scene.children.list || []).some((t) => (
        t.type === 'Text' && t.visible !== false
        && Math.abs((t.x || 0) - (o.x || 0)) < 140
        && Math.abs((t.y || 0) - (o.y || 0)) < 140));
      if (!painted && !(isExit && !signed)) continue;
      const hit = o.input.hitArea;
      if (!hit || hit.width == null) continue;
      const dw = o.displayWidth || 0;
      const dh = o.displayHeight || 0;
      // Every control a finger aims at, not only the ones that were
      // enlarged: a control that was already big enough can still
      // have a dead end under the HUD.
      const grown = hit.width > dw + 1 || hit.height > dh + 1;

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
      scene.__probeNames = scene.__probeNames || {};
      scene.__probeNames[probeId] = (o.name
        || o.text || o.texture?.key || o.type).toString().slice(0, 36);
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
        grown,
        // Only a GROWN rectangle has to cover its own drawing. A
        // control with a deliberately small hot spot is a design
        // choice; a control that was enlarged and left its own half
        // outside the rectangle is the regression this was written
        // for.
        covers: grown ? covers : true,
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

/**
 * The tagged control right now: 'on' (there and answering), 'off' (there,
 * but it has disabled its own input), or 'gone' (not in this scene).
 */
async function pressState(page, key, id) {
  return page.evaluate(([k, want]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    if (!scene) return 'gone';
    let found = null;
    const walk = (list) => {
      for (const o of list) {
        if (o.type === 'Container' && o.list) walk(o.list);
        else if (o.__probeId === want) found = o;
      }
    };
    walk(scene.children.list);
    if (!found || !found.input) return 'gone';
    return found.input.enabled ? 'on' : 'off';
  }, [key, id]);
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
        // Who answered, by name. Phaser's input is topOnly, so this is
        // the object on top at that point - which is what the review
        // asked to see: "something answered" could not tell a button
        // from the panel behind it.
        scene.__hitNames = (over || []).map((o) => (o.__probeId
          && scene.__probeNames?.[o.__probeId])
          || o.name || o.text || o.texture?.key || o.type || '?')
          .map((n) => String(n).slice(0, 28));
      });
      // Phaser hears every press on the canvas, whether or not it
      // lands on an interactive object; this records that it arrived.
      scene.input.on('pointerdown', () => { scene.__sawPointer = true; });
    }
    return true;
  }, key);
  if (!armed) return { status: 'gone', names: [] };

  await tapAt(page, point.x, point.y);
  await page.waitForTimeout(150);
  return page.evaluate(([k, want]) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    // The press took us somewhere else, which means it was heard.
    if (!scene) return { status: 'left', names: [] };
    // "Something answered", not "this exact object answered". Phaser's
    // input is topOnly by default, so a press on a control with
    // anything stacked over it reports only the top one — the slate's
    // board hides its frame. What this press is for is the other
    // failure: a point where the DOM HUD swallows the touch and the
    // game hears nothing at all. The geometry assertion above is what
    // holds each control's own hit area to its own shape.
    const ids = scene.__hitProbe || [];
    const names = scene.__hitNames || [];
    if (!ids.length) return { status: 'miss', names: [] };
    return { status: ids.includes(want) ? 'hit' : 'other', names };
  }, [key, id]);
}

/**
 * Scenes a child can only walk through.
 *
 * Both extend Phaser.Scene directly instead of LocalSceneBase, so
 * they have no tappable exit and no interactable: on a phone the
 * only way through them is the d-pad. Named, counted and reported
 * rather than skipped.
 */
const WALK_ONLY = ['OverworldScene', 'DesertEdgeScene'];

// Every viewport, not only the phones: the World Map regression that
// started this spec was reported at a desktop size (review item 6).
for (const vp of VIEWPORTS) {
  for (const key of SCENE_KEYS) {
    test(`${key}: controls answer at both ends at ${vp.name}`,
      async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await bootToScene(page, key);
        await dismissDialogs(page);

        const controls = await enlargedControls(page, key);
        expect(controls, `${key} is running`).not.toBeNull();
        // No skipping. Ten scenes used to skip here because nothing in
        // them had been ENLARGED, which is not the same as nothing in
        // them being pressable - the label-less exits in Desert Edge
        // and Street Block are exactly that case.
        //
        // WALK_ONLY is the honest exception, not a skip: these two
        // scenes extend Phaser.Scene directly rather than
        // LocalSceneBase, so they have no exits and no interactables
        // at all and a child moves through them with the d-pad. That
        // is a GAP on a phone — the owner's MUST 1 was exactly this
        // complaint about the lab rigs — and it is named here so it
        // cannot be forgotten, with the count pinned at two.
        if (WALK_ONLY.includes(key)) {
          expect(controls.length,
            `${key} has gained a control — take it off WALK_ONLY`).toBe(0);
          return;
        }
        expect(controls.length,
          `${key} has something a child can press`).toBeGreaterThan(0);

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
        const answeredByOther = [];
        const reentered = [];
        let live = controls;
        // Walk back into the room and tag its controls again. The tags
        // live on the scene's objects, so a fresh scene has none.
        const reenter = async () => {
          await bootToScene(page, key);
          await dismissDialogs(page, { settle: 300 });
          live = (await enlargedControls(page, key)) || [];
        };
        for (let i = 0; i < controls.length; i += 1) {
          // Only points that are on the screen can be pressed at all.
          for (const end of ['left', 'right']) {
            let c = live[i];
            const first = controls[i];
            const same = (a) => a && a.label === first.label
              && a.drawnLocal.w === first.drawnLocal.w && a.drawnLocal.h === first.drawnLocal.h;
            // A control can switch ITSELF off when it is pressed: the
            // labs' run button is disabled for as long as the test it
            // started is running. Pressing its left end and then its
            // right end 150 ms later therefore heard nothing on the
            // right, and this spec called that a dead end - 18 carried
            // failures (Materials Lab and Thermal Rig, nine sizes each)
            // that were the spec's own. Each end is pressed on a control
            // that is switched ON; if this one is not, the room is
            // entered again first. A real dead end is still dead on a
            // fresh control.
            //
            // Only a control that is still THERE and switched off sends
            // us back in. And if the room does not hand back the same
            // control (the World Map builds its markers in a different
            // order each visit), the press goes where the control was
            // first seen, which is what this spec always did: walking
            // back in can add a pass, never a failure of its own.
            // eslint-disable-next-line no-await-in-loop
            if (same(c) && (await pressState(page, key, c.id)) === 'off') {
              // eslint-disable-next-line no-await-in-loop
              await reenter();
              const again = same(live[i]) ? live[i] : null;
              // eslint-disable-next-line no-await-in-loop
              if (again && (await pressState(page, key, again.id)) === 'on') {
                c = again;
                reentered.push(`"${first.label}" ${end} end`);
              } else {
                c = first;
              }
            } else if (!same(c)) {
              c = first;
            }
            const pt = c[end];
            if (pt.x < 0 || pt.y < 0 || pt.x > vp.width || pt.y > vp.height) continue;
            // eslint-disable-next-line no-await-in-loop
            const reached = await pressReaches(page, key, pt, c.id);
            if (reached.status === 'miss') {
              dead.push(`"${c.label}" ${end} end: nothing in the game heard it`);
            } else if (reached.status === 'other') {
              // Heard, but by something else. Not a failure on its own
              // - Phaser is topOnly and panels legitimately sit over
              // controls - so it is recorded with the name of whatever
              // answered, which is what the review asked for.
              answeredByOther.push(`"${c.label}" ${end} end -> `
                + `${reached.names.join(', ') || 'unnamed'}`);
            }
            // A press may have opened a dialog, or taken us out of the
            // scene entirely — several of these controls are exits.
            // eslint-disable-next-line no-await-in-loop
            await dismissDialogs(page, { settle: 300 });
            if (reached.status === 'left' || reached.status === 'gone') {
              // eslint-disable-next-line no-await-in-loop
              await reenter();
            }
          }
        }

        expect(dead, `${key}: controls with a dead end\n  `
          + `${dead.join('\n  ')}\n  (heard by something else: `
          + `${answeredByOther.join('; ') || 'none'})\n  (pressed after walking back in, `
          + `because the control had switched itself off: ${reentered.join('; ') || 'none'})`)
          .toEqual([]);
      });
  }
}
