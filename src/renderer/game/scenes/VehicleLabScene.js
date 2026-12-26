/**
 * VehicleLabScene — the shared planner for every Act 2 vehicle tier.
 * Opens the next unfinished bench for a tier, in ladder order.
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText, expandSmallTapTargets } from '../systems/phoneReadable.js';
import { ladderStatus, isTierUnlocked, LADDER_LABELS } from '../systems/vehicleLadder.js';
import { MOTORCYCLE_SYSTEMS, systemProgress } from '../systems/motorcycleBench.js';
import { CAR_SCENES } from '../systems/carQuests/index.js';
import { isCarQuestDone, getCarState } from '../systems/carModel.js';
import { nextBoatQuest } from '../systems/boatProgress.js';
import { PLANE_QUEST_IDS } from '../systems/planeFlight.js';
import { getPlaneState } from '../systems/planeProgress.js';
import { PLANE_SCENE_KEYS } from '../systems/planeQuest.js';
import { SHIP_QUEST_IDS, questProgress as shipQuestProgress } from '../systems/shipProgress.js';
import { carSceneKey } from './CarQuestScene.js';

const SCENE_KEY = 'VehicleLabScene';
const LAYOUT_KEY = 'vehicleLabLayout';
const C = Object.freeze({
  back: 0x120c08, panel: 0x2b1d14, edge: 0x5b3a22, chip: 0x4a3322, locked: 0x3a3028,
  cream: '#f1e3c4', gold: '#ffd27a', dim: '#c4ad86', good: '#9be07a',
});

const MOTO_SCENES = Object.freeze({
  steering: 'MotoSteeringScene',
  clutch: 'MotoClutchScene',
  balancer: 'MotoBalancerScene',
  swingarm: 'MotoChainScene',
  countersteer: 'MotoCountersteerScene',
});

const SHIP_SCENES = Object.freeze({
  propellant: 'ShipPropellantScene',
  oxidizer: 'ShipOxidizerScene',
  staging: 'ShipStagingScene',
  heatShield: 'ShipHeatShieldScene',
  launchWindow: 'ShipLaunchWindowScene',
});

export default class VehicleLabScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || 'ZuzuGarageScene';
  }

  preload() {
    this.load.json(LAYOUT_KEY, 'layouts/vehicle-lab.layout.json');
  }

  create() {
    const cam = this.cameras.main;
    this.registry.set('activeSceneKey', SCENE_KEY);
    this.registry.set('sceneOwnsHud', true);
    this.leaveSceneLabel = 'Back to Garage';
    this._design = loadResponsiveLayout(this, LAYOUT_KEY);
    this.layout = this._design.objects;
    if (Math.min(cam.width, cam.height) < 500) {
      enforceReadableText(this, overlayCameraFit({
        camWidth: cam.width, camHeight: cam.height,
        designWidth: this._design.designWidth, designHeight: this._design.designHeight,
      }).zoom || 1);
    }
    cam.setBackgroundColor(C.back);
    applyOverlayCameraFit(this, this._design);
    this._draw();
    this.input.keyboard?.on('keydown', (e) => { if (e.key === 'Escape') this._close(); });
    this.scale.on('resize', this._refit, this);
    this.events.on('resume', () => {
      this.registry.set('activeSceneKey', SCENE_KEY);
      this.registry.set('sceneOwnsHud', true);
      this._draw();
    });
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._refit, this);
      this.registry.set('sceneOwnsHud', false);
    });
  }

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const now = loadResponsiveLayout(this, LAYOUT_KEY);
    if (now.portrait !== this._design.portrait) {
      this.scene.restart({ returnSceneKey: this._returnSceneKey });
      return;
    }
    applyOverlayCameraFit(this, this._design);
  }

  leaveScene() {
    this._close();
    return true;
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _draw() {
    this.children.removeAll();
    const L = this.layout;
    this.add.rectangle(L.panel.x + L.panel.w / 2, L.panel.y + L.panel.h / 2, L.panel.w, L.panel.h, C.panel)
      .setStrokeStyle(2, C.edge);
    this.add.text(L.title.x, L.title.y, 'Vehicle Lab', {
      fontFamily: 'sans-serif', fontSize: '22px', color: C.gold, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.circle(L.close.x, L.close.y, L.close.r, C.chip).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this._close());
    this.add.text(L.close.x, L.close.y, 'X', {
      fontFamily: 'sans-serif', fontSize: '16px', color: C.cream, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(L.hint.x, L.hint.y, 'Build in order: bike, e-bike, motorcycle, car, boat, plane, then spacecraft.', {
      fontFamily: 'sans-serif', fontSize: '14px', color: C.dim, wordWrap: { width: L.hint.w }, align: 'center',
    }).setOrigin(0.5);

    ladderStatus(this._gs()).forEach((row, i) => {
      const box = L[`row_${i}`];
      const fill = row.unlocked ? C.chip : C.locked;
      this.add.rectangle(box.x, box.y, box.w, box.h, fill).setStrokeStyle(2, C.edge)
        .setInteractive({ useHandCursor: row.unlocked })
        .on('pointerdown', () => { if (row.unlocked) this._open(row.tier); });
      const status = !row.unlocked ? 'Locked' : row.complete ? 'Done' : 'Open';
      this.add.text(box.x, box.y, `${row.label}  ·  ${status}`, {
        fontFamily: 'sans-serif', fontSize: '16px', color: row.complete ? C.good : C.cream, fontStyle: 'bold',
      }).setOrigin(0.5);
    });

    this.add.text(L.footer.x, L.footer.y, 'Repair stands in the garage open with the same ladder.', {
      fontFamily: 'sans-serif', fontSize: '13px', color: C.dim,
    }).setOrigin(0.5);
    if (Math.min(this.cameras.main.width, this.cameras.main.height) < 500) {
      expandSmallTapTargets(this, this.cameras.main.zoom || 1);
    }
  }

  _open(tier) {
    if (!isTierUnlocked(tier, this._gs())) return;
    const launch = (key, data = {}) => {
      this.scene.pause(SCENE_KEY);
      this.scene.launch(key, { ...data, returnSceneKey: SCENE_KEY });
    };
    if (tier === 'bike') {
      this.scene.stop(SCENE_KEY);
      this.scene.start('BicycleDemoScene');
      return;
    }
    if (tier === 'ebike') {
      this.scene.stop(SCENE_KEY);
      this.scene.start('EbikeBenchScene');
      return;
    }
    if (tier === 'motorcycle') {
      const next = MOTORCYCLE_SYSTEMS.find((s) => !systemProgress(this._gs(), s.id).done);
      launch(MOTO_SCENES[next?.id || 'steering']);
      return;
    }
    if (tier === 'car') {
      const state = this._gs();
      const next = CAR_SCENES.find((d) => {
        if (d.id === 'dream') return !getCarState(state).frame;
        if (d.id === 'aero') return getCarState(state).shape === null;
        return !isCarQuestDone(state, d.id);
      }) || CAR_SCENES[0];
      launch(carSceneKey(next.id));
      return;
    }
    if (tier === 'boat') {
      launch('BoatQuestScene', { questId: nextBoatQuest(this._gs()) || 'hull' });
      return;
    }
    if (tier === 'plane') {
      const plane = getPlaneState(this._gs());
      const next = PLANE_QUEST_IDS.find((id) => !plane.quests[id]?.done) || 'runway';
      launch(PLANE_SCENE_KEYS[next]);
      return;
    }
    if (tier === 'spacecraft') {
      const next = SHIP_QUEST_IDS.find((id) => !shipQuestProgress(this._gs(), id).named) || 'propellant';
      launch(SHIP_SCENES[next]);
    }
  }

  _close() {
    this.scene.stop(SCENE_KEY);
    if (this._returnSceneKey && this.scene.get(this._returnSceneKey)) {
      this.scene.start(this._returnSceneKey);
    }
  }
}

export { LADDER_LABELS };
