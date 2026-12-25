/**
 * Breeding-bench cues (card #345). Same entry shape as audioManifest.js, kept in its own
 * file. Not yet part of ALL_ASSETS: the bench scene adds it when it plays these cues.
 *
 * Files sit at -14 LUFS (the effects level in audioManifest.js); `volume` sets how loud a
 * cue plays, in the lower half of the existing effects, never startling. Soft wooden-bar
 * and bell tones in the family of the lesson cues (#194, untouched). No voice, no tune.
 * Built by scripts/audio/build_hus_lab_cues.py.
 */
const cue = (name, volume, description) => ({
  key: `hus_lab_${name}`,
  path: `/game/audio/husbandry-lab/${name}`,
  formats: ['.ogg', '.mp3'],
  category: 'sfx_ui',
  loop: false,
  volume,
  bus: 'sfx',
  style: 'modern',
  mood: 'ui',
  description,
});

export const HUS_LAB_SFX = [
  cue('predict', 0.3, 'The child locks in a guess: a pen tick and a small rising pair of wooden notes'),
  cue('slide_tick', 0.25, 'A slider passes a notch: one dry little wooden tick'),
  cue('generation_advance', 0.3, 'The herd moves on one generation: a breath of air and three rising bar notes'),
  cue('concept_named', 0.3, 'A word for the idea is found: a warm settled chord with one soft bell'),
];
