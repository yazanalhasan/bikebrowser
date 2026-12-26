/**
 * Bike Practice Corner: patch a flat, adjust the brakes, true a wheel.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class BicycleDemoScene extends RepairRigScene {
  constructor() {
    super('BicycleDemoScene', 'bicycle');
  }
}

registerSceneHmr('BicycleDemoScene', import.meta.hot, BicycleDemoScene);
