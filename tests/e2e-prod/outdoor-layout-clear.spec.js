// @ts-check
/**
 * Nothing stands on a building, and no two names print over each other,
 * in every Act 1 outdoor scene, measured in the built game.
 *
 * Owner report, 2026-11-29: Mariam and the Scorching Pavement on a
 * roof, a tree across Zuzu's House, Mr. Chen's bike under a house.
 * tests/outdoor-layout-clear.test.mjs holds the same rule on the layout
 * data; this is the half that sees what is actually drawn, labels
 * included, at a laptop size and a phone size.
 *
 * A building is an object the scene tagged `layoutRole: 'building'`.
 * A body is an NPC, or any picture drawn from its feet (trees, bikes,
 * posts, plants, animals). Painted frames carry a transparent margin,
 * so boxes are judged 12 px inside their edge.
 */
import { expect, test } from '../quietTest.js';
import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const OUTDOOR_SCENES = [
  'StreetBlockScene', 'DesertEdgeScene', 'DogParkScene', 'LakeEdgeScene',
  'SportsFieldsScene', 'CommunityPoolScene', 'DryWashScene', 'CopperMineScene',
];
const VIEWPORTS = [{ width: 1280, height: 720 }, { width: 390, height: 844 }];

/** Runs in the page. Returns what is drawn and what collides. */
function measure(key) {
  const scene = window.__phaserGame.scene.getScene(key);
  const MARGIN = 12;
  const box = (o) => {
    const b = o.getBounds();
    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  };
  const inset = (r, m) => ({ ...r, left: r.left + m, top: r.top + m, right: r.right - m, bottom: r.bottom - m });
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const shown = (o) => o.visible && o.alpha > 0.5 && o.active !== false;

  const buildings = [];
  const bodies = [];
  const labels = [];
  const npcSprites = new Set(Object.values(scene._npcs || {}).map((n) => n.sprite).filter(Boolean));
  const playerSprite = scene.player?.sprite;

  const walk = (list, parentShown) => {
    for (const o of list) {
      const visible = parentShown && shown(o);
      if (o.type === 'Container') { walk(o.list || [], visible); continue; }
      if (!visible) continue;
      if (o.type === 'Text') {
        if (!o.text || !o.text.trim() || o.scrollFactorX === 0) continue;
        labels.push({ name: o.text.replace(/\s+/g, ' ').slice(0, 28), ...box(o) });
        continue;
      }
      if (o.type !== 'Image' && o.type !== 'Sprite') continue;
      if (o === playerSprite) continue;
      if (o.getData && o.getData('layoutRole') === 'building') {
        buildings.push({ name: `building ${o.frame?.name || o.texture?.key}`, ...box(o) });
        continue;
      }
      if (npcSprites.has(o)) {
        // A person's frame is mostly empty cell: judge the figure, 48 px
        // wide and 84 tall, standing on the bottom of the frame.
        const b = box(o);
        const cx = (b.left + b.right) / 2;
        bodies.push({ name: `npc ${o.frame?.name && o.frame.name !== '__BASE' ? o.frame.name : o.texture?.key}`, left: cx - 24, right: cx + 24, top: b.bottom - 84, bottom: b.bottom });
        continue;
      }
      // Drawn from its feet, and not a backdrop: a thing standing in the world.
      if (o.originY === 1 && o.displayHeight <= 260 && o.displayWidth <= 260 && o.scrollFactorX !== 0) {
        bodies.push({ name: `${o.frame?.name && o.frame.name !== '__BASE' ? o.frame.name : o.texture?.key}`, ...box(o) });
      }
    }
  };
  walk(scene.children.list, true);

  const round = (r) => `${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)}`;
  const onBuildings = [];
  for (const b of bodies) {
    for (const h of buildings) {
      if (hit(inset(b, MARGIN), inset(h, MARGIN))) onBuildings.push(`${b.name} (${round(b)}) is on ${h.name} (${round(h)})`);
    }
  }
  const labelClashes = [];
  labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => {
    if (hit(inset(a, 2), inset(b, 2))) labelClashes.push(`"${a.name}" (${round(a)}) prints over "${b.name}" (${round(b)})`);
  }));
  return { buildings: buildings.length, bodies: bodies.length, labels: labels.length, onBuildings, labelClashes };
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });
    for (const key of OUTDOOR_SCENES) {
      test(`${key}: nothing stands on a building and no two names collide`, async ({ page }) => {
        await bootToScene(page, key);
        await dismissDialogs(page);
        await page.waitForTimeout(600);
        const found = await page.evaluate(measure, key);

        // The check has to be looking at something, or it passes on an empty room.
        expect(found.bodies + found.labels, `${key}: the measure saw nothing at all`).toBeGreaterThan(0);
        if (key === 'StreetBlockScene') {
          expect(found.buildings, 'Home Street has five houses').toBe(5);
          expect(found.bodies, 'Home Street has trees, bikes and neighbours').toBeGreaterThanOrEqual(10);
        }
        expect(found.onBuildings, `${key}: something stands on a building`).toEqual([]);
        expect(found.labelClashes, `${key}: two names print over each other`).toEqual([]);
      });
    }
  });
}
