/** PlaneEngineScene — airplane quest 5, the tired engine. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import engineQuest from '../systems/planeEngineQuest.js';
import { AIR_DENSITY } from '../systems/planeFlight.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_ENGINE_TEXT as TEXT } from '../data/planeText.js';

export default class PlaneEngineScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.engine, engineQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    const high = q.place === 'high';
    g.fillStyle(high ? 0x9cc4e4 : 0xbfe3d0, 1).fillRect(f.x, f.y, f.w, f.h);

    // Air dots: close together low down, spread out up high.
    g.fillStyle(0xffffff, 0.9);
    const gap = 22 / AIR_DENSITY[q.place] ** 2;
    for (let y = f.y + 30; y < f.y + f.h * 0.6; y += gap) {
      for (let x = f.x + 60; x < f.x + f.w - 8; x += gap) g.fillCircle(x, y, 2);
    }

    const ground = f.y + f.h * 0.86;
    g.fillStyle(0x4f8f3f, 1).fillRect(f.x, ground, f.w, f.y + f.h - ground);
    const peak = f.y + f.h * 0.42;
    if (high) g.fillStyle(0x6d7f8f, 1).fillTriangle(f.x + f.w * 0.45, ground, f.x + f.w * 0.68, peak, f.x + f.w * 0.92, ground);

    // Power bar: stops short of the top in thin air.
    const power = q.throttle * AIR_DENSITY[q.place];
    g.fillStyle(0x2a1a14, 0.5).fillRect(f.x + 12, f.y + f.h * 0.25, 18, f.h * 0.56);
    g.fillStyle(0xf2a93b, 1).fillRect(f.x + 12, f.y + f.h * (0.81 - 0.14 * power), 18, f.h * 0.14 * power);

    let x = f.x + f.w * 0.16;
    let y = ground - 14;
    let angle = 0;
    if (result?.outcome === 'enough') {
      x += f.w * 0.72 * t;
      y -= (ground - peak + 6) * Math.min(1, t * 1.5);   // over the top
      angle = -0.2;
    } else if (result && high) {
      x += f.w * 0.36 * t;
      y -= f.h * 0.14 * Math.sin(t * Math.PI * 0.7);     // sags before the peak
      angle = -0.2 + 0.4 * t;
    } else if (result) {
      x += f.w * 0.2 * t * q.throttle / 2;
    }
    this.drawPlane(g, x, y, angle, 1.2);
    // Cargo: one crate fewer once the plan is to travel light.
    g.fillStyle(0x8a5a2a, 1);
    for (let i = 0; i < (q.flags.light ? 1 : 3); i += 1) g.fillRect(x - 16 + i * 11, y - 20, 9, 9);
  }

  drawLabels(f, { q }) {
    this._text(f.x + 72, f.y + 6, TEXT.air[q.place], { fontStyle: 'bold', color: C.darkText });
    this._text(f.x + 6, f.y + 6, TEXT.powerLabel, { fontSize: '12px', fontStyle: 'bold', color: C.darkText });
  }
}
