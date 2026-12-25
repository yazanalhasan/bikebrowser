/**
 * Act 2 Zagros region audio (card #478). Same entry shape as audioManifest.js, kept in its
 * own file. Not yet part of ALL_ASSETS: the region scenes add it when they play these sounds.
 *
 * Effects and the ride loop sit at -20 LUFS, the stinger and the ambience at -16 LUFS; `volume`
 * sets how loud each plays. No voice, no tune or instrument of any tradition. The ambience is a
 * different place from the husbandry loop (#349); play one or the other, not both.
 * Built by scripts/audio/build_act2_persian_audio.py; origin of every file in
 * scripts/audio/act2_persian_provenance.json.
 */
const sound = (name, volume, description, extra = {}) => ({
  key: `zagros_${name}`,
  path: `/game/audio/act2-persian/${name}`,
  formats: ['.ogg', '.mp3'],
  category: 'sfx_world',
  loop: false,
  volume,
  bus: 'sfx',
  style: 'modern',
  mood: 'world',
  description,
  ...extra,
});

export const ACT2_PERSIAN_SFX = [
  sound('car_start', 0.45, 'A soft starter turn and the car engine settles'),
  sound('car_cooling', 0.45, 'Cooling trial: a soft hiss settles, the fan slows, warm metal ticks, two calm notes'),
  sound('fit_cooling_system', 0.45, 'Cooling system fitted: coolant bubbles and a clamp'),
  sound('fit_sand_tires', 0.45, 'Sand tires fitted: a low soft thump in loose sand'),
  sound('fit_water_tank', 0.45, 'Water tank fitted: rising glugs as it fills'),
  sound('fit_roof_rack', 0.45, 'Roof rack fitted: two light metal rails and a latch'),
  sound('guide_greet', 0.45, 'A guide panel opens: three soft notes, no voice'),
  sound('guide_hint', 0.4, 'A guide offers a hint: two soft notes'),
  sound('word_pick', 0.35, 'Language game: a word or number card is picked up'),
  sound('word_match', 0.45, 'Language game: the pair matches, two rising notes'),
  sound('word_try_again', 0.38, 'Language game: not yet, have another go. A gentle step down and back up, no buzzer'),
  sound('word_round_complete', 0.45, 'Language game: the round is finished, a short happy figure'),
];

export const ACT2_PERSIAN_STINGERS = [
  sound('region_complete', 0.6, 'The Zagros region is complete: a rising figure settling into a warm chord',
    { category: 'stinger', bus: 'music', mood: 'reward' }),
];

export const ACT2_PERSIAN_RIDE = [
  sound('car_ride', 0.3, 'Driving: a smooth small car on a dusty road', { loop: true, mood: 'ride' }),
];

export const ACT2_PERSIAN_AMBIENCE = [
  sound('workshop_channel', 0.22, 'Water in a stone channel past a workshop, slow drips, far soft wood taps',
    { category: 'ambient', loop: true, bus: 'ambient', mood: 'ambient' }),
];

export const ACT2_PERSIAN_AUDIO = [
  ...ACT2_PERSIAN_SFX, ...ACT2_PERSIAN_STINGERS, ...ACT2_PERSIAN_RIDE, ...ACT2_PERSIAN_AMBIENCE,
];
