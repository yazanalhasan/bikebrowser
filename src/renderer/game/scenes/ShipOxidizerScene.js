/**
 * ShipOxidizerScene — spaceship quest 2, a rocket brings what it burns with
 * (card #600). Preview only; see ShipBenchScene.
 */

import ShipBenchScene, { BENCH_COLORS as C } from './ShipBenchScene.js';
import { SHIP_OXIDIZER_TEXT } from '../data/shipText.js';

export const SHIP_OXIDIZER_SCENE_KEY = 'ShipOxidizerScene';

export default class ShipOxidizerScene extends ShipBenchScene {
  constructor() {
    super({
      key: SHIP_OXIDIZER_SCENE_KEY,
      quest: 'oxidizer',
      layoutKey: 'shipOxidizerLayout',
      layoutPath: 'layouts/ship-oxidizer.layout.json',
      text: SHIP_OXIDIZER_TEXT,
      reveals: ['too_little', 'just_right', 'too_much'],
      meters: [{ at: 'meter_1', label: SHIP_OXIDIZER_TEXT.push, field: 'thrust', full: 100, color: C.amber }],
    });
  }

  /** Placeholder ship in space. The flame is as long as the last test's push. */
  drawPicture(r) {
    const g = this.add.graphics();
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const h = r.h * 0.3;
    const len = h * 2.2;
    g.fillStyle(0xfff1b8, 1);
    for (let i = 0; i < 24; i += 1) {
      g.fillRect(r.x + 8 + ((i * 97) % (r.w - 16)), r.y + 8 + ((i * 53) % (r.h - 16)), 2, 2);
    }
    const left = cx - len / 2;
    g.fillStyle(0xd9dee4, 1);
    g.fillRect(left, cy - h / 2, len * 0.75, h);
    g.fillTriangle(left + len * 0.75, cy - h / 2, left + len * 0.75, cy + h / 2, left + len, cy);
    g.fillStyle(0x8f949b, 1);
    g.fillTriangle(left, cy - h * 0.3, left - h * 0.3, cy - h * 0.45, left - h * 0.3, cy + h * 0.45);
    g.fillTriangle(left, cy - h * 0.3, left, cy + h * 0.3, left - h * 0.3, cy + h * 0.45);
    // The oxidizer tank fills with the slider.
    const tankW = len * 0.55;
    g.fillStyle(C.panel, 1);
    g.fillRect(left + len * 0.1, cy - h * 0.25, tankW, h * 0.5);
    g.fillStyle(0x6fb6e8, 1);
    g.fillRect(left + len * 0.1, cy - h * 0.25, tankW * (this._setting / 10), h * 0.5);
    const push = this._tested === this._setting ? this._lastReading().thrust : 0;
    if (push > 0) {
      const flame = (r.w / 2 - len / 2 - 24) * (push / 100);
      const nozzle = left - h * 0.3;
      g.fillStyle(C.amber, 1);
      g.fillTriangle(nozzle, cy - h * 0.35, nozzle, cy + h * 0.35, nozzle - flame, cy);
    }
    this._add(g);
  }
}
