/**
 * MotoBalancerScene — the engine balance bench (#582). One control (the
 * balance weight), two indicators (shake / engine weight). The shake is
 * smallest at a middle weight. Shell, loop and preview rules:
 * MotoBenchScene.js.
 */

import MotoBenchScene, { C } from './MotoBenchScene.js';
import { SETTING_MAX } from '../systems/motorcycleBench.js';
import { MOTO_BALANCER_TEXT } from '../data/motorcycleText.js';

export default class MotoBalancerScene extends MotoBenchScene {
  constructor() {
    super({
      key: 'MotoBalancerScene',
      systemId: 'balancer',
      text: MOTO_BALANCER_TEXT,
      layoutKey: 'motoBenchLayout',
      layoutPath: 'layouts/moto-bench.layout.json',
      success: 'middle',
    });
  }

  meterValues(result) { return [result.vibration, result.weight]; }

  /**
   * An engine with a piston, a crank and a balance weight that grows with the
   * slider. After a test, lines beside the engine show how hard it shakes.
   */
  drawPicture(r, setting, result) {
    const g = this._graphics();
    const x = r.x + r.w / 2;
    const size = r.h * 0.3;
    const crankY = r.y + r.h * 0.64;

    g.fillStyle(C.darkMetal, 1);
    g.fillRect(x - size, r.y + r.h * 0.1, size * 2, crankY - r.y - r.h * 0.1);
    g.fillCircle(x, crankY, size);

    // Piston and rod.
    g.fillStyle(C.light, 1);
    g.fillRect(x - size * 0.55, r.y + r.h * 0.16, size * 1.1, size * 0.5);
    g.lineStyle(6, C.metal, 1);
    g.lineBetween(x, r.y + r.h * 0.16 + size * 0.5, x + size * 0.35, crankY - size * 0.3);
    g.lineBetween(x, crankY, x + size * 0.35, crankY - size * 0.3);

    // The balance weight sits opposite the rod.
    const weight = size * (0.16 + (setting / SETTING_MAX) * 0.42);
    g.fillStyle(C.amber, 1);
    g.fillCircle(x - size * 0.3, crankY + size * 0.28, weight);
    g.fillStyle(C.rubber, 1);
    g.fillCircle(x, crankY, 5);

    if (!result) return;
    const lines = Math.round(result.vibration / 18);
    g.lineStyle(3, result.outcome === 'middle' ? C.good : C.bad, 1);
    for (let i = 1; i <= lines; i += 1) {
      const out = size * 1.15 + i * r.w * 0.045;
      [x - out, x + out].forEach((lx) => {
        g.lineBetween(lx, crankY - size * 0.7, lx + r.w * 0.015, crankY - size * 0.2);
        g.lineBetween(lx + r.w * 0.015, crankY - size * 0.2, lx, crankY + size * 0.3);
      });
    }
  }
}
