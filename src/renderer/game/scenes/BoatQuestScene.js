/**
 * BoatQuestScene — one dhow tradeoff bench. Quest id comes from launch data.
 * Positions: public/layouts/boat-quest.layout.json.
 */

import Phaser from 'phaser';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { applyOverlayCameraFit, overlayCameraFit } from '../utils/overlayCameraFit.js';
import { enforceReadableText, expandSmallTapTargets } from '../systems/phoneReadable.js';
import { getBoatQuest, SETTING_MIN, SETTING_MAX } from '../systems/boatModel.js';
import {
  questProgress, recordPrediction, recordTest, recordName, nextBoatQuest,
} from '../systems/boatProgress.js';
import { persistPlayState } from '../systems/playPersist.js';
import { BOAT_TEXT, BOAT_UI } from '../data/boatText.js';
import { isTierUnlocked } from '../systems/vehicleLadder.js';

const SCENE_KEY = 'BoatQuestScene';
const LAYOUT_KEY = 'boatQuestLayout';
const C = Object.freeze({
  back: 0x120c08, panel: 0x2b1d14, edge: 0x5b3a22, chip: 0x4a3322, chipEdge: 0x7a5636,
  cream: '#f1e3c4', gold: '#ffd27a', good: '#9be07a',
});

export default class BoatQuestScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEY });
  }

  init(data) {
    this._returnSceneKey = data?.returnSceneKey || 'VehicleLabScene';
    this._questId = data?.questId || nextBoatQuest(this.registry.get('gameState') || {}) || 'hull';
    this._setting = 5;
    this._wrongName = false;
  }

  preload() {
    this.load.json(LAYOUT_KEY, 'layouts/boat-quest.layout.json');
  }

  create() {
    const cam = this.cameras.main;
    this.registry.set('activeSceneKey', SCENE_KEY);
    this.registry.set('sceneOwnsHud', true);
    this.leaveSceneLabel = 'Back to Vehicle Lab';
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
    this.input.keyboard?.on('keydown', this._onKey, this);
    this.scale.on('resize', this._refit, this);
    this.events.once('shutdown', () => {
      this.input.keyboard?.off('keydown', this._onKey, this);
      this.scale.off('resize', this._refit, this);
      const lab = this.scene.get('VehicleLabScene');
      if (!lab?.scene?.isPaused() && !lab?.scene?.isActive()) {
        this.registry.set('sceneOwnsHud', false);
      }
    });
  }

  _refit() {
    const cam = this.cameras?.main;
    if (!cam || !this._design) return;
    const now = loadResponsiveLayout(this, LAYOUT_KEY);
    if (now.portrait !== this._design.portrait
      || Boolean(now.compact) !== Boolean(this._design.compact)) {
      this.scene.restart({ questId: this._questId, returnSceneKey: this._returnSceneKey });
      return;
    }
    applyOverlayCameraFit(this, this._design);
  }

  leaveScene() {
    this._close();
    return true;
  }

  _gs() { return this.registry.get('gameState') || {}; }

  _commit(next) { persistPlayState(this, next); }

  _draw() {
    this.children.removeAll();
    const L = this.layout;
    const quest = getBoatQuest(this._questId);
    const words = BOAT_TEXT[this._questId];
    const progress = questProgress(this._gs(), this._questId);
    this.add.rectangle(L.panel.x + L.panel.w / 2, L.panel.y + L.panel.h / 2, L.panel.w, L.panel.h, C.panel)
      .setStrokeStyle(2, C.edge);
    this.add.text(L.title.x, L.title.y, words.title, {
      fontFamily: 'sans-serif', fontSize: '22px', color: C.gold, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.circle(L.close.x, L.close.y, L.close.r, C.chip).setStrokeStyle(2, C.chipEdge)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this._close());
    this.add.text(L.close.x, L.close.y, 'X', {
      fontFamily: 'sans-serif', fontSize: '16px', color: C.cream, fontStyle: 'bold',
    }).setOrigin(0.5);

    if (!isTierUnlocked('boat', this._gs())) {
      this.add.text(L.story.x, L.story.y, BOAT_UI.locked, {
        fontFamily: 'sans-serif', fontSize: '16px', color: C.cream, wordWrap: { width: L.story.w }, align: 'center',
      }).setOrigin(0.5, 0);
      return;
    }

    this.add.text(L.story.x, L.story.y, words.story, {
      fontFamily: 'sans-serif', fontSize: '15px', color: C.cream, wordWrap: { width: L.story.w }, align: 'center',
    }).setOrigin(0.5, 0);

    this._drawBoat(L.field, quest.run(this._setting));

    this.add.text(L.slider_label.x, L.slider_label.y, `${words.slider}: ${this._setting}`, {
      fontFamily: 'sans-serif', fontSize: '14px', color: C.cream,
    }).setOrigin(0.5);
    const track = this.add.rectangle(
      L.slider.x + L.slider.w / 2, L.slider.y + L.slider.h / 2, L.slider.w, L.slider.h, 0x241811,
    ).setInteractive({ useHandCursor: true });
    track.on('pointerdown', (p) => this._slide(p));
    const knobX = L.slider.x + ((this._setting - SETTING_MIN) / (SETTING_MAX - SETTING_MIN)) * L.slider.w;
    this.add.circle(knobX, L.slider.y + L.slider.h / 2, L.slider.knobR, 0xf2a93b);

    if (progress.step === 'predict' || progress.step === 'name') {
      const map = progress.step === 'predict' ? words.predictions : words.names;
      const ids = progress.step === 'predict' ? quest.predictions : quest.names;
      this.add.text(L.question.x, L.question.y, progress.step === 'predict' ? 'Guess first.' : this._wrongName ? BOAT_UI.tryAgain : 'Name what the runs showed.', {
        fontFamily: 'sans-serif', fontSize: '15px', color: C.gold,
      }).setOrigin(0.5);
      ids.forEach((id, i) => {
        const box = L[`choice_${i}`];
        this.add.rectangle(box.x, box.y, box.w, box.h, C.chip).setStrokeStyle(2, C.chipEdge)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this._choose(id));
        this.add.text(box.x, box.y, map[id], {
          fontFamily: 'sans-serif', fontSize: '14px', color: C.cream, wordWrap: { width: box.w - 16 }, align: 'center',
        }).setOrigin(0.5);
      });
    } else {
      const last = progress.runs.length ? quest.run(progress.runs[progress.runs.length - 1]) : null;
      this.add.text(L.result.x, L.result.y, last ? words.outcomes[last.outcome] : 'Move the slider, then try it.', {
        fontFamily: 'sans-serif', fontSize: '15px', color: C.cream, wordWrap: { width: L.result.w }, align: 'center',
      }).setOrigin(0.5);
      if (progress.step === 'test') {
        const a = L.action;
        this.add.rectangle(a.x, a.y, a.w, a.h, C.chip).setStrokeStyle(2, C.chipEdge)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this._test());
        this.add.text(a.x, a.y, BOAT_UI.test, {
          fontFamily: 'sans-serif', fontSize: '16px', color: C.cream, fontStyle: 'bold',
        }).setOrigin(0.5);
      }
      if (progress.step === 'done') {
        const next = nextBoatQuest(this._gs());
        const a = L.action;
        this.add.rectangle(a.x, a.y, a.w, a.h, C.chip).setStrokeStyle(2, C.chipEdge)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => (next ? this.scene.restart({ questId: next, returnSceneKey: this._returnSceneKey }) : this._close()));
        this.add.text(a.x, a.y, next ? BOAT_UI.next : 'Boat finished', {
          fontFamily: 'sans-serif', fontSize: '16px', color: C.good, fontStyle: 'bold',
        }).setOrigin(0.5);
      }
    }
    if (Math.min(this.cameras.main.width, this.cameras.main.height) < 500) {
      expandSmallTapTargets(this, this.cameras.main.zoom || 1);
    }
  }

  _drawBoat(field, result) {
    const g = this.add.graphics();
    g.fillStyle(0x1f4a6a, 1);
    g.fillRect(field.x, field.y, field.w, field.h);
    const cx = field.x + field.w / 2;
    const cy = field.y + field.h * 0.62;
    const wide = 40 + this._setting * 8;
    g.fillStyle(0xc4a574, 1);
    g.fillTriangle(cx - wide, cy, cx + wide, cy, cx, cy + 28);
    g.lineStyle(3, 0xf1e3c4, 1);
    g.strokeTriangle(cx - wide, cy, cx + wide, cy, cx, cy + 28);
    if (result?.outcome === 'tips' || result?.outcome === 'gust_tip' || result?.outcome === 'too_low') {
      g.lineStyle(2, 0xe0624a, 1);
      g.strokeCircle(cx, cy, wide + 8);
    }
  }

  _slide(pointer) {
    const L = this.layout.slider;
    const t = Phaser.Math.Clamp((pointer.worldX - L.x) / L.w, 0, 1);
    this._setting = Math.round(SETTING_MIN + t * (SETTING_MAX - SETTING_MIN));
    this._draw();
  }

  _choose(id) {
    const progress = questProgress(this._gs(), this._questId);
    const result = progress.step === 'predict'
      ? recordPrediction(this._gs(), this._questId, id)
      : recordName(this._gs(), this._questId, id);
    if (result.ok) this._commit(result.state);
    this._wrongName = progress.step === 'name' && !result.ok;
    this._draw();
  }

  _test() {
    const result = recordTest(this._gs(), this._questId, this._setting);
    if (result.ok) this._commit(result.state);
    this._draw();
  }

  _close() {
    this.scene.stop(SCENE_KEY);
    if (this._returnSceneKey) this.scene.resume(this._returnSceneKey);
  }

  _onKey(event) {
    if (event.key === 'Escape') this._close();
    if (event.key === 'ArrowLeft') { this._setting = Math.max(SETTING_MIN, this._setting - 1); this._draw(); }
    if (event.key === 'ArrowRight') { this._setting = Math.min(SETTING_MAX, this._setting + 1); this._draw(); }
    if (event.key === 'Enter' && questProgress(this._gs(), this._questId).step === 'test') this._test();
  }
}
