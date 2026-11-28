/**
 * DogParkScene — fenced dog park with walking paths.
 *
 * Local playable scene with:
 *   - Fenced perimeter with gate
 *   - Walking paths, benches, trees
 *   - Dogs (decorative NPCs)
 *   - Future quest hooks (lost collar, dog rescue, fetch)
 *   - Exit to overworld
 *
 * World size: 900×700
 */

import LocalSceneBase from './LocalSceneBase.js';
import QUESTS from '../data/quests.js';
import { saveGame } from '../systems/saveSystem.js';
import { drawPlant } from '../utils/plantRenderer.js';
import { registerSceneHmr } from '../dev/phaserHmr.js';
import { loadLayout } from '../utils/loadLayout.js';
import { startInteraction } from '../systems/interactionManager.js';
import { WORLD_SIGN_DEPTH } from '../systems/labelLayout.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';
import { addArt, faceTravel, hasArt } from '../../../game/assets/act1Art.js';
import { groundDepth } from '../../../game/assets/act1Art.js';

const INTERACTIVE_PLANT_SCALE = 1.65;

export default class DogParkScene extends LocalSceneBase {
  static layoutEditorConfig = {
    layoutAssetKey: 'dogParkLayout',
    layoutPath: 'layouts/dog-park.layout.json',
  };

  constructor() {
    super('DogParkScene');
  }

  getWorldSize() {
    return { width: 900, height: 700 };
  }

  preload() {
    super.preload?.();
    this.load.json('dogParkLayout', 'layouts/dog-park.layout.json');
  }

  createWorld() {
    this.layout = loadLayout(this, 'dogParkLayout');

    // === GROUND ===
    // Grass field
    // The park floor: painted turf, not a flat green fill (review
    // MUST 11). The fill stays as the fallback if the texture fails
    // to load, so the park is never a void.
    const field = this.layout.grass_field;
    if (!this.addGroundTexture(ART.dogpark_grass,
      field.x - field.w / 2, field.y - field.h / 2, field.w, field.h,
      { depth: 0 })) {
      this.add.rectangle(field.x, field.y, field.w, field.h, 0x8bc34a);
    }

    // Dirt patches
    // Bare earth where the dogs have dug. Translucent grey circles
    // before (plan 2.6 / review MUST 11).
    for (const patch of [this.layout.dirt_patch_1, this.layout.dirt_patch_2,
      this.layout.dirt_patch_3]) {
      if (hasArt(this, ART.dogpark_dirt_patch)) {
        const p = this.addProp(ART.dogpark_dirt_patch, patch.x, patch.y + patch.r, {
          depth: 0.5,
        });
        if (p) p.setDisplaySize(patch.r * 2.2, patch.r * 2.2);
      } else {
        this.add.graphics().fillStyle(0xa1887f, 0.4)
          .fillCircle(patch.x, patch.y, patch.r);
      }
    }

    // Walking paths: a dust texture, not a translucent white rectangle.
    const paths = [this.layout.path_top, this.layout.path_center_vertical,
      this.layout.path_bottom];
    for (const seg of paths) {
      if (!this.addGroundTexture(ART.dogpark_path, seg.x, seg.y, seg.w, seg.h,
        { depth: 0.4 })) {
        this.add.graphics().fillStyle(0xd7ccc8, 0.8)
          .fillRoundedRect(seg.x, seg.y, seg.w, seg.h, 10);
      }
    }

    // === FENCE (collision boundary) ===
    //
    // Painted rails tiled along each wall (review MUSTs 16 and 17).
    // The wall keeps its collision box whichever is drawn, so where a
    // child can walk does not change. The old fence was a brown
    // rectangle with a stroke, plus a row of 64px panels stepped every
    // 80px — which left a 16px hole every 80px.
    const fenceColor = 0x795548;
    // Two rails: one along the top and bottom runs, one for the side
    // runs. The side walls are 10px wide, and tiling the HORIZONTAL
    // rail into them stretched its posts into rungs — it read as a
    // railway track. The vertical rail is the same art turned a
    // quarter, so the two fences match.
    const rail = hasArt(this, ART.fence_rail_h) ? ART.fence_rail_h : null;
    const railV = hasArt(this, ART.fence_rail_v) ? ART.fence_rail_v : rail;
    const wall = (box, texture) => this.addVisibleWall(
      box.x, box.y, box.w, box.h, fenceColor, 0x5d4037, texture,
    );
    wall(this.layout.fence_top, rail);
    wall(this.layout.fence_bottom_left, rail);
    wall(this.layout.fence_bottom_right, rail);
    wall(this.layout.fence_left, railV);
    wall(this.layout.fence_right, railV);

    // No separate row of posts. The tiled rail above carries its own
    // posts, one per 96px bay, and drawing a second row on top of it
    // was what produced the 16px gaps the review measured: 64px panels
    // on an 80px step (MUST 16). Kept only where the rail art is
    // missing, so a failed load still shows a fence line.
    if (!rail) {
      const fp = this.layout.fence_posts;
      for (let x = fp.x_start; x < this.getWorldSize().width; x += fp.x_step) {
        this.add.rectangle(x, fp.y_top, fp.w, fp.h, 0x5d4037).setDepth(1);
        if (x < fp.gap_min_x || x > fp.gap_max_x) {
          this.add.rectangle(x, fp.y_bottom, fp.w, fp.h, 0x5d4037).setDepth(1);
        }
      }
    }

    // Gate sign. The park's name belongs on its gate, in the world —
    // and it is the ONLY place it is written: the screen-fixed scene
    // title said the same words again on every frame. No emoji inside
    // the sentence either; a dog glyph renders differently on every
    // platform and is not art (review MUST 12 and the duplicate-title
    // SHOULD).
    this.add.text(this.layout.gate_sign.x, this.layout.gate_sign.y, 'Dog Park', {
      fontSize: '16px', fontFamily: 'sans-serif', color: '#4e342e',
      fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);

    // === BENCHES ===
    // A painted bench instead of a brown rectangle (plan 2.7 p8). The
    // collision box keeps the layout's size whichever is drawn, so
    // nothing about where a child can walk changes.
    for (const { x: bx, y: by } of this.layout.benches) {
      if (hasArt(this, ART.park_bench)) {
        this.addProp(ART.park_bench, bx, by + this.layout.bench_size.h / 2, { depth: 1 });
      } else {
        this.add.rectangle(bx, by, this.layout.bench_size.w, this.layout.bench_size.h, 0x795548)
          .setStrokeStyle(2, 0x5d4037).setDepth(1);
      }
      this.addWall(bx, by, this.layout.bench_size.w, this.layout.bench_size.h);
    }

    // === TREES ===
    for (const { x: tx, y: ty } of this.layout.trees) {
      this.addProp(ART.shade_tree, tx, ty + 20, { maxPx: 96, depth: groundDepth(ty) });
      this.addWall(tx, ty, 20, 20);
    }

    // === DOGS (decorative, walking) ===
    //
    // Painted dogs, not system emoji (plan 2.6 row d). The art has
    // shipped since November and nothing ever drew it: three 🐕 glyphs
    // in a painted park, each rendering differently on every platform.
    this._dogs = [];
    const dogArt = [ART.dog_brown, ART.dog_poodle, ART.dog_vest];

    for (let i = 0; i < this.layout.dog_spots.length; i++) {
      const dog = this.layout.dog_spots[i];
      const art = dogArt[i % dogArt.length];
      const sprite = hasArt(this, art)
        ? addArt(this, art, dog.x, dog.y, { anchor: 'ground', depth: 4 })
        : this.add.text(dog.x, dog.y, '🐕', { fontSize: '28px' })
          .setOrigin(0.5).setDepth(4);

      // Simple wander behavior
      // Wander, and face the way they are going: a dog sliding
      // backwards across a park is worse than a dog that stands still.
      const dx = (Math.random() - 0.5) * 200;
      this.tweens.add({
        targets: sprite,
        x: dog.x + dx,
        y: dog.y + (Math.random() - 0.5) * 100,
        duration: 3000 + Math.random() * 2000,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: Math.random() * 1000,
        // Face the way you are going, knowing which way you are drawn.
        // This flipped on "moving left", which is only right for art
        // drawn facing right: the poodle is drawn facing LEFT and
        // walked backwards in 100% of its moving samples at every
        // screen size (review MUST 10).
        onYoyo: () => faceTravel(sprite, art, -dx),
        onRepeat: () => faceTravel(sprite, art, dx),
      });
      faceTravel(sprite, art, dx);

      this._dogs.push(sprite);
    }

    // === ECOLOGY PLANTS (drawn with graphics) ===
    this._ecologyPlants = [];

    const parkPlants = [
      { species: 'ephedra', label: 'Ephedra (Mormon Tea)', ...this.layout.plant_ephedra },
      { species: 'yerba_mansa', label: 'Yerba Mansa', ...this.layout.plant_yerba_mansa },
      { species: 'creosote', label: 'Creosote Bush', ...this.layout.plant_creosote },
    ];

    for (const p of parkPlants) {
      const plantContainer = drawPlant(this, p.species, p.x, p.y, {
        scale: p.visualScale || INTERACTIVE_PLANT_SCALE,
      });
      plantContainer.setDepth(4); // background decoration, below player (depth 6)
      this.addInteractable({
        x: p.x, y: p.y, label: p.label, icon: '',
        radius: p.radius,
        onInteract: () => this._handlePlantInteract(p.species),
      });
      this._ecologyPlants.push({ species: p.species, x: p.x, y: p.y });
    }

    // === WATER BOWL ===
    this.addInteractable({
      x: this.layout.interact_water_bowl.x, y: this.layout.interact_water_bowl.y,
      label: 'Water Bowl',
      icon: ART.water_bowl,
      radius: this.layout.interact_water_bowl.radius,
      onInteract: () => {
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: "A water bowl for the dogs! 🐕\n\nThey look happy and hydrated. Maybe someday I'll have a dog too...",
          choices: null, step: null,
        });
      },
    });

    // === TENNIS BALL ===
    this.addInteractable({
      x: this.layout.interact_tennis_ball.x, y: this.layout.interact_tennis_ball.y,
      label: 'Tennis Ball',
      icon: ART.tennis_ball,
      radius: this.layout.interact_tennis_ball.radius,
      onInteract: () => {
        startInteraction(this, {
          type: 'ecology',
          lessonId: 'dog_motion',
          knowledgeId: 'concept:motion',
          prompt: 'The dogs lean toward the ball before I throw it. What are they watching?',
          choices: [
            { label: 'Motion. Their eyes follow what is about to move', correct: true },
            { label: 'The color of the sky', correct: false },
            { label: 'Nothing. Dogs ignore toys', correct: false },
          ],
          success: 'Animals track motion. That is how a chase starts, on a field or in a food chain.',
        });
      },
    });

    // === LOST COLLAR (future quest hook) ===
    this.addInteractable({
      x: this.layout.interact_lost_collar.x, y: this.layout.interact_lost_collar.y,
      label: 'Lost Collar',
      icon: ART.lost_collar,
      radius: this.layout.interact_lost_collar.radius,
      onInteract: () => {
        startInteraction(this, {
          type: 'inspect',
          title: 'Lost collar',
          icon: ART.dog_brown,
          text: 'The name on the tag is worn off. I will remember the collar and ask the neighbors. I am not starting a new job until I know whose dog it is.',
        });
      },
    });

    // === SCENE TITLE ===
    // No screen title here: the gate sign already names the park, and
    // two labels for one place is one too many.

    // === EXIT (south gate → overworld) ===
    this.addExit({
      x: this.layout.exit_south.x, y: this.layout.exit_south.y,
      width: this.layout.exit_south.w, height: this.layout.exit_south.h,
      targetScene: 'OverworldScene',
      targetSpawn: 'fromDogPark',
      label: 'Leave Park',
    });
  }

  // ── Plant Interaction ──────────────────────────────────────────────────────

  _handlePlantInteract(species) {
    const state = this.registry.get('gameState');
    const audioMgr = this.registry.get('audioManager');
    audioMgr?.playSfx('interaction_ping');

    const PLANT_INFO = {
      ephedra: { desc: 'Ephedra (Mormon Tea) — a powerful natural stimulant. Boosts energy but stresses the heart. Use with caution!', items: ['ephedra_stems'] },
      yerba_mansa: { desc: 'Yerba mansa — powerful antimicrobial root found near water. The desert\'s natural antibiotic.', items: ['yerba_mansa_root'] },
      creosote: { desc: 'Creosote bush — antimicrobial resin. Careful: toxic in large doses.', items: ['creosote_leaves'] },
    };

    const info = PLANT_INFO[species] || { desc: `A ${species} plant.`, items: [] };

    // Check if active quest needs this item
    if (state.activeQuest) {
      const quest = QUESTS[state.activeQuest.id];
      const step = quest?.steps[state.activeQuest.stepIndex];
      if (step?.type === 'forage' && info.items.includes(step.requiredItem)) {
        const updated = { ...state, inventory: [...state.inventory, step.requiredItem] };
        this.registry.set('gameState', updated);
        saveGame(updated);
        audioMgr?.playSfx('item_pickup');
        this.registry.set('dialogEvent', {
          speaker: 'Zuzu',
          text: `Found ${step.requiredItem.replace(/_/g, ' ')}! ${info.desc}`,
          choices: null, step: null,
        });
        return;
      }
    }

    this.registry.set('dialogEvent', {
      speaker: 'Zuzu', text: info.desc, choices: null, step: null,
    });
  }
}

// ── HMR ──────────────────────────────────────────────────────────────
registerSceneHmr('DogParkScene', import.meta.hot, DogParkScene);
