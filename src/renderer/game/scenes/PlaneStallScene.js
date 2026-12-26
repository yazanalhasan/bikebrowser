/** PlaneStallScene — airplane quest 2, the stall. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import stallQuest from '../systems/planeStallQuest.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_STALL_TEXT as TEXT } from '../data/planeText.js';

export default class PlaneStallScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.stall, stallQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    g.fillStyle(0x9cc4e4, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(0x6d7f8f, 1).fillTriangle(f.x + f.w * 0.55, f.y + f.h, f.x + f.w * 0.82, f.y + f.h * 0.5, f.x + f.w, f.y + f.h);
    g.fillStyle(0x6f9a55, 1).fillTriangle(f.x, f.y + f.h, f.x, f.y + f.h * 0.72, f.x + f.w * 0.5, f.y + f.h);

    // Lift bar: peaks, then falls once the wing stalls.
    const lift = result ? result.lift * t : 0;
    g.fillStyle(0x2a1a14, 0.5).fillRect(f.x + 12, f.y + f.h * 0.2, 16, f.h * 0.65);
    g.fillStyle(result?.stalled ? 0xc0553f : 0xf2a93b, 1)
      .fillRect(f.x + 12, f.y + f.h * (0.85 - 0.13 * lift), 16, f.h * 0.13 * lift);

    let x = f.x + f.w * 0.3;
    let y = f.y + f.h * 0.55;
    let angle = -q.angle * 0.12;
    if (result?.stalled) {
      const shake = t < 0.5 ? Math.sin(t * 80) * 3 : 0;   // the wing shakes
      const fall = Math.max(0, (t - 0.5) / 0.5);           // then the nose drops
      x += f.w * 0.15 * t + shake;
      y += f.h * 0.25 * fall;
      angle = angle * (1 - fall) + 0.6 * fall;
    } else if (result) {
      x += f.w * 0.3 * t;
      y -= f.h * 0.07 * result.lift * t;
    }
    this.drawPlane(g, x, y, angle, 1.4);
  }

  drawLabels(f, { result }) {
    this._text(f.x + 40, f.y + 6, TEXT.field, { fontStyle: 'bold', color: C.darkText });
    this._text(f.x + 6, f.y + 6, TEXT.liftLabel, { fontSize: '13px', fontStyle: 'bold', color: C.darkText });
    if (result?.stalled && !this._anim) {
      this._text(f.x + f.w / 2, f.y + f.h * 0.3, TEXT.stallWarning, {
        fontSize: '28px', fontStyle: 'bold', color: '#8c1f10',
      }).setOrigin(0.5);
    }
  }
}
