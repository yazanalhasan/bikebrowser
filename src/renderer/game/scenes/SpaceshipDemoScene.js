/**
 * Launch-pad Assembly Bay: a make-believe heat tile, propellant line and life-support cartridge.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class SpaceshipDemoScene extends RepairRigScene {
  constructor() {
    super('SpaceshipDemoScene', 'spaceship', { spawn: 'fromSpaceshipStand', backdrop: 0x17162f });
  }
}

registerSceneHmr('SpaceshipDemoScene', import.meta.hot, SpaceshipDemoScene);
