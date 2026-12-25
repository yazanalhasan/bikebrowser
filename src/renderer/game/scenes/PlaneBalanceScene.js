/** PlaneBalanceScene — airplane quest 3, weight and balance. */

import PlaneQuestScene, { C } from './PlaneQuestScene.js';
import balanceQuest from '../systems/planeBalanceQuest.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { PLANE_BALANCE_TEXT as TEXT } from '../data/planeText.js';

export default class PlaneBalanceScene extends PlaneQuestScene {
  constructor() {
    super(PLANE_SCENE_KEYS.balance, balanceQuest, TEXT);
  }

  drawPicture(g, f, { q, result, t }) {
    const ground = f.y + f.h * 0.78;
    g.fillStyle(0xbfe3d0, 1).fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle(0x4f8f3f, 1).fillRect(f.x, ground, f.w, f.y + f.h - ground);
    g.fillStyle(0xb98d5c, 1).fillRect(f.x + f.w * 0.05, ground, f.w * 0.9, 12);

    // The balance bar: green is the safe zone, the dot follows the cargo.
    const bar = { x: f.x + f.w * 0.25, y: f.y + f.h * 0.27, w: f.w * 0.6 };
    const at = (position) => bar.x + (bar.w * (position + 0.5)) / 7;
    g.fillStyle(0x2a1a14, 0.6).fillRect(bar.x, bar.y, bar.w, 10);
    g.fillStyle(0x4f9d3a, 1).fillRect(at(1.5), bar.y, at(4.5) - at(1.5), 10);
    // Back of the plane is on the left, so a back load sits left.
    g.fillStyle(q.position >= 2 && q.position <= 4 ? 0xf1e3c4 : 0xc0553f, 1).fillCircle(at(6 - q.position), bar.y + 5, 9);

    let x = f.x + f.w * 0.15;
    let y = ground - 18;
    let angle = 0;
    if (result?.outcome === 'level') {
      x += f.w * 0.6 * t;
      y -= f.h * 0.3 * Math.max(0, t - 0.4);
    } else if (result?.outcome === 'nose_down') {
      x += f.w * 0.72 * t;                          // uses up the runway
      angle = 0.08;
    } else if (result) {
      x += f.w * 0.3 * t;
      angle = -0.6 * Math.min(1, t * 2);            // the nose pops up
      y -= 12 * Math.min(1, t * 2);
    }
    this.drawPlane(g, x, y, angle, 2);
    // The crate rides on top, toward the tail (left) or the nose (right).
    const offset = (3 - q.position) * 7;
    g.fillStyle(0x8a5a2a, 1).fillRect(x + offset * Math.cos(angle) - 7, y - 30 + offset * Math.sin(angle), 14, 12);
  }

  drawLabels(f, { result }) {
    this._text(f.x + 8, f.y + 6, TEXT.field, { fontStyle: 'bold', color: C.darkText });
    this._text(f.x + f.w * 0.25 - 8, f.y + f.h * 0.27 + 5, TEXT.dotLabel, {
      fontSize: '13px', fontStyle: 'bold', color: C.darkText,
    }).setOrigin(1, 0.5);
    if (result?.outcome === 'pitch_up' && !this._anim) {
      this._text(f.x + f.w * 0.78, f.y + f.h * 0.5, TEXT.stallWarning, {
        fontSize: '28px', fontStyle: 'bold', color: '#8c1f10',
      }).setOrigin(0.5);
      // The plane is still on the ground, so say what the warning means.
      this._text(f.x + f.w * 0.78, f.y + f.h * 0.5 + 18, TEXT.stallNote, {
        fontSize: '13px', fontStyle: 'bold', color: C.darkText, align: 'center', wordWrap: { width: f.w * 0.44 },
      }).setOrigin(0.5, 0);
    }
  }
}
