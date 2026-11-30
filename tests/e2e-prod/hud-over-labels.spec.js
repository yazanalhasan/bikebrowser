// No sign a child has to read sits under a HUD button.
//
// Review item 7: at 390x844 the Zuzu's Garage "Go Outside" sign, the
// Community Pool's "Leave Pool", and the Desert Foraging and Salt
// River "Return to Map" signs were all under the HUD. The HUD is DOM
// drawn on top of the canvas, so no Phaser depth helps — the only
// lever is where the label is.
//
// LocalSceneBase._keepLabelClearOfHud exists for exactly this and ran
// at create(), when React had not mounted the HUD yet; what it saw was
// the hand-written zone table, not the buttons. This measures the real
// thing, at the moment a child would be reading it.
import { expect, test } from '../quietTest.js';

import { SCENE_KEYS } from './helpers/sceneKeys.js';
import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

// A portrait phone and a landscape one. The signs are placed in world
// space and the HUD is not, so the two orientations fail differently.
const SIZES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

/** Labels in the sign and name-tag bands, against the HUD's buttons. */
const CLASHES = `(scene) => {
  const cam = scene.cameras.main;
  const canvas = window.__phaserGame.canvas;
  const r = canvas.getBoundingClientRect();
  const sx = r.width / canvas.width;
  const sy = r.height / canvas.height;
  const ox = cam.width / 2;
  const oy = cam.height / 2;

  const hud = [];
  document.querySelectorAll('button, [role="button"]').forEach((el) => {
    const b = el.getBoundingClientRect();
    if (b.width < 8 || b.height < 8) return;
    const cs = window.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return;
    hud.push({
      x: b.x, y: b.y, w: b.width, h: b.height,
      name: (el.getAttribute('aria-label') || el.textContent || 'button')
        .trim().slice(0, 24),
    });
  });
  if (!hud.length) return ['the HUD has no buttons — nothing was measured'];

  const out = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.visible === false || (o.alpha != null && o.alpha < 0.05)) continue;
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      if (o.type !== 'Text' && o.type !== 'BitmapText') continue;
      const txt = (o.text || '').trim();
      if (!txt || !/[A-Za-z0-9]/.test(txt)) continue;

      const b = o.getBounds();
      if (!b.width || !b.height) continue;
      const sfx = o.scrollFactorX == null ? 1 : o.scrollFactorX;
      const sfy = o.scrollFactorY == null ? 1 : o.scrollFactorY;
      const px = ((b.x - cam.scrollX * sfx - ox) * cam.zoom + ox) * sx + r.x;
      const py = ((b.y - cam.scrollY * sfy - oy) * cam.zoom + oy) * sy + r.y;
      const w = b.width * cam.zoom * sx;
      const h = b.height * cam.zoom * sy;

      for (const g of hud) {
        const ow = Math.max(0, Math.min(px + w, g.x + g.w) - Math.max(px, g.x));
        const oh = Math.max(0, Math.min(py + h, g.y + g.h) - Math.max(py, g.y));
        const frac = (ow * oh) / (w * h);
        // A couple of pixels of a long caption's corner is not what
        // broke these signs; a tenth of the words being gone is.
        if (frac <= 0.1) continue;
        out.push('"' + txt.slice(0, 28) + '" at (' + Math.round(px) + ','
          + Math.round(py) + ' ' + Math.round(w) + 'x' + Math.round(h) + ') is '
          + Math.round(frac * 100) + '% under the HUD button "' + g.name + '"');
      }
    }
  };
  walk(scene.children.list);
  return out;
}`;

for (const vp of SIZES) {
  for (const key of SCENE_KEYS) {
    test(`${key}: no label is under a HUD button at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, key);
      await dismissDialogs(page);
      // The dodge passes run on update, so give the scene a few frames
      // to settle before reading it — a child looking at the screen is
      // not reading frame one.
      await page.waitForTimeout(700);

      const clashes = await page.evaluate(([k, src]) => {
        // eslint-disable-next-line no-new-func
        const fn = new Function(`return (${src});`)();
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === k);
        return scene ? fn(scene) : ['scene not running'];
      }, [key, CLASHES]);

      expect(clashes, `${key} @ ${vp.name}\n  ${clashes.join('\n  ')}`).toEqual([]);
    });
  }
}
