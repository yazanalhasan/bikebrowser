/**
 * BioLabScene — Jamilla's lab (card LAB-0).
 *
 * One scene, eight stations picked from a menu. Station data lives in
 * data/labModules.js, the rules in systems/lab/labBench.js, positions in
 * public/layouts/bio-lab.layout.json.
 *
 * Follows the LabRigBase conventions (the whole room on screen, no player,
 * the HUD's leave control). It does not extend LabRigBase, which is built
 * around a sample selector, a START button and a chart.
 *
 * Touch and mouse: tap a station, tap a guess, drag a slider.
 * Keyboard: arrows pick and slide, Enter chooses, 1-3 guess, Esc goes back.
 * Station art (card #626) shows when its textures are loaded; every picture
 * has a drawn or text-only fallback. Nothing is spoken aloud.
 */

import LocalSceneBase from './LocalSceneBase.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { loadResponsiveLayout } from '../utils/loadLayout.js';
import { ART, ACT1_ART } from '../../../game/assets/act1ArtRegistry.js';
import { addArt, addBackdrop, hasArt } from '../../../game/assets/act1Art.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { persistPlayState } from '../systems/playPersist.js';
import { LAB_MODULES } from '../data/labModules.js';
import {
  isLabModuleUnlocked, startBench, reading, makeGuess, canMoveSlider, setSlider, toggleSwitch, RIG_MODELS,
} from '../systems/lab/labBench.js';

const SCENE_KEY = 'BioLabScene';
const LAYOUT_KEY = 'bioLabLayout';
const KEY_STEP = 5;

const INK = '#1f2a24';
const PAPER = 0xf6f1df;
const EDGE = 0x3f6b52;
const FOCUS = 0xd97706;

export default class BioLabScene extends LocalSceneBase {
  static layoutEditorConfig = {
    layoutAssetKey: LAYOUT_KEY,
    layoutPath: 'layouts/bio-lab.layout.json',
  };

  constructor() {
    super(SCENE_KEY);
  }

  preload() {
    super.preload?.();
    this.load.json(LAYOUT_KEY, 'layouts/bio-lab.layout.json');
  }

  getWorldSize() {
    const fit = this._fit || loadResponsiveLayout(this, LAYOUT_KEY);
    return { width: fit.designWidth, height: fit.designHeight };
  }

  getCameraFitMode() { return 'contain'; }

  hidesPlayer() { return true; }

  create() {
    this._fit = loadResponsiveLayout(this, LAYOUT_KEY);
    this.layout = this._fit.objects;
    super.create();
    // A phone turned sideways needs the other layout: rebuild.
    const shape = (f) => `${f.designWidth}x${f.designHeight}`;
    const onResize = () => {
      if (shape(loadResponsiveLayout(this, LAYOUT_KEY)) === shape(this._fit)) return;
      this._keepView = true;
      this._fit = null;
      this.scene.restart();
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }

  createWorld() {
    this.registry.set('sceneOwnsHud', true);
    // No banner may cover a question, a slider or the experiment.
    this.registry.set('holdToasts', true);
    this.events.once('shutdown', () => {
      this.registry.set('sceneOwnsHud', false);
      this.registry.set('holdToasts', false);
    });

    // Each visit starts at the menu; only a rotation keeps the bench.
    if (!this._keepView) {
      this._module = null;
      this._bench = null;
      this._focus = 0;
      this._lockedTap = null;
    }
    this._keepView = false;
    this._drag = null;
    this._parts = [];

    this.leaveScene = () => {
      if (this._transitioning) return false;
      transitionTo(this, 'ZuzuGarageScene', 'fromBioLab');
      return true;
    };
    this.leaveSceneLabel = 'Back to Garage';

    this.input.keyboard.on('keydown', (event) => this._onKey(event));
    this.input.on('pointermove', (p) => {
      if (this._drag && p.isDown) this._slideTo(this._drag, p.worldX);
    });
    this.input.on('pointerup', () => { this._drag = null; });
    this.input.on('gameout', () => { this._drag = null; });

    this._render();
  }

  // ── Drawing ────────────────────────────────────────────────────────

  _keep(obj) {
    this._parts.push(obj);
    return obj;
  }

  _text(x, y, content, size, extra = {}) {
    return this._keep(this.add.text(x, y, content, {
      fontFamily: 'sans-serif', fontSize: `${size}px`, color: INK, align: 'center', ...extra,
    }).setOrigin(0.5).setDepth(3));
  }

  /** A small name tag on a drawn object, so a child knows what it is. */
  _label(x, y, content) {
    return this._text(x, y, content, 13, { backgroundColor: '#ffffff', padding: { x: 3, y: 1 } })
      .setDepth(4);
  }

  /** A rounded UI panel centred on (x, y). */
  _panel(x, y, w, h, fill, edge = null, alpha = 1) {
    const g = this._keep(this.add.graphics().setDepth(alpha < 1 ? 1 : 2));
    g.fillStyle(fill, alpha).fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    if (edge !== null) g.lineStyle(3, edge).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    return g;
  }

  /** A card at a layout entry. `onTap` makes it a button. */
  _box(o, { fill = PAPER, edge = EDGE, onTap = null } = {}) {
    this._panel(o.x, o.y, o.w, o.h, fill, edge);
    if (!onTap) return;
    const hit = this._keep(this.add.zone(o.x, o.y, o.w, o.h).setDepth(5)
      .setInteractive({ useHandCursor: true }));
    hit.on('pointerdown', () => {
      if (!this._isUiBlockingWorldInput()) onTap();
    });
  }

  _render() {
    for (const part of this._parts) part.destroy();
    this._parts = [];
    const room = this.layout.room;
    // The gallery, or else the painted lab wall; a see-through sheet over
    // either keeps the text clear.
    const gallery = this._renderGallery(room);
    if (!gallery) {
      const wall = addBackdrop(this, ART.materiallab_wall_backdrop,
        room.x - room.w / 2, room.y - room.h / 2, room.w, room.h, { depth: 0 });
      if (wall) this._keep(wall);
    }
    this._panel(room.x, room.y, room.w - 12, room.h - 12, 0xcfe0d4, null, gallery && !this._module ? 0.55 : 0.82);
    if (this._module) this._renderBench();
    else this._renderMenu();
  }

  /** The gallery picture, filling the room without stretching. */
  _renderGallery(room) {
    const key = ART.lab_gallery;
    if (!hasArt(this, key)) return false;
    const { width, height } = ACT1_ART[key];
    const scale = Math.max(room.w / width, room.h / height);
    const img = this._keep(addArt(this, key, room.x, room.y, { scale, anchor: 'icon', depth: 0 }));
    img.setCrop((width - room.w / scale) / 2, (height - room.h / scale) / 2,
      room.w / scale, room.h / scale);
    return true;
  }

  /** A picture fitted inside a layout box, or null when it is not loaded. */
  _picture(slot, box, depth = 3) {
    const key = ART[slot];
    if (!hasArt(this, key)) return null;
    const scale = Math.min(box.w / ACT1_ART[key].width, box.h / ACT1_ART[key].height);
    return this._keep(addArt(this, key, box.x, box.y, { scale, anchor: 'icon', depth }));
  }

  _renderHeader(title, subtitle, slot = 'subtitle') {
    const t = this.layout.title;
    const s = this.layout[slot];
    this._text(t.x, t.y, title, 24, { fontStyle: 'bold', wordWrap: { width: t.w } });
    this._text(s.x, s.y, subtitle, 16, { wordWrap: { width: s.w } });
  }

  _renderMenu() {
    const state = this.registry.get('gameState');
    // A locked card is only a lock and a place; tapping it says how to open
    // it, with the script's hint and a plain word for "module".
    const tapped = this._lockedTap;
    this._renderHeader("Jamilla's Lab",
      tapped ? `${tapped.hint} (A module is a lab bench.)` : 'Pick a bench.');
    LAB_MODULES.forEach((module, i) => {
      const o = this.layout[`station_${module.stage}`];
      const open = isLabModuleUnlocked(module, state, LAB_MODULES);
      this._box(o, {
        fill: open ? PAPER : 0xb9c2bb,
        edge: i === this._focus ? FOCUS : EDGE,
        onTap: () => this._openStation(i),
      });
      const note = open
        ? (module.rig ? 'Open' : 'Open. This bench is still being built.')
        : 'Locked';
      // With a picture, the words move over to its right.
      const art = this.layout[`station_art_${module.stage}`];
      const picture = this._picture(module.art, art);
      const left = picture ? art.x + art.w / 2 : o.x - o.w / 2;
      const width = o.x + o.w / 2 - left;
      if (picture && !open) {
        picture.setAlpha(0.45);
        this._picture('lab_locked',
          { x: art.x + art.w * 0.3, y: art.y + art.h * 0.2, w: art.w * 0.4, h: art.h * 0.5 }, 4);
      }
      const wrap = { wordWrap: { width: width - (picture ? 10 : 16) } };
      const name = open ? `${module.region}: ${module.title}` : module.region;
      this._text(left + width / 2, o.y - o.h * 0.24, name, 15, { fontStyle: 'bold', ...wrap });
      this._text(left + width / 2, o.y + o.h * 0.18, note, open ? 12 : 15, wrap);
    });
  }

  _openStation(i) {
    const module = LAB_MODULES[i];
    this._focus = i;
    const open = isLabModuleUnlocked(module, this.registry.get('gameState'), LAB_MODULES);
    // Locked and unbuilt benches keep the menu up.
    this._lockedTap = open ? null : module;
    if (open && module.rig) {
      this._module = module;
      this._bench = startBench(module);
      this._focus = 0;
      // No answer looks chosen until a key is used on the choices.
      this._ring = false;
      this.registry.get('audioManager')?.playSfx?.('ui_tap');
    }
    this._render();
  }

  _closeBench() {
    this._focus = LAB_MODULES.indexOf(this._module);
    this._module = null;
    this._bench = null;
    this._drag = null;
    this._render();
  }

  _renderBench() {
    const module = this._module;
    const bench = this._bench;
    const value = reading(module, bench);
    if (bench.step === 'name') this._renderHeader(module.title, module.concept, 'bench_concept');
    else this._renderHeader(module.title, `${module.region} bench`);

    const back = this.layout.benches_button;
    this._box(back, { onTap: () => this._closeBench() });
    this._text(back.x, back.y, 'All benches', 15);

    // Stage 0 builds its bench from separate pictures; the others show theirs
    // beside the live apparatus.
    if (module.rig !== 'life-needs') this._picture(module.art, this.layout.bench_art);
    APPARATUS[module.rig]?.(this, this.layout.bench_plant, value, bench.values);
    this._renderIndicator(value);
    const second = module.secondIndicator;
    if (second) {
      this._renderIndicator(RIG_MODELS[second.model](bench.values), second, this.layout.bench_health_2);
    }
    module.sliders.forEach((slider, i) => this._renderSlider(slider, this.layout[`bench_slider_${i}`], i));

    if (bench.step === 'name') {
      this._renderSwitch();
      this._renderCards();
    } else this._renderPrompt();
  }

  _renderIndicator(value, indicator = this._module.indicator, o = this.layout.bench_health) {
    this._box(o, { fill: 0xffffff });
    // A fixed colour for readings where low is not bad, such as a speed.
    const color = indicator.color ?? (value >= 70 ? 0x3f9142 : value >= 35 ? 0xd99a1b : 0xc0392b);
    const w = (o.w - 6) * (value / 100);
    if (w > 0) this._panel(o.x - o.w / 2 + 3 + w / 2, o.y, w, o.h - 6, color).setDepth(3);
    if (indicator.markStart) {
      const x = o.x - o.w / 2 + 3 + ((o.w - 6) * reading(this._module, startBench(this._module))) / 100;
      this._keep(this.add.rectangle(x, o.y, 4, o.h + 8, 0x1f2a24).setDepth(4));
      this._label(x, o.y - o.h / 2 - 10, 'start');
    }
    const words = indicator.words || ['healthy', 'struggling', 'very sick'];
    const word = words[value >= 70 ? 0 : value >= 35 ? 1 : 2];
    // Wraps rather than run off a narrow bench.
    this._text(o.x, o.y + o.h / 2 + 3, `${indicator.label}: ${word}`, 15,
      { wordWrap: { width: o.w + 16 } }).setOrigin(0.5, 0);
  }

  _track(o) {
    return { left: o.x - o.w / 2 + 24, width: o.w - 48, y: o.y + 12 };
  }

  _renderSlider(slider, o, index) {
    const module = this._module;
    const bench = this._bench;
    const live = canMoveSlider(module, bench, slider.id);
    const focused = live && (bench.step === 'test' || index === this._focus);
    const track = this._track(o);
    this._box(o, { fill: live ? PAPER : 0xdfe4dc, edge: focused ? FOCUS : EDGE });
    this._text(o.x, o.y - 16, slider.label, 16, { fontStyle: 'bold' });
    this._keep(this.add.rectangle(o.x, track.y, track.width, 8, 0x8a9a90).setDepth(3));
    const knobX = track.left + (track.width * bench.values[slider.id]) / 100;
    this._keep(this.add.circle(knobX, track.y, 14, live ? FOCUS : 0x8a9a90)
      .setStrokeStyle(2, 0xffffff).setDepth(4));
    const dial = this._picture('lab_dial', { x: knobX, y: track.y, w: 26, h: 26 }, 4);
    if (dial && !live) dial.setTint(0x9aa8a0);
    const [low, high] = slider.ends || ['less', 'more'];
    this._text(o.x - o.w / 2 + 34, o.y - 16, low, 12);
    this._text(o.x + o.w / 2 - 34, o.y - 16, high, 12);
    // The whole row answers a finger, not just the thin track.
    const hit = this._keep(this.add.zone(o.x, o.y, o.w, o.h).setDepth(5)
      .setInteractive({ useHandCursor: live }));
    hit.on('pointerdown', (p) => {
      if (this._isUiBlockingWorldInput() || !canMoveSlider(module, this._bench, slider.id)) return;
      this._drag = slider.id;
      this._focus = index;
      this._slideTo(slider.id, p.worldX);
    });
  }

  _slideTo(id, worldX) {
    const index = this._module.sliders.findIndex((s) => s.id === id);
    const track = this._track(this.layout[`bench_slider_${index}`]);
    this._setValue(id, ((worldX - track.left) / track.width) * 100);
  }

  _setValue(id, value) {
    const next = setSlider(this._module, this._bench, id, value);
    if (next === this._bench) return;
    if (next.step === 'name' && this._bench.step !== 'name') {
      this._drag = null;
      this.registry.get('audioManager')?.playSfx?.('ui_success');
      this._recordLabStage(this._module.id);
    }
    this._bench = next;
    this._render();
  }

  _renderPrompt() {
    const module = this._module;
    const bench = this._bench;
    const p = this.layout.bench_prompt;
    const wrap = { wordWrap: { width: p.w }, fontStyle: 'bold' };
    if (bench.step === 'test') {
      this._text(p.x, p.y, bench.missedBest ? module.test.again : module.test.ask, 18, wrap);
      // The line for the guess, where the choices were.
      const line = module.predict.feedback?.[bench.guess];
      const f = this.layout.bench_feedback;
      if (line) this._text(f.x, f.y, line, 16, { wordWrap: { width: f.w } });
      return;
    }
    this._text(p.x, p.y, `Guess first. ${module.predict.question}`, 18, wrap);
    module.predict.choices.forEach((choice, i) => {
      const o = this.layout[`bench_choice_${i}`];
      this._box(o, { edge: this._ring && i === this._focus ? FOCUS : EDGE, onTap: () => this._guess(i) });
      this._text(o.x, o.y, `${i + 1}. ${choice}`, 16, { wordWrap: { width: o.w - 14 } });
    });
  }

  _recordLabStage(id) {
    const state = this.registry.get('gameState') || {};
    const completed = { ...(state.bioLab?.completed || {}), [id]: true };
    const stages = { ...(state.jamilla_microbiome?.stages || {}), [id]: true };
    persistPlayState(this, {
      ...state,
      bioLab: { ...(state.bioLab || {}), completed },
      jamilla_microbiome: { stages },
    });
  }

  _guess(i) {
    this._bench = makeGuess(this._module, this._bench, i);
    this._focus = this._module.sliders.findIndex((s) => s.id === this._module.test.slider);
    this._render();
  }

  _renderSwitch() {
    const module = this._module;
    if (!module.toggle) return;
    const on = this._bench.switchOn;
    const o = this.layout.bench_switch;
    this._box(o, { edge: FOCUS, onTap: () => this._flip() });
    this._text(o.x, o.y, on ? module.toggle.on : module.toggle.off, 16, { fontStyle: 'bold' });
    const line = this.layout.bench_second;
    if (on) this._text(line.x, line.y, module.secondLook, 16, { wordWrap: { width: line.w } });
  }

  _flip() {
    this._bench = toggleSwitch(this._module, this._bench);
    this.registry.get('audioManager')?.playSfx?.('ui_tap');
    this._render();
  }

  _renderCards() {
    const module = this._module;
    const p = this.layout.bench_prompt;
    const right = this._bench.guess === module.predict.answer;
    this._text(p.x, p.y, right ? 'Your guess was right!' : 'Surprise! The test showed something new.', 16,
      { wordWrap: { width: p.w } });
    for (const [o, heading, body] of [
      [this.layout.card_notebook, "Jamilla's notebook", module.notebook],
      [this.layout.card_garage, "Zuzu's garage card", module.garage],
    ]) {
      this._box(o);
      this._text(o.x, o.y, `${heading}\n${body}`, 14, { wordWrap: { width: o.w - 18 } });
    }
  }

  // ── Keyboard ───────────────────────────────────────────────────────

  _onKey(event) {
    if (this._transitioning || this._isUiBlockingWorldInput()) return;
    const key = event.key;
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[key];
    const enter = key === 'Enter' || key === ' ';
    if (!this._module) {
      if (key === 'Escape') this.leaveScene();
      else if (step) {
        this._focus = (this._focus + step + LAB_MODULES.length) % LAB_MODULES.length;
        this._render();
      } else if (enter) this._openStation(this._focus);
      return;
    }
    if (key === 'Escape') {
      this._closeBench();
    } else if (this._bench.step === 'predict') {
      const n = this._module.predict.choices.length;
      if ((step || enter) && !this._ring) {
        // The first press only shows where the keyboard is.
        this._ring = true;
        this._render();
      } else if (step) {
        this._focus = (this._focus + step + n) % n;
        this._render();
      } else if (enter) this._guess(this._focus);
      else if (Number(key) >= 1 && Number(key) <= n) this._guess(Number(key) - 1);
    } else if (step) {
      const sliders = this._module.sliders;
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        if (this._bench.step !== 'name') return;
        this._focus = (this._focus + step + sliders.length) % sliders.length;
        this._render();
        return;
      }
      const id = sliders[this._focus].id;
      this._setValue(id, this._bench.values[id] + step * KEY_STEP);
    } else if (enter && this._bench.step === 'name' && this._module.toggle) {
      this._flip();
    }
  }
}

/**
 * A game-scale line (no numbers): the reading across one slider, with a dot
 * where the child is now.
 */
function drawCurve(g, module, values, id, box) {
  const at = (x) => ({
    x: box.x + (box.w * x) / 100,
    y: box.y + box.h - (box.h * RIG_MODELS[module.rig]({ ...values, [id]: x })) / 100,
  });
  g.fillStyle(0xffffff).fillRect(box.x, box.y, box.w, box.h);
  g.lineStyle(2, 0x8a9a90).strokeRect(box.x, box.y, box.w, box.h);
  g.lineStyle(3, 0x1f2a24).beginPath();
  g.moveTo(at(0).x, at(0).y);
  for (let x = 5; x <= 100; x += 5) g.lineTo(at(x).x, at(x).y);
  g.strokePath();
  const now = at(values[id]);
  g.fillStyle(FOCUS).fillCircle(now.x, now.y, 6);
}

const LIFE_NEEDS_ART = ['lab_desk', 'lab_plant', 'lab_watering_can', 'lab_lamp', 'lab_bottle'];

/**
 * Stage 0 from its separate pictures: the plant yellows, browns and shrinks
 * as health falls, the lamp glows with the light, and a gauge under the can
 * and the bottle shows how much. False when any picture is not loaded.
 */
function lifeNeedsPictures(scene, o, health, values) {
  if (!LIFE_NEEDS_ART.every((slot) => hasArt(scene, ART[slot]))) return false;
  // Offsets are in art pixels: the set is 153 wide and 141 tall.
  const unit = Math.min(o.w / 153, o.h / 141);
  const floor = o.y + (141 * unit) / 2;
  const top = floor - 37 * unit;
  const put = (slot, dx, y, depth) => scene._keep(
    addArt(scene, ART[slot], o.x + dx * unit, y, { scale: unit, anchor: 'ground', depth }),
  );
  const g = scene._keep(scene.add.graphics().setDepth(2));
  g.fillStyle(0xffd84d, (values.light / 100) * 0.8)
    .fillCircle(o.x + 44 * unit, top - 46 * unit, 20 * unit);
  put('lab_desk', 0, floor, 2);
  put('lab_watering_can', -48, top, 3);
  put('lab_lamp', 56, top, 3);
  const h = health / 100;
  const plant = put('lab_plant', 0, top, 3);
  plant.setScale(unit, unit * (0.75 + 0.25 * h));
  if (h < 0.7) plant.setTint(h >= 0.35 ? 0xe8d070 : 0xa07850);
  put('lab_bottle', 34, top, 4);
  const gauges = scene._keep(scene.add.graphics().setDepth(3));
  for (const [dx, color, amount] of [[-32, 0x3b82c4, values.water], [32, 0x7a9a3a, values.nutrient]]) {
    const x = o.x + (dx - 18) * unit;
    const y = floor - 24 * unit;
    gauges.fillStyle(0xffffff).fillRect(x, y, 36 * unit, 7 * unit);
    gauges.fillStyle(color).fillRect(x, y, (36 * unit * amount) / 100, 7 * unit);
    gauges.lineStyle(1, 0x1f2a24).strokeRect(x, y, 36 * unit, 7 * unit);
  }
  return true;
}

/**
 * Placeholder apparatus per rig, drawn inside its layout entry.
 * The plant droops and browns as health falls; the can, lamp and bottle
 * fill with their sliders.
 */
const APPARATUS = {
  // A sealed chamber with a lettuce. Leaves shrink and redden as the air
  // thins, and there are fewer dots of air around it.
  'thin-air': (scene, o, size, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const left = o.x - o.w / 2;
    const top = o.y - o.h / 2;
    g.fillStyle(0xeef7ff).fillRoundedRect(left, top, o.w, o.h, 24);
    g.lineStyle(4, 0x1f2a24).strokeRoundedRect(left, top, o.w, o.h, 24);
    const air = 30 - Math.round(values.air * 0.22);
    for (let i = 0; i < air; i += 1) {
      g.fillStyle(0x7fb2d9).fillCircle(
        left + o.w * (0.08 + 0.84 * ((i * 0.7549) % 1)), top + o.h * (0.08 + 0.6 * ((i * 0.5698) % 1)), 3,
      );
    }
    const base = top + o.h * 0.76;
    g.fillStyle(0xb5623c).fillRect(o.x - o.w * 0.2, base, o.w * 0.4, o.h * 0.18);
    const red = RIG_MODELS['thin-air-red'](values) / 100;
    const leaf = Math.min(o.w, o.h) * 0.42 * (size / 100);
    for (const [dx, dy] of [[-0.6, -0.3], [0.6, -0.3], [-0.3, -0.75], [0.3, -0.75], [0, -0.4]]) {
      const x = o.x + dx * leaf;
      const y = base + dy * leaf;
      g.fillStyle(0x5cab4a).fillEllipse(x, y, leaf, leaf * 0.8);
      g.fillStyle(0xa3324b, red).fillEllipse(x, y - leaf * 0.08, leaf * 0.75, leaf * 0.55);
      g.lineStyle(2, 0x2f5a2a).strokeEllipse(x, y, leaf, leaf * 0.8);
    }
  },
  // A tank with a branching coral. Its colour and the algae inside it go as
  // the reading falls; the lost algae drift in the water.
  'coral-reef': (scene, o, color, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const h = color / 100;
    const left = o.x - o.w / 2;
    const top = o.y - o.h / 2;
    const warm = Math.max(0, (values.temperature - 45) / 55);
    g.fillStyle(warm > 0.5 ? 0xcfe8e4 : 0xbfe0f5).fillRoundedRect(left, top, o.w, o.h, 8);
    // Sun, thermometer, dirt.
    g.fillStyle(0xffd84d, 0.2 + 0.8 * (values.light / 100)).fillCircle(left + o.w * 0.14, top + o.h * 0.12, o.w * 0.07);
    const tube = o.h * 0.4;
    const x = left + o.w * 0.9;
    const bulb = top + o.h * 0.5;
    g.fillStyle(0xffffff).fillRect(x - 4, bulb - tube, 8, tube);
    g.fillStyle(0xe4572e).fillRect(x - 4, bulb - (tube * values.temperature) / 100, 8, (tube * values.temperature) / 100);
    g.fillCircle(x, bulb, 8);
    g.fillStyle(0xc9a86a).fillRect(left, top + o.h * 0.88, o.w, o.h * 0.12);
    const mix = (from, to) => [16, 8, 0].reduce((out, shift) => {
      const a = (from >> shift) & 0xff;
      const b = (to >> shift) & 0xff;
      return out | (Math.round(a + (b - a) * h) << shift);
    }, 0);
    const body = mix(0xffffff, 0xd9648a);
    const base = top + o.h * 0.88;
    const thick = Math.min(o.w, o.h) * 0.11;
    const tips = [[-0.26, 0.5], [-0.08, 0.66], [0.12, 0.58], [0.28, 0.42]]
      .map(([dx, up]) => ({ x: o.x + o.w * dx, y: base - o.h * up }));
    const fork = { x: o.x, y: base - o.h * 0.16 };
    // Dark edge first, so a white coral still shows.
    for (const [width, tint] of [[thick + 4, 0x6b4a55], [thick, body]]) {
      g.lineStyle(width, tint).lineBetween(o.x, base, fork.x, fork.y);
      for (const tip of tips) {
        g.lineBetween(fork.x, fork.y, tip.x, tip.y);
        g.fillStyle(tint).fillCircle(tip.x, tip.y, width / 2);
      }
    }
    const inside = Math.round(h * 16);
    const dot = thick * 0.2;
    for (let i = 0; i < 16; i += 1) {
      const tip = tips[i % 4];
      const along = 0.3 + 0.2 * Math.floor(i / 4);
      const at = i < inside
        ? { x: fork.x + (tip.x - fork.x) * along, y: fork.y + (tip.y - fork.y) * along }
        : { x: left + o.w * (0.08 + 0.84 * ((i * 0.7549) % 1)), y: top + o.h * (0.14 + 0.3 * ((i * 0.5698) % 1)) };
      g.fillStyle(0x6b7f2a).fillCircle(at.x, at.y, dot);
    }
    g.fillStyle(0x7a6a45, (values.pollution / 100) * 0.55).fillRoundedRect(left, top, o.w, o.h, 8);
  },
  // Two sides of a wall: one crowded, one not. Pieces in the wall show how
  // fast they cross. The helper doors are the two gaps.
  membrane: (scene, o, speed, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const top = o.y - o.h / 2;
    g.fillStyle(0xdbeefa).fillRoundedRect(o.x - o.w / 2, top, o.w, o.h, 8);
    const wall = o.w * 0.08;
    g.fillStyle(0xd9b36c).fillRect(o.x - wall / 2, top, wall, o.h);
    const size = Math.min(o.w, o.h) * 0.03;
    const dot = (x, y) => g.fillStyle(0xd97706).fillCircle(x, y, size);
    const side = (from, count) => {
      for (let i = 0; i < count; i += 1) {
        dot(from + o.w * (0.04 + 0.32 * ((i * 0.7549) % 1)), top + o.h * (0.06 + 0.88 * ((i * 0.5698) % 1)));
      }
    };
    side(o.x - o.w / 2, 4 + Math.round(values.difference * 0.3));
    side(o.x + wall, 4);
    const open = scene._bench.switchOn;
    for (const at of [0.3, 0.7]) {
      const y = top + o.h * at;
      g.fillStyle(0x7c5cbf).fillRoundedRect(o.x - wall, y - o.h * 0.09, wall * 2, o.h * 0.18, 4);
      g.fillStyle(open ? 0xdbeefa : 0x4a3580).fillRect(o.x - wall, y - o.h * 0.025, wall * 2, o.h * 0.05);
    }
    scene._label(o.x, top + o.h * 0.5, 'doors');
    scene._label(o.x - o.w * 0.27, top + o.h * 0.07, 'tiny pieces');
    const crossing = Math.round(speed / 10);
    for (let i = 0; i < crossing; i += 1) {
      // Open doors carry the pieces; closed, they slip through the wall.
      const y = open
        ? top + o.h * (i % 2 ? 0.7 : 0.3)
        : top + o.h * (0.08 + 0.84 * ((i * 0.618) % 1));
      dot(o.x + (open ? (i - crossing / 2) * size * 1.6 : 0), y);
    }
  },
  // A cell that shrinks, salt crowding the water around it, and a tray of
  // compatible solutes that show inside the cell once it is named.
  'cell-water': (scene, o, hydration, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const top = o.y - o.h / 2;
    const h = o.h * 0.74;
    const cy = top + h / 2;
    g.fillStyle(0xbfe0f5).fillRoundedRect(o.x - o.w / 2, top, o.w, h, 8);
    const full = Math.min(o.w, h) * 0.66;
    const size = full * (0.5 + 0.5 * (hydration / 100));
    g.fillStyle(0x8fd19e).fillCircle(o.x, cy, size / 2);
    g.lineStyle(4, 0x3f6b52).strokeCircle(o.x, cy, size / 2);
    g.fillStyle(0x3f6b52).fillCircle(o.x, cy, size * 0.12);
    // Salt stays outside the cell.
    const salt = Math.round((values.salt / 100) * 24);
    for (let i = 0; i < salt; i += 1) {
      const angle = i * 2.4;
      const ring = i % 2 ? 0.46 : 0.4;
      const x = o.x + Math.cos(angle) * o.w * ring;
      const y = cy + Math.sin(angle) * h * ring;
      g.fillStyle(0xffffff).fillRect(x - 4, y - 4, 8, 8);
      g.lineStyle(1, 0x1f2a24).strokeRect(x - 4, y - 4, 8, 8);
    }
    const dot = (x, y) => g.fillStyle(0xd97706).fillCircle(x, y, full * 0.04);
    const trayY = o.y + o.h * 0.42;
    g.lineStyle(3, 0x3f6b52).strokeRect(o.x - o.w * 0.4, trayY - o.h * 0.07, o.w * 0.8, o.h * 0.14);
    for (let i = 0; i < 7; i += 1) dot(o.x + (i - 3) * o.w * 0.1, trayY);
    scene._label(o.x, o.y + o.h * 0.295, 'sweet stuff');
    scene._label(o.x - o.w * 0.34, top + 11, 'white = salt');
    if (scene._bench.step === 'name') {
      for (let i = 0; i < 6; i += 1) dot(o.x + Math.cos(i) * size * 0.3, cy + Math.sin(i) * size * 0.3);
    }
  },
  // A chain that is bunched up when folded and strung out when not, a heat
  // source, and a tray of helpers that come to the chain once it is named.
  'protein-folding': (scene, o, folded, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const loose = 1 - folded / 100;
    const beads = Array.from({ length: 12 }, (_, i) => {
      // A tangled ball: the angle and reach never repeat.
      const curl = i * 2.4;
      const reach = 0.06 + 0.09 * ((i * 5) % 12) / 11;
      const tight = { x: Math.cos(curl) * o.w * reach, y: Math.sin(curl) * o.h * reach };
      const open = { x: o.w * (i / 11 - 0.5) * 0.9, y: (i % 2 ? 1 : -1) * o.h * 0.05 };
      return {
        x: o.x + tight.x + (open.x - tight.x) * loose,
        y: o.y - o.h * 0.16 + tight.y + (open.y - tight.y) * loose,
      };
    });
    g.lineStyle(4, 0x1f2a24).strokePoints(beads);
    const size = Math.min(o.w, o.h) * 0.04;
    beads.forEach((b, i) => g.fillStyle(i % 3 ? 0x3b82c4 : 0xd97706).fillCircle(b.x, b.y, size));
    // Heat source.
    const base = o.y + o.h * 0.24;
    const flame = o.h * (0.04 + 0.16 * (values.temperature / 100));
    g.fillStyle(0xe4572e).fillTriangle(o.x - o.w * 0.08, base, o.x + o.w * 0.08, base, o.x, base - flame);
    g.fillStyle(0x1f2a24).fillRect(o.x - o.w * 0.16, base, o.w * 0.32, o.h * 0.05);
    // Helper tray; once named, two helpers hold on to the chain.
    const trayY = o.y + o.h * 0.42;
    g.lineStyle(3, 0x3f6b52).strokeRect(o.x - o.w * 0.4, trayY - o.h * 0.07, o.w * 0.8, o.h * 0.14);
    const helper = (x, y) => g.fillStyle(0x7c5cbf).fillRoundedRect(x - size * 2, y - size, size * 4, size * 2, size);
    for (const dx of [-0.25, 0, 0.25]) helper(o.x + dx * o.w, trayY);
    scene._label(o.x + o.w * 0.24, base - o.h * 0.05, 'heat');
    scene._label(o.x - o.w * 0.29, base + o.h * 0.04, 'helpers');
    if (scene._bench.step === 'name') {
      for (const i of [2, 9]) helper(beads[i].x, beads[i].y - size * 2);
    }
  },
  // Chamber window with microbes (fewer lit as survival falls), a UV lamp,
  // and the survival line for the slider in use.
  'alpine-microbes': (scene, o, survival, values) => {
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const r = Math.min(o.w, o.h * 0.6) * 0.46;
    const cy = o.y - o.h / 2 + r + 2;
    g.fillStyle(0xdbeefa).fillCircle(o.x, cy, r);
    g.lineStyle(4, 0x1f2a24).strokeCircle(o.x, cy, r);
    const alive = Math.round((survival / 100) * 12);
    for (let i = 0; i < 12; i += 1) {
      const angle = i * 2.4;
      const far = r * 0.8 * Math.sqrt((i + 0.5) / 12);
      g.fillStyle(i < alive ? 0x3f9142 : 0xb3aea3)
        .fillEllipse(o.x + Math.cos(angle) * far, cy + Math.sin(angle) * far, r * 0.24, r * 0.15);
    }
    g.fillStyle(0x8b5cf6, values.uv / 100).fillCircle(o.x + o.w * 0.4, cy - r * 0.8, o.w * 0.07);
    g.lineStyle(2, 0x1f2a24).strokeCircle(o.x + o.w * 0.4, cy - r * 0.8, o.w * 0.07);
    scene._label(o.x + o.w * 0.4, cy - r * 0.8 + o.w * 0.07 + 10, 'UV');
    scene._label(o.x, o.y + o.h * 0.16 - 9, 'Higher dot = more alive');
    drawCurve(g, scene._module, values, scene._bench.active,
      { x: o.x - o.w / 2, y: o.y + o.h * 0.16, w: o.w, h: o.h * 0.34 });
  },
  'life-needs': (scene, o, health, values) => {
    if (lifeNeedsPictures(scene, o, health, values)) return;
    const g = scene._keep(scene.add.graphics().setDepth(2));
    const h = health / 100;
    const potTop = o.y + o.h * 0.2;
    g.fillStyle(0xb5623c).fillRect(o.x - o.w * 0.18, potTop, o.w * 0.36, o.h * 0.24);
    g.fillStyle(0x5a4030).fillRect(o.x - o.w * 0.16, potTop, o.w * 0.32, o.h * 0.05);
    const leaf = h >= 0.7 ? 0x3f9142 : h >= 0.35 ? 0xa4a63a : 0x8a6a3a;
    const tall = o.h * (0.28 + 0.22 * h);
    g.lineStyle(5, leaf).lineBetween(o.x, potTop, o.x, potTop - tall);
    g.fillStyle(leaf);
    for (const [at, side] of [[0.45, -1], [0.7, 1], [1, -1], [1, 1]]) {
      const y = potTop - tall * at + (1 - h) * o.h * 0.14;
      g.fillEllipse(o.x + side * o.w * 0.14, y, o.w * 0.24, o.h * (0.05 + 0.06 * h));
    }
    // Water can, lamp, plant food bottle.
    const small = o.w * 0.14;
    const bottom = potTop + o.h * 0.24;
    for (const [dx, color, amount] of [[-0.36, 0x3b82c4, values.water], [0.36, 0x7a9a3a, values.nutrient]]) {
      const x = o.x + dx * o.w - small / 2;
      const tallBox = o.h * 0.3;
      g.fillStyle(0xffffff).fillRect(x, bottom - tallBox, small, tallBox);
      g.fillStyle(color).fillRect(x, bottom - (tallBox * amount) / 100, small, (tallBox * amount) / 100);
      g.lineStyle(2, 0x1f2a24).strokeRect(x, bottom - tallBox, small, tallBox);
    }
    const lampY = o.y - o.h * 0.42;
    g.fillStyle(0xffd84d, values.light / 100).fillCircle(o.x + o.w * 0.34, lampY, o.w * 0.11);
    g.lineStyle(3, 0x1f2a24).strokeCircle(o.x + o.w * 0.34, lampY, o.w * 0.11);
  },
};

registerSceneHmr(SCENE_KEY, import.meta.hot, BioLabScene);
