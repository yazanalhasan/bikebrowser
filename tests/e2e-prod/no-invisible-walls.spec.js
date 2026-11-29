// Nothing stops a child where there is nothing to see.
//
// Owner bug t96u: walking right after collecting the Surface Copper,
// Zuzu stopped dead at x=315 in the Copper Mine. The scene drew four
// rubble piles as `add.text(x, y, r.s)` and the layout entries have
// no `s` — so nothing was drawn — while `addWall(x, y, 35, 25)` left
// an invisible 35x25 static body at each of them.
//
// An invisible collider is only legitimate where the child is meant
// to be stopped by something he can see for other reasons (a wall he
// can see painted, a room boundary) or where touching it is the
// point (an exit trigger). Everywhere else it is a bug, and this
// looks for it in every scene rather than in the one that was
// reported.
import { expect, test } from 'playwright/test';

import { SCENE_KEYS } from './helpers/sceneKeys.js';
import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const FIND = `(scene) => {
  const bodies = [];
  const drawn = [];

  // What actually STOPS something: every object on either side of a
  // collider that is not overlap-only. A Zone is never drawn, so it is
  // always invisible - but most Zones are triggers (an exit, a hazard,
  // a sensor) that a child walks straight through. A Zone is only a
  // wall if it is in one of these.
  const blocking = new Set();
  const spread = (side) => {
    if (!side) return;
    if (Array.isArray(side)) { side.forEach(spread); return; }
    if (typeof side.getChildren === 'function') { side.getChildren().forEach(spread); return; }
    blocking.add(side);
  };
  const colliders = scene.physics && scene.physics.world
    ? scene.physics.world.colliders.getActive() : [];
  for (const c of colliders) {
    if (c.overlapOnly) continue;
    spread(c.object1);
    spread(c.object2);
  }

  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      const hasBody = Boolean(o.body && o.body.enable !== false);
      // A Zone has no getBounds worth the name, no alpha and no fill.
      // The first version of this test looked for an invisible
      // RECTANGLE, so the same bug built from a Zone walked through it
      // (review of 51c6d36, item 7).
      const isZone = o.type === 'Zone';
      const b = isZone
        ? { x: o.x - o.width * o.originX, y: o.y - o.height * o.originY,
            width: o.width, height: o.height }
        : (o.getBounds && o.getBounds());
      const invisible = isZone
        || o.visible === false
        || (o.type === 'Rectangle' && !(o.isFilled && (o.fillAlpha ?? 1) > 0.02)
            && !(o.isStroked && (o.strokeAlpha ?? 1) > 0.02))
        || (o.alpha != null && o.alpha <= 0.02);
      if (isZone && !blocking.has(o)) continue;   // a trigger, not a wall

      if (hasBody && o.body.immovable !== false && invisible && b && b.width) {
        bodies.push({
          name: String(o.name || ''),
          x: Math.round(o.x), y: Math.round(o.y),
          w: Math.round(b.width), h: Math.round(b.height),
          rect: [b.x, b.y, b.width, b.height],
        });
      }
      // Only things a child would read as an OBSTACLE count as
      // cover. The ground image covers the entire world, so counting
      // it made every invisible wall look accounted for — this test
      // passed its own mutation the first time it was run because of
      // this line.
      const area = b ? b.width * b.height : 0;
      const isBackdrop = (o.depth ?? 0) <= 0
        || area > 0.25 * (scene.scale.width * scene.scale.height);
      if (!invisible && b && b.width && o.type !== 'Text' && !isBackdrop) {
        drawn.push([b.x, b.y, b.width, b.height]);
      }
    }
  };
  walk(scene.children.list);

  // A body is fine if something visible covers most of it: a painted
  // wall, a boulder, a building.
  const covered = (body) => drawn.some((d) => {
    const ox = Math.max(0, Math.min(body.rect[0] + body.rect[2], d[0] + d[2])
      - Math.max(body.rect[0], d[0]));
    const oy = Math.max(0, Math.min(body.rect[1] + body.rect[3], d[1] + d[3])
      - Math.max(body.rect[1], d[1]));
    return (ox * oy) / (body.rect[2] * body.rect[3]) > 0.5;
  });

  const world = scene.physics && scene.physics.world
    ? scene.physics.world.bounds : { width: 0, height: 0 };
  const atEdge = (b) => (
    b.rect[0] <= 8 || b.rect[1] <= 8
    || b.rect[0] + b.rect[2] >= world.width - 8
    || b.rect[1] + b.rect[3] >= world.height - 8
  );

  // Phaser Graphics report EMPTY bounds, so scenery painted with
  // fillRect / fillEllipse is invisible to the cover check even
  // though a child can see it perfectly well. Until those scenes are
  // repainted as art (review item 11), the bodies they cover are
  // listed by position with the reason, rather than the whole scene
  // being exempted.
  const GRAPHICS_COVERED = [
    // The pool itself, painted with Graphics: the child can see the
    // water he is being kept out of.
    'CommunityPoolScene:330x170 at 400,290',
    // The two edges of the Lake Edge dock. The dock is drawn; these
    // keep a child from walking off the side of it into the lake.
    'LakeEdgeScene:6x200 at 422,240',
    'LakeEdgeScene:6x200 at 478,240'
  ];
  const key = scene.scene.key;

  return bodies
    .filter((b) => !/^exit:/.test(b.name))     // walking into it is the point
    .filter((b) => !atEdge(b))                 // the room's own boundary
    .filter((b) => !covered(b))
    .filter((b) => !GRAPHICS_COVERED.includes(
      key + ':' + b.w + 'x' + b.h + ' at ' + b.x + ',' + b.y))
    .map((b) => b.w + 'x' + b.h + ' at ' + b.x + ',' + b.y);
}`;

for (const key of SCENE_KEYS) {
  test(`${key}: nothing blocks the child where nothing is drawn`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, key);
    await dismissDialogs(page);
    await page.waitForTimeout(400);

    const ghosts = await page.evaluate(([k, src]) => {
      // eslint-disable-next-line no-new-func
      const fn = new Function(`return (${src});`)();
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === k);
      return scene ? fn(scene) : null;
    }, [key, FIND]);

    if (ghosts === null) return;                 // overlay scene, no world
    expect(ghosts,
      `${key}: invisible colliders with nothing drawn over them`).toEqual([]);
  });
}
