/**
 * ShipStagingScene — spaceship quest 3, drop the empty tank (card #601).
 * Preview only; see ShipBenchScene.
 */

import ShipBenchScene, { BENCH_COLORS as C } from './ShipBenchScene.js';
import { SHIP_STAGING_TEXT as T } from '../data/shipText.js';
import { STAGING } from '../systems/shipModel.js';

export const SHIP_STAGING_SCENE_KEY = 'ShipStagingScene';

export default class ShipStagingScene extends ShipBenchScene {
  constructor() {
    super({
      key: SHIP_STAGING_SCENE_KEY,
      quest: 'staging',
      layoutKey: 'shipStagingLayout',
      layoutPath: 'layouts/ship-staging.layout.json',
      text: T,
      reveals: ['just_right', 'extra_parts'],
      meters: [
        { at: 'meter_1', label: T.speed, field: 'speed', full: 130, line: STAGING.speedNeeded, color: C.good },
        { at: 'meter_2', label: T.breaks, field: 'partsThatCanFail', full: 6, color: C.amber },
      ],
    });
  }

  /**
   * Placeholder rocket, one block per stage. After a launch the empty lower
   * stages tumble away and the top one climbs.
   */
  drawPicture(r) {
    const g = this.add.graphics();
    const cx = r.x + r.w / 2;
    const stages = this._setting;
    const flown = this._tested === this._setting;
    const height = r.h * 0.6;
    const width = height * 0.26;
    const each = height / stages;
    const top = r.y + r.h * (flown && stages > 1 ? 0.17 : 0.24);
    g.fillStyle(C.insetEdge, 1);
    g.fillRect(r.x + 8, r.y + r.h - r.h * 0.08, r.w - 16, 3);
    g.fillStyle(0xd9dee4, 1);
    g.fillTriangle(cx - width / 2, top, cx + width / 2, top, cx, top - width * 0.8);
    for (let i = 0; i < stages; i += 1) {
      // Stage 0 is the top one, which stays.
      const dropped = flown && i > 0;
      const x = cx - width / 2 + (dropped ? (i % 2 ? -1 : 1) * width * 2 : 0);
      const y = top + i * each + (dropped ? r.h * 0.1 : 0);
      g.fillStyle(dropped ? 0x8f949b : 0xd9dee4, 1);
      g.fillRect(x, y, width, each - 4);
      g.fillStyle(dropped ? C.panel : C.amber, 1);
      g.fillRect(x + width * 0.22, y + 4, width * 0.56, Math.max(2, each - 12));
    }
    if (flown) {
      const base = top + each - 4;
      g.fillStyle(C.amber, 1);
      g.fillTriangle(cx - width * 0.35, base, cx + width * 0.35, base, cx, base + r.h * 0.12);
    }
    this._add(g);
  }
}
