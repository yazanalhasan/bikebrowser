/** PlaneDragScene — airplane quest 4, boxy or sleek. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import dragQuest from '../systems/planeDragQuest.js';
import { streamlining, DRAG_MISSION } from '../systems/planeFlight.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_DRAG_TEXT as TEXT } from '../data/planeText.js';

/** Full length of each meter, on the model's own scale. */
const METERS = [['speed', 'speed', 6, 0x4f9d3a], ['room', 'boxes', 8, 0x3a7bb8], ['fuel', 'fuel', 6, 0xc0553f]];

export default class PlaneDragScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.drag, dragQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    const shape = streamlining({ shape: q.shape });
    const ground = f.y + f.h * 0.82;
    g.fillStyle(0xbfe3d0, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(0x4f8f3f, 1).fillRect(f.x, ground, f.w, f.y + f.h - ground);

    METERS.forEach(([, field, full, color], i) => {
      const y = f.y + 26 + i * 16;
      g.fillStyle(0x2a1a14, 0.35).fillRect(f.x + f.w * 0.3, y, f.w * 0.3, 10);
      g.fillStyle(color, 1).fillRect(f.x + f.w * 0.3, y, (f.w * 0.3 * shape[field]) / full, 10);
    });

    // The rain cloud: it catches a slow plane before it gets across.
    const late = result?.outcome === 'too_slow';
    const cloudX = f.x + f.w * 0.92 - (late ? f.w * 0.3 * t : 0);
    g.fillStyle(0x6d7f8f, 1);
    g.fillCircle(cloudX, f.y + 28, 18).fillCircle(cloudX - 20, f.y + 34, 14).fillCircle(cloudX + 18, f.y + 34, 13);
    if (late && t > 0.5) {
      g.fillStyle(0x3a7bb8, 1);
      for (let i = 0; i < 10; i += 1) g.fillRect(cloudX - 32 + i * 7, f.y + 52 + (i % 3) * 8, 2, 10);
    }

    // Six crates: the ones that fit ride along, the rest wait on the ground.
    const fits = Math.min(DRAG_MISSION.boxesNeeded, shape.boxes);
    const x = f.x + f.w * 0.12 + (result ? f.w * 0.11 * result.speed * t : 0);
    const y = ground - 14 - (result ? f.h * 0.07 * t : 0);
    for (let i = fits; i < DRAG_MISSION.boxesNeeded; i += 1) {
      g.fillStyle(0x8a5a2a, 1).fillRect(f.x + 8 + i * 13, ground + 4, 11, 10);
    }
    // Boxy is tall and square; sleek is long and thin.
    const h = 34 - q.shape * 5;
    const w = 50 + q.shape * 7;
    g.fillStyle(0xd84a38, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 2 + q.shape * (h / 9));
    g.fillTriangle(x - w / 2, y, x - w / 2 - 10, y - h / 2 - 8, x - w / 2 + 12, y - h / 2 + 2);
    g.fillStyle(0x2a1a14, 1).fillRect(x + w / 2, y - 9, 3, 18);
    for (let i = 0; i < fits; i += 1) {
      g.fillStyle(0xf1e3c4, 1).fillRect(x - 18 + (i % 3) * 12, y - 6 + Math.floor(i / 3) * 8, 9, 6);
    }
  }

  drawLabels(f) {
    this._text(f.x + 8, f.y + 6, TEXT.field, { fontStyle: 'bold', color: C.darkText });
    METERS.forEach(([name], i) => {
      this._text(f.x + f.w * 0.3 - 8, f.y + 31 + i * 16, TEXT.meters[name], {
        fontSize: '12px', fontStyle: 'bold', color: C.darkText,
      }).setOrigin(1, 0.5);
    });
  }
}
