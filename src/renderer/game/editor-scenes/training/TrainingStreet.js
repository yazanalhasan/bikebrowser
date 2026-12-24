
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingStreet extends Phaser.Scene {

  constructor() {
    super("TrainingStreet");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // ground_grass
    const ground_grass = this.add.layer();

    // ground_grass_1
    const ground_grass_1 = this.add.tileSprite(0, 0, 1000, 700, "act1.grounds.lakeedge_grass");
    ground_grass_1.setOrigin(0, 0);
    ground_grass.add(ground_grass_1);

    // ground_road
    const ground_road = this.add.layer();

    // ground_road_1
    const ground_road_1 = this.add.tileSprite(0, 290, 1000, 120, "act1.grounds.streetblock_road");
    ground_road_1.setOrigin(0, 0);
    ground_road.add(ground_road_1);

    // ground_sidewalk
    const ground_sidewalk = this.add.layer();

    // ground_sidewalk_1
    const ground_sidewalk_1 = this.add.tileSprite(0, 270, 1000, 20, "act1.grounds.streetblock_sidewalk");
    ground_sidewalk_1.setOrigin(0, 0);
    ground_sidewalk.add(ground_sidewalk_1);

    // ground_sidewalk_2
    const ground_sidewalk_2 = this.add.tileSprite(0, 410, 1000, 20, "act1.grounds.streetblock_sidewalk");
    ground_sidewalk_2.setOrigin(0, 0);
    ground_sidewalk.add(ground_sidewalk_2);

    // ground_sidewalk_3
    const ground_sidewalk_3 = this.add.tileSprite(100, 254, 60, 16, "act1.grounds.streetblock_sidewalk");
    ground_sidewalk_3.setOrigin(0, 0);
    ground_sidewalk.add(ground_sidewalk_3);

    // houses
    const houses = this.add.layer();

    // houses_1
    const houses_1 = this.add.image(130, 240, "neighborhood_atlas", "house_zuzu");
    houses_1.scaleX = 1.13;
    houses_1.scaleY = 2;
    houses_1.setOrigin(0.5, 1);
    houses.add(houses_1);

    // houses_2
    const houses_2 = this.add.image(550, 240, "neighborhood_atlas", "house_ramirez");
    houses_2.scaleX = 1.13;
    houses_2.scaleY = 2;
    houses_2.setOrigin(0.5, 1);
    houses.add(houses_2);

    // houses_3
    const houses_3 = this.add.image(850, 235, "neighborhood_atlas", "building_workshop");
    houses_3.scaleY = 1.83;
    houses_3.setOrigin(0.5, 1);
    houses.add(houses_3);

    // houses_4
    const houses_4 = this.add.image(350, 600, "neighborhood_atlas", "house_ramirez");
    houses_4.scaleY = 1.71;
    houses_4.setOrigin(0.5, 1);
    houses.add(houses_4);

    // houses_5
    const houses_5 = this.add.image(700, 600, "neighborhood_atlas", "house_zuzu");
    houses_5.scaleY = 1.71;
    houses_5.setOrigin(0.5, 1);
    houses.add(houses_5);

    // bike_gps
    const bike_gps = this.add.layer();

    // bike_gps_1
    const bike_gps_1 = this.add.image(510, 560, "neighborhood_atlas", "prop_bike_gps");
    bike_gps_1.setOrigin(0.5, 1);
    bike_gps.add(bike_gps_1);

    // scorching_pavement
    const scorching_pavement = this.add.layer();

    // scorching_pavement_1
    const scorching_pavement_1 = this.add.image(650, 400, "neighborhood_atlas", "prop_scorching_pavement");
    scorching_pavement.add(scorching_pavement_1);

    // plants_cottonwood
    const plants_cottonwood = this.add.layer();

    // plants_cottonwood_1
    const plants_cottonwood_1 = this.add.image(70, 144, "act1.plants.cottonwood");
    plants_cottonwood_1.scaleX = 0.75;
    plants_cottonwood_1.scaleY = 0.75;
    plants_cottonwood_1.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_1);

    // plants_cottonwood_2
    const plants_cottonwood_2 = this.add.image(260, 164, "act1.plants.cottonwood");
    plants_cottonwood_2.scaleX = 0.75;
    plants_cottonwood_2.scaleY = 0.75;
    plants_cottonwood_2.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_2);

    // plants_cottonwood_3
    const plants_cottonwood_3 = this.add.image(400, 164, "act1.plants.cottonwood");
    plants_cottonwood_3.scaleX = 0.75;
    plants_cottonwood_3.scaleY = 0.75;
    plants_cottonwood_3.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_3);

    // plants_cottonwood_4
    const plants_cottonwood_4 = this.add.image(700, 164, "act1.plants.cottonwood");
    plants_cottonwood_4.scaleX = 0.75;
    plants_cottonwood_4.scaleY = 0.75;
    plants_cottonwood_4.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_4);

    // plants_cottonwood_5
    const plants_cottonwood_5 = this.add.image(935, 224, "act1.plants.cottonwood");
    plants_cottonwood_5.scaleX = 0.75;
    plants_cottonwood_5.scaleY = 0.75;
    plants_cottonwood_5.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_5);

    // plants_cottonwood_6
    const plants_cottonwood_6 = this.add.image(80, 569, "act1.plants.cottonwood");
    plants_cottonwood_6.scaleX = 0.75;
    plants_cottonwood_6.scaleY = 0.75;
    plants_cottonwood_6.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_6);

    // plants_cottonwood_7
    const plants_cottonwood_7 = this.add.image(900, 569, "act1.plants.cottonwood");
    plants_cottonwood_7.scaleX = 0.75;
    plants_cottonwood_7.scaleY = 0.75;
    plants_cottonwood_7.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_7);

    // plants_cottonwood_8
    const plants_cottonwood_8 = this.add.image(240, 674, "act1.plants.cottonwood");
    plants_cottonwood_8.scaleX = 0.75;
    plants_cottonwood_8.scaleY = 0.75;
    plants_cottonwood_8.setOrigin(0.5, 1);
    plants_cottonwood.add(plants_cottonwood_8);

    // parked_bikes
    const parked_bikes = this.add.layer();

    // parked_bikes_1
    const parked_bikes_1 = this.add.image(400, 268, "neighborhood_atlas", "prop_flat_tire_bike");
    parked_bikes_1.setOrigin(0.5, 1);
    parked_bikes.add(parked_bikes_1);

    // parked_bikes_2
    const parked_bikes_2 = this.add.image(250, 555, "neighborhood_atlas", "prop_mr_chen_bike");
    parked_bikes_2.setOrigin(0.5, 1);
    parked_bikes.add(parked_bikes_2);

    // mailbox
    const mailbox = this.add.layer();

    // mailbox_1
    const mailbox_1 = this.add.image(190, 292, "act1.props.mailbox");
    mailbox_1.setOrigin(0.5, 1);
    mailbox.add(mailbox_1);

    // mailbox_2
    const mailbox_2 = this.add.image(665, 292, "act1.props.mailbox");
    mailbox_2.setOrigin(0.5, 1);
    mailbox.add(mailbox_2);

    // fire_hydrant
    const fire_hydrant = this.add.layer();

    // fire_hydrant_1
    const fire_hydrant_1 = this.add.image(250, 285, "act1.props.fire_hydrant");
    fire_hydrant_1.setOrigin(0.5, 1);
    fire_hydrant.add(fire_hydrant_1);

    // zuzu
    const zuzu = this.add.layer();

    // zuzu_spawn
    const zuzu_spawn = this.add.image(400, 300, "zuzu_atlas", "zuzu_idle_down");
    zuzu_spawn.scaleX = 1.1;
    zuzu_spawn.scaleY = 1.1;
    zuzu_spawn.setOrigin(0.5, 1);
    zuzu.add(zuzu_spawn);

    // lina
    const lina = this.add.layer();

    // lina_1
    const lina_1 = this.add.image(348.3599853515625, 321.6600036621094, "char.lina_idle", 4);
    lina_1.scaleX = 1.1;
    lina_1.scaleY = 1.1;
    lina_1.setOrigin(0.5, 0.95);
    lina.add(lina_1);

    // mrs_ramirez
    const mrs_ramirez = this.add.layer();

    // mrs_ramirez_1
    const mrs_ramirez_1 = this.add.image(550, 332, "char.ramirez_idle", 0);
    mrs_ramirez_1.scaleX = 1.1;
    mrs_ramirez_1.scaleY = 1.1;
    mrs_ramirez_1.setOrigin(0.5, 0.95);
    mrs_ramirez.add(mrs_ramirez_1);

    // mr_chen
    const mr_chen = this.add.layer();

    // mr_chen_1
    const mr_chen_1 = this.add.image(313, 424, "neighborhood_atlas", "npc_mr_chen_idle");
    mr_chen_1.scaleX = 1.1;
    mr_chen_1.scaleY = 1.1;
    mr_chen_1.setOrigin(0.5, 0.98);
    mr_chen.add(mr_chen_1);

    // mariam
    const mariam = this.add.layer();

    // mariam_1
    const mariam_1 = this.add.image(700, 492, "char.mariam_idle", 0);
    mariam_1.scaleX = 1.1;
    mariam_1.scaleY = 1.1;
    mariam_1.setOrigin(0.5, 0.95);
    mariam.add(mariam_1);

    // shadows
    const shadows = this.add.layer();

    // shadows_1
    const shadows_1 = this.add.image(49, 318, "shadow_soft_small");
    shadows_1.scaleX = 0.47;
    shadows_1.scaleY = 0.36;
    shadows_1.alpha = 0.24;
    shadows.add(shadows_1);

    // signs
    const signs = this.add.layer();

    // signs_1
    const signs_1 = this.add.image(300, 343, "act1.props.street_sign_blank");
    signs_1.setOrigin(0.5, 1);
    signs.add(signs_1);

    // signs_2
    const signs_2 = this.add.image(49, 306, "neighborhood_atlas", "sign_garage_left");
    signs_2.scaleX = 0.75;
    signs_2.scaleY = 0.75;
    signs_2.setOrigin(0.5, 1);
    signs.add(signs_2);

    this.events.emit("scene-awake");
  }

  /* START-USER-CODE */

  // Hand-written (kept by the editor between these markers). Dev only.
  preload() {
    preloadTrainingLevel(this);
  }

  create() {
    this.editorCreate();
    frameTrainingLevel(this, 1000, 700);
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
