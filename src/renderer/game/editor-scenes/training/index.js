/**
 * The editor-built training levels, one per scene archetype.
 *
 * Dev only: reached through `attachTrainingLevels` (../../config.js),
 * which is behind `import.meta.env.DEV`. Open one with
 * `/play?training=TrainingGarage` on the dev server.
 *
 * Each is a Phaser Editor v5 scene (`.scene`) with one layer per object
 * type and descriptive labels, built from existing production art only.
 * They are layout references for the editor's AI tools; no gameplay.
 */
export const TRAINING_LEVELS = Object.freeze({
  TrainingGarage: {
    archetype: 'Interior room: Zuzu\'s garage (workbench, repair stand slot, lamps)',
    load: () => import('./TrainingGarage.js'),
  },
  TrainingDryWash: {
    archetype: 'Outdoor desert walking area: Dry Wash (ground, scatter, plants, rocks, parallax backdrop)',
    load: () => import('./TrainingDryWash.js'),
  },
  TrainingStreet: {
    archetype: 'Neighbourhood street: houses, sidewalks, parked bikes',
    load: () => import('./TrainingStreet.js'),
  },
  TrainingLabBench: {
    archetype: 'Interactive station: a LabRigBase-style bench (UI slots, tap targets of 44 px or more)',
    load: () => import('./TrainingLabBench.js'),
  },
  TrainingRideTrack: {
    archetype: 'Riding track: a small editable tilemap, with ramp and berm slots (layout only)',
    load: () => import('./TrainingRideTrack.js'),
  },
  TrainingMine: {
    archetype: 'Cave or mine interior: lanterns and light slots for the lighting work',
    load: () => import('./TrainingMine.js'),
  },
});

export const TRAINING_LEVEL_KEYS = Object.freeze(Object.keys(TRAINING_LEVELS));
