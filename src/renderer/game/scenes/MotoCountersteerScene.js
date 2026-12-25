/**
 * MotoCountersteerScene — the countersteering challenge (#584). No slider:
 * two grips to push. A push plays in slow motion: the front wheel points the
 * other way for a moment, the tires roll out from under the rider, the bike
 * leans, then it turns.
 *
 * Two rounds, a left bend and then a right bend; naming comes after both.
 * Shell, loop and preview rules: MotoBenchScene.js.
 */

import Phaser from 'phaser';
import MotoBenchScene, { C } from './MotoBenchScene.js';
import { countersteerResult, recordTest } from '../systems/motorcycleBench.js';
import { rearBikeParts } from '../systems/motoRearBike.js';
import { MOTORCYCLE_SYSTEM_TEXT, MOTO_COUNTERSTEER_TEXT as T } from '../data/motorcycleText.js';

/** One stage of the slow motion, in milliseconds. */
const STAGE_MS = 1000;

export default class MotoCountersteerScene extends MotoBenchScene {
  constructor() {
    super({
      key: 'MotoCountersteerScene',
      systemId: 'countersteer',
      text: T,
      layoutKey: 'motoCountersteerLayout',
      layoutPath: 'layouts/moto-countersteer.layout.json',
    });
  }

  init(data) {
    super.init(data);
    this._round = data?.round ?? 1;
    this._bothRidden = data?.bothRidden ?? false;
    this._anim = null;
    // The last push stays on screen, so there is something to look at while reading.
    this._held = data?.held ?? null;
  }

  update() {
    if (this._anim) {
      const stage = Math.floor((this.time.now - this._anim.start) / STAGE_MS);
      if (stage >= T.steps.length) this._finishPush();
      else if (stage !== this._anim.stage) this._showStage(stage);
    }
    super.update();
  }

  _keep() {
    // A turned phone does not replay the slow motion; it jumps to the end.
    if (this._anim) this._finishPush();
    return { ...super._keep(), round: this._round, bothRidden: this._bothRidden, held: this._held };
  }

  /** Both bends are ridden before anything is named. */
  _step(progress) {
    return progress.step === 'name' && !this._bothRidden ? 'test' : progress.step;
  }

  /** Left and right arrows move between the two grips. */
  _nudge(step) { this._moveFocus(step); }

  _wanted() { return this._round === 1 ? 'left' : 'right'; }

  _push(side) {
    if (this._anim) return;
    const wasDone = this._progress().done;
    const r = recordTest(this._gs(), 'countersteer', { push: side, speed: 'road' });
    if (!r.ok) return;
    this._held = null;
    this._anim = {
      side, round: this._round, wasDone, correct: side === this._wanted(), stage: -1, start: this.time.now,
    };
    this._showStage(0);
    this._commit(r.state);
  }

  /** The words that go with this stage of a push. */
  _showStage(stage) {
    const a = this._anim;
    a.stage = stage;
    if (a.correct && a.side === 'left') this._say(T.steps.slice(0, stage + 1));
    // A wrong push is remarked on once the bike has been seen to turn.
    else if (a.correct || stage < T.steps.length - 1) this._say([]);
    else this._say(a.round === 1 ? T.wrong : T.round2Wrong, C.warnText);
    // The slow motion keeps its own pace: show the newest line.
    this._at = Math.max(0, this._lines().length - 1);
  }

  _finishPush() {
    const a = this._anim;
    this._showStage(T.steps.length - 1);
    this._anim = null;
    this._held = { side: a.side, round: a.round, correct: a.correct };
    if (a.correct && a.round === 1) this._round = 2;
    if (a.correct && a.round === 2) {
      this._bothRidden = true;
      this._say(T.round2Right, C.goodText);
    }
    if (a.wasDone && a.correct) this._say([this._message, T.again].filter(Boolean));
    // Then the child can read it again from the start.
    this._at = 0;
    this._dirty = true;
  }

  /** The push on screen: the one playing, or else the finished one. */
  _shown() {
    if (this._anim) return this._anim;
    const h = this._held;
    // A finished left bend gives way to the right bend once it has been read.
    if (!h || (h.correct && h.round === 1 && !this._unread())) return null;
    return { ...h, stage: T.steps.length - 1 };
  }

  _stepLine(step) {
    // The road turns over once a round is finished, so the words follow it.
    if (step === 'test') return (this._shown()?.correct ? this._shown().round : this._round) === 1 ? T.testStep : T.round2Step;
    if (step === 'predict') return MOTORCYCLE_SYSTEM_TEXT.countersteer.question;
    return step === 'name' ? T.nameStep : T.doneStep;
  }

  _drawBody(progress, step) {
    const L = this.layout;
    this._text(L.safety.x, L.safety.y, T.safety, { fontSize: '13px', color: C.warnText, wordWrap: { width: L.safety.w } });

    const a = this._anim;
    const shown = this._shown();
    const bend = (shown ? shown.round : this._round) === 1 ? -1 : 1;
    const pose = shown ? { ...countersteerResult({ push: shown.side, speed: 'road' }), stage: shown.stage } : null;
    this._drawRoad(L.road, bend, pose);
    this._drawRear(L.rear, pose);

    const disabled = step === 'predict' || Boolean(a) || this._unread();
    [[L.grip_left, 'left', T.gripLeft], [L.grip_right, 'right', T.gripRight]].forEach(([g, side, label]) => {
      // The grip being pushed stays lit; _push ignores a second press.
      const pushing = a?.side === side;
      this._button(`push_${side}`, g.x, g.y, g.w, g.h, label, () => this._push(side), {
        disabled: disabled && !pushing, selected: pushing,
      });
    });
    this._drawChoices(progress, step);
  }

  /** The road from above, the bike on it, and which way the front wheel points. */
  _drawRoad(r, bend, pose) {
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge);
    const g = this._graphics();
    const cx = r.x + r.w / 2;
    const road = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(cx, r.y + r.h - 6),
      new Phaser.Math.Vector2(cx, r.y + r.h * 0.35),
      new Phaser.Math.Vector2(cx + bend * r.w * 0.34, r.y + r.h * 0.2),
    );
    g.lineStyle(r.w * 0.14, C.darkMetal, 1);
    road.draw(g);

    const dir = (side) => (side === 'left' ? -1 : 1);
    let x = cx;
    let y = r.y + r.h * 0.7;
    let wheel = 0;
    if (pose) {
      wheel = dir(pose.wheelFirst) * 0.3;
      if (pose.stage >= 3) {
        wheel = dir(pose.turn) * 0.3;
        x = cx + dir(pose.turn) * r.w * 0.12;
        y = r.y + r.h * 0.46;
      }
    }
    // Front wheel (top) and back wheel (bottom), then the handlebar.
    const len = r.h * 0.13;
    const front = { x, y: y - len };
    g.lineStyle(8, C.rubber, 1);
    g.lineBetween(x, y + len * 0.4, x, y + len * 1.4);
    g.lineStyle(4, C.frame, 1);
    g.lineBetween(front.x, front.y, x, y + len * 0.4);
    const dx = Math.sin(wheel) * len * 0.7;
    const dy = Math.cos(wheel) * len * 0.7;
    g.lineStyle(8, C.light, 1);
    g.lineBetween(front.x - dx, front.y + dy, front.x + dx, front.y - dy);
    g.lineStyle(4, C.amber, 1);
    g.lineBetween(front.x - dy, front.y - dx + len * 0.5, front.x + dy, front.y + dx + len * 0.5);

    this._text(r.x + 8, r.y + 6, T.viewAbove, { fontSize: '12px', color: C.dimText });
  }

  /**
   * The bike from behind. The rider's weight stays over the dashed line while
   * the tire moves out from under it, so the bike leans the other way.
   */
  _drawRear(r, pose) {
    this._box(r.x, r.y, r.w, r.h, C.inset, C.insetEdge);
    const g = this._graphics();
    const cx = r.x + r.w / 2;
    const ground = r.y + r.h * 0.9;
    const tall = r.h * 0.72;
    // How far the tire has rolled out, in the wheel-first direction.
    const out = pose ? (pose.wheelFirst === 'left' ? -1 : 1) * [0, 0.3, 0.55, 0.55][pose.stage] * tall : 0;
    const foot = { x: cx + out, y: ground };
    const top = { x: cx - (pose?.stage >= 2 ? out * 0.5 : 0), y: ground - tall };

    g.lineStyle(2, C.metal, 1);
    g.lineBetween(r.x + 8, ground, r.x + r.w - 8, ground);
    for (let y = r.y + r.h * 0.12; y < ground; y += 12) g.lineBetween(cx, y, cx, y + 6);
    this._drawRider(g, rearBikeParts(foot, top));
    if (pose?.stage === 1) {
      const tip = foot.x + Math.sign(out) * 26;
      g.lineStyle(4, C.good, 1);
      g.lineBetween(cx, ground + 4, tip, ground + 4);
      g.fillStyle(C.good, 1);
      g.fillTriangle(tip + Math.sign(out) * 10, ground + 4, tip, ground - 3, tip, ground + 11);
    }
    this._text(r.x + 8, r.y + 6, T.viewBehind, { fontSize: '12px', color: C.dimText });
  }

  /** Back tire, the bike's tail, then the rider hunched to the handlebar. */
  _drawRider(g, b) {
    const limb = (points, width, color) => {
      g.lineStyle(width, color, 1);
      for (let i = 1; i < points.length; i += 1) {
        g.lineBetween(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
      }
    };
    const shape = (points, color) => {
      g.fillStyle(color, 1);
      g.fillPoints(points, true);
    };
    const thick = b.helmet.radius * 0.55;

    b.legs.forEach((leg) => limb(leg, thick * 1.25, C.trousers));
    limb([b.tire.from, b.tire.to], b.tire.width, C.rubber);
    limb(b.handlebar, thick * 0.6, C.metal);
    b.grips.forEach((at, i) => limb([at, b.handlebar[i]], thick, C.rubber));
    b.mirrors.forEach((at, i) => {
      limb([b.handlebar[i], at], 2, C.metal);
      g.fillStyle(C.light, 1);
      g.fillCircle(at.x, at.y, thick * 0.6);
    });
    shape(b.body, C.frame);
    g.fillStyle(C.bad, 1);
    g.fillCircle(b.tail.at.x, b.tail.at.y, b.tail.radius);
    shape(b.torso, C.amber);
    b.arms.forEach((arm) => limb(arm, thick * 0.8, C.amber));
    g.fillStyle(C.light, 1);
    g.fillCircle(b.helmet.at.x, b.helmet.at.y, b.helmet.radius);
    g.lineStyle(2, C.darkMetal, 1);
    g.strokeCircle(b.helmet.at.x, b.helmet.at.y, b.helmet.radius);
  }

  debugState() {
    const shown = this._shown();
    // Which way the drawn bike has turned, or null while it is upright and waiting.
    const turned = shown?.stage === T.steps.length - 1
      ? countersteerResult({ push: shown.side, speed: 'road' }).turn : null;
    return { ...super.debugState(), round: this._round, busy: Boolean(this._anim), turned };
  }
}
