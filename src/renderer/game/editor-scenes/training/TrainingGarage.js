
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingGarage extends Phaser.Scene {

  constructor() {
    super("TrainingGarage");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // ground_floor
    const ground_floor = this.add.layer();

    // ground_floor_1
    const ground_floor_1 = this.add.tileSprite(0, 0, 800, 600, "act1.grounds.zuzugarage_floor");
    ground_floor_1.setOrigin(0, 0);
    ground_floor.add(ground_floor_1);

    // walls
    const walls = this.add.layer();

    // walls_1
    const walls_1 = this.add.tileSprite(0, 0, 800, 40, "act1.grounds.zuzugarage_wall_backdrop");
    walls_1.setOrigin(0, 0);
    walls.add(walls_1);

    // walls_2
    const walls_2 = this.add.tileSprite(0, 0, 40, 600, "act1.grounds.zuzugarage_wall_backdrop");
    walls_2.setOrigin(0, 0);
    walls.add(walls_2);

    // walls_3
    const walls_3 = this.add.tileSprite(760, 0, 40, 600, "act1.grounds.zuzugarage_wall_backdrop");
    walls_3.setOrigin(0, 0);
    walls_3.tilePositionX = 760;
    walls.add(walls_3);

    // walls_4
    const walls_4 = this.add.tileSprite(0, 560, 300, 40, "act1.grounds.zuzugarage_wall_backdrop");
    walls_4.setOrigin(0, 0);
    walls_4.tilePositionY = 560;
    walls.add(walls_4);

    // walls_5
    const walls_5 = this.add.tileSprite(500, 560, 300, 40, "act1.grounds.zuzugarage_wall_backdrop");
    walls_5.setOrigin(0, 0);
    walls_5.tilePositionX = 500;
    walls_5.tilePositionY = 560;
    walls.add(walls_5);

    // pegboard
    const pegboard = this.add.layer();

    // pegboard_1
    const pegboard_1 = this.add.image(400, 64, "act1.props.pegboard");
    pegboard_1.scaleX = 3;
    pegboard_1.scaleY = 3;
    pegboard_1.setOrigin(0.5, 1);
    pegboard.add(pegboard_1);

    // workbench
    const workbench = this.add.layer();

    // workbench_1
    const workbench_1 = this.add.image(141, 155, "act1.props.workbench");
    workbench_1.setOrigin(0.5, 1);
    workbench.add(workbench_1);

    // station_markers_thermometer
    const station_markers_thermometer = this.add.layer();

    // station_markers_thermometer_1
    const station_markers_thermometer_1 = this.add.image(55, 293, "act1.challenges.thermometer");
    station_markers_thermometer_1.scaleX = 0.5;
    station_markers_thermometer_1.scaleY = 0.5;
    station_markers_thermometer.add(station_markers_thermometer_1);

    // station_markers_icon_bike
    const station_markers_icon_bike = this.add.layer();

    // station_markers_icon_bike_1
    const station_markers_icon_bike_1 = this.add.image(67, 415, "act1.map.icon_bike");
    station_markers_icon_bike_1.scaleX = 0.75;
    station_markers_icon_bike_1.scaleY = 0.75;
    station_markers_icon_bike.add(station_markers_icon_bike_1);

    // station_markers_icon_bike_2
    const station_markers_icon_bike_2 = this.add.image(64, 458, "act1.map.icon_bike");
    station_markers_icon_bike_2.scaleX = 0.5;
    station_markers_icon_bike_2.scaleY = 0.5;
    station_markers_icon_bike.add(station_markers_icon_bike_2);

    // parts_bin
    const parts_bin = this.add.layer();

    // parts_bin_1
    const parts_bin_1 = this.add.image(66, 370, "act1.props.parts_bin");
    parts_bin_1.scaleX = 0.5;
    parts_bin_1.scaleY = 0.5;
    parts_bin_1.setOrigin(0.5, 1);
    parts_bin.add(parts_bin_1);

    // parts_bin_2
    const parts_bin_2 = this.add.image(174, 100, "act1.props.parts_bin");
    parts_bin_2.scaleX = 0.5;
    parts_bin_2.scaleY = 0.5;
    parts_bin_2.setOrigin(0.5, 1);
    parts_bin.add(parts_bin_2);

    // hex_key_set
    const hex_key_set = this.add.layer();

    // hex_key_set_1
    const hex_key_set_1 = this.add.image(67, 508, "act1.props.hex_key_set");
    hex_key_set_1.scaleX = 0.75;
    hex_key_set_1.scaleY = 0.75;
    hex_key_set_1.setOrigin(0.5, 1);
    hex_key_set.add(hex_key_set_1);

    // hex_key_set_2
    const hex_key_set_2 = this.add.image(214, 124, "act1.props.hex_key_set");
    hex_key_set_2.scaleX = 0.75;
    hex_key_set_2.scaleY = 0.75;
    hex_key_set_2.setOrigin(0.5, 1);
    hex_key_set.add(hex_key_set_2);

    // items_water_bottle
    const items_water_bottle = this.add.layer();

    // items_water_bottle_1
    const items_water_bottle_1 = this.add.image(748, 420, "act1.items.water_bottle");
    items_water_bottle.add(items_water_bottle_1);

    // multi_tool
    const multi_tool = this.add.layer();

    // multi_tool_1
    const multi_tool_1 = this.add.image(141, 125, "act1.props.multi_tool");
    multi_tool_1.scaleX = 0.75;
    multi_tool_1.scaleY = 0.75;
    multi_tool_1.setOrigin(0.5, 1);
    multi_tool.add(multi_tool_1);

    // toolbox
    const toolbox = this.add.layer();

    // toolbox_1
    const toolbox_1 = this.add.image(217, 85, "act1.props.toolbox");
    toolbox_1.scaleX = 0.5;
    toolbox_1.scaleY = 0.5;
    toolbox_1.setOrigin(0.5, 1);
    toolbox.add(toolbox_1);

    // beaker
    const beaker = this.add.layer();

    // beaker_1
    const beaker_1 = this.add.image(60, 249, "act1.props.beaker");
    beaker_1.scaleX = 0.75;
    beaker_1.scaleY = 0.75;
    beaker_1.setOrigin(0.5, 1);
    beaker.add(beaker_1);

    // zuzu_bike
    const zuzu_bike = this.add.layer();

    // zuzu_bike_1
    const zuzu_bike_1 = this.add.image(400, 215, "act1.props.zuzu_bike");
    zuzu_bike_1.setOrigin(0.5, 1);
    zuzu_bike.add(zuzu_bike_1);

    // items_notebook
    const items_notebook = this.add.layer();

    // items_notebook_1
    const items_notebook_1 = this.add.image(640, 152, "act1.items.notebook");
    items_notebook.add(items_notebook_1);

    // items_pencil
    const items_pencil = this.add.layer();

    // items_pencil_1
    const items_pencil_1 = this.add.image(680, 152, "act1.items.pencil");
    items_pencil.add(items_pencil_1);

    // slot_repair_stand
    const slot_repair_stand = this.add.layer();

    // repair_stand_slot
    const repair_stand_slot = this.add.container(520, 330);
    repair_stand_slot.setInteractive(new Phaser.Geom.Rectangle(-80, -70, 160, 140), Phaser.Geom.Rectangle.Contains);
    slot_repair_stand.add(repair_stand_slot);

    // slot_exit_door
    const slot_exit_door = this.add.layer();

    // exit_door_slot
    const exit_door_slot = this.add.container(400, 580);
    exit_door_slot.setInteractive(new Phaser.Geom.Rectangle(-100, -22, 200, 44), Phaser.Geom.Rectangle.Contains);
    slot_exit_door.add(exit_door_slot);

    // lamps_string_lights
    const lamps_string_lights = this.add.layer();

    // lamps_string_lights_1
    const lamps_string_lights_1 = this.add.image(64, 46, "act1.props.string_lights");
    lamps_string_lights_1.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_1);

    // lamps_string_lights_2
    const lamps_string_lights_2 = this.add.image(192, 46, "act1.props.string_lights");
    lamps_string_lights_2.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_2);

    // lamps_string_lights_3
    const lamps_string_lights_3 = this.add.image(320, 46, "act1.props.string_lights");
    lamps_string_lights_3.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_3);

    // lamps_string_lights_4
    const lamps_string_lights_4 = this.add.image(448, 46, "act1.props.string_lights");
    lamps_string_lights_4.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_4);

    // lamps_string_lights_5
    const lamps_string_lights_5 = this.add.image(576, 46, "act1.props.string_lights");
    lamps_string_lights_5.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_5);

    // lamps_string_lights_6
    const lamps_string_lights_6 = this.add.image(704, 46, "act1.props.string_lights");
    lamps_string_lights_6.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_6);

    // lamps_string_lights_7
    const lamps_string_lights_7 = this.add.image(832, 46, "act1.props.string_lights");
    lamps_string_lights_7.setOrigin(0.5, 1);
    lamps_string_lights.add(lamps_string_lights_7);

    // zuzu
    const zuzu = this.add.layer();

    // zuzu_spawn
    const zuzu_spawn = this.add.image(400, 350, "zuzu_atlas", "zuzu_idle_down");
    zuzu_spawn.scaleX = 1.1;
    zuzu_spawn.scaleY = 1.1;
    zuzu_spawn.setOrigin(0.5, 1);
    zuzu.add(zuzu_spawn);

    this.events.emit("scene-awake");
  }

  /* START-USER-CODE */

  // Hand-written (kept by the editor between these markers). Dev only.
  preload() {
    preloadTrainingLevel(this);
  }

  create() {
    this.editorCreate();
    frameTrainingLevel(this, 800, 600);
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
