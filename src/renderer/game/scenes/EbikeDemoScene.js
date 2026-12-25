/**
 * Andes Workshop: swap a battery pack, fit a cargo rack, replace a brake
 * cable. Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class EbikeDemoScene extends RepairRigScene {
  constructor() {
    super('EbikeDemoScene', 'ebike', { spawn: 'fromEbikeStand', backdrop: 0x22303a });
  }
}

registerSceneHmr('EbikeDemoScene', import.meta.hot, EbikeDemoScene);
