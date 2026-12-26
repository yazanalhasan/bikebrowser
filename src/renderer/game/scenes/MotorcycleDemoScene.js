/**
 * Steppe Workshop: air filter, chain tension and brake bleeding.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class MotorcycleDemoScene extends RepairRigScene {
  constructor() {
    super('MotorcycleDemoScene', 'motorcycle', { spawn: 'fromMotorcycleStand', backdrop: 0x4a4a2c });
  }
}

registerSceneHmr('MotorcycleDemoScene', import.meta.hot, MotorcycleDemoScene);
