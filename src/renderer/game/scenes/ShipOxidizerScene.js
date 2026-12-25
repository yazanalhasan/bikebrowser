/**
 * ShipOxidizerScene — spaceship quest 2, a rocket brings what it burns with
 * (card #600). Preview only; see ShipBenchScene.
 */

import ShipBenchScene, { BENCH_COLORS as C } from './ShipBenchScene.js';
import { SHIP_OXIDIZER_TEXT } from '../data/shipText.js';

export const SHIP_OXIDIZER_SCENE_KEY = 'ShipOxidizerScene';
const OXIDIZER_BLUE = 0x6fb6e8;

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

  /** Placeholder ship in space, with its two tanks. The flame is as long as the last test's push. */
  drawPicture(r) {
    const g = this.add.graphics();
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const h = r.h * 0.3;
    const len = h * 2.6;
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
    // Two tanks: the fuel is always loaded, the oxidizer follows the slider.
    const tankW = len * 0.31;
    const fuelX = left + len * 0.05;
    const oxX = left + len * 0.4;
    for (const [x, share, color] of [[fuelX, 1, C.amber], [oxX, this._setting / 10, OXIDIZER_BLUE]]) {
      g.fillStyle(C.panel, 1);
      g.fillRect(x, cy - h * 0.3, tankW, h * 0.6);
      g.fillStyle(color, 1);
      g.fillRect(x, cy - h * 0.3, tankW * share, h * 0.6);
    }
    // A line from each name to its tank: oxidizer above the ship, fuel below.
    g.fillStyle(OXIDIZER_BLUE, 1);
    g.fillRect(oxX + tankW / 2 - 1, cy - h / 2 - 6, 2, h * 0.2 + 6);
    g.fillStyle(C.amber, 1);
    g.fillRect(fuelX + tankW / 2 - 1, cy + h * 0.3, 2, h * 0.2 + 6);
    const push = this._tested === this._setting ? this._lastReading().thrust : 0;
    if (push > 0) {
      const flame = (r.w / 2 - len / 2 - 24) * (push / 100);
      const nozzle = left - h * 0.3;
      g.fillStyle(C.amber, 1);
      g.fillTriangle(nozzle, cy - h * 0.35, nozzle, cy + h * 0.35, nozzle - flame, cy);
    }
    this._add(g);
    const T = SHIP_OXIDIZER_TEXT;
    const name = { fontSize: '13px', fontStyle: 'bold' };
    this._text(oxX + tankW / 2, cy - h / 2 - 7, T.oxidizerTank, { ...name, color: '#8fd0ff' }).setOrigin(0.5, 1);
    this._text(fuelX + tankW / 2, cy + h / 2 + 7, T.fuelTank, { ...name, color: '#f7c561' }).setOrigin(0.5, 0);
  }

  debugState() {
    return { ...super.debugState(), tanks: { fuel: 1, oxidizer: this._setting / 10 } };
  }
}
