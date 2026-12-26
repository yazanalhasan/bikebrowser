// Card #202 (QA57-M1): Jamilla stood on the build slots, and during the
// test ride their Talk chip covered the rider and they covered the load label.
//
// Builds by real drag with them in tow and Zuzu on the wash, then samples
// every frame of the build and ride for overlaps.
import { expect, test } from '../quietTest.js';
import QUESTS from '../../src/renderer/game/data/quests.js';

import {
  bootToScene, dismissDialogs, shot, touchDrag, WORLD_TO_PAGE,
} from './helpers/touchOnly.js';

const SCENE = 'DryWashScene';
const BUILD_STEP = QUESTS.bridge_collapse.steps.findIndex((s) => s.id === 'build_bridge');

/** Page-side: record every overlap, every frame. */
const WATCH = `(() => {
  const game = window.__phaserGame;
  const out = window.__companionWatch = { hits: {}, frames: 0, rideFrames: 0, companions: 0 };
  game.events.on('postrender', () => {
    const s = game.scene.getScenes(true).find((x) => x.scene.key === 'DryWashScene');
    if (!s || !s._construction && !s._bridgeRideActive) return;
    if ((s.registry.get('gameState') || {}).bridgeBuilt) return;
    out.frames += 1;
    out.companions = s._companions.length;
    const targets = [];
    for (const slot of s._activeBlueprint.slots) {
      targets.push(['plank ' + slot.id,
        { x: slot.x - slot.w / 2, y: slot.y - 44, width: slot.w, height: 88 }]);
    }
    for (const plank of s._placedBeamSprites || []) {
      if (plank.scene) targets.push(['placed plank', plank.getBounds()]);
    }
    const rig = s.children.list.find((o) => o.type === 'Container'
      && o.list.some((c) => c.text === '100 kg load test'));
    if (rig) {
      out.rideFrames += 1;
      for (const part of rig.list) {
        const b = part.getBounds();
        targets.push([part.text ? 'load label' : 'rider', b]);
      }
    }
    for (const c of s._companions) {
      for (const [name, o] of [['sprite', c.sprite], ['name tag', c.label], ['talk prompt', c.prompt]]) {
        if (!o.visible) continue;
        const a = o.getBounds();
        for (const [what, b] of targets) {
          if (a.x < b.x + b.width && b.x < a.x + a.width
            && a.y < b.y + b.height && b.y < a.y + a.height) {
            out.hits[name + ' over ' + what] = (out.hits[name + ' over ' + what] || 0) + 1;
          }
        }
      }
      if (rig && c.prompt.visible) out.hits['talk prompt during ride'] = 1;
    }
  });
})()`;

/** Hold an arrow key until Zuzu reaches the line. */
async function walk(page, axis, to) {
  const at = () => page.evaluate(([key, a]) => window.__phaserGame.scene.getScenes(true)
    .find((s) => s.scene.key === key).player.sprite[a], [SCENE, axis]);
  const forward = (await at()) < to;
  const arrows = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  const arrow = arrows[forward ? 1 : 0];
  await page.keyboard.down(arrow);
  for (let i = 0; i < 80 && ((await at()) < to) === forward; i += 1) {
    await page.waitForTimeout(50);
  }
  await page.keyboard.up(arrow);
}

for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 390, height: 844 }]) {
  const size = `${vp.width}x${vp.height}`;
  test(`companion stays off the bridge during build and load test at ${size}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await bootToScene(page, SCENE);
    await dismissDialogs(page);

    await page.evaluate(([key, stepIndex]) => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === key);
      const state = scene.registry.get('gameState') || {};
      scene.registry.set('gameState', {
        ...state,
        activeQuest: { id: 'bridge_collapse', stepId: 'build_bridge', stepIndex },
        bridgeBuilt: false,
        bridgeBuiltSlots: [],
        inventory: [...(state.inventory || []), 'mesquite_wood_sample'],
        companions: { ...state.companions, jamilla: { met: true } },
      });
      scene.scene.restart();
    }, [SCENE, BUILD_STEP]);
    await page.waitForTimeout(1500);
    await dismissDialogs(page);
    await page.evaluate(WATCH);

    // Zuzu walks onto the wash, the way they did in the report.
    await walk(page, 'x', 360);
    await walk(page, 'y', 395);
    await page.waitForTimeout(1500);
    await shot(page, SCENE, size, 90, 'companion-build');

    const ids = ['beam_a', 'beam_b', 'beam_c', 'beam_d'];
    for (const id of ids) {
      await page.waitForTimeout(700);
      const spot = await page.evaluate(([key, slotId, src]) => {
        const scene = window.__phaserGame.scene.getScenes(true)
          .find((s) => s.scene.key === key);
        // eslint-disable-next-line no-new-func
        const toPage = new Function(`return (${src});`)();
        const slot = scene._activeBlueprint.slots.find((s) => s.id === slotId);
        return toPage(scene, scene.cameras.main)(slot.x, slot.y, 1, 1);
      }, [SCENE, id, WORLD_TO_PAGE]);
      await touchDrag(page, spot, { x: spot.x, y: spot.y - 24 }, { steps: 6 });
      await page.waitForTimeout(120);
      await touchDrag(page, { x: spot.x, y: spot.y - 24 }, spot, { steps: 6 });
      await page.waitForTimeout(300);
    }

    for (const [n, state] of [[91, 'ride-start'], [92, 'ride-middle'], [93, 'ride-end']]) {
      await page.waitForTimeout(n === 91 ? 500 : 2500);
      await shot(page, SCENE, size, n, state);
    }
    await page.waitForTimeout(3000);

    const seen = await page.evaluate(() => window.__companionWatch);
    expect(seen.companions, 'Jamilla came along').toBe(1);
    expect(seen.frames, 'the build was watched').toBeGreaterThan(30);
    expect(seen.rideFrames, 'the ride was watched').toBeGreaterThan(30);
    expect(seen.hits).toEqual({});
  });
}
