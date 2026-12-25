/**
 * RepairRigScene — the demo scene every build shares: three stations,
 * each a sequence of hands-on steps.
 *
 * A build's scene is a subclass that names its key and build id (see
 * BicycleDemoScene.js and docs/repair-rigs.md). The content is in
 * data/repairRigs.js, the rules in systems/repairRigEngine.js, and every
 * position in public/layouts/repair-rig.layout.json.
 *
 * It is a plain Phaser scene, not a LocalSceneBase room: there is no
 * player to walk, and a rig must work with no quest and no save. So it
 * starts no dialog (dialog is read aloud), runs no quest logic and writes
 * nothing to the save while a child practises. The save is only read, to
 * decide which stations are open.
 *
 * Start data, all optional:
 *   { rigId }  open that station straight away, locked or not (QA)
 *
 * Every step works with mouse, touch and keyboard:
 *   tap   press the tile
 *   drag  drag the tile onto the bench   (keys: Enter, then Enter again)
 *   hold  press and hold until the bar fills   (keys: hold Enter)
 */

import Phaser from 'phaser';

import { REPAIR_BUILDS } from '../data/repairRigs.js';
import {
  createRun, attemptStep, tileOrder, isRigUnlocked, lockedReason,
} from '../systems/repairRigEngine.js';
import QUESTS from '../data/quests.js';
import { evaluateAct1 } from '../systems/act1Progress.js';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { localCameraFit } from '../utils/localCameraFit.js';
import { enforceReadableText } from '../systems/phoneReadable.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { addGround } from '../../../game/assets/act1Art.js';
import { preloadGameAssets } from '../../../game/assets/preloadGameAssets.js';

const LAYOUT_KEY = 'repairRigLayout';

/** How long a "hold" step takes. */
export const HOLD_MS = 900;

const COL = {
  bg: 0x2b2118,
  panel: 0x3d2f22,
  panelEdge: 0x8b6f47,
  tile: 0xf5e6c8,
  tileEdge: 0x8b6f47,
  tileDone: 0x5f7a4a,
  tileCarried: 0xfde68a,
  focus: 0x38bdf8,
  bench: 0x6b5238,
  art: 0xe7d3ac,
  artDim: 0x9c8663,
  go: 0x2f855a,
  locked: 0x4a4038,
  grownUp: 0xc0392b,
};

const TEXT = { dark: '#2b2118', light: '#fdf6e3', dim: '#d8c6a0', warn: '#fde68a' };

const ACTION_WORDS = { tap: 'tap', drag: 'drag to bench', hold: 'press and hold' };

export default class RepairRigScene extends Phaser.Scene {
  /**
   * @param {string} key scene key
   * @param {string} buildId a key of REPAIR_BUILDS
   * @param {{spawn?: string, backdrop?: number}} [place] where the garage
   *   puts the child on the way out, and the colour of this workshop
   */
  constructor(key, buildId, { spawn = 'fromPracticeStand', backdrop = COL.bg } = {}) {
    super({ key });
    this.buildId = buildId;
    this.returnSpawn = spawn;
    this.backdrop = backdrop;
    this.leaveSceneLabel = 'Back to Garage';
  }

  get build() { return REPAIR_BUILDS[this.buildId]; }

  init(data) {
    this._rigId = data?.rigId || null;
    this._keptRun = data?.run || null;
    this._transitioning = false;
    this._tiles = new Map();
    this._focusables = [];
    this._focus = -1;
    this._carried = null;
    this._holding = null;
    this.run = null;
    // Phaser reuses the scene object between restarts, so a handle left
    // over from the last visit points at a destroyed object.
    this._panel = null;
    this._ring = null;
    this._hint = null;
    this._conceptText = null;
  }

  preload() {
    preloadGameAssets(this);
    this.load.json(LAYOUT_KEY, 'layouts/repair-rig.layout.json');
  }

  create() {
    this.registry.set('activeSceneKey', this.scene.key);
    this.registry.set('sceneOwnsHud', true);

    const fitted = loadResponsiveLayout(this, LAYOUT_KEY);
    this.layout = fitted.objects;
    this._shape = `${fitted.designWidth}x${fitted.designHeight}`;
    this._fitCamera(fitted.designWidth, fitted.designHeight);
    enforceReadableText(this, this.cameras.main.zoom);

    this._paintRoom(fitted.designWidth, fitted.designHeight);
    this.input.dragDistanceThreshold = 10;

    const rig = this.build.rigs.find((r) => r.id === this._rigId);
    if (rig) this._buildRig(rig);
    else this._buildHub();

    const onKeyDown = (event) => this._onKey(event);
    const onKeyUp = (event) => {
      if (this._holding?.byKey && (event.key === 'Enter' || event.key === ' ')) this._cancelHold(true);
    };
    const onPointerUp = () => {
      if (this._holding && !this._holding.byKey) this._cancelHold(true);
    };
    const onResize = () => this._onResize();
    this.input.keyboard?.on('keydown', onKeyDown);
    this.input.keyboard?.on('keyup', onKeyUp);
    this.input.on('pointerup', onPointerUp);
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.input.keyboard?.off('keydown', onKeyDown);
      this.input.keyboard?.off('keyup', onKeyUp);
      this.input.off('pointerup', onPointerUp);
      this.scale.off('resize', onResize);
      this.registry.set('sceneOwnsHud', false);
    });
  }

  /** The HUD's leave control (GameContainer) calls this. */
  leaveScene() {
    if (this._transitioning) return false;
    transitionTo(this, 'ZuzuGarageScene', this.returnSpawn, { sfx: 'door_interact' });
    return true;
  }

  // ── framing ─────────────────────────────────────────────────────────

  _fitCamera(width, height) {
    const cam = this.cameras.main;
    const fit = localCameraFit({
      camWidth: cam.width, camHeight: cam.height, worldWidth: width, worldHeight: height, mode: 'contain',
    });
    this._design = { width, height };
    cam.setZoom(fit.zoom);
    cam.centerOn(width / 2, height / 2);
  }

  /** A turned phone gets the other layout, with the work kept. */
  _onResize() {
    const fitted = loadResponsiveLayout(this, LAYOUT_KEY);
    if (`${fitted.designWidth}x${fitted.designHeight}` === this._shape) {
      this._fitCamera(fitted.designWidth, fitted.designHeight);
      return;
    }
    this.scene.restart({ rigId: this._rigId, run: this.run });
  }

  // ── small builders ──────────────────────────────────────────────────

  /** The garage's painted floor to every edge of the window, dimmed so text reads. */
  _paintRoom(width, height) {
    const cam = this.cameras.main;
    const w = Math.max(width, cam.width / cam.zoom) + 4;
    const h = Math.max(height, cam.height / cam.zoom) + 4;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    addGround(this, ART.zuzugarage_floor, x, y, w, h, { depth: -2 });
    this.add.graphics().setDepth(-1).fillStyle(this.backdrop, 0.72).fillRect(x, y, w, h);
  }

  /** A rounded UI panel behind words. (x, y) is its top-left corner. */
  _panelShape(x, y, w, h, fill, edge = COL.panelEdge, line = 2) {
    const g = this.add.graphics();
    g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(line, edge, 1).strokeRoundedRect(x, y, w, h, 8);
    return g;
  }

  /** An unpainted rectangle that takes taps. (x, y) is its centre. */
  _hitArea(x, y, w, h) {
    return this.add.rectangle(x, y, w, h, 0x000000, 0);
  }

  _text(x, y, value, size, color = TEXT.light, extra = {}) {
    return this.add.text(x, y, value, {
      fontSize: `${size}px`, fontFamily: 'sans-serif', color, ...extra,
    });
  }

  _centred(at, value, color, extra = {}) {
    return this._text(at.x, at.y, value, at.size, color, {
      align: 'center', wordWrap: { width: at.wrap || this._design.width - 20 }, ...extra,
    }).setOrigin(0.5);
  }

  _box(rect, fill, edge = COL.panelEdge) {
    return this._panelShape(rect.x, rect.y, rect.w, rect.h, fill, edge);
  }

  /** A button. `at` is centre x/y with w/h. */
  _button(at, label, onPress, fill = COL.go) {
    this._panelShape(at.x - at.w / 2, at.y - at.h / 2, at.w, at.h, fill, COL.tile);
    const bg = this._hitArea(at.x, at.y, at.w, at.h).setInteractive({ useHandCursor: true });
    const text = this._text(at.x, at.y, label, 14, TEXT.light, { fontStyle: 'bold' }).setOrigin(0.5);
    // Only a press that starts on the button counts: the finger that held
    // the last step is still down when the finish panel appears under it.
    let pressed = false;
    bg.on('pointerdown', () => { pressed = true; });
    bg.on('pointerout', () => { pressed = false; });
    bg.on('pointerup', () => {
      if (!pressed) return;
      pressed = false;
      onPress();
    });
    this._focusables.push({ target: bg, press: onPress });
    return [bg, text];
  }

  _sfx(key) {
    this.registry.get('audioManager')?.playSfx?.(key);
  }

  /** A stand-in picture drawn with shapes until the rig's art arrives. */
  _drawPlaceholder(kind, x, y, r, color = COL.art) {
    const g = this.add.graphics();
    g.lineStyle(4, color, 1);
    g.fillStyle(color, 0.25);
    const line = (ax, ay, bx, by) => g.lineBetween(x + ax * r, y + ay * r, x + bx * r, y + by * r);
    const box = (bx, by, w, h) => {
      g.fillRect(x + bx * r, y + by * r, w * r, h * r);
      g.strokeRect(x + bx * r, y + by * r, w * r, h * r);
    };
    const ring = (cx, cy, rr) => g.strokeCircle(x + cx * r, y + cy * r, rr * r);
    switch (kind) {
      case 'wheel':
        ring(0, 0, 1); ring(0, 0, 0.75); ring(0, 0, 0.12);
        break;
      case 'spokes':
        ring(0, 0, 1);
        for (let i = 0; i < 8; i += 1) {
          line(0, 0, Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4));
        }
        break;
      case 'brake':
        box(-0.2, -1, 0.4, 2); box(-0.8, -0.3, 0.35, 0.6); box(0.45, -0.3, 0.35, 0.6);
        break;
      case 'chain':
        for (let i = 0; i < 4; i += 1) ring(-0.75 + i * 0.5, 0, 0.3);
        break;
      case 'frame':
        line(-1, 0.6, 0, -0.6); line(0, -0.6, 1, 0.6); line(1, 0.6, -1, 0.6); line(-0.5, 0, 0.5, 0);
        break;
      case 'reservoir':
        box(-0.6, -0.5, 1.2, 1.4); box(-0.25, -0.9, 0.5, 0.4); line(-0.6, 0.1, 0.6, 0.1);
        break;
      case 'plank':
        box(-1, -0.7, 2, 0.6); box(-1, 0.1, 2, 0.6); ring(0.2, 0, 0.15);
        break;
      case 'mast':
        line(0, 1, 0, -1); line(-0.9, -0.3, 0.8, -1); line(-0.9, -0.3, 0.6, 0.7); line(0.8, -1, 0.6, 0.7);
        break;
      case 'wing':
        g.fillEllipse(x, y, r * 2.2, r * 0.9); g.strokeEllipse(x, y, r * 2.2, r * 0.9); line(-0.2, -0.2, 0.2, 0.2);
        break;
      case 'tile':
        box(-0.9, -0.9, 0.85, 0.85); box(0.05, -0.9, 0.85, 0.85); box(-0.9, 0.05, 0.85, 0.85);
        break;
      case 'cradle':
        // the frame's cradle, and a pack sliding down into it
        line(-0.7, 0.2, -0.7, 0.9); line(-0.7, 0.9, 0.7, 0.9); line(0.7, 0.9, 0.7, 0.2);
        box(-0.5, -0.7, 1, 1.4); box(-0.3, -0.9, 0.2, 0.2); box(0.1, -0.9, 0.2, 0.2);
        break;
      case 'rack': {
        // the rack's top and legs; the numbers are the order to tighten in
        box(-1, -0.35, 2, 0.2); line(-0.8, -0.15, -0.35, 0.8); line(0.8, -0.15, 0.35, 0.8);
        const bolts = [[-0.8, -0.65], [0.8, -0.65], [-0.6, 0.8], [0.6, 0.8]];
        bolts.forEach(([bx, by], i) => {
          this._text(x + bx * r, y + by * r, String(i + 1), Math.max(10, Math.round(r / 3)), TEXT.light,
            { fontStyle: 'bold' }).setOrigin(0.5);
        });
        break;
      }
      case 'cable_board':
        // a board with a lever, the cable's path and the brake
        box(-1, -0.8, 2, 1.6); box(-0.8, -0.55, 0.45, 0.2); box(0.45, 0.2, 0.3, 0.4);
        line(-0.35, -0.45, 0.1, -0.45); line(0.1, -0.45, 0.1, 0.4); line(0.1, 0.4, 0.45, 0.4);
        break;
      case 'radiator':
        // the core, its cap, and the two hoses
        box(-0.8, -0.6, 1.6, 1.4); box(-0.2, -0.9, 0.4, 0.3);
        for (let i = 1; i < 5; i += 1) line(-0.8 + i * 0.32, -0.6, -0.8 + i * 0.32, 0.8);
        line(-1.1, -0.35, -0.8, -0.35); line(0.8, 0.55, 1.1, 0.55);
        break;
      case 'caliper':
        // a brake disc with the caliper clamped over one edge
        ring(-0.1, 0, 0.95); ring(-0.1, 0, 0.3); box(0.5, -0.55, 0.45, 1.1);
        break;
      case 'ev_bay':
        // the battery box on its tray, a cable, and the controller
        box(-1, 0.1, 1.2, 0.6); line(-1.1, 0.8, 0.3, 0.8); box(0.45, -0.7, 0.5, 0.5);
        line(-0.4, 0.1, -0.4, -0.45); line(-0.4, -0.45, 0.45, -0.45);
        break;
      case 'airbox':
        // the box, its pleated filter, and the two cover screws
        box(-1, -0.7, 2, 1.4); box(-0.7, -0.4, 1.4, 0.8);
        for (let i = 1; i < 7; i += 1) line(-0.7 + i * 0.2, -0.4, -0.7 + i * 0.2, 0.4);
        ring(-0.85, -0.55, 0.07); ring(0.85, 0.55, 0.07);
        break;
      case 'hull_patch':
        // the curved hull, the hole, and the patch going over it
        line(-1.1, -0.4, -0.7, 0.6); line(-0.7, 0.6, 0.7, 0.6); line(0.7, 0.6, 1.1, -0.4); line(-1.1, -0.4, 1.1, -0.4);
        ring(-0.3, 0.1, 0.18); box(0.15, -0.15, 0.5, 0.5);
        break;
      case 'outboard':
        // the transom board, the motor clamped over it, its leg and propeller
        box(-1, -0.1, 0.9, 0.25); box(-0.2, -0.9, 0.8, 0.6); line(0.2, -0.3, 0.2, 0.7); ring(0.2, 0.8, 0.2); line(-0.2, -0.3, -0.2, 0.3);
        break;
      case 'propeller':
        // the hub and three tilted blades
        ring(0, 0, 0.2);
        for (let i = 0; i < 3; i += 1) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        ring(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.38);
        }
        break;
      case 'fuel_filter':
        // the hose, the filter in the middle of it, and the squeeze bulb
        line(-1.1, 0, -0.75, 0); ring(-0.55, 0, 0.2); line(-0.35, 0, 0, 0); box(0, -0.4, 0.5, 0.8); line(0.5, 0, 1.1, 0);
        break;
      case 'landing_gear':
        // the leg coming down from the wing, the axle and the tire
        line(-0.6, -0.9, 0.6, -0.9); line(0, -0.9, 0, 0.3); line(-0.4, -0.9, 0, -0.2); ring(0, 0.35, 0.6); ring(0, 0.35, 0.15);
        break;
      case 'engine':
        // the engine, its oil filter, and a drop going into the pan
        box(-0.8, -0.8, 1.4, 0.9); box(0.6, -0.55, 0.35, 0.45); line(-0.1, 0.1, -0.1, 0.35); ring(-0.1, 0.45, 0.1); box(-0.7, 0.65, 1.2, 0.25);
        break;
      case 'fitting':
        // the pipe lined up with its fitting, and the collar between them
        box(-1.1, -0.2, 0.8, 0.4); box(-0.2, -0.4, 0.4, 0.8); box(0.3, -0.2, 0.8, 0.4); line(-0.1, -0.4, -0.1, 0.4); line(0.1, -0.4, 0.1, 0.4);
        break;
      case 'cartridge':
        // the case, its lid and latch, the filter and the air going through
        box(-0.6, -0.7, 1.2, 1.6); box(-0.7, -0.95, 1.4, 0.25); box(-0.4, -0.1, 0.8, 0.4); line(0, 0.75, 0, 0.45); line(-0.15, 0.58, 0, 0.45); line(0.15, 0.58, 0, 0.45);
        break;
      default:
        box(-0.9, -0.6, 1.8, 1.2); line(-0.4, -0.6, -0.4, -0.85); line(0.4, -0.6, 0.4, -0.85);
    }
    return g;
  }

  // ── the hub: three stations ─────────────────────────────────────────

  _isOpen(rig) {
    const state = this.registry.get('gameState') || {};
    return isRigUnlocked(rig, state, {
      alwaysOwned: this.build.alwaysOwned,
      // Only the home region has a finish line in the game today.
      isRegionComplete: (region) => region === 'home' && evaluateAct1(state).complete,
    });
  }

  _buildHub() {
    const L = this.layout;
    this._centred(L.title, this.build.sceneName, TEXT.light, { fontStyle: 'bold' });
    this._centred(L.subtitle, 'Pick a station. Jamilla\'s notebook is beside each one.', TEXT.dim);
    this._hint = this._centred(L.grownup, '', TEXT.warn);

    const t = L.station_text;
    this._stations = this.build.rigs.map((rig, i) => {
      const at = L[`station_${i}`];
      const open = this._isOpen(rig);
      const left = at.x - at.w / 2 + 10;
      let y = at.y - at.h / 2 + 8;
      this._panelShape(
        at.x - at.w / 2, at.y - at.h / 2, at.w, at.h,
        open ? COL.panel : COL.locked, open ? COL.tile : COL.panelEdge, 3,
      );
      const bg = this._hitArea(at.x, at.y, at.w, at.h).setInteractive({ useHandCursor: open });
      const add = (value, size, color, extra = {}) => {
        const line = this._text(at.x, y, value, size, color, {
          align: 'center', wordWrap: { width: at.w - 20 }, ...extra,
        }).setOrigin(0.5, 0);
        y += line.height + 6;
        return line;
      };
      add(rig.title, t.size + 3, TEXT.light, { fontStyle: 'bold' });
      if (t.art) {
        this._drawPlaceholder(rig.placeholder, at.x, y + t.art / 2, t.art / 2 - 6, open ? COL.art : COL.artDim);
        y += t.art + 6;
      }
      const questTitle = QUESTS[rig.unlock.questId]?.title;
      add(open ? `${rig.steps.length} steps. Tap to start.` : `Locked. ${lockedReason(rig, questTitle)}`,
        t.size, open ? TEXT.warn : TEXT.dim, { fontStyle: 'bold' });
      add(`Jamilla's notebook. ${rig.card.animal}: ${rig.card.title}`, t.size, TEXT.dim);

      const press = () => {
        if (!this._isOpen(rig)) {
          this._sfx('ui_error');
          this._hint.setText(`${rig.title}: ${lockedReason(rig, questTitle)}`);
          return;
        }
        this._sfx('ui_tap');
        this._show({ rigId: rig.id });
      };
      bg.on('pointerup', press);
      this._focusables.push({ target: bg, press });
      return { rig, bg, open, left };
    });
  }

  _show(data) {
    if (this._transitioning) return;
    this.scene.restart(data);
  }

  // ── one rig ─────────────────────────────────────────────────────────

  _buildRig(rig) {
    const L = this.layout;
    this.rig = rig;
    this.run = this._keptRun?.rigId === rig.id ? this._keptRun : createRun(rig);

    this._centred(L.title, rig.title, TEXT.light, { fontStyle: 'bold' });
    this._centred(L.subtitle, `Tools: ${rig.tools.join(', ')}`, TEXT.dim);
    this._centred(L.grownup, rig.note, TEXT.warn);

    this._bench = new Phaser.Geom.Rectangle(L.bench.x, L.bench.y, L.bench.w, L.bench.h);
    // The bench top is painted wood and concrete from the garage.
    addGround(this, ART.zuzugarage_floor, L.bench.x, L.bench.y, L.bench.w, L.bench.h, { depth: 0 });
    this._benchBox = this.add.graphics();
    this._benchBox.fillStyle(COL.bench, 0.8).fillRect(L.bench.x, L.bench.y, L.bench.w, L.bench.h);
    this._benchBox.lineStyle(4, COL.panelEdge, 1).strokeRect(L.bench.x, L.bench.y, L.bench.w, L.bench.h);
    this._drawPlaceholder(rig.placeholder, L.bench_art.x, L.bench_art.y, L.bench_art.r);
    const list = L.bench_list;
    this._doneText = this._text(list.x, list.y, '', list.size, TEXT.light, {
      wordWrap: { width: list.w },
    });

    this._box(L.hint, COL.panel);
    this._hint = this._text(
      L.hint.x + L.hint.w / 2, L.hint.y + L.hint.h / 2, '', L.hint.size, TEXT.warn,
      { align: 'center', wordWrap: { width: L.hint.w - 14 } },
    ).setOrigin(0.5);

    const card = L.card;
    this._box(card, COL.tile, COL.tileEdge);
    this._cardText = this._text(
      card.x + 8, card.y + 5,
      `Jamilla's notebook. ${rig.card.animal}: ${rig.card.title}. ${rig.card.text}`,
      card.size, TEXT.dark, { wordWrap: { width: card.w - 16 } },
    );
    for (let size = card.size - 1; this._cardText.height > card.h - 8 && size >= 9; size -= 1) {
      this._cardText.setFontSize(`${size}px`);
    }

    this._button(L.stations_btn, 'All stations', () => this._show({}), COL.panelEdge);
    this._buildTiles(rig);
    this._refresh();
    this._say(this.run.done.length ? 'Carry on where you were.' : `Goal: ${rig.goal} What comes first?`);
  }

  _buildTiles(rig) {
    const tray = this.layout.tray;
    const order = tileOrder(rig);
    const cols = order.length > 8 ? tray.colsLong : tray.cols;
    const rows = Math.ceil(order.length / cols);
    const w = (tray.w - tray.gap * (cols - 1)) / cols;
    const h = (tray.h - tray.gap * (rows - 1)) / rows;

    order.forEach((step, i) => {
      const x = tray.x + (i % cols) * (w + tray.gap) + w / 2;
      const y = tray.y + Math.floor(i / cols) * (h + tray.gap) + h / 2;
      // A step a grown-up does keeps a red edge, done or not.
      const grownUp = /grown-up/i.test(step.label);
      const bg = this.add.rectangle(0, 0, w, h, COL.tile)
        .setStrokeStyle(grownUp ? 4 : 2, grownUp ? COL.grownUp : COL.tileEdge);
      const bar = this.add.rectangle(-w / 2 + 3, h / 2 - 5, w - 6, 5, COL.go).setOrigin(0, 0.5);
      bar.scaleX = 0;
      const label = this._text(0, -5, step.label, tray.size, TEXT.dark, {
        align: 'center', fontStyle: 'bold', wordWrap: { width: w - 10 },
      }).setOrigin(0.5);
      const how = this._text(0, h / 2 - 12, ACTION_WORDS[step.action], 12, '#7a5c36').setOrigin(0.5);
      // The words sit above the gesture word. A long step shrinks to fit,
      // and drops the gesture word only if it still cannot.
      how.setY(h / 2 - how.height / 2 - 5);
      const room = () => h - how.height - 10;
      let size = tray.size;
      while (label.height > room() && size > 10) {
        size -= 1;
        label.setFontSize(`${size}px`);
      }
      if (label.height > room()) {
        how.setVisible(false);
        label.setY(0);
      } else {
        label.setY(-(how.height + 4) / 2);
      }

      const tile = this.add.container(x, y, [bg, bar, label, how]).setSize(w, h).setDepth(2);
      tile.setInteractive({ useHandCursor: true });
      this.input.setDraggable(tile);
      const entry = { step, tile, bg, bar, label, how, home: { x, y }, dragged: false, pressed: false };
      this._tiles.set(step.id, entry);
      this._focusables.push({ target: tile, stepId: step.id });

      tile.on('pointerdown', () => {
        if (this.run.done.includes(step.id) || this.run.complete) return;
        entry.pressed = true;
        entry.dragged = false;
        this._drop();
        if (step.action === 'hold') this._startHold(entry, false);
      });
      tile.on('pointerup', () => {
        const pressed = entry.pressed;
        entry.pressed = false;
        if (!pressed || entry.dragged) return;
        if (step.action === 'tap') this._try(step.id);
        else if (step.action === 'drag') this._say('Drag this one onto the bench.');
      });
      tile.on('dragstart', () => {
        if (!entry.pressed) return;
        entry.dragged = true;
        this._cancelHold(false);
        tile.setDepth(5);
      });
      tile.on('drag', (_pointer, dragX, dragY) => {
        if (entry.dragged) tile.setPosition(dragX, dragY);
      });
      tile.on('dragend', (pointer) => {
        if (!entry.dragged) return;
        entry.pressed = false;
        tile.setPosition(entry.home.x, entry.home.y).setDepth(2);
        const at = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        if (step.action === 'hold') this._say('This one stays put: press and hold it.');
        else if (this._bench.contains(at.x, at.y)) this._try(step.id);
        else this._say('Drop it on the bench.');
      });
    });
  }

  _startHold(entry, byKey) {
    this._cancelHold(false);
    const tween = this.tweens.add({
      targets: entry.bar,
      scaleX: 1,
      duration: HOLD_MS,
      onComplete: () => {
        this._holding = null;
        entry.pressed = false;
        entry.bar.scaleX = 0;
        this._try(entry.step.id);
      },
    });
    this._holding = { entry, tween, byKey };
  }

  _cancelHold(explain) {
    const held = this._holding;
    if (!held) return;
    this._holding = null;
    held.tween.stop();
    held.entry.bar.scaleX = 0;
    if (explain) this._say('Keep holding until the bar fills.');
  }

  /** Put down a tile picked up with the keyboard. */
  _drop() {
    if (!this._carried) return;
    this._carried.bg.setFillStyle(COL.tile);
    this._carried = null;
  }

  _say(message) {
    this._hint?.setText(message);
  }

  _try(stepId) {
    const result = attemptStep(this.rig, this.run, stepId);
    this.run = result.run;
    if (!result.ok) {
      if (result.hint) this._say(result.hint);
      this._sfx('ui_error');
      this.tweens.add({ targets: this._benchBox, alpha: 0.5, duration: 90, yoyo: true });
      return;
    }
    this._sfx(result.completed ? 'item_pickup' : 'ui_tap');
    this._refresh();
    if (!result.completed) {
      this._say(`Good. ${this.rig.steps.length - this.run.done.length} to go.`);
    }
  }

  _refresh() {
    const done = this.run.done;
    for (const [id, entry] of this._tiles) {
      const at = done.indexOf(id);
      if (at === -1) continue;
      entry.bg.setFillStyle(COL.tileDone);
      entry.label.setColor(TEXT.light);
      entry.how.setText(`done, step ${at + 1}`).setColor(TEXT.light).setVisible(entry.how.visible);
      this.input.setDraggable(entry.tile, false);
    }
    const lines = done.map((id, i) => `${i + 1}. ${this.rig.steps.find((s) => s.id === id).label}`);
    // The newest steps, as many as the bench has room for.
    const list = this.layout.bench_list;
    const room = this._bench.bottom - list.y - 4;
    let from = Math.max(0, lines.length - list.lines);
    const write = () => this._doneText.setText([
      // Some steps say "the card's number". It is made up, never a real torque.
      ...(this.rig.cardNumber ? [`Card number: ${this.rig.cardNumber} (game number)`] : []),
      `On the bench: ${done.length} of ${this.rig.steps.length}`,
      ...lines.slice(from),
    ].join('\n'));
    write();
    while (this._doneText.height > room && from < lines.length) {
      from += 1;
      write();
    }
    if (this.run.complete && !this._panel) this._showComplete();
  }

  _showComplete() {
    const panel = this.layout.panel;
    for (const entry of this._tiles.values()) {
      entry.tile.setVisible(false).disableInteractive();
    }
    this._focusables = this._focusables.filter((f) => !f.stepId);
    this._drop();
    this._focus = -1;
    this._ring?.setVisible(false);

    const cx = panel.x + panel.w / 2;
    this._panel = this._box(panel, COL.panel, COL.tile);
    const heading = this._text(cx, panel.y + 12, 'Repair complete!', panel.size + 4, TEXT.warn, {
      fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this._conceptText = this._text(cx, heading.y + heading.height + 10, this.rig.concept, panel.size, TEXT.light, {
      align: 'center', wordWrap: { width: panel.w - 28 },
    }).setOrigin(0.5, 0);
    const buttonY = panel.y + panel.h - 32;
    const size = { y: buttonY, w: Math.min(190, panel.w / 2 - 16), h: 46 };
    this._button({ ...size, x: cx - panel.w / 4 }, 'Practice again', () => this._show({ rigId: this.rig.id }));
    this._button({ ...size, x: cx + panel.w / 4 }, 'More stations', () => this._show({}));
    this._say(`You finished: ${this.rig.title}.`);
  }

  // ── keyboard ────────────────────────────────────────────────────────

  _moveFocus(step) {
    const n = this._focusables.length;
    if (!n) return;
    this._drop();
    this._cancelHold(false);
    this._focus = this._focus < 0 ? (step > 0 ? 0 : n - 1) : (this._focus + step + n) % n;
    const { target } = this._focusables[this._focus];
    if (!this._ring?.scene) this._ring = this.add.rectangle(0, 0, 10, 10).setDepth(6);
    this._ring.setPosition(target.x, target.y)
      .setSize(target.width + 8, target.height + 8)
      .setDisplayOrigin((target.width + 8) / 2, (target.height + 8) / 2)
      .setStrokeStyle(4, COL.focus)
      .setVisible(true);
  }

  _onKey(event) {
    // A panel or a dialog on top of the game has the keys.
    if (event.defaultPrevented || this.registry.get('dialogEvent') || this.registry.get('uiPanelOpen')) return;
    const key = event.key;
    if (key === 'ArrowRight' || key === 'ArrowDown') { event.preventDefault(); this._moveFocus(1); return; }
    if (key === 'ArrowLeft' || key === 'ArrowUp') { event.preventDefault(); this._moveFocus(-1); return; }
    if (key === 'Escape' || key === 'Backspace') {
      event.preventDefault();
      if (this._rigId) this._show({});
      else this.leaveScene();
      return;
    }
    if (key !== 'Enter' && key !== ' ') return;
    event.preventDefault();
    if (event.repeat) return;
    const item = this._focusables[this._focus];
    if (!item) { this._moveFocus(1); return; }
    if (item.press) { item.press(); return; }

    const entry = this._tiles.get(item.stepId);
    if (this.run.done.includes(item.stepId)) { this._try(item.stepId); return; }
    if (entry.step.action === 'tap') this._try(item.stepId);
    else if (entry.step.action === 'hold') this._startHold(entry, true);
    else if (this._carried === entry) { this._drop(); this._try(item.stepId); } else {
      this._drop();
      this._carried = entry;
      entry.bg.setFillStyle(COL.tileCarried);
      this._say('Picked up. Press Enter again to put it on the bench.');
    }
  }
}
