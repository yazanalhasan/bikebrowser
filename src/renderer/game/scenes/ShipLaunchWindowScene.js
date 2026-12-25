/**
 * ShipLaunchWindowScene — spaceship quest 6, wait for Mars (card #604).
 * A moving picture of Earth, Mars and the ship's path. Preview only; see
 * ShipBenchScene.
 */

import ShipBenchScene, { BENCH_COLORS as C } from './ShipBenchScene.js';
import { SHIP_LAUNCH_WINDOW_TEXT as T } from '../data/shipText.js';
import { LAUNCH_WINDOW, readLaunchWindow } from '../systems/shipModel.js';

export const SHIP_LAUNCH_WINDOW_SCENE_KEY = 'ShipLaunchWindowScene';

const FLIGHT_MS = 1400;
/** The launch day in the middle of the window. */
const MIDDLE = (LAUNCH_WINDOW.min + LAUNCH_WINDOW.max) / 2;
/** Picture angles in radians. A drawing, not an orbit calculation. */
const EARTH_PER_DAY = 0.12;
const MARS_TRAVEL = 1.9;
const MARS_PER_DAY_OFF = 0.24;

export default class ShipLaunchWindowScene extends ShipBenchScene {
  constructor() {
    super({
      key: SHIP_LAUNCH_WINDOW_SCENE_KEY,
      quest: 'launchWindow',
      layoutKey: 'shipLaunchWindowLayout',
      layoutPath: 'layouts/ship-launchwindow.layout.json',
      text: T,
      reveals: ['too_early', 'too_late'],
      meters: [{
        at: 'meter_1', label: T.reach, field: 'reaches', show: (r) => (r.reaches ? T.yes : T.no),
      }],
    });
  }

  init(data) {
    super.init(data);
    this._flight = 1;
  }

  onTested() { this._flight = 0; }

  update(time, delta) {
    super.update(time, delta);
    if (this._flight >= 1) return;
    this._flight = Math.min(1, this._flight + delta / FLIGHT_MS);
    this._drawSky();
  }

  drawPicture(r) {
    this._sky = { r, g: this._add(this.add.graphics()) };
    this._sky.earthLabel = this._text(0, 0, T.earth, { fontSize: '12px', color: C.cream });
    this._sky.marsLabel = this._text(0, 0, T.mars, { fontSize: '12px', color: C.cream });
    // A key in the corner names the white dot and the dotted line.
    this._sky.key = [T.shipKey, T.pathKey].map(
      (words, i) => this._text(r.x + 24, r.y + 8 + i * 18, words, { fontSize: '13px' }),
    );
    this._drawSky();
  }

  /**
   * Where everything is, `flight` of the way there. The ship always arrives
   * half a turn from where it left; only in the window is Mars there too.
   */
  _positions(flight = this._flight) {
    const { r } = this._sky;
    const flown = this._tested === this._setting;
    const f = flown ? flight : 0;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const far = r.h * 0.37;
    const near = far * 0.62;
    const at = (angle, radius) => ({ x: cx + Math.cos(angle) * radius, y: cy - Math.sin(angle) * radius });
    const start = Math.PI + (this._setting - MIDDLE) * EARTH_PER_DAY;
    const meet = start + Math.PI;
    // Early: Mars has not got there yet. Late: it has moved on. It depends on
    // the day alone, so Mars does not jump when the launch button is pressed.
    const gap = readLaunchWindow(this._setting).reaches ? 0 : (this._setting - MIDDLE) * MARS_PER_DAY_OFF;
    const marsEnd = meet + gap;
    const path = (p) => at(start + Math.PI * p, near + (far - near) * p);
    return {
      cx, cy, near, far, flown, f, path,
      earth: at(start + f * MARS_TRAVEL * 2.4, near),
      mars: at(marsEnd - MARS_TRAVEL * (1 - f), far),
      ship: flown ? path(f) : null,
    };
  }

  _drawSky() {
    const { g, earthLabel, marsLabel } = this._sky;
    const p = this._positions();
    g.clear();
    g.lineStyle(2, C.insetEdge, 1);
    g.strokeCircle(p.cx, p.cy, p.near);
    g.strokeCircle(p.cx, p.cy, p.far);
    g.fillStyle(0xffd27a, 1);
    g.fillCircle(p.cx, p.cy, p.near * 0.16);
    if (p.flown) {
      g.fillStyle(C.amber, 1);
      for (let i = 1; i <= 20 * p.f; i += 1) {
        const dot = p.path(i / 20);
        g.fillCircle(dot.x, dot.y, 2);
      }
      g.fillStyle(0xd9dee4, 1);
      const [shipKey, pathKey] = this._sky.key;
      g.fillCircle(shipKey.x - 11, shipKey.y + shipKey.height / 2, 5);
      g.fillStyle(C.amber, 1);
      for (let i = 0; i < 3; i += 1) g.fillCircle(pathKey.x - 17 + i * 6, pathKey.y + pathKey.height / 2, 2);
    }
    g.fillStyle(0x6fb6e8, 1);
    g.fillCircle(p.earth.x, p.earth.y, 8);
    g.fillStyle(0xe2603f, 1);
    g.fillCircle(p.mars.x, p.mars.y, 7);
    // The ship goes on top, so it still shows when it reaches Mars.
    if (p.flown) {
      g.fillStyle(0xd9dee4, 1);
      g.fillCircle(p.ship.x, p.ship.y, 4);
    }
    for (const label of this._sky.key) label.setVisible(p.flown);
    earthLabel.setPosition(p.earth.x + 9, p.earth.y + 4);
    marsLabel.setPosition(p.mars.x + 9, p.mars.y - 16);
  }

  debugState() {
    const sky = this._positions();
    return {
      ...super.debugState(), flight: this._flight, ship: sky.ship, mars: sky.mars,
      marsStart: this._positions(0).mars,
      key: this._sky.key.filter((label) => label.visible).map((label) => label.text),
    };
  }
}
