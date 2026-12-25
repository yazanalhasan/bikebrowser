/**
 * ShipHeatShieldScene — spaceship quest 4, the hot way home (card #602).
 * The shield here is the wearing-away (ablative) kind. Preview only; see
 * ShipBenchScene.
 */

import Phaser from 'phaser';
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
   * Placeholder capsule, shield side down, with the shield named. Before a test the shield is as thick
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
    // A cone with a flat hatch end and a window, sitting on a rounded shield.
    const points = (list) => list.map(([x, y]) => new Phaser.Math.Vector2(x, y));
    const tall = floor - nose;
    g.fillStyle(through ? 0xe2603f : 0xd9dee4, 1);
    g.fillPoints(points([
      [cx - w * 0.12, nose], [cx + w * 0.12, nose], [cx + w / 2, floor], [cx - w / 2, floor],
    ]), true);
    g.fillRect(cx - w * 0.08, nose - tall * 0.08, w * 0.16, tall * 0.08);
    g.fillStyle(C.panel, 1);
    g.fillCircle(cx, floor - tall * 0.5, w * 0.09);
    g.lineStyle(2, 0x8f949b, 1);
    g.strokeCircle(cx, floor - tall * 0.5, w * 0.09);
    // The shield bulges down in the middle. With none on, its place is outlined.
    const curve = (depth) => points([
      [cx - w / 2, floor], [cx + w / 2, floor], [cx + w * 0.4, floor + depth * 0.65],
      [cx + w * 0.2, floor + depth], [cx - w * 0.2, floor + depth], [cx - w * 0.4, floor + depth * 0.65],
    ]);
    const depth = thickness * step;
    if (thickness > 0) {
      g.fillStyle(flown ? 0x3a2a24 : 0xa9744f, 1);
      g.fillPoints(curve(depth), true);
    } else {
      g.lineStyle(2, 0xa9744f, 1);
      g.strokePoints(curve(step * 4), true, true);
    }
    const tipY = floor + Math.max(depth, step * 4) / 2;
    const labelX = cx + w / 2 + 18;
    g.lineStyle(2, 0xf1e3c4, 1);
    g.lineBetween(cx + w * 0.3, tipY, labelX - 4, tipY);
    this._add(g);
    this._text(labelX, tipY, T.shieldLabel, { fontSize: '13px', fontStyle: 'bold' }).setOrigin(0, 0.5);
  }
}
