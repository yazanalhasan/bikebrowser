/**
 * ZuzuGarageScene — fully playable local garage scene.
 *
 * Zoomed-in, intimate garage space with:
 *   - Collision walls (adobe stucco)
 *   - Interactable workbench, bike rack, notebook desk
 *   - State-dependent upgrades (tool rack, work light, repair stand)
 *   - Exit to StreetBlockScene (south door)
 *   - Onboarding dialog
 *   - Save system integration
 *
 * World size: 800×600 (viewport-scale, no scrolling needed)
 */

import { INTEGER_ZOOM } from '../../../game/art/artConfig.js';
import Phaser from 'phaser';

import LocalSceneBase from './LocalSceneBase.js';
import { saveGame } from '../systems/saveSystem.js';
import { claimGarageWelcome } from '../systems/garageWelcome.js';
import QUESTS from '../data/quests.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { loadLayout } from '../utils/loadLayout.js';
import { advanceQuest, getCurrentStep } from '../systems/questSystem.js';
import { dialogForStep, NARRATOR } from '../systems/questDialog.js';
import {
  formatMissingWorkbenchIngredients,
  formatWorkbenchMemoryLine,
  formatWorkbenchRecipeNote,
  getKnownWorkbenchRecipes,
  getWorkbenchRecipe,
} from '../data/workbenchRecipes.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { groundDepth } from '../../../game/assets/act1Art.js';
import { WORLD_SIGN_DEPTH } from '../systems/labelLayout.js';
import { createTargetPointer, createOffscreenSign } from '../systems/targetPointer.js';
import { hudReservedRects } from '../ui/safeZones.js';
import { addSceneTitle } from '../ui/sceneTitle.js';
import { transitionTo } from '../systems/sceneTransition.js';
import { shownChoices } from '../systems/quiz/quizOrder.js';
import { addLamp } from '../systems/atmosphere.js';
import { mountShowcase } from '../systems/driveTrainRig.js';
import { mountBatteryStation } from './batteryGarageStation.js';
import { mountEbikeBench, EBIKE_GARAGE_LAYOUT_KEY, EBIKE_GARAGE_LAYOUT_PATH } from './ebikeGarageBench.js';
import { isStandVisible } from '../systems/vehicleLadder.js';

/** Where along the top wall the painted string of bulbs gives light (fractions of the room's width). */
const GARAGE_STRING_LIGHTS = Object.freeze([0.14, 0.38, 0.62, 0.86]);

/**
 * Ambient lift for the garage interior (see `_liftInteriorLight`).
 *
 * Warm cream, added not multiplied. At alpha 0.18 this adds roughly +45 to
 * red, +41 to green and +31 to blue wherever it covers, which takes the
 * room's mean luma from about 81 into the low 120s while keeping the
 * colour warm rather than grey.
 */
const GARAGE_AMBIENT_TINT = 0xffe1ac;
const GARAGE_AMBIENT_ALPHA = 0.18;

/** Daylight spilling through the open south door. */
const GARAGE_DAYLIGHT_TINT = 0xfff2cc;
const GARAGE_DAYLIGHT_ALPHA = 0.3;

function saveStateToRegistry(scene, state) {
  scene.registry.set('gameState', state);
  saveGame(state);
}

function appendJournalOnce(state, entry) {
  const journal = state?.journal || [];
  if (journal.includes(entry)) return state;
  return { ...state, journal: [...journal, entry] };
}

function rememberWorkbenchRecipe(state, recipeId) {
  const recipe = getWorkbenchRecipe(recipeId);
  if (!recipe) return state;

  const known = state?.knownWorkbenchRecipes || [];
  let next = known.includes(recipeId)
    ? state
    : { ...state, knownWorkbenchRecipes: [...known, recipeId] };

  next = appendJournalOnce(next, formatWorkbenchRecipeNote(recipe));
  return next;
}

function consumeIngredients(inventory, ingredients) {
  const next = [...inventory];
  for (const ingredient of ingredients) {
    const index = next.indexOf(ingredient);
    if (index !== -1) next.splice(index, 1);
  }
  return next;
}

function advanceSatisfiedBridgeMaterialSteps(state) {
  let next = state;
  for (let guard = 0; guard < 3; guard += 1) {
    if (next?.activeQuest?.id !== 'bridge_collapse') break;
    const step = getCurrentStep(next);
    const waitsForMaterial =
      (step?.type === 'forage' || step?.type === 'use_item') && step.requiredItem;
    if (!waitsForMaterial || !(next.inventory || []).includes(step.requiredItem)) break;

    const advanced = advanceQuest(next);
    if (!advanced.ok) break;
    next = advanced.state;
  }
  return next;
}

export default class ZuzuGarageScene extends LocalSceneBase {
  static layoutEditorConfig = {
    layoutAssetKey: 'zuzuGarageLayout',
    layoutPath: 'layouts/zuzu-garage.layout.json',
  };

  constructor() {
    super('ZuzuGarageScene');
  }

  getWorldSize() {
    return { width: 800, height: 600 };
  }

  preload() {
    super.preload?.();
    this.load.json('zuzuGarageLayout', 'layouts/zuzu-garage.layout.json');
    this.load.json(EBIKE_GARAGE_LAYOUT_KEY, EBIKE_GARAGE_LAYOUT_PATH);
  }

  /**
   * A perimeter wall: invisible collision body plus a band of the painted
   * wall plate. `o` is a layout rect given as centre x/y with w/h.
   * @private
   */
  _wallBand(o) {
    if (!o) return;
    this.addWall(o.x, o.y, o.w, o.h);
    // tileSprite (not a stretched image) so the plate is sampled at native
    // resolution and the stucco grain keeps its scale in a thin band.
    const band = this.addGroundTexture(
      ART.zuzugarage_wall_backdrop,
      o.x - o.w / 2, o.y - o.h / 2, o.w, o.h,
      { depth: 1 },
    );
    // The bands carry on past the room (a wide window sees the wall
    // beyond it), so they all sample the plate at the same place: by
    // world position. Each sampling from its own corner showed five
    // different pieces of the painting meeting at hard joins.
    if (band && INTEGER_ZOOM) {
      band.tilePositionX = band.x;
      band.tilePositionY = band.y;
    }
  }

  /**
   * Warm the room up without touching the art.
   *
   * Phaser's tint multiplies, so it can only darken a texture — brightening
   * has to be additive. Two ADD-blended washes do the work:
   *
   *   1. An even warm wash over the whole room, which lifts the floor and
   *      the stucco walls (most of the pixels on screen).
   *   2. A stronger pool inside the south doorway, so the lift reads as
   *      daylight coming in through the open door rather than as a flat
   *      filter over everything.
   *
   * Both sit above the floor (depth 0) and the wall bands (depth 1) but
   * below the props (depth 2+), so the workbench, bike and tools keep their
   * own contrast and the room does not look washed out.
   *
   * @param {number} width world width
   * @param {number} height world height
   * @private
   */
  _liftInteriorLight(width, height) {
    const ambient = this.add.graphics().setDepth(1.6);
    ambient.fillStyle(GARAGE_AMBIENT_TINT, 1);
    ambient.fillRect(0, 0, width, height);
    ambient.setAlpha(GARAGE_AMBIENT_ALPHA);
    ambient.setBlendMode(Phaser.BlendModes.ADD);

    // Daylight pool at the door. Drawn as a few stacked, inset bands so the
    // edge falls off instead of ending on a hard line.
    const doorway = this.layout.sun_glow;
    if (doorway) {
      const pool = this.add.graphics().setDepth(1.65);
      pool.setBlendMode(Phaser.BlendModes.ADD);
      const bands = 4;
      for (let i = 0; i < bands; i += 1) {
        const inset = i * 26;
        pool.fillStyle(GARAGE_DAYLIGHT_TINT, GARAGE_DAYLIGHT_ALPHA / bands);
        pool.fillRect(
          doorway.x - inset,
          doorway.y - inset * 1.6,
          doorway.w + inset * 2,
          doorway.h + inset * 1.6,
        );
      }
    }
    return ambient;
  }

  /**
   * Lead the child to the steel bracket while the quest wants it.
   *
   * One painted badge and the words "Steel bracket". It used to be a
   * circle, a triangle and a text drawn AT the bracket - shapes
   * standing in for art, and off the screen on arrival at both sizes,
   * because the camera follows the child and the workbench is in the
   * far corner. The pointer keeps the badge on screen: over the
   * bracket when it is in view, at the near edge of the free area
   * when it is not.
   *
   * @param {number} x
   * @param {number} y
   */
  _markSteelSample(x, y) {
    this._steelSpot = { x, y };
    this._syncSteelMarker();
    // It follows the save, whoever writes it: there when the quest is
    // asking for steel, gone the moment the bracket is in the bag.
    const onState = () => this._syncSteelMarker();
    this.registry.events.on('changedata-gameState', onState);
    this.events.once('shutdown', () => {
      this.registry.events.off('changedata-gameState', onState);
      this._clearSteelMarker();
    });
  }

  /** @private */
  _syncSteelMarker() {
    const state = this.registry.get('gameState') || {};
    const wants = state.activeQuest?.id === 'bridge_collapse'
      && !(state.inventory || []).includes('steel_sample');
    if (wants && !this._steelMarker && this._steelSpot) {
      this._steelMarker = createTargetPointer(this, {
        x: this._steelSpot.x,
        y: this._steelSpot.y,
        art: ART.ui_exclaim,
        label: 'Steel bracket',
        depth: WORLD_SIGN_DEPTH,
        // Clear of the HUD as it actually is - the quest card sits
        // exactly over the corner the workbench is in.
        blocked: (cam) => hudReservedRects(cam.width, cam.height, this.game.canvas),
      });
    } else if (!wants) {
      this._clearSteelMarker();
    }
  }

  /** Take the marker away once he has the bracket. */
  _clearSteelMarker() {
    this._steelMarker?.destroy();
    this._steelMarker = null;
  }

  onUpdate(delta) {
    this._steelMarker?.update(delta);
    this._ebikeBench?.update?.();
    this._stationSigns?.forEach((s) => s.update(delta));
  }

  createWorld() {
    this.layout = loadLayout(this, 'zuzuGarageLayout');
    const { width, height } = this.getWorldSize();
    const state = this.registry.get('gameState');

    // === FLOOR ===
    // Painted concrete floor. The slab seams are in the texture, so the
    // graphics grid that stood in for them is gone.
    this.addGroundTexture(ART.zuzugarage_floor, 0, 0, width, height);

    // === WALLS (collision + painted surface) ===
    // The wall backdrop plate supplies the stucco surface; each perimeter
    // band samples it, so the walls are art rather than a flat 0xd4a574 fill.
    for (const key of ['wall_top', 'wall_left', 'wall_right', 'wall_bottom_left', 'wall_bottom_right']) {
      this._wallBand(this.layout[key]);
    }

    // === AMBIENT LIGHT LIFT ===
    // The painted floor and wall plates read too dark for the very first
    // room a child sees (measured mean luma ~81 on the 01-zuzu-garage
    // capture). Brightened here in code rather than by regenerating the
    // art, so the plates stay exactly as delivered.
    this._liftInteriorLight(width, height);
    // The string of bulbs painted along the top wall gives real light
    // (P3): the bench, the pegboard, the bike and Zuzu warm up as they
    // near the top wall. The room's ambient stays at full, so this only
    // adds; nothing gets darker than it was painted. The floor and wall
    // plates are left out of it (see ATMOSPHERE: they cost too much).
    for (const fx of GARAGE_STRING_LIGHTS) {
      addLamp(this, Math.round(width * fx), 36, {
        color: 0xffd08a, radius: 260, intensity: 0.18, z: 80,
      });
    }

    // === STRING LIGHTS (ceiling ambience) ===
    // Ambience art from the bundle (slot `garage_lights`) — strung along the
    // top wall so the garage reads as somewhere a kid actually works.
    for (let i = 0; i < Math.ceil(width / 128); i += 1) {
      this.addProp(ART.garage_lights, i * 128 + 64, 46, { depth: 4 });
    }

    // === WINDOWS (right wall decorative) ===
    {
      const o = this.layout.window_top;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x87ceeb, 0.6).setDepth(1);
    }
    {
      const o = this.layout.window_top_frame;
      this.add.rectangle(o.x, o.y, o.w, o.h).setStrokeStyle(3, 0x8b7355).setDepth(1);
    }
    {
      const o = this.layout.window_bottom;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x87ceeb, 0.6).setDepth(1);
    }
    {
      const o = this.layout.window_bottom_frame;
      this.add.rectangle(o.x, o.y, o.w, o.h).setStrokeStyle(3, 0x8b7355).setDepth(1);
    }

    // === PEG BOARD (top wall) ===
    // One painted pegboard replaces the brown rectangle plus its row of
    // tool glyphs — the hanging tools are in the art.
    {
      const o = this.layout.peg_board;
      this.addProp(ART.tool_wall, o.x, o.y + o.h / 2, { displayWidth: o.w, depth: 2 });
    }

    // === WORKBENCH (left side) ===
    this._workbenchX = this.layout.workbench.x;
    this._workbenchY = this.layout.workbench.y;
    {
      // The workbench sprite carries the top, the legs and the clutter, so
      // the three rectangles that stood in for them are gone.
      const o = this.layout.workbench;
      const legs = this.layout.workbench_leg_left;
      const baseY = legs ? legs.y + legs.h / 2 : o.y + o.h / 2;
      this.addProp(ART.workbench, o.x, baseY, { displayWidth: o.w, depth: 2 });
    }
    {
      const o = this.layout.workbench_wrench;
      this.addProp(ART.wrench, o.x, o.y + 10, { maxPx: 34, depth: 3 });
    }
    {
      const o = this.layout.workbench_screwdriver;
      this.addProp(ART.screwdriver, o.x, o.y + 10, { maxPx: 34, depth: 3 });
    }
    {
      const o = this.layout.workbench_toolbox;
      this.addProp(ART.toolbox, o.x, o.y + 12, { maxPx: 38, depth: 3 });
    }
    {
      const o = this.layout.workbench_steel_sample;
      this.addProp(ART.bolts, o.x, o.y + 10, { maxPx: 28, depth: 3 });
      // A marker over the bracket while the bridge quest is asking
      // for it. The owner could not find the steel: the step named a
      // toolbox, the hint named the workbench, and the bracket itself
      // is a small heap of bolts on a bench full of tools.
      this._markSteelSample(o.x, o.y - 10);
    }
    // Workbench collision body
    {
      const o = this.layout.workbench_collision;
      this.addWall(o.x, o.y, o.w, o.h);
    }

    this.addInteractable({
      x: this.layout.interact_workbench.x, y: this.layout.interact_workbench.y,
      label: 'Workbench',
      captionAt: this.layout.workbench_caption,
      icon: null, // the workbench sprite is already drawn above; no second copy
      radius: 70,
      metadata: { questObservation: 'composite_created' },
      onInteract: () => {
        let state = this.registry.get('gameState');

        // Desert-coating quest: combine creosote_leaves + jojoba_seeds
        // → protective_coating. Emits 'coating_applied' for
        // desert_coating.apply_coating (quests.js:1611). The quest's
        // hint text talks about "resin + wax" — those are the
        // *concepts* the plants produce; the actual inventory item
        // ids are creosote_leaves (resin source) and jojoba_seeds
        // (wax source). Both are foraged in StreetBlockScene
        // (creosote bushes + jojoba shrubs) and DogParkScene (creosote
        // bushes). Earlier quest steps (gather_resin, gather_wax) gate
        // on these same item ids.
        if (state?.activeQuest?.id === 'desert_coating') {
          const remembered = rememberWorkbenchRecipe(state, 'protective_coating');
          if (remembered !== state) {
            state = remembered;
            saveStateToRegistry(this, state);
          }

          const coatingRecipe = getWorkbenchRecipe('protective_coating');
          const inv = state.inventory || [];
          const obs = state.observations || [];
          const quest = QUESTS.desert_coating;
          const step = quest?.steps?.[state.activeQuest.stepIndex];
          const isApplyStep = step?.id === 'apply_coating';
          const hasIngredients =
            inv.includes('creosote_leaves') && inv.includes('jojoba_seeds');
          const hasCoating = inv.includes('protective_coating');

          if (step?.type === 'quiz') {
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu (thinking)',
              text: step.text,
              choices: shownChoices(step),
              step,
            });
            return;
          }

          if (isApplyStep && (obs.includes('coating_applied') || hasCoating)) {
            const updated = obs.includes('coating_applied')
              ? state
              : { ...state, observations: [...obs, 'coating_applied'] };
            if (updated !== state) {
              saveStateToRegistry(this, updated);
            }
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu',
              text:
                "The protective coating is ready.\n\n" +
                "Creosote resin gives it a tough UV-resistant seal, and jojoba wax helps it repel moisture.\n\n" +
                "Now I can apply it to the bike parts.",
              choices: null,
              step,
            });
            return;
          }

          if (hasIngredients && !obs.includes('coating_applied')) {
            const newInv = consumeIngredients(inv, coatingRecipe.ingredients)
              .concat(coatingRecipe.result);
            let updated = {
              ...state,
              inventory: newInv,
              observations: obs.includes(coatingRecipe.outcomeObservationId)
                ? obs
                : [...obs, coatingRecipe.outcomeObservationId],
            };
            updated = appendJournalOnce(
              updated,
              `Made ${coatingRecipe.name} at the workbench.`,
            );
            const advanced = advanceQuest(updated);
            if (advanced.ok) {
              updated = advanced.state;
            }
            const nextStep = getCurrentStep(updated);
            saveStateToRegistry(this, updated);
            this.registry.get('audioManager')?.playSfx?.('item_pickup');
            this.registry.set('dialogEvent', {
              speaker: nextStep?.type === 'quiz' ? 'Zuzu (thinking)' : 'Zuzu',
              text:
                "Mixed creosote resin with jojoba wax - got a protective coating!\n\n" +
                "Got: Protective Coating\n\n" +
                "The bench saved this recipe in my notebook so I can make it again later." +
                (nextStep?.type === 'quiz' ? `\n\n${nextStep.text}` : ''),
              choices: nextStep?.type === 'quiz' ? shownChoices(nextStep) : null,
              step: nextStep || null,
            });
            return;
          }
          if (!hasIngredients) {
            const missing = formatMissingWorkbenchIngredients(coatingRecipe, inv);
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu',
              text:
                "Workbench memory:\n" +
                `${formatWorkbenchMemoryLine(coatingRecipe)}\n\n` +
                `Missing: ${missing.join(', ')}\n\n` +
                "Walk south from Home Street into Desert Edge to forage: Creosote Bushes grow on the north-west and south-east sides, and the Jojoba Shrub is on the east side of the trail.\n\n" +
                "(This Garage Workbench mixes quest gear like Protective Coating; open the Crafting Bench (C) for plant remedies like Desert Sun Balm.)",
              choices: null, step: null,
            });
            return;
          }
        }

        // Perfect Composite quest: combine agave_fiber + creosote_leaves
        // into plant_composite at the same garage workbench where recipe
        // notes are saved.
        if (state?.activeQuest?.id === 'perfect_composite') {
          const remembered = rememberWorkbenchRecipe(state, 'plant_composite');
          if (remembered !== state) {
            state = remembered;
            saveStateToRegistry(this, state);
          }

          const compositeRecipe = getWorkbenchRecipe('plant_composite');
          const inv = state.inventory || [];
          const obs = state.observations || [];
          const step = getCurrentStep(state);
          const hasIngredients =
            inv.includes('agave_fiber') && inv.includes('creosote_leaves');
          const hasComposite = inv.includes('plant_composite');

          if (step?.type === 'quiz') {
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu (thinking)',
              text: step.text,
              choices: shownChoices(step),
              step,
            });
            return;
          }

          if (obs.includes('composite_created') || hasComposite) {
            const updated = obs.includes('composite_created')
              ? state
              : { ...state, observations: [...obs, 'composite_created'] };
            if (updated !== state) {
              saveStateToRegistry(this, updated);
            }
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu',
              text:
                "The plant composite is ready.\n\n" +
                "Agave fibers carry the load, and creosote resin holds the fibers together so stress spreads through the whole piece.",
              choices: null,
              step,
            });
            return;
          }

          if (hasIngredients && !obs.includes('composite_created')) {
            const newInv = consumeIngredients(inv, compositeRecipe.ingredients)
              .concat(compositeRecipe.result);
            let updated = {
              ...state,
              inventory: newInv,
              observations: obs.includes(compositeRecipe.outcomeObservationId)
                ? obs
                : [...obs, compositeRecipe.outcomeObservationId],
            };
            updated = appendJournalOnce(
              updated,
              `Made ${compositeRecipe.name} at the workbench.`,
            );
            const advanced = advanceQuest(updated);
            if (advanced.ok) {
              updated = advanced.state;
            }
            const nextStep = getCurrentStep(updated);
            saveStateToRegistry(this, updated);
            this.registry.get('audioManager')?.playSfx?.('item_pickup');
            this.registry.set('dialogEvent', {
              speaker: nextStep?.type === 'quiz' ? 'Zuzu (thinking)' : 'Zuzu',
              text:
                "Aligned agave fibers, infused them with creosote resin, and pressed the layers into a plant composite!\n\n" +
                "Got: Plant Composite\n\n" +
                "Agave carries tension; creosote resin binds the fibers and spreads the load." +
                (nextStep?.type === 'quiz' ? `\n\n${nextStep.text}` : ''),
              choices: nextStep?.type === 'quiz' ? shownChoices(nextStep) : null,
              step: nextStep || null,
            });
            return;
          }

          if (!hasIngredients) {
            const missing = formatMissingWorkbenchIngredients(compositeRecipe, inv);
            this.registry.set('dialogEvent', {
              speaker: 'Zuzu',
              text:
                "Workbench memory:\n" +
                `${formatWorkbenchMemoryLine(compositeRecipe)}\n\n` +
                `Missing: ${missing.join(', ')}\n\n` +
                "Forage agave and creosote outside, then bring them back to this workbench.",
              choices: null,
              step: null,
            });
            return;
          }
        }

        // Bridge quest: grant steel_sample from workbench
        if (state?.activeQuest?.id === 'bridge_collapse') {
          state = advanceSatisfiedBridgeMaterialSteps(state);
          if (state !== this.registry.get('gameState')) {
            saveStateToRegistry(this, state);
          }
          const step = getCurrentStep(state);
          if (step?.requiredItem === 'steel_sample' && !(state.inventory || []).includes('steel_sample')) {
            let updated = { ...state, inventory: [...state.inventory, 'steel_sample'] };
            const advanced = advanceQuest(updated);
            if (advanced.ok) {
              updated = advanced.state;
            }
            const nextStep = getCurrentStep(updated);
            saveStateToRegistry(this, updated);
            const audioMgr = this.registry.get('audioManager');
            audioMgr?.playSfx('item_pickup');
            // The marker goes by itself: it watches the save.
            // Mr. Chen is not in the garage. This used to hard-code him as
            // the speaker and chain straight into his next step, so the
            // weigh instruction and the weigh quiz both ran without him.
            // Route it through the shared rules with `giverPresent: false`:
            // a conversation step becomes a "go back and tell him" objective
            // that carries no step, and anything else is narrated.
            const bracketLine = nextStep
              ? dialogForStep(nextStep, updated, this._activeQuestGiverName(updated),
                { giverPresent: false })
              : null;
            this.registry.set('dialogEvent', bracketLine || {
              speaker: 'Zuzu',
              text:
                "Found a steel bracket on the workbench!\n\n Got: Steel Bracket\n\nHeavy but really strong. Let's see how it compares to the other materials.",
              choices: null,
              step: null,
            });
            return;
          }
        }

        const knownWorkbenchRecipes = getKnownWorkbenchRecipes(state);
        if (knownWorkbenchRecipes.length > 0) {
          this.registry.set('dialogEvent', {
            speaker: 'Zuzu',
            text:
              "Workbench memory:\n" +
              knownWorkbenchRecipes.map(formatWorkbenchMemoryLine).join('\n') +
              "\n\nThis Garage Workbench crafts quest gear (like Protective Coating). For plant remedies like Desert Sun Balm, open the Crafting Bench (C).\n\nThese recipe notes are also saved in the notebook.",
            choices: null, step: null,
          });
          return;
        }

        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: "My workbench! All my tools are here.\n\nTire levers, patch kits, wrenches...\n\nWhen I learn a recipe here, the bench remembers it and writes it in my notebook.",
          choices: null, step: null,
        });
      },
    });

    // === MATERIALS LAB DOORWAY (left wall, near workbench) ===
    // Visible prop the player can interact with — gates on having all 3
    // material samples in inventory and being on (or past) the
    // weigh_instruction step of bridge_collapse.
    {
      const o = this.layout.lab_door;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x1c1d22).setStrokeStyle(2, 0x4a4d55).setDepth(1);
    }
    {
      const o = this.layout.lab_door_glyph;
      this.addProp(ART.materials_lab_marker, o.x, o.y + 10, { maxPx: 36, depth: 3 });
    }

    this.addInteractable({
      x: this.layout.interact_lab.x, y: this.layout.interact_lab.y,
      label: 'Materials Lab',
      icon: null, // the beaker is already drawn above; no second copy
      radius: 70,
      onInteract: () => {
        const s = this.registry.get('gameState') || {};
        const inv = s.inventory || [];

        // Generalized gate: open when (a) the active quest has any step
        // that targets MaterialLabScene via `step.scene`, or (b) the
        // player holds any item the lab can test. Aliases mirror
        // MaterialLabScene.SAMPLE_ITEM_IDS plus the canonical
        // mesquite_wood_sample id granted by bridge_collapse.
        const LAB_TESTABLE_ITEMS = [
          'mesquite_wood_sample', 'mesquite_sample', 'mesquite_branch',
          'copper_ore_sample', 'surface_copper', 'deep_copper',
          'steel_sample', 'steel_bracket',
        ];
        const aq = s.activeQuest;
        const activeQuestData = aq?.id ? QUESTS[aq.id] : null;
        const labStepInActiveQuest = !!activeQuestData?.steps?.some(
          (step) => step.scene === 'MaterialLabScene',
        );
        const haveLabSample = inv.some((item) => LAB_TESTABLE_ITEMS.includes(item));

        if (labStepInActiveQuest || haveLabSample) {
          this.scene.start('MaterialLabScene', { spawn: 'fromGarage' });
          return;
        }

        // Otherwise — friendly nudge so the player knows where to go.
        // The nudge is bridge-flavored because that's the canonical first-time
        // entry path; generalizing the message is out of scope for this fix.
        const missing = [];
        if (!inv.includes('mesquite_wood_sample')) missing.push('mesquite');
        if (!inv.includes('copper_ore_sample')) missing.push('copper');
        if (!inv.includes('steel_sample')) missing.push('steel');
        const list = missing.length ? `\n\nMissing: ${missing.join(', ')}` : '';
        // The door is not Mr. Chen. He is on the street.
        this.registry.set('dialogEvent', {
          speaker: NARRATOR,
          text: `The materials lab is through here.\n\n` +
            `Bring me all three samples first — wood, copper, and steel — ` +
            `and I'll show you the testing machine.${list}`,
          choices: null, step: null,
        });
      },
    });

    // === THERMAL LAB DOORWAY (left wall, below Materials Lab) ===
    // Gates on heat_failure being active and at/past the observe_expansion
    // step (index 3 — see quests.js heat_failure.steps).
    {
      const o = this.layout.thermal_door;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x1c1d22)
        .setStrokeStyle(2, 0x4a4d55).setDepth(1);
    }
    {
      const o = this.layout.thermal_door_glyph;
      this.addProp(ART.ch_heat_math, o.x, o.y, { maxPx: 36, depth: 3 })
        .setOrigin(0.5).setDepth(2);
    }

    this.addInteractable({
      x: this.layout.interact_thermal.x, y: this.layout.interact_thermal.y,
      label: 'Thermal Lab',
      icon: null, // the thermometer is already drawn above; no second copy
      radius: 70,
      onInteract: () => {
        const s = this.registry.get('gameState') || {};
        const aq = s.activeQuest;

        // Generalized gate (mirror of the Materials Lab gate): open when
        // any active quest has a step targeting ThermalRigScene. The
        // legacy heat_failure stepIndex >= 3 check is preserved as a
        // fallback so older saves whose step.scene field hasn't been
        // backfilled still open the door.
        const activeQuestData = aq?.id ? QUESTS[aq.id] : null;
        const thermalStepInActiveQuest = !!activeQuestData?.steps?.some(
          (step) => step.scene === 'ThermalRigScene',
        );
        const onTrack = aq?.id === 'heat_failure' && (aq.stepIndex || 0) >= 3;

        if (thermalStepInActiveQuest || onTrack) {
          this.scene.start('ThermalRigScene', { spawn: 'fromGarage' });
          return;
        }

        // Likewise: this is the thermal lab door, not Mrs. Ramirez.
        this.registry.set('dialogEvent', {
          speaker: NARRATOR,
          text:
            "The Thermal Lab unlocks during Mrs. Ramirez's quest \"When Heat Wins\" " +
            "(available on Home Street after finishing Mr. Chen's \"The Broken Bridge\").\n\n" +
            "Talk to Mrs. Ramirez on Home Street to start it, then come back here to test how the rods expand in heat!",
          choices: null, step: null,
        });
      },
    });

    // === JAMILLA'S LAB DOORWAY (right wall, low) ===
    // Always open: the first bench needs no quest.
    {
      const o = this.layout.bio_lab_door;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x2f5a44).setStrokeStyle(2, 0x8fbf9f).setDepth(1);
    }
    this.addInteractable({
      x: this.layout.interact_bio_lab.x, y: this.layout.interact_bio_lab.y,
      label: "Jamilla's Lab",
      icon: null,
      radius: 70,
      onInteract: () => transitionTo(this, 'BioLabScene', 'fromGarage'),
    });

    {
      const o = this.layout.vehicle_lab_door;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x3f4a2f).setStrokeStyle(2, 0xc4b48a).setDepth(1);
    }
    this.addInteractable({
      x: this.layout.interact_vehicle_lab.x, y: this.layout.interact_vehicle_lab.y,
      label: 'Vehicle Lab',
      icon: null,
      radius: 70,
      onInteract: () => transitionTo(this, 'VehicleLabScene', 'fromGarage'),
    });

    // === HERO BIKE (center) ===
    const matGfx = this.add.graphics();
    matGfx.fillStyle(0x6b7280, 0.15);
    {
      const o = this.layout.bike_mat;
      matGfx.fillRoundedRect(o.x, o.y, o.w, o.h, 8);
    }
    // Rack
    {
      const o = this.layout.bike_rack_post_left;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
    }
    {
      const o = this.layout.bike_rack_post_right;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
    }
    {
      const o = this.layout.bike_rack_top_bar;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
    }
    {
      const o = this.layout.bike_rack_bottom_bar;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
    }
    // Bike
    {
      const o = this.layout.bike_glyph;
      const rackBike = this.addProp(ART.zuzu_bike, o.x, o.y + 40, { depth: 3 });
      // The showcase (overnight plan, step 3): the same bike on the
      // orange rear-wheel lift stand, with pedals that turn the chain
      // and the chain that spins the raised wheel. It mounts only when
      // it is asked for (`?showcase`) AND all of its art is loaded.
      // None of that art exists yet, so today this is null and the rack
      // bike above is what a child sees. No stand-in is drawn.
      this._showcase = mountShowcase(this, { x: o.x, floorY: o.y + 40, depth: 3 });
      if (this._showcase) {
        rackBike?.setVisible(false);
        // A warm key light from the top left, on the bike and stand.
        [this._showcase.stand, this._showcase.bike, ...Object.values(this._showcase.parts)]
          .forEach((part) => part.setLighting?.(Boolean(this._atmosphereLit)));
        addLamp(this, o.x - 70, o.y - 50, { color: 0xffd9a0, radius: 170, intensity: 0.5, z: 90 });
      }
    }
    // Glow
    const bikeGlow = this.add.graphics();
    bikeGlow.fillStyle(0x3b82f6, 0.06);
    {
      const o = this.layout.bike_glow;
      bikeGlow.fillCircle(o.x, o.y, o.r);
    }
    {
      const o = this.layout.bike_label;
      this.add.text(o.x, o.y, "Zuzu's Bike", {
        fontSize: '16px', fontFamily: 'sans-serif', color: '#1e40af', fontStyle: 'bold',
        stroke: '#dbeafe', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);
    }
    // Bike rack collision
    {
      const o = this.layout.bike_collision;
      this.addWall(o.x, o.y, o.w, o.h);
    }

    this.addInteractable({
      x: this.layout.interact_bike.x, y: this.layout.interact_bike.y,
      label: "Zuzu's Bike",
      icon: null, // Zuzu's bike is already drawn above; no second copy
      // The scene draws "⭐ Zuzu's Bike ⭐" above the rack, and the player
      // spawns just below it — so the hotspot's own caption landed on
      // Zuzu's torso as a second, half-hidden "Zuzu's Bike".
      showNameLabel: false,
      // Below Zuzu's feet, not above the rack. The bike sits against the
      // top wall, so the child stands in front of it: everything between
      // the bike art and their soles is covered by their own sprite. The
      // sign stays where it was drawn and the prompt clears the child.
      promptOffset: 52,
      radius: 80,
      onInteract: () => {
        // On the stand, a tap turns the pedals twice: the chain runs
        // and the raised wheel spins, then coasts.
        this._showcase?.pedal(2, 1200);
        // His own bike says hello.
        this.registry.get('audioManager')?.playSfx?.('bike_bell');
        const s = this.registry.get('gameState');
        const upgrades = s?.upgrades || [];
        const bikeStatus = upgrades.length > 0
          ? `Upgrades installed: ${upgrades.join(', ')}`
          : 'No upgrades yet — earn Zuzubucks to improve it!';
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: `My bike! It's my pride and joy. \n\n${bikeStatus}`,
          choices: null, step: null,
        });
      },
    });

    // === NOTEBOOK DESK (right side) ===
    {
      const o = this.layout.notebook_desk;
      this.add.rectangle(o.x, o.y, o.w, o.h, 0x8b6f47).setStrokeStyle(3, 0x6b5430).setDepth(1);
    }
    {
      const o = this.layout.notebook_glyph;
      this.addProp(ART.notebook, o.x, o.y, { maxPx: 40, depth: 3 });
    }
    {
      const o = this.layout.notebook_pencil;
      this.addProp(ART.pencil, o.x, o.y, { maxPx: 26, depth: 3 });
    }
    {
      const o = this.layout.notebook_collision;
      this.addWall(o.x, o.y, o.w, o.h);
    }

    this.addInteractable({
      x: this.layout.interact_notebook.x, y: this.layout.interact_notebook.y,
      label: 'Notebook',
      icon: null, // the notebook is already drawn above; no second copy
      radius: 70,
      onInteract: () => {
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: "My repair notebook! \n\nI write down everything I learn about fixing bikes.\n\nCheck the button in the top bar to read my notes!",
          choices: null, step: null,
        });
      },
    });

    // === E-BIKE BENCH (Act 2 Build 2) ===
    // Local, optional, and never a gate: the neighborhood milestone does
    // not wait for it (arc.md s2).
    this._ebikeBench = mountEbikeBench(this, loadLayout(this, EBIKE_GARAGE_LAYOUT_KEY));
    // Battery workshop (series vs parallel): its own station, also reachable from the bench.
    const battery = mountBatteryStation(this, loadLayout(this, EBIKE_GARAGE_LAYOUT_KEY));
    // Both stations can be off screen on a phone: lead to them instead of showing half a sign.
    this._stationSigns = [this._ebikeBench.sign, battery.sign].map((sign) => createOffscreenSign(this, sign, {
      art: ART.ui_exclaim,
      depth: WORLD_SIGN_DEPTH,
      blocked: (cam) => hudReservedRects(cam.width, cam.height, this.game.canvas),
    })).filter(Boolean);
    // === REPAIR STANDS: one demo scene of repair rigs per build ===
    for (const stand of [
      { name: 'Practice Stand', scene: 'BicycleDemoScene', art: ART.wrench,
        glyph: this.layout.practice_stand_glyph, sign: this.layout.practice_stand_label, spot: this.layout.interact_practice },
      { name: 'E-bike Stand', scene: 'EbikeDemoScene', art: ART.hud_icon_item_ebike_conversion_kit,
        glyph: this.layout.ebike_stand_glyph, sign: this.layout.ebike_stand_label, spot: this.layout.interact_ebike_stand },
      { name: 'Car Stand', scene: 'CarDemoScene', art: ART.toolbox,
        glyph: this.layout.car_stand_glyph, sign: this.layout.car_stand_label, spot: this.layout.interact_car_stand },
      { name: 'Motorcycle Stand', scene: 'MotorcycleDemoScene', art: ART.hud_icon_item_chain_lube,
        glyph: this.layout.motorcycle_stand_glyph, sign: this.layout.motorcycle_stand_label, spot: this.layout.interact_motorcycle_stand },
      { name: 'Dhow Stand', scene: 'DhowDemoScene', art: ART.hud_icon_item_reed_fiber,
        glyph: this.layout.dhow_stand_glyph, sign: this.layout.dhow_stand_label, spot: this.layout.interact_dhow_stand },
      { name: 'Boat Stand', scene: 'MotorboatDemoScene', art: ART.hud_icon_item_basic_pump,
        glyph: this.layout.motorboat_stand_glyph, sign: this.layout.motorboat_stand_label, spot: this.layout.interact_motorboat_stand },
      { name: 'Plane Stand', scene: 'AirplaneDemoScene', art: ART.hud_icon_item_frame_components,
        glyph: this.layout.airplane_stand_glyph, sign: this.layout.airplane_stand_label, spot: this.layout.interact_airplane_stand },
      { name: 'Ship Stand', scene: 'SpaceshipDemoScene', art: ART.hud_icon_item_circuit_boards,
        glyph: this.layout.spaceship_stand_glyph, sign: this.layout.spaceship_stand_label, spot: this.layout.interact_spaceship_stand },
    ]) {
      if (!isStandVisible(stand.scene, state)) continue;
      this.addProp(stand.art, stand.glyph.x, stand.glyph.y + 12, { maxPx: 34, depth: 3 });
      this.add.text(stand.sign.x, stand.sign.y, stand.name, {
        fontSize: '12px', fontFamily: 'sans-serif', color: '#5a3e28', fontStyle: 'bold',
        stroke: '#fef3c7', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);
      this.addInteractable({
        x: stand.spot.x, y: stand.spot.y,
        label: stand.name,
        icon: null, // drawn above
        showNameLabel: false,
        radius: 60,
        onInteract: () => {
          this.scene.start(stand.scene);
        },
      });
    }

    // === CENTER AREA DECORATIONS ===
    // Oil stain
    const oilGfx = this.add.graphics();
    oilGfx.fillStyle(0x8b8070, 0.2);
    {
      const o = this.layout.oil_stain_main;
      oilGfx.fillCircle(o.x, o.y, o.r);
    }
    {
      const o = this.layout.oil_stain_drip;
      oilGfx.fillCircle(o.x, o.y, o.r);
    }

    // Tires against left wall
    {
      // Spare wheels leaning on the wall — the bundle's wheel art (cut from
      // the same bike sprite) stands in for a dedicated spare-tyre asset.
      const o = this.layout.tire_left_top;
      this.addProp(ART.map_travel_bike, o.x, o.y + 17, { maxPx: 44, depth: 2 });
    }
    {
      const o = this.layout.tire_left_bottom;
      this.addProp(ART.map_travel_bike, o.x, o.y + 14, { maxPx: 36, depth: 2 });
    }

    // Tools on left wall
    {
      const o = this.layout.wall_tool_top;
      this.addProp(ART.bolts, o.x, o.y + 11, { maxPx: 28, depth: 2 });
    }
    {
      const o = this.layout.wall_tool_bottom;
      this.addProp(ART.screwdriver, o.x, o.y + 11, { maxPx: 30, depth: 2 });
    }

    // Water bottle
    {
      const o = this.layout.water_bottle;
      this.addProp(ART.water_bottle, o.x, o.y, { maxPx: 30, depth: 2 });
    }

    // === STATE-DEPENDENT UPGRADES ===
    const upgrades = new Set(state?.upgrades || []);
    if (upgrades.has('tool_rack')) {
      {
        const o = this.layout.upgrade_tool_rack_glyph;
        this.addProp(ART.cabinet, o.x, o.y + 14, { maxPx: 46, depth: 2 });
      }
      {
        const o = this.layout.upgrade_tool_rack_tools;
        this.addProp(ART.tool_wall, o.x, o.y + 8, { maxPx: 44, depth: 3 });
      }
      {
        const o = this.layout.upgrade_tool_rack_label;
        this.add.text(o.x, o.y, 'Tool Rack', {
          fontSize: '10px', fontFamily: 'sans-serif', color: '#5a3e28', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(2);
      }
    }
    if (upgrades.has('work_light')) {
      {
        const o = this.layout.upgrade_work_light_glyph;
        this.addProp(ART.lightbulb, o.x, o.y + 10, { maxPx: 34, depth: 3 });
      }
      const glowGfx = this.add.graphics();
      glowGfx.fillStyle(0xfef3c7, 0.18);
      {
        const o = this.layout.upgrade_work_light_glow;
        glowGfx.fillCircle(o.x, o.y, o.r);
      }
    }
    if (upgrades.has('repair_stand')) {
      {
        const o = this.layout.upgrade_repair_stand_post;
        this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
      }
      {
        const o = this.layout.upgrade_repair_stand_arm;
        this.add.rectangle(o.x, o.y, o.w, o.h, 0x6b7280).setDepth(1);
      }
      {
        const o = this.layout.upgrade_repair_stand_label;
        this.add.text(o.x, o.y, 'Repair Stand', {
          fontSize: '10px', fontFamily: 'sans-serif', color: '#4b5563', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(2);
      }
    }

    // === SCENE TITLE ===
    addSceneTitle(this, "Zuzu's Garage", { color: '#78350f', stroke: '#fef3c7' });

    // === EXIT (south door → street) ===
    // Sunlight glow at door
    const sunGfx = this.add.graphics();
    sunGfx.fillStyle(0xfbbf24, 0.2);
    {
      const o = this.layout.sun_glow;
      sunGfx.fillRect(o.x, o.y, o.w, o.h);
    }

    {
      const o = this.layout.exit_zone_south;
      this.addExit({
        x: o.x, y: o.y,
        width: o.w, height: o.h,
        targetScene: 'StreetBlockScene',
        targetSpawn: 'fromGarage',
        label: 'Go Outside',
      });
    }

    // === ONBOARDING ===
    // Said once. The flag is claimed and saved here, before the line is
    // shown: it used to be written inside the timer, which left 600 ms in
    // which the garage could decide to welcome the child again (see
    // systems/garageWelcome.js).
    const welcomed = claimGarageWelcome(this.registry.get('gameState'));
    if (welcomed) {
      this.registry.set('gameState', welcomed);
      saveGame(welcomed);
      this.time.delayedCall(600, () => {
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: "Welcome to my garage! \n\nI'm Zuzu, and I love fixing bikes!\n\nLook around — there's my workbench, my toolkit, and my bike on the rack.\n\nPress E or tap to interact with things.\n\nHead outside through the door at the bottom to explore!",
          choices: null, step: null,
        });
      });
    }
  }
}

// -- HMR -------------------------------------------------------------
registerSceneHmr('ZuzuGarageScene', import.meta.hot, ZuzuGarageScene);

