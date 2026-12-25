/**
 * ShipHeatShieldScene — spaceship quest 4, the hot way home (card #602).
 * The shield here is the wearing-away (ablative) kind. Preview only; see
 * ShipBenchScene.
 */

import ShipBenchScene, { BENCH_COLORS as C } from './ShipBenchScene.js';
import { SHIP_HEAT_SHIELD_TEXT as T } from '../data/shipText.js';
import { HEAT_SHIELD } from '../systems/shipModel.js';

export const SHIP_HEAT_SHIELD_SCENE_KEY = 'ShipHeatShieldScene';

export default class ShipHeatShieldScene extends ShipBenchScene {
  constructor() {
    super({
      key: SHIP_HEAT_SHIELD_SCENE_KEY,
      quest: 'heatShield',
      layoutKey: 'shipHeatShieldLayout',
      layoutPath: 'layouts/ship-heatshield.layout.json',
      text: T,
      reveals: ['just_right', 'too_heavy'],
      meters: [
        { at: 'meter_1', label: T.heat, field: 'heat', full: 100, line: 40, color: 0xe2603f },
        {
          at: 'meter_2', label: T.weight, field: 'weight', full: 100,
          // The most a shield can weigh and still be light enough.
          line: (HEAT_SHIELD.wornByReentry + HEAT_SHIELD.spareMax + 0.5) * HEAT_SHIELD.weightPerStep,
          color: C.amber,
        },
      ],
    });
  }

  /**
   * Placeholder capsule, blunt side down. Before a test the shield is as thick
   * as the slider; after one it is charred and thinner by what wore away.
   */
  drawPicture(r) {
    const g = this.add.graphics();
    const cx = r.x + r.w / 2;
    const w = Math.min(r.w * 0.4, r.h * 0.9);
    const nose = r.y + r.h * 0.14;
    const floor = r.y + r.h * 0.64;
    const step = r.h * 0.022;
    const flown = this._tested === this._setting;
    const reading = flown ? this._lastReading() : null;
    const thickness = flown ? reading.left : this._setting;
    const through = flown && reading.left < 1;
    if (flown) {
      g.fillStyle(0xe2603f, 0.45);
      g.fillEllipse(cx, floor + step * this._setting * 0.5, w * 1.35, r.h * 0.3);
    }
    g.fillStyle(through ? 0xe2603f : 0xd9dee4, 1);
    g.fillTriangle(cx - w / 2, floor, cx + w / 2, floor, cx, nose);
    g.fillStyle(C.panel, 1);
    g.fillCircle(cx, floor - (floor - nose) * 0.35, w * 0.07);
    if (thickness > 0) {
      g.fillStyle(flown ? 0x3a2a24 : 0xa9744f, 1);
      g.fillRect(cx - w / 2, floor, w, thickness * step);
    }
    this._add(g);
  }
}
