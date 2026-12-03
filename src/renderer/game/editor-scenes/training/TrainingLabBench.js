
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingLabBench extends Phaser.Scene {

  constructor() {
    super("TrainingLabBench");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // walls
    const walls = this.add.layer();

    // walls_1
    const walls_1 = this.add.tileSprite(0, 0, 800, 600, "act1.grounds.materiallab_wall_backdrop");
    walls_1.setOrigin(0, 0);
    walls.add(walls_1);

    // ground_floor
    const ground_floor = this.add.layer();

    // ground_floor_1
    const ground_floor_1 = this.add.tileSprite(0, 545, 800, 55, "act1.grounds.materiallab_floor");
    ground_floor_1.setOrigin(0, 0);
    ground_floor.add(ground_floor_1);

    // utm_frame
    const utm_frame = this.add.layer();

    // utm_frame_1
    const utm_frame_1 = this.add.image(320, 510, "act1.props.utm_frame");
    utm_frame_1.setOrigin(0.5, 1);
    utm_frame.add(utm_frame_1);

    // utm_crosshead
    const utm_crosshead = this.add.layer();

    // utm_crosshead_1
    const utm_crosshead_1 = this.add.image(320, 280, "act1.props.utm_crosshead");
    utm_crosshead.add(utm_crosshead_1);

    // balance_scale
    const balance_scale = this.add.layer();

    // balance_scale_1
    const balance_scale_1 = this.add.image(480, 436, "act1.props.balance_scale");
    balance_scale.add(balance_scale_1);

    // test_coupons
    const test_coupons = this.add.layer();

    // test_coupons_1
    const test_coupons_1 = this.add.image(690, 458, "act1.props.test_coupons");
    test_coupons.add(test_coupons_1);

    // ui_slot_sample_cards
    const ui_slot_sample_cards = this.add.layer();

    // sample_card_slot_1
    const sample_card_slot_1 = this.add.container(140, 140);
    sample_card_slot_1.setInteractive(new Phaser.Geom.Rectangle(-80, -30, 160, 60), Phaser.Geom.Rectangle.Contains);
    ui_slot_sample_cards.add(sample_card_slot_1);

    // sample_card_slot_2
    const sample_card_slot_2 = this.add.container(140, 208);
    sample_card_slot_2.setInteractive(new Phaser.Geom.Rectangle(-80, -30, 160, 60), Phaser.Geom.Rectangle.Contains);
    ui_slot_sample_cards.add(sample_card_slot_2);

    // sample_card_slot_3
    const sample_card_slot_3 = this.add.container(140, 276);
    sample_card_slot_3.setInteractive(new Phaser.Geom.Rectangle(-80, -30, 160, 60), Phaser.Geom.Rectangle.Contains);
    ui_slot_sample_cards.add(sample_card_slot_3);

    // ui_slot_start_button
    const ui_slot_start_button = this.add.layer();

    // start_button_slot
    const start_button_slot = this.add.container(140, 410);
    start_button_slot.setInteractive(new Phaser.Geom.Rectangle(-80, -22, 160, 44), Phaser.Geom.Rectangle.Contains);
    ui_slot_start_button.add(start_button_slot);

    // ui_slot_readout
    const ui_slot_readout = this.add.layer();

    // readout_slot
    const readout_slot = this.add.container(220, 70);
    readout_slot.setInteractive(new Phaser.Geom.Rectangle(-140, -22, 280, 44), Phaser.Geom.Rectangle.Contains);
    ui_slot_readout.add(readout_slot);

    // ui_slot_chart
    const ui_slot_chart = this.add.layer();

    // chart_slot
    const chart_slot = this.add.container(615, 250);
    chart_slot.setInteractive(new Phaser.Geom.Rectangle(-155, -140, 310, 280), Phaser.Geom.Rectangle.Contains);
    ui_slot_chart.add(chart_slot);

    // ui_slot_leave_button
    const ui_slot_leave_button = this.add.layer();

    // leave_button_slot
    const leave_button_slot = this.add.container(80, 572);
    leave_button_slot.setInteractive(new Phaser.Geom.Rectangle(-75, -22, 150, 44), Phaser.Geom.Rectangle.Contains);
    ui_slot_leave_button.add(leave_button_slot);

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
