/** PlaneDragScene — airplane quest 4, boxy or sleek. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import dragQuest from '../systems/planeDragQuest.js';
import { streamlining, DRAG_MISSION } from '../systems/planeFlight.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_DRAG_TEXT as TEXT } from '../data/planeText.js';
import { meterBox, cloudAt, dragPlane, planeAt, groundY, TAIL } from '../systems/planeDragPicture.js';

/** Full length of each meter, on the model's own scale. */
const METERS = [['speed', 'speed', 6, 0x4f9d3a], ['room', 'boxes', 8, 0x3a7bb8], ['fuel', 'fuel', 6, 0xc0553f]];

export default class PlaneDragScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.drag, dragQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    const shape = streamlining({ shape: q.shape });
    const ground = groundY(f);
    g.fillStyle(0xbfe3d0, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(0x4f8f3f, 1).fillRect(f.x, ground, f.w, f.y + f.h - ground);

    METERS.forEach(([, field, full, color], i) => {
      const m = meterBox(f, i);
      g.fillStyle(0x2a1a14, 0.35).fillRect(m.x, m.y, m.w, m.h);
      g.fillStyle(color, 1).fillRect(m.x, m.y, (m.w * shape[field]) / full, m.h);
    });

    // The rain cloud: it catches a slow plane before it gets across.
    const late = result?.outcome === 'too_slow';
    const cloud = cloudAt(f, late, t);
    g.fillStyle(0x6d7f8f, 1);
    g.fillCircle(cloud.x, cloud.y, 18).fillCircle(cloud.x - 20, cloud.y + 6, 14).fillCircle(cloud.x + 18, cloud.y + 6, 13);
    if (late && t > 0.5) {
      g.fillStyle(0x3a7bb8, 1);
      for (let i = 0; i < 10; i += 1) {
        const drop = cloud.y + 22 + (i % 3) * 8;
        g.fillRect(cloud.x - 32 + i * 7, drop, 2, Math.max(0, Math.min(10, ground - drop)));
      }
    }

    // Six crates: the ones that fit ride along, the rest wait on the ground.
    const fits = Math.min(DRAG_MISSION.boxesNeeded, shape.boxes);
    const plane = dragPlane(q.shape);
    const { x, y } = planeAt(f, q.shape, result ? result.speed : null, t);
    for (let i = fits; i < DRAG_MISSION.boxesNeeded; i += 1) {
      g.fillStyle(0x8a5a2a, 1).fillRect(f.x + 8 + i * 13, ground + 4, 11, 10);
    }
    const { w, h, wheels } = plane;
    g.fillStyle(0x2a1a14, 1);
    wheels.xs.forEach((dx) => {
      g.fillRect(x + dx - 1, y, 2, wheels.y);
      g.fillCircle(x + dx, y + wheels.y, wheels.r);
    });
    g.fillStyle(0xd84a38, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 2 + q.shape * (h / 9));
    g.fillTriangle(x - w / 2, y, x - w / 2 - 10, y - h / 2 - TAIL, x - w / 2 + 12, y - h / 2 + 2);
    g.fillStyle(0x2a1a14, 1).fillRect(x + w / 2, y - 9, 3, 18);
    for (let i = 0; i < fits; i += 1) {
      g.fillStyle(0xf1e3c4, 1).fillRect(x - 18 + (i % 3) * 12, y - 6 + Math.floor(i / 3) * 8, 9, 6);
    }
    // The near wing, swept back, with a dark edge so it reads as a wing.
    const wing = plane.wing.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
    g.fillStyle(0xa8352a, 1).fillPoints(wing, true);
    g.lineStyle(2, 0x2a1a14, 1).strokePoints(wing, true);
  }

  drawLabels(f) {
    this._text(f.x + 8, f.y + 6, TEXT.field, { fontStyle: 'bold', color: C.darkText });
    METERS.forEach(([name], i) => {
      const m = meterBox(f, i);
      this._text(m.x - 8, m.y + m.h / 2, TEXT.meters[name], {
        fontSize: '12px', fontStyle: 'bold', color: C.darkText,
      }).setOrigin(1, 0.5);
    });
  }
}
