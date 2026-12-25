/**
 * MotoClutchScene — the clutch bench (#581). One control (the lever), two
 * indicators (power to the wheel / stall danger). Shell, loop and preview
 * rules: MotoBenchScene.js.
 */

import MotoBenchScene, { C } from './MotoBenchScene.js';
import { SETTING_MAX } from '../systems/motorcycleBench.js';
import { MOTO_CLUTCH_TEXT } from '../data/motorcycleText.js';

export default class MotoClutchScene extends MotoBenchScene {
  constructor() {
    super({
      key: 'MotoClutchScene',
      systemId: 'clutch',
      text: MOTO_CLUTCH_TEXT,
      layoutKey: 'motoBenchLayout',
      layoutPath: 'layouts/moto-bench.layout.json',
      success: 'smooth',
    });
  }

  meterValues(result) { return [result.power, result.stallRisk]; }

  /**
   * Engine, clutch plates, spring and back wheel in a row. Pulling the lever
   * in opens the gaps between the plates.
   */
  drawPicture(r, setting, result) {
    const g = this._graphics();
    // A strip along the bottom is kept for the part names.
    const room = r.h - 16;
    const midY = r.y + room / 2;
    const size = Math.min(room * 0.34, r.w * 0.12);
    const gap = (1 - setting / SETTING_MAX) * (r.w * 0.022);
    const stalled = result?.outcome === 'stall';

    // Engine on the left; it turns red when the test stalled it.
    const engineX = r.x + r.w * 0.08;
    g.fillStyle(stalled ? C.bad : C.darkMetal, 1);
    g.fillRect(engineX, midY - size, size * 1.3, size * 2);
    g.lineStyle(8, C.metal, 1);
    g.lineBetween(engineX + size * 1.3, midY, r.x + r.w * 0.46, midY);

    const names = MOTO_CLUTCH_TEXT.parts;
    const label = (at, str) => this._text(at, r.y + r.h - 4, str, {
      fontSize: '12px', color: stalled && str === names.stopped ? C.warnText : C.cream,
    }).setOrigin(0.5, 1);
    label(engineX + size * 0.65, stalled ? names.stopped : names.engine);

    // Alternating plates, then the pressure spring.
    const plateW = r.w * 0.018;
    let x = r.x + r.w * 0.34;
    const platesFrom = x;
    for (let i = 0; i < 6; i += 1) {
      const inner = i % 2 === 0;
      const half = inner ? size : size * 0.82;
      g.fillStyle(inner ? C.amber : C.light, 1);
      g.fillRect(x, midY - half, plateW, half * 2);
      x += plateW + gap;
    }
    const springEnd = r.x + r.w * 0.62;
    label((platesFrom + x - gap) / 2, names.plates);
    label((x + springEnd) / 2, names.spring);
    g.lineStyle(3, C.frame, 1);
    const coils = 6;
    for (let i = 0; i < coils; i += 1) {
      const from = x + ((springEnd - x) * i) / coils;
      const to = x + ((springEnd - x) * (i + 1)) / coils;
      g.lineBetween(from, midY + (i % 2 ? size * 0.4 : -size * 0.4), to, midY + (i % 2 ? -size * 0.4 : size * 0.4));
    }

    // Back wheel on the right, with streaks when power reaches it.
    const wheelX = r.x + r.w * 0.82;
    g.lineStyle(8, C.metal, 1);
    g.lineBetween(springEnd, midY, wheelX, midY);
    g.lineStyle(7, C.rubber, 1);
    g.strokeCircle(wheelX, midY, size);
    g.fillStyle(C.metal, 1);
    g.fillCircle(wheelX, midY, 6);
    label(wheelX, names.wheel);
    if (result?.power > 0) {
      g.lineStyle(3, C.good, 1);
      [-0.5, 0, 0.5].forEach((k) => {
        const y = midY + size * k;
        g.lineBetween(wheelX + size * 1.2, y, wheelX + size * (1.3 + result.power / 100), y);
      });
    }

    // The lever: pulled toward the grip at one end, let out at the other.
    const pivot = { x: r.x + r.w * 0.56, y: r.y + r.h * 0.07 };
    this._text(pivot.x - 8, pivot.y, names.lever, { fontSize: '12px' }).setOrigin(1, 0.5);
    g.lineStyle(6, C.rubber, 1);
    g.lineBetween(pivot.x, pivot.y, pivot.x + r.w * 0.16, pivot.y);
    g.lineStyle(5, C.light, 1);
    g.lineBetween(pivot.x, pivot.y, pivot.x + r.w * 0.16, pivot.y + r.h * (0.02 + (setting / SETTING_MAX) * 0.1));
  }
}
