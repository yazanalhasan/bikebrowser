/**
 * Highland Hangar: change a tire, patch the wing and change the oil.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class AirplaneDemoScene extends RepairRigScene {
  constructor() {
    super('AirplaneDemoScene', 'airplane', { spawn: 'fromAirplaneStand', backdrop: 0x3a4a5a });
  }
}

registerSceneHmr('AirplaneDemoScene', import.meta.hot, AirplaneDemoScene);
