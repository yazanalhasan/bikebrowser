/**
 * The e-bike bench in Zuzu's garage: the prop, its collision body, its
 * label and the interaction that opens the EbikeBenchScene overlay.
 *
 * Positions come from public/layouts/ebike-garage.layout.json. The prop is
 * the registered `ebike_workbench_overlay` / `ebike_complete_side` art when
 * it exists, and a drawn bench otherwise (see data/ebikeArt.js).
 */

import { groundDepth } from '../../../game/assets/act1Art.js';
import { ebikeArtKey } from '../data/ebikeArt.js';
import { getEbikeState } from '../systems/ebikeBench.js';
import { startEbikeBench } from './EbikeBenchScene.js';
import { setBusy } from '../systems/gameplayArbiter.js';
import { WORLD_SIGN_DEPTH } from '../systems/labelLayout.js';

export const EBIKE_GARAGE_LAYOUT_KEY = 'ebikeGarageLayout';
export const EBIKE_GARAGE_LAYOUT_PATH = 'layouts/ebike-garage.layout.json';

const WOOD_DARK = 0x5a3b22;
const WOOD = 0x8b5e34;
const WOOD_LIGHT = 0xb98551;
const EDGE = 0x2a1a14;
const STEEL = 0x9aa0a8;
const STEEL_DARK = 0x5d636b;

function drawProceduralBench(scene, o, stand, proven) {
  const g = scene.add.graphics();
  const left = o.x - o.w / 2;
  const top = o.y - o.h / 2;
  const baseY = o.y + o.h / 2;
  // floor shadow
  g.fillStyle(0x000000, 0.22);
  g.fillEllipse(o.x, baseY + 2, o.w * 1.02, 12);
  // legs
  g.fillStyle(EDGE, 1);
  g.fillRect(left + 4, top + 30, 12, o.h - 30);
  g.fillRect(left + o.w - 16, top + 30, 12, o.h - 30);
  g.fillStyle(WOOD_DARK, 1);
  g.fillRect(left + 6, top + 32, 8, o.h - 32);
  g.fillRect(left + o.w - 14, top + 32, 8, o.h - 32);
  // shelf
  g.fillStyle(EDGE, 1);
  g.fillRect(left + 8, top + o.h - 22, o.w - 16, 8);
  g.fillStyle(WOOD, 1);
  g.fillRect(left + 10, top + o.h - 20, o.w - 20, 4);
  // top slab (1 px dark outline, light from the top left)
  g.fillStyle(EDGE, 1);
  g.fillRect(left, top + 16, o.w, 20);
  g.fillStyle(WOOD, 1);
  g.fillRect(left + 2, top + 18, o.w - 4, 16);
  g.fillStyle(WOOD_LIGHT, 1);
  g.fillRect(left + 2, top + 18, o.w - 4, 4);
  g.fillStyle(WOOD_DARK, 1);
  g.fillRect(left + 2, top + 30, o.w - 4, 4);
  // plank seams
  g.fillStyle(WOOD_DARK, 0.7);
  for (let i = 1; i < 5; i += 1) g.fillRect(left + (o.w / 5) * i, top + 22, 1, 8);

  // bike stand clamp on the bench
  const sx = stand.x;
  g.fillStyle(EDGE, 1);
  g.fillRect(sx - 3, top - 22, 8, 40);
  g.fillStyle(STEEL, 1);
  g.fillRect(sx - 2, top - 21, 5, 38);
  g.fillStyle(STEEL_DARK, 1);
  g.fillRect(sx + 2, top - 21, 1, 38);
  g.fillStyle(EDGE, 1);
  g.fillRect(sx - 10, top + 12, 22, 6);
  g.fillStyle(STEEL, 1);
  g.fillRect(sx - 9, top + 13, 20, 3);

  // frame clamped in the stand: bare frame, or the finished e-bike when proven
  const frame = scene.add.graphics();
  const wy = top - 6;
  const wr = 20;
  const rx = sx - 34;
  const fx = sx + 34;
  frame.lineStyle(3, 0x1a110b, 1);
  frame.strokeCircle(rx, wy, wr);
  frame.strokeCircle(fx, wy, wr);
  frame.lineStyle(1, 0x8b5cf6, 1); // Zuzu's spokes stay purple
  [rx, fx].forEach((x) => {
    for (let k = 0; k < 8; k += 1) {
      const a = (Math.PI * k) / 4;
      frame.lineBetween(x, wy, x + Math.cos(a) * (wr - 2), wy + Math.sin(a) * (wr - 2));
    }
  });
  frame.lineStyle(3, 0xd9a35a, 1);
  const seat = { x: rx + 8, y: wy - 22 };
  const head = { x: fx - 6, y: wy - 24 };
  const crank = { x: sx - 2, y: wy };
  frame.lineBetween(rx, wy, seat.x, seat.y);
  frame.lineBetween(rx, wy, crank.x, crank.y);
  frame.lineBetween(seat.x, seat.y, head.x, head.y);
  frame.lineBetween(seat.x, seat.y, crank.x, crank.y);
  frame.lineBetween(crank.x, crank.y, head.x, head.y);
  frame.lineBetween(head.x, head.y, fx, wy);
  frame.lineBetween(head.x, head.y - 1, head.x + 5, head.y - 9);
  if (proven) {
    frame.fillStyle(0x6e7681, 1);
    frame.fillCircle(rx, wy, 8);
    frame.lineStyle(2, 0xd19a52, 1);
    frame.strokeCircle(rx, wy, 8);
    frame.fillStyle(0x3b5f9e, 1);
    frame.fillRect(sx - 14, seat.y + 4, 26, 9);
    frame.lineStyle(1, 0xf1e3c4, 1);
    frame.strokeRect(sx - 14, seat.y + 4, 26, 9);
    frame.fillStyle(0x8f949b, 1);
    frame.fillRect(rx + 10, wy - 10, 12, 8);
  }
  // multimeter on the bench
  g.fillStyle(EDGE, 1);
  g.fillRect(left + o.w - 40, top + 2, 24, 18);
  g.fillStyle(0xd8a02e, 1);
  g.fillRect(left + o.w - 38, top + 4, 20, 14);
  g.fillStyle(0x2f4a2a, 1);
  g.fillRect(left + o.w - 36, top + 6, 16, 5);
  g.fillStyle(EDGE, 1);
  g.fillCircle(left + o.w - 28, top + 14, 2);
  // parts tray
  g.fillStyle(EDGE, 1);
  g.fillRect(left + 14, top + 6, 30, 12);
  g.fillStyle(0x6a6f78, 1);
  g.fillRect(left + 16, top + 8, 26, 8);
  g.fillStyle(0x3b5f9e, 1);
  g.fillRect(left + 18, top + 10, 8, 5);
  g.fillStyle(0xd8523a, 1);
  g.fillRect(left + 30, top + 10, 8, 5);

  g.setDepth(groundDepth(baseY));
  frame.setDepth(groundDepth(baseY) + 0.1);
  return [g, frame];
}

/**
 * Mount the bench. Returns { objects, refresh } so the garage can redraw
 * the bench when the proving run is logged.
 */
export function mountEbikeBench(scene, layout) {
  const { bench, bench_collision: coll, bench_label: label, interact_ebike: hot, bike_stand: stand, bike_hero: heroAt, bench_zone: zone } = layout;
  const baseY = bench.y + bench.h / 2;
  const handle = { objects: [], drawnProven: null };

  // The bench picture. Redrawn when the proving run is logged, so the frame
  // on the stand becomes the finished e-bike when the child leaves the panel.
  const draw = () => {
    handle.objects.forEach((o) => o.destroy());
    handle.objects = [];
    const proven = getEbikeState(scene.registry.get('gameState')).proven;
    handle.drawnProven = proven;
    const overlayTex = ebikeArtKey('ebike_workbench_overlay', scene);
    if (overlayTex) {
      const img = scene.addProp(overlayTex, bench.x, baseY, { displayWidth: bench.w, depth: groundDepth(baseY) });
      if (img) handle.objects.push(img);
      const heroTex = ebikeArtKey(proven ? 'ebike_complete_side' : 'ebike_frame', scene);
      if (heroTex) {
        const hero = scene.addProp(heroTex, heroAt.x, heroAt.y, { depth: groundDepth(baseY) + 0.1 });
        if (hero) handle.objects.push(hero);
      }
    } else {
      handle.objects.push(...drawProceduralBench(scene, bench, stand, proven));
    }
  };
  draw();
  const onResume = () => {
    const proven = getEbikeState(scene.registry.get('gameState')).proven;
    if (proven !== handle.drawnProven) draw();
  };
  scene.events.on('resume', onResume);
  // The garage scene object is reused between visits: take the listener off when it stops,
  // and never leave the "at the bench" flag set behind.
  scene.events.once('shutdown', () => {
    scene.events.off('resume', onResume);
    setBusy('crafting', false);
  });

  // While Zuzu stands at the bench, the idle physics quiz stays away.
  handle.update = () => {
    const p = scene.player?.sprite;
    if (!p) return;
    const near = Math.hypot(p.x - zone.x, p.y - zone.y) < zone.r;
    if (near !== handle.atBench) {
      handle.atBench = near;
      setBusy('crafting', near);
    }
  };

  scene.addWall(coll.x, coll.y, coll.w, coll.h);

  handle.sign = scene.add.text(label.x, label.y, 'E-bike bench', {
    fontSize: '16px', fontFamily: 'sans-serif', color: '#7c2d12', fontStyle: 'bold',
    stroke: '#ffedd5', strokeThickness: 2,
  }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);

  scene.addInteractable({
    x: hot.x, y: hot.y,
    label: 'E-bike bench',
    icon: null, // the bench is drawn above; no second copy
    showNameLabel: false,
    radius: 70,
    onInteract: () => { startEbikeBench(scene); },
  });

  return handle;
}
