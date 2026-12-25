/**
 * Reef-side Dock: mount the outboard, swap the propeller and service the fuel line.
 * Everything it does is in RepairRigScene.
 */

import RepairRigScene from './RepairRigScene.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';

export default class MotorboatDemoScene extends RepairRigScene {
  constructor() {
    super('MotorboatDemoScene', 'motorboat', { spawn: 'fromMotorboatStand', backdrop: 0x1c4866 });
  }
}

registerSceneHmr('MotorboatDemoScene', import.meta.hot, MotorboatDemoScene);
