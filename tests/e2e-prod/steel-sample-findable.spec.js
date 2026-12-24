// A child can find the steel bracket from what is on the screen.
//
// Owner report: "it is not clear where the child gets the STEEL
// sample for the bridge experiments."
//
// Review of 838f1fe and 51c6d36, item 2, found three things wrong with
// the first fix and three with this spec.
//
// The fix:
//   * the marker was a circle, a triangle and a text - shapes standing
//     in for art;
//   * it was OFF SCREEN on arrival (390x844: x = -51..-38; 1280x720:
//     y = -75..-115), because the camera follows the child and the
//     workbench is in the far corner;
//   * the hint sent the child to a world-map node that does not exist.
//
// The spec:
//   * it called `_clearSteelMarker()` itself and then checked it had
//     worked, so deleting the real call at pickup changed nothing;
//   * it never asked where on the screen the marker was;
//   * it never read the hint.
//
// So: arrive, and the badge and its caption must be on the glass and
// clear of the HUD. Read the hint off the quest card. Then pick the
// bracket up with a touch and nothing else, and the marker must go by
// the game's own doing.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '../quietTest.js';

import {
  bootToScene, dismissDialogs, shot, touchInteractAt, waitForScene,
} from './helpers/touchOnly.js';

const SIZES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '844x390-landscape', width: 844, height: 390 },
];

/**
 * The index of `collect_steel` in bridge_collapse, read from the quest
 * file by the step's id. The old spec hard-coded 6; the step has moved
 * once already (plan 0.1), and a spec staged on the wrong step tests
 * nothing while looking as if it does.
 */
function steelStepIndex() {
  const src = readFileSync(path.resolve('src/renderer/game/data/quests.js'), 'utf8')
    .split(String.fromCharCode(13)).join('');
  const from = src.indexOf("id: 'bridge_collapse'");
  if (from === -1) throw new Error('bridge_collapse not found in quests.js');
  const ids = [...src.slice(from).matchAll(/^ {8}id: '(\w+)'/gm)].map((m) => m[1]);
  const at = ids.indexOf('collect_steel');
  if (at === -1) throw new Error('collect_steel not found in bridge_collapse');
  return at;
}

const STEP = steelStepIndex();

const READ = `() => {
  const sc = window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === 'ZuzuGarageScene');
  if (!sc) return null;
  const cam = sc.cameras.main;
  const canvas = window.__phaserGame.canvas;
  const r = canvas.getBoundingClientRect();
  const kx = r.width / canvas.width;
  const ky = r.height / canvas.height;
  const rect = (o) => {
    const b = o.getBounds();
    return {
      x: r.x + (b.x - cam.worldView.x) * cam.zoom * kx,
      y: r.y + (b.y - cam.worldView.y) * cam.zoom * ky,
      w: b.width * cam.zoom * kx,
      h: b.height * cam.zoom * ky,
    };
  };
  const m = sc._steelMarker;
  const hud = [];
  document.querySelectorAll('button, [role="button"]').forEach((el) => {
    const b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (b.width < 8 || b.height < 8) return;
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return;
    hud.push({ x: b.x, y: b.y, w: b.width, h: b.height,
      name: (el.getAttribute('aria-label') || el.textContent || 'button').trim().slice(0, 20) });
  });
  const state = sc.registry.get('gameState') || {};
  // Shapes that could be standing in for a marker: anything drawn with
  // a primitive in the sign band, where markers live.
  const standIns = sc.children.list
    .filter((o) => ['Arc', 'Triangle', 'Ellipse', 'Star', 'Polygon'].includes(o.type))
    .filter((o) => (o.depth || 0) >= 50)
    .map((o) => o.type);
  const where = document.querySelector('[data-quest-where]');
  return {
    marker: m ? {
      badgeType: m.badge.type,
      badgeTexture: m.badge.texture.key,
      badge: rect(m.badge),
      caption: rect(m.caption),
      captionText: m.caption.text,
    } : null,
    standIns,
    hud,
    hasSteel: (state.inventory || []).includes('steel_sample'),
    whereText: where ? where.textContent : null,
    bench: sc.layout.interact_workbench,
  };
}`;

const read = (page) => page.evaluate((src) => new Function(`return (${src});`)()(), READ);

async function go(page, key) {
  expect(await page.evaluate((k) => window.__bbGoto(k, 'default'), key)).toBe(true);
  await waitForScene(page, key);
  await dismissDialogs(page);
}

for (const vp of SIZES) {
  test(`the steel bracket can be found and picked up by touch at ${vp.name}`,
    async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await bootToScene(page, 'ZuzuGarageScene');
      await dismissDialogs(page);

      // Stand the child on the step that asks for the steel - with the
      // wood and the copper already in the bag, as they would be - and
      // walk in again the way the game does.
      await page.evaluate((stepIndex) => {
        const game = window.__phaserGame;
        const state = game.registry.get('gameState') || {};
        game.registry.set('gameState', {
          ...state,
          completedQuests: (state.completedQuests || []).filter((q) => q !== 'bridge_collapse'),
          activeQuest: { id: 'bridge_collapse', stepIndex },
          inventory: [...new Set([
            ...(state.inventory || []).filter((i) => i !== 'steel_sample'),
            'mesquite_wood_sample', 'copper_ore_sample',
          ])],
        });
      }, STEP);
      await go(page, 'StreetBlockScene');
      await go(page, 'ZuzuGarageScene');
      await page.waitForTimeout(500);

      // ── On arrival ────────────────────────────────────────────
      const on = await read(page);
      expect(on, 'the garage is running').not.toBeNull();
      expect(on.hasSteel, 'he does not have the bracket yet').toBe(false);
      expect(on.marker, 'the bracket is marked while the quest asks').not.toBeNull();

      // Production art, not shapes.
      expect(on.marker.badgeType, 'the marker is an image').toBe('Image');
      expect(on.marker.badgeTexture).toBe('act1.ui.badge_exclaim');
      expect(on.standIns, 'no circle or triangle stands in for a marker').toEqual([]);
      expect(on.marker.captionText).toBe('Steel bracket');

      // On the glass, whole, and with NOTHING on top of it. The first
      // version of this check listed the HUD's buttons and looked for
      // an overlap; the badge was sitting under the quest card, which
      // is not a button, and it passed. So ask the browser what is
      // actually at those points: it must be the game's canvas.
      for (const [what, b] of [['badge', on.marker.badge], ['caption', on.marker.caption]]) {
        expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= vp.width && b.y + b.h <= vp.height,
          `the ${what} is off the screen on arrival: ${JSON.stringify(b)}`).toBe(true);
        const onTop = await page.evaluate((r) => {
          const pts = [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5], [0.5, 0.2], [0.5, 0.8]];
          return pts.map(([fx, fy]) => {
            const el = document.elementFromPoint(r.x + r.w * fx, r.y + r.h * fy);
            if (!el) return 'nothing';
            if (el.tagName === 'CANVAS') return 'canvas';
            return (el.getAttribute('data-hud-card') || el.getAttribute('aria-label')
              || el.textContent || el.tagName).trim().slice(0, 30);
          });
        }, b);
        expect(onTop.filter((n) => n !== 'canvas'),
          `the ${what} is covered on arrival`).toEqual([]);
      }

      // The directions: one tap on the quest card, and they are true.
      expect(on.whereText, 'the card is folded until asked').toBeNull();
      const ask = page.getByRole('button', { name: 'Where do I find it?' });
      const askBox = await ask.boundingBox();
      expect(askBox.height, 'the question is a real tap target').toBeGreaterThanOrEqual(44);
      await page.touchscreen.tap(askBox.x + askBox.width / 2, askBox.y + askBox.height / 2);
      await page.waitForTimeout(250);
      const where = await page.locator('[data-quest-where]').textContent();
      expect(where).toMatch(/west end of Home Street/);
      expect(where).toMatch(/workbench/);
      expect(where, 'the world map has no garage on it').not.toMatch(/world map/i);
      await shot(page, 'ZuzuGarageScene', vp.name, 41, 'steel-directions-open');
      await page.touchscreen.tap(askBox.x + askBox.width / 2, askBox.y + askBox.height / 2);
      await page.waitForTimeout(250);

      await shot(page, 'ZuzuGarageScene', vp.name, 40, 'steel-marker-on-arrival');

      // ── Pick it up, by touch ──────────────────────────────────
      // The workbench itself, and nothing else. This used to fall back
      // to the round action button when the tap did not take, with a
      // comment explaining that on a portrait phone the bench is under
      // the HUD's chips - which was the bug, written down as a reason.
      // The faded-out Goals and Zuzubucks chips were still taking the
      // tap (review of 537f25b, MUST 2).
      const tapAt = await page.evaluate(({ x, y }) => {
        const sc = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'ZuzuGarageScene');
        const cam = sc.cameras.main;
        const r = window.__phaserGame.canvas.getBoundingClientRect();
        const px = r.x + (x - cam.worldView.x) * cam.zoom * (r.width / cam.width);
        const py = r.y + (y - cam.worldView.y) * cam.zoom * (r.height / cam.height);
        const el = document.elementFromPoint(px, py);
        return {
          px, py,
          on: !el ? 'nothing' : el.tagName === 'CANVAS' ? 'canvas'
            : (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40),
        };
      }, { x: on.bench.x, y: on.bench.y });
      await touchInteractAt(page, 'ZuzuGarageScene', on.bench.x, on.bench.y,
        { x: on.bench.x + 30, y: on.bench.y + 50 });
      await page.waitForTimeout(500);
      const atBench = await page.evaluate(({ x, y }) => {
        const sc = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === 'ZuzuGarageScene');
        const cam = sc.cameras.main;
        const r = window.__phaserGame.canvas.getBoundingClientRect();
        const px = r.x + (x - cam.worldView.x) * cam.zoom * (r.width / cam.width);
        const py = r.y + (y - cam.worldView.y) * cam.zoom * (r.height / cam.height);
        // What a finger on the workbench touches, now that he is there.
        // pointer-events:none elements are skipped by the browser here,
        // exactly as they are for a real tap.
        const el = document.elementFromPoint(px, py);
        return !el ? 'nothing' : el.tagName === 'CANVAS' ? 'canvas'
          : (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40);
      }, { x: on.bench.x, y: on.bench.y });
      test.info().annotations.push({ type: 'bench', description: `${tapAt.on} -> ${atBench}` });
      if (!(await read(page)).hasSteel) {
        expect(atBench, 'a tap on the workbench lands on the game, not on the HUD').toBe('canvas');
        // He is standing at it now; tap the workbench again, where it is.
        const again = await page.evaluate(({ x, y }) => {
          const sc = window.__phaserGame.scene.getScenes(true)
            .find((s) => s.scene.key === 'ZuzuGarageScene');
          const cam = sc.cameras.main;
          const r = window.__phaserGame.canvas.getBoundingClientRect();
          return {
            x: r.x + (x - cam.worldView.x) * cam.zoom * (r.width / cam.width),
            y: r.y + (y - cam.worldView.y) * cam.zoom * (r.height / cam.height),
          };
        }, { x: on.bench.x, y: on.bench.y });
        await page.touchscreen.tap(again.x, again.y);
        await page.waitForTimeout(700);
      }

      const after = await read(page);
      expect(after.hasSteel, 'tapping the workbench gives him the bracket').toBe(true);
      // Nothing in this spec told the marker to go.
      expect(after.marker, 'the marker goes once he has the bracket').toBeNull();
    });
}
