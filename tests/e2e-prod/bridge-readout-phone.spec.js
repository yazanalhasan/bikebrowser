// The load-test readout on a phone: every character visible (card #201).
//
// At 390x844 the yellow banner sat at a fixed height, so line 1 was under
// the quest card and Zuzubucks chip and, after a collapse, line 2 was under
// the material buttons. This builds by touch and measures what is over it.
import { expect, test } from '../quietTest.js';

import {
  bootToScene, dismissDialogs, shot, tapAt, touchDrag,
} from './helpers/touchOnly.js';

const SCENE = 'DryWashScene';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

/** Page positions of the slots, the material buttons and the readout. */
async function look(page) {
  return page.evaluate((key) => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === key);
    const cam = scene.cameras.main;
    const canvas = window.__phaserGame.canvas;
    const c = canvas.getBoundingClientRect();
    const kx = c.width / canvas.width;
    const ky = c.height / canvas.height;
    const toPage = (obj) => {
      const pinned = obj.scrollFactorX === 0;
      const sx = pinned ? 0 : cam.scrollX;
      const sy = pinned ? 0 : cam.scrollY;
      const b = obj.getBounds();
      const X = (x) => c.x + ((x - sx - cam.width / 2) * cam.zoom + cam.width / 2) * kx;
      const Y = (y) => c.y + ((y - sy - cam.height / 2) * cam.zoom + cam.height / 2) * ky;
      return { left: X(b.x), right: X(b.right), top: Y(b.y), bottom: Y(b.bottom) };
    };
    const byName = (name) => scene.children.list
      .find((o) => o.name === name && o.visible);
    const slots = (scene._construction?.blueprint?.slots
      || scene._activeBlueprint?.slots || []).map((s) => {
      const hw = cam.width / 2;
      const hh = cam.height / 2;
      return {
        id: s.id,
        x: c.x + ((s.x - cam.scrollX - hw) * cam.zoom + hw) * kx,
        y: c.y + ((s.y - cam.scrollY - hh) * cam.zoom + hh) * ky,
      };
    });
    const pills = ['mesquite_wood', 'structural_steel', 'copper']
      .map((id) => byName(`bridge_material_${id}`)).filter(Boolean).map(toPage);
    const readout = byName('bridge_load_readout');

    // Every painted DOM box drawn over the canvas.
    const hud = [...document.body.querySelectorAll('*')].filter((el) => {
      if (el === canvas || el.contains(canvas)) return false;
      const st = getComputedStyle(el);
      const painted = st.backgroundColor !== 'rgba(0, 0, 0, 0)'
        || st.backgroundImage !== 'none'
        || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      return painted && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    }).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        what: (el.innerText || el.tagName).trim().slice(0, 30),
        left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      };
    }).filter((r) => r.right > r.left && r.bottom > r.top);

    return { slots, pills, hud, readout: readout ? toPage(readout) : null };
  }, SCENE);
}

const overlaps = (a, b) => a.left < b.right && b.left < a.right
  && a.top < b.bottom && b.top < a.bottom;

async function expectClear(page, label) {
  await page.waitForFunction((key) => window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === key).children.getByName('bridge_load_readout'),
  SCENE, { timeout: 20_000, polling: 100 });
  // Long enough for the dialog, a toast and the advanced quest card to land.
  for (const wait of [300, 1500, 1500]) {
    // eslint-disable-next-line no-await-in-loop
    await page.waitForTimeout(wait);
    // eslint-disable-next-line no-await-in-loop
    const { readout, hud, pills } = await look(page);
    expect(readout, `${label}: readout on screen`).not.toBeNull();
    expect(readout.left).toBeGreaterThanOrEqual(0);
    expect(readout.right).toBeLessThanOrEqual(390);
    expect(readout.bottom).toBeLessThanOrEqual(844);
    const over = [...hud, ...pills.map((p) => ({ what: 'material button', ...p }))]
      .filter((r) => overlaps(readout, r)).map((r) => r.what);
    expect(over, `${label}: drawn over the readout`).toEqual([]);
    // eslint-disable-next-line no-await-in-loop
    await shot(page, SCENE, '390x844', 201, `${label}-readout-${wait}`);
  }
}

for (const material of ['structural_steel', 'mesquite_wood']) {
  test(`the load-test readout is fully visible after the ${material} test`, async ({ page }) => {
    await bootToScene(page, SCENE);
    await dismissDialogs(page);
    await page.evaluate((key) => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === key);
      const state = scene.registry.get('gameState') || {};
      scene.registry.set('gameState', {
        ...state,
        activeQuest: { id: 'bridge_collapse', stepId: 'build_bridge', stepIndex: 0 },
        bridgeBuilt: false,
        bridgeBuiltSlots: [],
        inventory: [...(state.inventory || []), 'mesquite_wood_sample',
          'steel_sample', 'copper_ore_sample'],
      });
      if (!scene._construction) scene._mountConstruction();
    }, SCENE);
    await page.waitForTimeout(600);
    await dismissDialogs(page);

    if (material !== 'mesquite_wood') {
      const { pills } = await look(page);
      await tapAt(page, (pills[1].left + pills[1].right) / 2, (pills[1].top + pills[1].bottom) / 2);
      await page.waitForTimeout(600);
      await dismissDialogs(page);
    }

    const ids = (await look(page)).slots.map((s) => s.id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      // The camera moves to the next empty slot after each plank.
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(700);
      // eslint-disable-next-line no-await-in-loop
      const spot = (await look(page)).slots.find((s) => s.id === id);
      const up = { x: spot.x, y: spot.y - 24 };
      // eslint-disable-next-line no-await-in-loop
      await touchDrag(page, spot, up, { steps: 6 });
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(120);
      // eslint-disable-next-line no-await-in-loop
      await touchDrag(page, up, spot, { steps: 6 });
    }
    await expectClear(page, material);
  });
}
