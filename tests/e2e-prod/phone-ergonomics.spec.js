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
  MIN_BODY_CSS_PX, MIN_LABEL_CSS_PX, MIN_TAP_CSS_PX, VIEWPORTS, bootToScene,
  dismissDialogs, tapWidget,
} from './helpers/touchOnly.js';

// Every size the review uses, both ways up. It ran at two before,
// which is how 360x740 and 375x667 kept their findings (item 8).
const PHONES = VIEWPORTS.filter((v) => v.phone);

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

// The controls inside a modal. phone-ergonomics walked the opening
// state of each scene, and the lab's Takeaway and Auto-fill are only
// drawn once a modal is up — so their 87x22 and 74x31 went unseen
// (review items 3 and 8).
for (const vp of PHONES) {
  test(`the Materials Lab's modal controls are finger-sized at ${vp.name}`,
    async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, 'MaterialLabScene');
      await dismissDialogs(page);

      // The takeaway, and the button it leaves behind.
      await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'MaterialLabScene');
        scene._showComparisonPanel();
      });
      await page.waitForTimeout(400);
      let found = await measure(page, 'MaterialLabScene');
      let small = found.taps
        .filter((t) => t.w < MIN_TAP_CSS_PX || t.h < MIN_TAP_CSS_PX)
        .map((t) => `"${t.label}" ${t.w}x${t.h}`);
      expect(small, 'takeaway modal: controls under 44 CSS px').toEqual([]);

      await tapWidget(page, 'MaterialLabScene',
        (o) => o.type === 'Text' && /^Got it$/i.test(o.text || ''));
      await page.waitForTimeout(400);
      found = await measure(page, 'MaterialLabScene');
      small = found.taps
        .filter((t) => t.w < MIN_TAP_CSS_PX || t.h < MIN_TAP_CSS_PX)
        .map((t) => `"${t.label}" ${t.w}x${t.h}`);
      expect(small, 'after the takeaway: controls under 44 CSS px').toEqual([]);

      // The slate, where Auto-fill lives. It only draws that button
      // once something has been weighed.
      await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'MaterialLabScene');
        const state = scene.registry.get('gameState') || {};
        scene.registry.set('gameState', {
          ...state,
          materialLog: [{ id: 'mesquite_wood', name: 'Mesquite Wood', massGrams: 7 }],
        });
        scene._slate?.openPanel?.();
      });
      await page.waitForTimeout(400);
      found = await measure(page, 'MaterialLabScene');
      small = found.taps
        .filter((t) => t.w < MIN_TAP_CSS_PX || t.h < MIN_TAP_CSS_PX)
        .map((t) => `"${t.label}" ${t.w}x${t.h}`);
      const tiny = found.texts
        .filter((t) => {
          const floor = t.words >= 3 ? MIN_BODY_CSS_PX : MIN_LABEL_CSS_PX;
          return t.px > 0 && t.px < floor - 0.05;
        })
        .map((t) => `"${t.text}" ${t.px}px`);
      expect(small, 'density slate: controls under 44 CSS px').toEqual([]);
      expect(tiny, 'density slate: text under its floor').toEqual([]);
    });
}
