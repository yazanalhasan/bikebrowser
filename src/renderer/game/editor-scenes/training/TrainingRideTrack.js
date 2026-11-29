
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingRideTrack extends Phaser.Scene {

  constructor() {
    super("TrainingRideTrack");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // ride_track_map
    this.cache.tilemap.add("ride_track_map_eda21f17-198e-4565-8880-f7890eb8b15c", {
      format: 1,
      data: {
        width: 20,
        height: 10,
        orientation: "orthogonal",
        tilewidth: 64,
        tileheight: 64,
        tilesets: [
          {
            columns: 4,
            margin: 0,
            spacing: 0,
            tilewidth: 64,
            tileheight: 64,
            tilecount: 8,
            firstgid: 1,
            image: "sonoran_tiles",
            name: "sonoran_tiles",
            imagewidth: 256,
            imageheight: 128,
          },
        ],
        layers: [
          {
            type: "tilelayer",
            name: "ground",
            width: 20,
            height: 10,
            opacity: 1,
            data: [2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2],
          },
          {
            type: "tilelayer",
            name: "track",
            width: 20,
            height: 10,
            opacity: 1,
            data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          },
        ],
      },
    });
    const ride_track_map = this.add.tilemap("ride_track_map_eda21f17-198e-4565-8880-f7890eb8b15c");
    ride_track_map.addTilesetImage("sonoran_tiles");

    // ground
    ride_track_map.createLayer("ground", ["sonoran_tiles"], 0, 0);

    // track
    ride_track_map.createLayer("track", ["sonoran_tiles"], 0, 0);

    // slot_ramps
    const slot_ramps = this.add.layer();

    // ramp_slot_1
    const ramp_slot_1 = this.add.container(416, 160);
    ramp_slot_1.setInteractive(new Phaser.Geom.Rectangle(-64, -32, 128, 64), Phaser.Geom.Rectangle.Contains);
    slot_ramps.add(ramp_slot_1);

    // ramp_slot_2
    const ramp_slot_2 = this.add.container(864, 480);
    ramp_slot_2.setInteractive(new Phaser.Geom.Rectangle(-64, -32, 128, 64), Phaser.Geom.Rectangle.Contains);
    slot_ramps.add(ramp_slot_2);

    // slot_berms
    const slot_berms = this.add.layer();

    // berm_slot_nw
    const berm_slot_nw = this.add.container(192, 160);
    berm_slot_nw.setInteractive(new Phaser.Geom.Rectangle(-64, -64, 128, 128), Phaser.Geom.Rectangle.Contains);
    slot_berms.add(berm_slot_nw);

    // berm_slot_ne
    const berm_slot_ne = this.add.container(1088, 160);
    berm_slot_ne.setInteractive(new Phaser.Geom.Rectangle(-64, -64, 128, 128), Phaser.Geom.Rectangle.Contains);
    slot_berms.add(berm_slot_ne);

    // berm_slot_sw
    const berm_slot_sw = this.add.container(192, 480);
    berm_slot_sw.setInteractive(new Phaser.Geom.Rectangle(-64, -64, 128, 128), Phaser.Geom.Rectangle.Contains);
    slot_berms.add(berm_slot_sw);

    // berm_slot_se
    const berm_slot_se = this.add.container(1088, 480);
    berm_slot_se.setInteractive(new Phaser.Geom.Rectangle(-64, -64, 128, 128), Phaser.Geom.Rectangle.Contains);
    slot_berms.add(berm_slot_se);

    // slot_start_line
    const slot_start_line = this.add.layer();

    // start_line_slot
    const start_line_slot = this.add.container(640, 160);
    start_line_slot.setInteractive(new Phaser.Geom.Rectangle(-32, -64, 64, 128), Phaser.Geom.Rectangle.Contains);
    slot_start_line.add(start_line_slot);

    this.ride_track_map = ride_track_map;

    this.events.emit("scene-awake");
  }

  /** @type {Phaser.Tilemaps.Tilemap} */
  ride_track_map;

  /* START-USER-CODE */

  // Hand-written (kept by the editor between these markers). Dev only.
  preload() {
    preloadTrainingLevel(this);
  }

  create() {
    this.editorCreate();
    frameTrainingLevel(this, 1280, 640);
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
