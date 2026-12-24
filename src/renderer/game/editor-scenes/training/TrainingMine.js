
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingMine extends Phaser.Scene {

  constructor() {
    super("TrainingMine");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // ground_desert_ground
    const ground_desert_ground = this.add.layer();

    // ground_desert_ground_1
    const ground_desert_ground_1 = this.add.tileSprite(0, 0, 1000, 240, "ecology.terrain.desert_ground");
    ground_desert_ground_1.setOrigin(0, 0);
    ground_desert_ground.add(ground_desert_ground_1);

    // walls
    const walls = this.add.layer();

    // walls_1
    const walls_1 = this.add.tileSprite(0, 240, 1000, 120, "act1.grounds.coppermine_wall_backdrop");
    walls_1.setOrigin(0, 0);
    walls.add(walls_1);

    // ground_floor
    const ground_floor = this.add.layer();

    // ground_floor_1
    const ground_floor_1 = this.add.tileSprite(0, 300, 1000, 600, "act1.grounds.coppermine_floor");
    ground_floor_1.setOrigin(0, 0);
    ground_floor.add(ground_floor_1);

    // fx_sparkle
    const fx_sparkle = this.add.layer();

    // fx_sparkle_1
    const fx_sparkle_1 = this.add.image(180, 468, "act1.fx.sparkle");
    fx_sparkle_1.scaleX = 0.75;
    fx_sparkle_1.scaleY = 0.75;
    fx_sparkle_1.alpha = 0.59;
    fx_sparkle.add(fx_sparkle_1);

    // fx_sparkle_2
    const fx_sparkle_2 = this.add.image(720, 518, "act1.fx.sparkle");
    fx_sparkle_2.scaleX = 0.75;
    fx_sparkle_2.scaleY = 0.75;
    fx_sparkle_2.alpha = 0.59;
    fx_sparkle.add(fx_sparkle_2);

    // fx_sparkle_3
    const fx_sparkle_3 = this.add.image(400, 698, "act1.fx.sparkle");
    fx_sparkle_3.scaleX = 0.75;
    fx_sparkle_3.scaleY = 0.75;
    fx_sparkle_3.alpha = 0.59;
    fx_sparkle.add(fx_sparkle_3);

    // lamps_lanterns
    const lamps_lanterns = this.add.layer();

    // lamps_lanterns_1
    const lamps_lanterns_1 = this.add.image(200, 392, "act1.props.lantern");
    lamps_lanterns_1.scaleX = 0.75;
    lamps_lanterns_1.scaleY = 0.75;
    lamps_lanterns_1.setOrigin(0.5, 1);
    lamps_lanterns.add(lamps_lanterns_1);

    // lamps_lanterns_2
    const lamps_lanterns_2 = this.add.image(500, 392, "act1.props.lantern");
    lamps_lanterns_2.scaleX = 0.75;
    lamps_lanterns_2.scaleY = 0.75;
    lamps_lanterns_2.setOrigin(0.5, 1);
    lamps_lanterns.add(lamps_lanterns_2);

    // lamps_lanterns_3
    const lamps_lanterns_3 = this.add.image(800, 392, "act1.props.lantern");
    lamps_lanterns_3.scaleX = 0.75;
    lamps_lanterns_3.scaleY = 0.75;
    lamps_lanterns_3.setOrigin(0.5, 1);
    lamps_lanterns.add(lamps_lanterns_3);

    // lamps_lanterns_4
    const lamps_lanterns_4 = this.add.image(300, 592, "act1.props.lantern");
    lamps_lanterns_4.scaleX = 0.75;
    lamps_lanterns_4.scaleY = 0.75;
    lamps_lanterns_4.setOrigin(0.5, 1);
    lamps_lanterns.add(lamps_lanterns_4);

    // lamps_lanterns_5
    const lamps_lanterns_5 = this.add.image(650, 592, "act1.props.lantern");
    lamps_lanterns_5.scaleX = 0.75;
    lamps_lanterns_5.scaleY = 0.75;
    lamps_lanterns_5.setOrigin(0.5, 1);
    lamps_lanterns.add(lamps_lanterns_5);

    // slot_light_sources
    const slot_light_sources = this.add.layer();

    // light_slot_1
    const light_slot_1 = this.add.container(200, 362);
    light_slot_1.setInteractive(new Phaser.Geom.Rectangle(-24, -24, 48, 48), Phaser.Geom.Rectangle.Contains);
    slot_light_sources.add(light_slot_1);

    // light_slot_2
    const light_slot_2 = this.add.container(500, 362);
    light_slot_2.setInteractive(new Phaser.Geom.Rectangle(-24, -24, 48, 48), Phaser.Geom.Rectangle.Contains);
    slot_light_sources.add(light_slot_2);

    // light_slot_3
    const light_slot_3 = this.add.container(800, 362);
    light_slot_3.setInteractive(new Phaser.Geom.Rectangle(-24, -24, 48, 48), Phaser.Geom.Rectangle.Contains);
    slot_light_sources.add(light_slot_3);

    // light_slot_4
    const light_slot_4 = this.add.container(300, 562);
    light_slot_4.setInteractive(new Phaser.Geom.Rectangle(-24, -24, 48, 48), Phaser.Geom.Rectangle.Contains);
    slot_light_sources.add(light_slot_4);

    // light_slot_5
    const light_slot_5 = this.add.container(650, 562);
    light_slot_5.setInteractive(new Phaser.Geom.Rectangle(-24, -24, 48, 48), Phaser.Geom.Rectangle.Contains);
    slot_light_sources.add(light_slot_5);

    // mine_cart
    const mine_cart = this.add.layer();

    // mine_cart_1
    const mine_cart_1 = this.add.image(600, 400, "act1.props.mine_cart");
    mine_cart_1.setOrigin(0.5, 1);
    mine_cart.add(mine_cart_1);

    // items_surface_copper
    const items_surface_copper = this.add.layer();

    // items_surface_copper_1
    const items_surface_copper_1 = this.add.image(180, 470, "act1.items.surface_copper");
    items_surface_copper.add(items_surface_copper_1);

    // items_deep_copper_ore
    const items_deep_copper_ore = this.add.layer();

    // items_deep_copper_ore_1
    const items_deep_copper_ore_1 = this.add.image(720, 520, "act1.items.deep_copper_ore");
    items_deep_copper_ore.add(items_deep_copper_ore_1);

    // items_wire_spool
    const items_wire_spool = this.add.layer();

    // items_wire_spool_1
    const items_wire_spool_1 = this.add.image(400, 700, "act1.items.wire_spool");
    items_wire_spool.add(items_wire_spool_1);

    // station_markers_conductivity
    const station_markers_conductivity = this.add.layer();

    // station_markers_conductivity_1
    const station_markers_conductivity_1 = this.add.image(150, 550, "act1.challenges.conductivity");
    station_markers_conductivity.add(station_markers_conductivity_1);

    // station_markers_load_weight
    const station_markers_load_weight = this.add.layer();

    // station_markers_load_weight_1
    const station_markers_load_weight_1 = this.add.image(700, 650, "act1.challenges.load_weight");
    station_markers_load_weight.add(station_markers_load_weight_1);

    // station_markers_depth_marker
    const station_markers_depth_marker = this.add.layer();

    // station_markers_depth_marker_1
    const station_markers_depth_marker_1 = this.add.image(450, 820, "act1.challenges.depth_marker");
    station_markers_depth_marker.add(station_markers_depth_marker_1);

    // zuzu
    const zuzu = this.add.layer();

    // zuzu_spawn
    const zuzu_spawn = this.add.image(500, 300, "zuzu_atlas", "zuzu_idle_down");
    zuzu_spawn.scaleX = 1.1;
    zuzu_spawn.scaleY = 1.1;
    zuzu_spawn.setOrigin(0.5, 1);
    zuzu.add(zuzu_spawn);

    // rock_boulder
    const rock_boulder = this.add.layer();

    // rock_boulder_1
    const rock_boulder_1 = this.add.image(700, 450, "act1.props.rock_boulder");
    rock_boulder_1.scaleX = 0.75;
    rock_boulder_1.scaleY = 0.75;
    rock_boulder_1.setOrigin(0.5, 1);
    rock_boulder.add(rock_boulder_1);

    // rock_boulder_2
    const rock_boulder_2 = this.add.image(350, 500, "act1.props.rock_boulder");
    rock_boulder_2.scaleX = 0.75;
    rock_boulder_2.scaleY = 0.75;
    rock_boulder_2.setOrigin(0.5, 1);
    rock_boulder.add(rock_boulder_2);

    // rock_boulder_3
    const rock_boulder_3 = this.add.image(200, 680, "act1.props.rock_boulder");
    rock_boulder_3.scaleX = 0.75;
    rock_boulder_3.scaleY = 0.75;
    rock_boulder_3.setOrigin(0.5, 1);
    rock_boulder.add(rock_boulder_3);

    // rock_boulder_4
    const rock_boulder_4 = this.add.image(800, 700, "act1.props.rock_boulder");
    rock_boulder_4.scaleX = 0.75;
    rock_boulder_4.scaleY = 0.75;
    rock_boulder_4.setOrigin(0.5, 1);
    rock_boulder.add(rock_boulder_4);

    // old_miner_pete
    const old_miner_pete = this.add.layer();

    // old_miner_pete_1
    const old_miner_pete_1 = this.add.image(500, 522, "char.pete_idle", 0);
    old_miner_pete_1.scaleX = 1.1;
    old_miner_pete_1.scaleY = 1.1;
    old_miner_pete_1.setOrigin(0.5, 0.95);
    old_miner_pete.add(old_miner_pete_1);

    this.events.emit("scene-awake");
  }

  /* START-USER-CODE */

  // Hand-written (kept by the editor between these markers). Dev only.
  preload() {
    preloadTrainingLevel(this);
  }

  create() {
    this.editorCreate();
    frameTrainingLevel(this, 1000, 900);
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
