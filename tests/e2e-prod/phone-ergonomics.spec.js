// Everything a finger must hit, and everything an eye must read.
//
// Review item 2 and MUSTs 5 and 22. The measurements that opened it:
// the lab's Takeaway control 87x22 to 115x29, Auto-fill 74-99x31, the
// DesertEdge landscape exit 169x37, the StreetBlock one 37x68, and
// body text on phones at 10.1-10.7 CSS px.
//
// The floors are the owner's: 44 CSS px for anything you press, 12
// CSS px for body text, 10 for a short label. They are measured in
// CSS pixels on the page — not in world units, which is how a
// "44px" hit area becomes 37 real pixels after a camera zoom of
// 0.85.
import { expect, test } from 'playwright/test';

import { SCENE_KEYS } from './helpers/sceneKeys.js';
import {
  MIN_BODY_CSS_PX, MIN_LABEL_CSS_PX, MIN_TAP_CSS_PX, bootToScene,
  dismissDialogs,
} from './helpers/touchOnly.js';

const PHONES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

/** Every pressable thing and every text, in CSS pixels. */
const MEASURE = `(scene) => {
  const cam = scene.cameras.main;
  const canvas = window.__phaserGame.canvas;
  const r = canvas.getBoundingClientRect();
  const kx = (r.width / canvas.width) * cam.zoom;
  const ky = (r.height / canvas.height) * cam.zoom;

  const taps = [];
  const texts = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.visible === false) continue;
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }

      if (o.input?.enabled) {
        // The hit area is what a finger has to find, not the drawing.
        const hit = o.input.hitArea;
        const w = (hit?.width ?? o.displayWidth ?? 0) * kx;
        const h = (hit?.height ?? o.displayHeight ?? 0) * ky;
        if (w > 1 && h > 1) {
          taps.push({
            w: Math.round(w * 10) / 10,
            h: Math.round(h * 10) / 10,
            label: (o.text || o.texture?.key || o.type).toString().slice(0, 36),
          });
        }
      }

      if (o.type === 'Text' && (o.text || '').trim()) {
        const px = parseFloat(o.style?.fontSize || '0') * kx;
        texts.push({
          px: Math.round(px * 10) / 10,
          words: o.text.trim().split(/\\s+/).filter(Boolean).length,
          text: o.text.trim().slice(0, 36),
        });
      }
    }
  };
  walk(scene.children.list);
  return { taps, texts };
}`;

async function measure(page, key) {
  return page.evaluate(([k, src]) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === k);
    return scene ? fn(scene) : null;
  }, [key, MEASURE]);
}

for (const vp of PHONES) {
  for (const key of SCENE_KEYS) {
    test(`${key} is usable by a finger at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, key);
      await dismissDialogs(page);

      const found = await measure(page, key);
      expect(found, `${key} is running`).not.toBeNull();

      const small = found.taps
        .filter((t) => t.w < MIN_TAP_CSS_PX || t.h < MIN_TAP_CSS_PX)
        .map((t) => `"${t.label}" ${t.w}x${t.h}`);
      expect(small, `${key}: controls under ${MIN_TAP_CSS_PX} CSS px`).toEqual([]);

      const tiny = found.texts
        .filter((t) => {
          const floor = t.words >= 3 ? MIN_BODY_CSS_PX : MIN_LABEL_CSS_PX;
          return t.px > 0 && t.px < floor - 0.05;
        })
        .map((t) => `"${t.text}" ${t.px}px`);
      expect(tiny, `${key}: text under its floor`).toEqual([]);
    });
  }
}
