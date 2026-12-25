/**
 * MotoChainScene — the chain and swingarm bench (#583). One control (the
 * swingarm hinge height), two indicators (back sinks / rear grip). Neither
 * end of the slider is best. Shell, loop and preview rules: MotoBenchScene.js.
 */

import MotoBenchScene, { C } from './MotoBenchScene.js';
import { SETTING_MAX } from '../systems/motorcycleBench.js';
import { MOTO_CHAIN_TEXT } from '../data/motorcycleText.js';

export default class MotoChainScene extends MotoBenchScene {
  constructor() {
    super({
      key: 'MotoChainScene',
      systemId: 'swingarm',
      text: MOTO_CHAIN_TEXT,
      layoutKey: 'motoBenchLayout',
      layoutPath: 'layouts/moto-bench.layout.json',
      success: 'sweet',
    });
  }

  /** A back end that lifts has not sunk: the sink bar stays empty. */
  meterValues(result) { return [Math.max(0, result.attitude), result.grip]; }

  /**
   * The back half of the bike from the side. The hinge follows the slider;
   * after Go the seat drops or pops up. The chain runs at an angle to the arm.
   */
  drawPicture(r, setting, result) {
    const g = this._graphics();
    const size = r.h * 0.24;
    const ground = r.y + r.h * 0.92;
    const wheel = { x: r.x + r.w * 0.24, y: ground - size };
    const hinge = { x: r.x + r.w * 0.58, y: wheel.y + r.h * (0.1 - (setting / SETTING_MAX) * 0.26) };
    const sprocket = { x: hinge.x + r.w * 0.07, y: wheel.y - r.h * 0.02 };
    const drop = result ? (result.attitude / 100) * r.h * 0.12 : 0;
    const seatY = r.y + r.h * 0.26 + drop;

    g.lineStyle(2, C.insetEdge, 1);
    g.lineBetween(r.x + 8, ground, r.x + r.w - 8, ground);
    g.lineStyle(7, C.rubber, 1);
    g.strokeCircle(wheel.x, wheel.y, size);

    // Seat and frame move with the back end; the dashed marks show level.
    g.lineStyle(1, C.metal, 1);
    for (let x = r.x + r.w * 0.16; x < r.x + r.w * 0.56; x += 14) {
      g.lineBetween(x, r.y + r.h * 0.2, x + 7, r.y + r.h * 0.2);
    }
    g.lineStyle(10, result && result.outcome !== 'sweet' ? C.bad : C.frame, 1);
    g.lineBetween(r.x + r.w * 0.2, seatY, r.x + r.w * 0.56, seatY);
    g.lineStyle(5, C.frame, 1);
    g.lineBetween(r.x + r.w * 0.56, seatY, r.x + r.w * 0.8, seatY + r.h * 0.04);
    g.lineBetween(r.x + r.w * 0.56, seatY, hinge.x, hinge.y);
    g.lineStyle(4, C.metal, 1);
    g.lineBetween(r.x + r.w * 0.36, seatY, wheel.x, wheel.y);

    g.fillStyle(C.darkMetal, 1);
    g.fillRect(sprocket.x - r.w * 0.02, sprocket.y - r.h * 0.14, r.w * 0.18, r.h * 0.28);

    // Swingarm, then the two chain runs.
    g.lineStyle(9, C.amber, 1);
    g.lineBetween(wheel.x, wheel.y, hinge.x, hinge.y);
    g.lineStyle(2, C.light, 1);
    g.lineBetween(wheel.x, wheel.y - size * 0.3, sprocket.x, sprocket.y - r.h * 0.05);
    g.lineBetween(wheel.x, wheel.y + size * 0.3, sprocket.x, sprocket.y + r.h * 0.05);
    g.strokeCircle(wheel.x, wheel.y, size * 0.3);
    g.strokeCircle(sprocket.x, sprocket.y, r.h * 0.05);
    g.fillStyle(C.light, 1);
    g.fillCircle(hinge.x, hinge.y, 7);

    // A tire that loses grip throws up streaks behind it.
    if (result?.outcome === 'lift') {
      g.lineStyle(3, C.bad, 1);
      [0.2, 0.5, 0.8].forEach((k) => {
        g.lineBetween(wheel.x - size * 1.1, ground - size * k, wheel.x - size * 1.6, ground - size * k);
      });
    }
  }
}
