/** PlaneControlsScene — airplane quest 6, turning. The picture is from above. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import controlsQuest from '../systems/planeControlsQuest.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_CONTROLS_TEXT as TEXT } from '../data/planeText.js';

export default class PlaneControlsScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.controls, controlsQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    g.fillStyle(0x6f9a55, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(0x8f7a55, 1).fillEllipse(f.x + f.w * 0.55, f.y + f.h * 0.5, f.w * 0.16, f.h * 0.3);
    g.fillStyle(0xb98d5c, 1).fillRect(f.x + f.w * 0.78, f.y + f.h * 0.78, f.w * 0.18, 12);

    // Turn and speed bars: a bigger stick move fills one and empties the other.
    const turn = result && !result.stalled ? result.turnRate : 0;
    const start = q.airspeed === 'slow' ? 0.5 : 1;
    const speed = Math.max(0.1, start - (result ? result.speedLost * 0.1 * t : 0));
    [[turn / 4, 0x3a7bb8], [speed, 0xf2a93b]].forEach(([value, color], i) => {
      const y = f.y + 10 + i * 18;
      g.fillStyle(0x2a1a14, 0.5).fillRect(f.x + 60, y, f.w * 0.22, 11);
      g.fillStyle(color, 1).fillRect(f.x + 60, y, f.w * 0.22 * value, 11);
    });

    // A turn is an arc; more stick, tighter arc.
    const x0 = f.x + f.w * 0.3;
    const y0 = f.y + f.h * 0.82;
    let x = x0;
    let y = y0;
    let heading = 0;
    if (result?.stalled) {
      x += f.w * 0.12 * t;
      y -= f.h * 0.06 * t;
      heading = Math.sin(t * 40) * 0.2 + t * 0.7;          // wobbles and drops
    } else if (result) {
      const radius = (f.h * 0.9) / (1 + result.turnRate * 0.55);
      const sweep = Math.min(Math.PI, (f.w * 0.3 * t) / radius);
      x += radius * Math.sin(sweep);
      y -= radius * (1 - Math.cos(sweep)) * 0.7;
      heading = -sweep;
    }
    this._drawFromAbove(g, x, y, heading, q.deflection);
  }

  /** Wings seen from above, with the ailerons lit at the tips. */
  _drawFromAbove(g, x, y, heading, deflection) {
    g.save();
    g.translateCanvas(x, y);
    g.rotateCanvas(heading);
    g.fillStyle(0xd84a38, 1).fillRoundedRect(-20, -5, 40, 10, 5);
    g.fillRect(-4, -26, 12, 52);
    g.fillRect(-20, -11, 7, 22);
    g.fillStyle(0xf1e3c4, 1);
    g.fillRect(-4 - deflection, -26, 4 + deflection, 10);
    g.fillRect(-4 - deflection, 16, 4 + deflection, 10);
    g.restore();
  }

  drawLabels(f, { result }) {
    [TEXT.meters.turn, TEXT.meters.speed].forEach((name, i) => {
      this._text(f.x + 8, f.y + 9 + i * 18, name, { fontSize: '12px', fontStyle: 'bold', color: C.darkText });
    });
    this._text(f.x + f.w * 0.87, f.y + f.h * 0.72, TEXT.strip, {
      fontSize: '12px', fontStyle: 'bold', color: C.darkText,
    }).setOrigin(0.5);
    if (result?.stalled && !this._anim) {
      this._text(f.x + f.w * 0.7, f.y + f.h * 0.3, TEXT.stallWarning, {
        fontSize: '28px', fontStyle: 'bold', color: '#8c1f10',
      }).setOrigin(0.5);
    }
  }
}
