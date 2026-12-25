/**
 * Coastal Boatyard: caulk the seams, rig the sail and patch the hull.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class DhowDemoScene extends RepairRigScene {
  constructor() {
    super('DhowDemoScene', 'dhow', { spawn: 'fromDhowStand', backdrop: 0x1f4a52 });
  }
}

registerSceneHmr('DhowDemoScene', import.meta.hot, DhowDemoScene);
