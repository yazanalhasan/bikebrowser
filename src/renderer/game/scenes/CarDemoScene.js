/**
 * Salt-flat Garage: fill and bleed the cooling system, replace brake pads,
 * fit a make-believe electric kit. Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class CarDemoScene extends RepairRigScene {
  constructor() {
    super('CarDemoScene', 'car', { spawn: 'fromCarStand', backdrop: 0x4a4434 });
  }
}

registerSceneHmr('CarDemoScene', import.meta.hot, CarDemoScene);
