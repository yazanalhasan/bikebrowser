
// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
import Phaser from 'phaser';
import { preloadTrainingLevel, frameTrainingLevel } from './trainingLevelRuntime.js';
/* END-USER-IMPORTS */

export default class TrainingDryWash extends Phaser.Scene {

  constructor() {
    super("TrainingDryWash");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorCreate() {

    // backdrop_sky
    const backdrop_sky = this.add.layer();

    // backdrop_sky_1
    const backdrop_sky_1 = this.add.image(-19, -384, "act1.backdrop.drywash_sky");
    backdrop_sky_1.scaleX = 1.25;
    backdrop_sky_1.scaleY = 1.25;
    backdrop_sky_1.setOrigin(0, 0);
    backdrop_sky.add(backdrop_sky_1);

    // backdrop_peaks
    const backdrop_peaks = this.add.layer();

    // backdrop_peaks_1
    const backdrop_peaks_1 = this.add.image(-47, 114, "act1.backdrop.drywash_peaks");
    backdrop_peaks_1.scaleX = 1.25;
    backdrop_peaks_1.scaleY = 1.25;
    backdrop_peaks_1.setOrigin(0, 0);
    backdrop_peaks.add(backdrop_peaks_1);

    // backdrop_foothills
    const backdrop_foothills = this.add.layer();

    // backdrop_foothills_1
    const backdrop_foothills_1 = this.add.image(-95, 158, "act1.backdrop.drywash_foothills");
    backdrop_foothills_1.scaleX = 1.25;
    backdrop_foothills_1.scaleY = 1.25;
    backdrop_foothills_1.setOrigin(0, 0);
    backdrop_foothills.add(backdrop_foothills_1);

    // backdrop_flat
    const backdrop_flat = this.add.layer();

    // backdrop_flat_1
    const backdrop_flat_1 = this.add.image(-142, 218, "act1.backdrop.drywash_flat");
    backdrop_flat_1.scaleX = 1.25;
    backdrop_flat_1.scaleY = 1.25;
    backdrop_flat_1.setOrigin(0, 0);
    backdrop_flat.add(backdrop_flat_1);

    // ground_baked_tiles
    const ground_baked_tiles = this.add.layer();

    // ground_baked_tiles_1
    const ground_baked_tiles_1 = this.add.image(0, 344, "drywash_atlas", "drywash_mud_6");
    ground_baked_tiles_1.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_1);

    // ground_baked_tiles_2
    const ground_baked_tiles_2 = this.add.image(0, 408, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_2.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_2);

    // ground_baked_tiles_3
    const ground_baked_tiles_3 = this.add.image(64, 344, "drywash_atlas", "drywash_mud_4");
    ground_baked_tiles_3.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_3);

    // ground_baked_tiles_4
    const ground_baked_tiles_4 = this.add.image(64, 408, "drywash_atlas", "drywash_mud_6");
    ground_baked_tiles_4.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_4);

    // ground_baked_tiles_5
    const ground_baked_tiles_5 = this.add.image(128, 344, "drywash_atlas", "drywash_mud_5");
    ground_baked_tiles_5.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_5);

    // ground_baked_tiles_6
    const ground_baked_tiles_6 = this.add.image(128, 408, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_6.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_6);

    // ground_baked_tiles_7
    const ground_baked_tiles_7 = this.add.image(192, 344, "drywash_atlas", "drywash_mud_6");
    ground_baked_tiles_7.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_7);

    // ground_baked_tiles_8
    const ground_baked_tiles_8 = this.add.image(192, 408, "drywash_atlas", "drywash_mud_4");
    ground_baked_tiles_8.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_8);

    // ground_baked_tiles_9
    const ground_baked_tiles_9 = this.add.image(256, 344, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_9.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_9);

    // ground_baked_tiles_10
    const ground_baked_tiles_10 = this.add.image(256, 408, "drywash_atlas", "drywash_mud_5");
    ground_baked_tiles_10.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_10);

    // ground_baked_tiles_11
    const ground_baked_tiles_11 = this.add.image(320, 344, "drywash_atlas", "drywash_mud_3");
    ground_baked_tiles_11.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_11);

    // ground_baked_tiles_12
    const ground_baked_tiles_12 = this.add.image(320, 408, "drywash_atlas", "drywash_mud_6");
    ground_baked_tiles_12.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_12);

    // ground_baked_tiles_13
    const ground_baked_tiles_13 = this.add.image(384, 344, "drywash_atlas", "drywash_mud_5");
    ground_baked_tiles_13.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_13);

    // ground_baked_tiles_14
    const ground_baked_tiles_14 = this.add.image(384, 408, "drywash_atlas", "drywash_mud_2");
    ground_baked_tiles_14.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_14);

    // ground_baked_tiles_15
    const ground_baked_tiles_15 = this.add.image(448, 344, "drywash_atlas", "drywash_mud_2");
    ground_baked_tiles_15.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_15);

    // ground_baked_tiles_16
    const ground_baked_tiles_16 = this.add.image(448, 408, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_16.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_16);

    // ground_baked_tiles_17
    const ground_baked_tiles_17 = this.add.image(512, 344, "drywash_atlas", "drywash_mud_3");
    ground_baked_tiles_17.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_17);

    // ground_baked_tiles_18
    const ground_baked_tiles_18 = this.add.image(512, 408, "drywash_atlas", "drywash_mud_2");
    ground_baked_tiles_18.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_18);

    // ground_baked_tiles_19
    const ground_baked_tiles_19 = this.add.image(576, 344, "drywash_atlas", "drywash_mud_5");
    ground_baked_tiles_19.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_19);

    // ground_baked_tiles_20
    const ground_baked_tiles_20 = this.add.image(576, 408, "drywash_atlas", "drywash_mud_6");
    ground_baked_tiles_20.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_20);

    // ground_baked_tiles_21
    const ground_baked_tiles_21 = this.add.image(640, 344, "drywash_atlas", "drywash_mud_4");
    ground_baked_tiles_21.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_21);

    // ground_baked_tiles_22
    const ground_baked_tiles_22 = this.add.image(640, 408, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_22.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_22);

    // ground_baked_tiles_23
    const ground_baked_tiles_23 = this.add.image(704, 344, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_23.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_23);

    // ground_baked_tiles_24
    const ground_baked_tiles_24 = this.add.image(704, 408, "drywash_atlas", "drywash_mud_3");
    ground_baked_tiles_24.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_24);

    // ground_baked_tiles_25
    const ground_baked_tiles_25 = this.add.image(768, 344, "drywash_atlas", "drywash_mud_3");
    ground_baked_tiles_25.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_25);

    // ground_baked_tiles_26
    const ground_baked_tiles_26 = this.add.image(768, 408, "drywash_atlas", "drywash_mud_1");
    ground_baked_tiles_26.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_26);

    // ground_baked_tiles_27
    const ground_baked_tiles_27 = this.add.image(832, 344, "drywash_atlas", "drywash_mud_2");
    ground_baked_tiles_27.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_27);

    // ground_baked_tiles_28
    const ground_baked_tiles_28 = this.add.image(832, 408, "drywash_atlas", "drywash_mud_5");
    ground_baked_tiles_28.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_28);

    // ground_baked_tiles_29
    const ground_baked_tiles_29 = this.add.image(896, 344, "drywash_atlas", "drywash_mud_3");
    ground_baked_tiles_29.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_29);

    // ground_baked_tiles_30
    const ground_baked_tiles_30 = this.add.image(896, 408, "drywash_atlas", "drywash_mud_4");
    ground_baked_tiles_30.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_30);

    // ground_baked_tiles_31
    const ground_baked_tiles_31 = this.add.image(0, 456, "drywash_atlas", "drywash_pebbles_3");
    ground_baked_tiles_31.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_31);

    // ground_baked_tiles_32
    const ground_baked_tiles_32 = this.add.image(0, 520, "drywash_atlas", "drywash_plain_6");
    ground_baked_tiles_32.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_32);

    // ground_baked_tiles_33
    const ground_baked_tiles_33 = this.add.image(0, 584, "drywash_atlas", "drywash_plain_5");
    ground_baked_tiles_33.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_33);

    // ground_baked_tiles_34
    const ground_baked_tiles_34 = this.add.image(64, 456, "drywash_atlas", "drywash_plain_9");
    ground_baked_tiles_34.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_34);

    // ground_baked_tiles_35
    const ground_baked_tiles_35 = this.add.image(64, 520, "drywash_atlas", "drywash_plain_11");
    ground_baked_tiles_35.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_35);

    // ground_baked_tiles_36
    const ground_baked_tiles_36 = this.add.image(64, 584, "drywash_atlas", "drywash_plain_4");
    ground_baked_tiles_36.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_36);

    // ground_baked_tiles_37
    const ground_baked_tiles_37 = this.add.image(128, 456, "drywash_atlas", "drywash_pebbles_4");
    ground_baked_tiles_37.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_37);

    // ground_baked_tiles_38
    const ground_baked_tiles_38 = this.add.image(128, 520, "drywash_atlas", "drywash_cracks_1");
    ground_baked_tiles_38.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_38);

    // ground_baked_tiles_39
    const ground_baked_tiles_39 = this.add.image(128, 584, "drywash_atlas", "drywash_plain_12");
    ground_baked_tiles_39.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_39);

    // ground_baked_tiles_40
    const ground_baked_tiles_40 = this.add.image(192, 456, "drywash_atlas", "drywash_plain_2");
    ground_baked_tiles_40.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_40);

    // ground_baked_tiles_41
    const ground_baked_tiles_41 = this.add.image(192, 520, "drywash_atlas", "drywash_plain_10");
    ground_baked_tiles_41.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_41);

    // ground_baked_tiles_42
    const ground_baked_tiles_42 = this.add.image(192, 584, "drywash_atlas", "drywash_pebbles_1");
    ground_baked_tiles_42.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_42);

    // ground_baked_tiles_43
    const ground_baked_tiles_43 = this.add.image(256, 456, "drywash_atlas", "drywash_plain_5");
    ground_baked_tiles_43.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_43);

    // ground_baked_tiles_44
    const ground_baked_tiles_44 = this.add.image(256, 520, "drywash_atlas", "drywash_plain_3");
    ground_baked_tiles_44.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_44);

    // ground_baked_tiles_45
    const ground_baked_tiles_45 = this.add.image(256, 584, "drywash_atlas", "drywash_pebbles_2");
    ground_baked_tiles_45.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_45);

    // ground_baked_tiles_46
    const ground_baked_tiles_46 = this.add.image(320, 456, "drywash_atlas", "drywash_pebbles_2");
    ground_baked_tiles_46.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_46);

    // ground_baked_tiles_47
    const ground_baked_tiles_47 = this.add.image(320, 520, "drywash_atlas", "drywash_cracks_2");
    ground_baked_tiles_47.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_47);

    // ground_baked_tiles_48
    const ground_baked_tiles_48 = this.add.image(320, 584, "drywash_atlas", "drywash_plain_7");
    ground_baked_tiles_48.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_48);

    // ground_baked_tiles_49
    const ground_baked_tiles_49 = this.add.image(384, 456, "drywash_atlas", "drywash_plain_4");
    ground_baked_tiles_49.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_49);

    // ground_baked_tiles_50
    const ground_baked_tiles_50 = this.add.image(384, 520, "drywash_atlas", "drywash_plain_9");
    ground_baked_tiles_50.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_50);

    // ground_baked_tiles_51
    const ground_baked_tiles_51 = this.add.image(384, 584, "drywash_atlas", "drywash_plain_5");
    ground_baked_tiles_51.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_51);

    // ground_baked_tiles_52
    const ground_baked_tiles_52 = this.add.image(448, 456, "drywash_atlas", "drywash_plain_7");
    ground_baked_tiles_52.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_52);

    // ground_baked_tiles_53
    const ground_baked_tiles_53 = this.add.image(448, 520, "drywash_atlas", "drywash_plain_6");
    ground_baked_tiles_53.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_53);

    // ground_baked_tiles_54
    const ground_baked_tiles_54 = this.add.image(448, 584, "drywash_atlas", "drywash_plain_2");
    ground_baked_tiles_54.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_54);

    // ground_baked_tiles_55
    const ground_baked_tiles_55 = this.add.image(512, 456, "drywash_atlas", "drywash_plain_1");
    ground_baked_tiles_55.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_55);

    // ground_baked_tiles_56
    const ground_baked_tiles_56 = this.add.image(512, 520, "drywash_atlas", "drywash_plain_8");
    ground_baked_tiles_56.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_56);

    // ground_baked_tiles_57
    const ground_baked_tiles_57 = this.add.image(512, 584, "drywash_atlas", "drywash_pebbles_3");
    ground_baked_tiles_57.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_57);

    // ground_baked_tiles_58
    const ground_baked_tiles_58 = this.add.image(576, 456, "drywash_atlas", "drywash_plain_10");
    ground_baked_tiles_58.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_58);

    // ground_baked_tiles_59
    const ground_baked_tiles_59 = this.add.image(576, 520, "drywash_atlas", "drywash_pebbles_3");
    ground_baked_tiles_59.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_59);

    // ground_baked_tiles_60
    const ground_baked_tiles_60 = this.add.image(576, 584, "drywash_atlas", "drywash_pebbles_1");
    ground_baked_tiles_60.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_60);

    // ground_baked_tiles_61
    const ground_baked_tiles_61 = this.add.image(640, 456, "drywash_atlas", "drywash_plain_12");
    ground_baked_tiles_61.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_61);

    // ground_baked_tiles_62
    const ground_baked_tiles_62 = this.add.image(640, 520, "drywash_atlas", "drywash_plain_7");
    ground_baked_tiles_62.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_62);

    // ground_baked_tiles_63
    const ground_baked_tiles_63 = this.add.image(640, 584, "drywash_atlas", "drywash_pebbles_4");
    ground_baked_tiles_63.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_63);

    // ground_baked_tiles_64
    const ground_baked_tiles_64 = this.add.image(704, 456, "drywash_atlas", "drywash_pebbles_1");
    ground_baked_tiles_64.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_64);

    // ground_baked_tiles_65
    const ground_baked_tiles_65 = this.add.image(704, 520, "drywash_atlas", "drywash_plain_1");
    ground_baked_tiles_65.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_65);

    // ground_baked_tiles_66
    const ground_baked_tiles_66 = this.add.image(704, 584, "drywash_atlas", "drywash_cracks_1");
    ground_baked_tiles_66.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_66);

    // ground_baked_tiles_67
    const ground_baked_tiles_67 = this.add.image(768, 456, "drywash_atlas", "drywash_plain_3");
    ground_baked_tiles_67.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_67);

    // ground_baked_tiles_68
    const ground_baked_tiles_68 = this.add.image(768, 520, "drywash_atlas", "drywash_plain_2");
    ground_baked_tiles_68.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_68);

    // ground_baked_tiles_69
    const ground_baked_tiles_69 = this.add.image(768, 584, "drywash_atlas", "drywash_plain_8");
    ground_baked_tiles_69.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_69);

    // ground_baked_tiles_70
    const ground_baked_tiles_70 = this.add.image(832, 456, "drywash_atlas", "drywash_plain_8");
    ground_baked_tiles_70.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_70);

    // ground_baked_tiles_71
    const ground_baked_tiles_71 = this.add.image(832, 520, "drywash_atlas", "drywash_plain_4");
    ground_baked_tiles_71.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_71);

    // ground_baked_tiles_72
    const ground_baked_tiles_72 = this.add.image(832, 584, "drywash_atlas", "drywash_plain_11");
    ground_baked_tiles_72.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_72);

    // ground_baked_tiles_73
    const ground_baked_tiles_73 = this.add.image(896, 456, "drywash_atlas", "drywash_pebbles_2");
    ground_baked_tiles_73.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_73);

    // ground_baked_tiles_74
    const ground_baked_tiles_74 = this.add.image(896, 520, "drywash_atlas", "drywash_plain_11");
    ground_baked_tiles_74.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_74);

    // ground_baked_tiles_75
    const ground_baked_tiles_75 = this.add.image(896, 584, "drywash_atlas", "drywash_plain_3");
    ground_baked_tiles_75.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_75);

    // ground_baked_tiles_76
    const ground_baked_tiles_76 = this.add.image(0, 344, "drywash_atlas", "drywash_sand_to_mud_2");
    ground_baked_tiles_76.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_76);

    // ground_baked_tiles_77
    const ground_baked_tiles_77 = this.add.image(0, 424, "drywash_atlas", "drywash_mud_to_sand_5");
    ground_baked_tiles_77.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_77);

    // ground_baked_tiles_78
    const ground_baked_tiles_78 = this.add.image(64, 344, "drywash_atlas", "drywash_sand_to_mud_1");
    ground_baked_tiles_78.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_78);

    // ground_baked_tiles_79
    const ground_baked_tiles_79 = this.add.image(64, 424, "drywash_atlas", "drywash_mud_to_sand_3");
    ground_baked_tiles_79.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_79);

    // ground_baked_tiles_80
    const ground_baked_tiles_80 = this.add.image(128, 344, "drywash_atlas", "drywash_sand_to_mud_5");
    ground_baked_tiles_80.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_80);

    // ground_baked_tiles_81
    const ground_baked_tiles_81 = this.add.image(128, 424, "drywash_atlas", "drywash_mud_to_sand_6");
    ground_baked_tiles_81.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_81);

    // ground_baked_tiles_82
    const ground_baked_tiles_82 = this.add.image(192, 344, "drywash_atlas", "drywash_sand_to_mud_4");
    ground_baked_tiles_82.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_82);

    // ground_baked_tiles_83
    const ground_baked_tiles_83 = this.add.image(192, 424, "drywash_atlas", "drywash_mud_to_sand_2");
    ground_baked_tiles_83.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_83);

    // ground_baked_tiles_84
    const ground_baked_tiles_84 = this.add.image(256, 344, "drywash_atlas", "drywash_sand_to_mud_6");
    ground_baked_tiles_84.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_84);

    // ground_baked_tiles_85
    const ground_baked_tiles_85 = this.add.image(256, 424, "drywash_atlas", "drywash_mud_to_sand_4");
    ground_baked_tiles_85.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_85);

    // ground_baked_tiles_86
    const ground_baked_tiles_86 = this.add.image(320, 344, "drywash_atlas", "drywash_sand_to_mud_3");
    ground_baked_tiles_86.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_86);

    // ground_baked_tiles_87
    const ground_baked_tiles_87 = this.add.image(320, 424, "drywash_atlas", "drywash_mud_to_sand_1");
    ground_baked_tiles_87.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_87);

    // ground_baked_tiles_88
    const ground_baked_tiles_88 = this.add.image(384, 344, "drywash_atlas", "drywash_sand_to_mud_2");
    ground_baked_tiles_88.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_88);

    // ground_baked_tiles_89
    const ground_baked_tiles_89 = this.add.image(384, 424, "drywash_atlas", "drywash_mud_to_sand_4");
    ground_baked_tiles_89.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_89);

    // ground_baked_tiles_90
    const ground_baked_tiles_90 = this.add.image(448, 344, "drywash_atlas", "drywash_sand_to_mud_5");
    ground_baked_tiles_90.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_90);

    // ground_baked_tiles_91
    const ground_baked_tiles_91 = this.add.image(448, 424, "drywash_atlas", "drywash_mud_to_sand_6");
    ground_baked_tiles_91.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_91);

    // ground_baked_tiles_92
    const ground_baked_tiles_92 = this.add.image(512, 344, "drywash_atlas", "drywash_sand_to_mud_6");
    ground_baked_tiles_92.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_92);

    // ground_baked_tiles_93
    const ground_baked_tiles_93 = this.add.image(512, 424, "drywash_atlas", "drywash_mud_to_sand_1");
    ground_baked_tiles_93.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_93);

    // ground_baked_tiles_94
    const ground_baked_tiles_94 = this.add.image(576, 344, "drywash_atlas", "drywash_sand_to_mud_3");
    ground_baked_tiles_94.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_94);

    // ground_baked_tiles_95
    const ground_baked_tiles_95 = this.add.image(576, 424, "drywash_atlas", "drywash_mud_to_sand_5");
    ground_baked_tiles_95.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_95);

    // ground_baked_tiles_96
    const ground_baked_tiles_96 = this.add.image(640, 344, "drywash_atlas", "drywash_sand_to_mud_4");
    ground_baked_tiles_96.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_96);

    // ground_baked_tiles_97
    const ground_baked_tiles_97 = this.add.image(640, 424, "drywash_atlas", "drywash_mud_to_sand_2");
    ground_baked_tiles_97.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_97);

    // ground_baked_tiles_98
    const ground_baked_tiles_98 = this.add.image(704, 344, "drywash_atlas", "drywash_sand_to_mud_1");
    ground_baked_tiles_98.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_98);

    // ground_baked_tiles_99
    const ground_baked_tiles_99 = this.add.image(704, 424, "drywash_atlas", "drywash_mud_to_sand_3");
    ground_baked_tiles_99.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_99);

    // ground_baked_tiles_100
    const ground_baked_tiles_100 = this.add.image(768, 344, "drywash_atlas", "drywash_sand_to_mud_2");
    ground_baked_tiles_100.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_100);

    // ground_baked_tiles_101
    const ground_baked_tiles_101 = this.add.image(768, 424, "drywash_atlas", "drywash_mud_to_sand_1");
    ground_baked_tiles_101.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_101);

    // ground_baked_tiles_102
    const ground_baked_tiles_102 = this.add.image(832, 344, "drywash_atlas", "drywash_sand_to_mud_5");
    ground_baked_tiles_102.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_102);

    // ground_baked_tiles_103
    const ground_baked_tiles_103 = this.add.image(832, 424, "drywash_atlas", "drywash_mud_to_sand_2");
    ground_baked_tiles_103.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_103);

    // ground_baked_tiles_104
    const ground_baked_tiles_104 = this.add.image(896, 344, "drywash_atlas", "drywash_sand_to_mud_3");
    ground_baked_tiles_104.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_104);

    // ground_baked_tiles_105
    const ground_baked_tiles_105 = this.add.image(896, 424, "drywash_atlas", "drywash_mud_to_sand_5");
    ground_baked_tiles_105.setOrigin(0, 0);
    ground_baked_tiles.add(ground_baked_tiles_105);

    // scatter_puddles
    const scatter_puddles = this.add.layer();

    // scatter_puddles_1
    const scatter_puddles_1 = this.add.image(96, 412, "drywash_atlas", "dw_puddle_01");
    scatter_puddles_1.alpha = 0.55;
    scatter_puddles.add(scatter_puddles_1);

    // scatter_puddles_2
    const scatter_puddles_2 = this.add.image(640, 384, "drywash_atlas", "dw_puddle_02");
    scatter_puddles_2.alpha = 0.55;
    scatter_puddles.add(scatter_puddles_2);

    // scatter_puddles_3
    const scatter_puddles_3 = this.add.image(806, 418, "drywash_atlas", "dw_puddle_03");
    scatter_puddles_3.alpha = 0.55;
    scatter_puddles.add(scatter_puddles_3);

    // scatter_twigs
    const scatter_twigs = this.add.layer();

    // scatter_twigs_1
    const scatter_twigs_1 = this.add.image(668, 308, "drywash_atlas", "dw_twig_02");
    scatter_twigs.add(scatter_twigs_1);

    // scatter_twigs_2
    const scatter_twigs_2 = this.add.image(523, 546, "drywash_atlas", "dw_twig_01");
    scatter_twigs.add(scatter_twigs_2);

    // scatter_twigs_3
    const scatter_twigs_3 = this.add.image(256, 567, "drywash_atlas", "dw_twig_06");
    scatter_twigs.add(scatter_twigs_3);

    // scatter_gravel
    const scatter_gravel = this.add.layer();

    // scatter_gravel_1
    const scatter_gravel_1 = this.add.image(348, 546, "drywash_atlas", "dw_gravel_03");
    scatter_gravel.add(scatter_gravel_1);

    // scatter_gravel_2
    const scatter_gravel_2 = this.add.image(64, 549, "drywash_atlas", "dw_gravel_01");
    scatter_gravel.add(scatter_gravel_2);

    // scatter_gravel_3
    const scatter_gravel_3 = this.add.image(268, 551, "drywash_atlas", "dw_gravel_03");
    scatter_gravel.add(scatter_gravel_3);

    // scatter_pebbles
    const scatter_pebbles = this.add.layer();

    // scatter_pebbles_1
    const scatter_pebbles_1 = this.add.image(742, 371, "drywash_atlas", "dw_pebble_cluster_01");
    scatter_pebbles.add(scatter_pebbles_1);

    // scatter_pebbles_2
    const scatter_pebbles_2 = this.add.image(202, 375, "drywash_atlas", "dw_pebble_cluster_02");
    scatter_pebbles.add(scatter_pebbles_2);

    // scatter_pebbles_3
    const scatter_pebbles_3 = this.add.image(54, 378, "drywash_atlas", "dw_pebble_cluster_03");
    scatter_pebbles.add(scatter_pebbles_3);

    // scatter_pebbles_4
    const scatter_pebbles_4 = this.add.image(707, 422, "drywash_atlas", "dw_pebble_cluster_04");
    scatter_pebbles.add(scatter_pebbles_4);

    // scatter_pebbles_5
    const scatter_pebbles_5 = this.add.image(200, 423, "drywash_atlas", "dw_pebble_cluster_02");
    scatter_pebbles.add(scatter_pebbles_5);

    // scatter_pebbles_6
    const scatter_pebbles_6 = this.add.image(813, 424, "drywash_atlas", "dw_pebble_16");
    scatter_pebbles.add(scatter_pebbles_6);

    // scatter_pebbles_7
    const scatter_pebbles_7 = this.add.image(643, 429, "drywash_atlas", "dw_pebble_16");
    scatter_pebbles.add(scatter_pebbles_7);

    // scatter_pebbles_8
    const scatter_pebbles_8 = this.add.image(272, 430, "drywash_atlas", "dw_pebble_02");
    scatter_pebbles.add(scatter_pebbles_8);

    // scatter_clump
    const scatter_clump = this.add.layer();

    // scatter_clump_1
    const scatter_clump_1 = this.add.image(859, 372, "drywash_atlas", "dw_clump_02");
    scatter_clump.add(scatter_clump_1);

    // scatter_clump_2
    const scatter_clump_2 = this.add.image(810, 376, "drywash_atlas", "dw_clump_02");
    scatter_clump.add(scatter_clump_2);

    // scatter_clump_3
    const scatter_clump_3 = this.add.image(866, 426, "drywash_atlas", "dw_clump_03");
    scatter_clump.add(scatter_clump_3);

    // scatter_clump_4
    const scatter_clump_4 = this.add.image(55, 431, "drywash_atlas", "dw_clump_02");
    scatter_clump.add(scatter_clump_4);

    // plants_saguaro
    const plants_saguaro = this.add.layer();

    // plants_saguaro_1
    const plants_saguaro_1 = this.add.image(60, 322, "act1.plants.saguaro");
    plants_saguaro_1.setOrigin(0.5, 1);
    plants_saguaro.add(plants_saguaro_1);

    // plants_saguaro_2
    const plants_saguaro_2 = this.add.image(820, 338, "act1.plants.saguaro");
    plants_saguaro_2.scaleX = 0.75;
    plants_saguaro_2.scaleY = 0.75;
    plants_saguaro_2.setOrigin(0.5, 1);
    plants_saguaro.add(plants_saguaro_2);

    // plants_desert_shrub
    const plants_desert_shrub = this.add.layer();

    // plants_desert_shrub_1
    const plants_desert_shrub_1 = this.add.image(850, 212, "act1.plants.desert_shrub");
    plants_desert_shrub_1.scaleX = 0.75;
    plants_desert_shrub_1.scaleY = 0.75;
    plants_desert_shrub_1.setOrigin(0.5, 1);
    plants_desert_shrub.add(plants_desert_shrub_1);

    // plants_desert_shrub_2
    const plants_desert_shrub_2 = this.add.image(140, 230, "act1.plants.desert_shrub");
    plants_desert_shrub_2.scaleX = 0.5;
    plants_desert_shrub_2.scaleY = 0.5;
    plants_desert_shrub_2.setOrigin(0.5, 1);
    plants_desert_shrub.add(plants_desert_shrub_2);

    // signs
    const signs = this.add.layer();

    // signs_1
    const signs_1 = this.add.image(60, 260, "act1.props.monsoon_warning_sign");
    signs_1.scaleX = 2;
    signs_1.scaleY = 2;
    signs_1.setOrigin(0.5, 1);
    signs.add(signs_1);

    // trail_lock_marker
    const trail_lock_marker = this.add.layer();

    // trail_lock_marker_1
    const trail_lock_marker_1 = this.add.image(870, 472, "act1.props.trail_lock_marker");
    trail_lock_marker_1.scaleX = 0.75;
    trail_lock_marker_1.scaleY = 0.75;
    trail_lock_marker_1.setOrigin(0.5, 1);
    trail_lock_marker_1.alpha = 0.85;
    trail_lock_marker.add(trail_lock_marker_1);

    // living_basin
    const living_basin = this.add.layer();

    // living_basin_1
    const living_basin_1 = this.add.image(450, 400, "act1.props.living_basin");
    living_basin.add(living_basin_1);

    // plants_brittlebush
    const plants_brittlebush = this.add.layer();

    // plants_brittlebush_1
    const plants_brittlebush_1 = this.add.image(315, 296, "act1.plants.desert_shrub");
    plants_brittlebush_1.scaleX = 0.5;
    plants_brittlebush_1.scaleY = 0.5;
    plants_brittlebush_1.setOrigin(0.5, 1);
    plants_brittlebush.add(plants_brittlebush_1);

    // plants_prickly_pear
    const plants_prickly_pear = this.add.layer();

    // plants_prickly_pear_1
    const plants_prickly_pear_1 = this.add.image(871, 300, "ecology.plant.prickly_pear");
    plants_prickly_pear_1.scaleX = 0.25;
    plants_prickly_pear_1.scaleY = 0.25;
    plants_prickly_pear_1.setOrigin(0.5, 1);
    plants_prickly_pear.add(plants_prickly_pear_1);

    // plants_prickly_pear_2
    const plants_prickly_pear_2 = this.add.image(605, 314, "ecology.plant.prickly_pear");
    plants_prickly_pear_2.scaleX = 0.25;
    plants_prickly_pear_2.scaleY = 0.25;
    plants_prickly_pear_2.setOrigin(0.5, 1);
    plants_prickly_pear.add(plants_prickly_pear_2);

    // plants_creosote
    const plants_creosote = this.add.layer();

    // plants_creosote_1
    const plants_creosote_1 = this.add.image(751, 315, "ecology.plant.creosote");
    plants_creosote_1.scaleX = 0.25;
    plants_creosote_1.scaleY = 0.25;
    plants_creosote_1.setOrigin(0.5, 1);
    plants_creosote.add(plants_creosote_1);

    // mr_chen
    const mr_chen = this.add.layer();

    // mr_chen_1
    const mr_chen_1 = this.add.image(200, 322, "neighborhood_atlas", "npc_mr_chen_idle");
    mr_chen_1.scaleX = 1.1;
    mr_chen_1.scaleY = 1.1;
    mr_chen_1.setOrigin(0.5, 0.98);
    mr_chen.add(mr_chen_1);

    // zuzu
    const zuzu = this.add.layer();

    // zuzu_spawn
    const zuzu_spawn = this.add.image(100, 480, "zuzu_atlas", "zuzu_idle_down");
    zuzu_spawn.scaleX = 1.1;
    zuzu_spawn.scaleY = 1.1;
    zuzu_spawn.setOrigin(0.5, 1);
    zuzu.add(zuzu_spawn);

    // rocks
    const rocks = this.add.layer();

    // rocks_1
    const rocks_1 = this.add.image(878, 532, "drywash_atlas", "dw_stone_03");
    rocks_1.setOrigin(0.5, 1);
    rocks.add(rocks_1);

    // rocks_2
    const rocks_2 = this.add.image(620, 553, "drywash_atlas", "dw_stone_08");
    rocks_2.setOrigin(0.5, 1);
    rocks.add(rocks_2);

    // rocks_3
    const rocks_3 = this.add.image(811, 555, "drywash_atlas", "dw_stone_03");
    rocks_3.setOrigin(0.5, 1);
    rocks.add(rocks_3);

    // rocks_4
    const rocks_4 = this.add.image(753, 557, "drywash_atlas", "dw_stone_06");
    rocks_4.setOrigin(0.5, 1);
    rocks.add(rocks_4);

    // plants_barrel_cactus
    const plants_barrel_cactus = this.add.layer();

    // plants_barrel_cactus_1
    const plants_barrel_cactus_1 = this.add.image(156, 560, "ecology.plant.barrel_cactus");
    plants_barrel_cactus_1.scaleX = 0.25;
    plants_barrel_cactus_1.scaleY = 0.25;
    plants_barrel_cactus_1.setOrigin(0.5, 1);
    plants_barrel_cactus.add(plants_barrel_cactus_1);

    this.events.emit("scene-awake");
  }

  /* START-USER-CODE */

  // Hand-written (kept by the editor between these markers). Dev only.
  preload() {
    preloadTrainingLevel(this);
  }

  create() {
    this.editorCreate();
    frameTrainingLevel(this, 900, 600);
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
