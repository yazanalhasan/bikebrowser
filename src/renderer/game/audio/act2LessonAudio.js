/**
 * Act 2 lesson instrument cues (card #194). Same entry shape as
 * audioManifest.js, kept in its own file. Not yet part of ALL_ASSETS:
 * the lesson scenes add it when they call these cues.
 *
 * The files sit at about -20 LUFS. `volume` sets how loud a cue plays: these
 * are gentle, in the lower half of the existing effects. None of them loops
 * or is timed, so a lesson can replay one as often as the child likes.
 * Built by scripts/audio/build_act2_lesson_sfx.py.
 */
const cue = (name, volume, description) => ({
  key: `lesson_${name}`,
  path: `/game/audio/act2-lessons/${name}`,
  formats: ['.ogg', '.mp3'],
  category: 'sfx_world',
  loop: false,
  volume,
  bus: 'sfx',
  style: 'modern',
  mood: 'world',
  description,
});

export const ACT2_LESSON_SFX = [
  cue('connect', 0.45, 'A lead clips into the model cell: soft contact click and a small rising pair'),
  cue('meter_rise', 0.45, 'The meter needle climbs: a smooth rising tone with light ticks'),
  cue('heat_strain', 0.4, 'A joint is warming: a low, slow wobble. A clue, not an alarm'),
  cue('assay_develop', 0.45, 'The assay sample develops: three soft drops'),
  cue('balance_level', 0.5, 'The balance settles level: two tones meet and ring softly'),
  cue('retry', 0.4, 'Try again: a soft step down and back up. No buzzer'),
];
