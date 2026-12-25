/**
 * Act 2 Arabia region audio (card #486). Same entry shape as audioManifest.js, kept in its
 * own file. Not yet part of ALL_ASSETS: the region scenes add it when they play these sounds.
 *
 * Effects and the ride loop sit at -20 LUFS, the stinger and the ambience at -16 LUFS; `volume`
 * sets how loud each plays. No voice, no tune or instrument of any tradition. The ambience is a
 * different place from the husbandry loop (#350); play one or the other, not both.
 * Built by scripts/audio/build_act2_arabian_audio.py; origin of every file in
 * scripts/audio/act2_arabian_provenance.json.
 */
const sound = (name, volume, description, extra = {}) => ({
  key: `arabia_${name}`,
  path: `/game/audio/act2-arabian/${name}`,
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

export const ACT2_ARABIAN_SFX = [
  sound('dhow_cast_off', 0.45, 'A rope slides free, the sail fills and water starts along the hull'),
  sound('dhow_float_level', 0.45, 'Float trial: the loaded hull rocks and settles level, two tones meet'),
  sound('fit_sail_rigging', 0.45, 'Sail rigging fitted: rope through a pulley'),
  sound('fit_hull_reinforcement', 0.45, 'Hull reinforcement fitted: three soft mallet knocks'),
  sound('fit_navigation_light', 0.45, 'Navigation light fitted: a switch and a soft glow of tone'),
  sound('fit_cargo_hold', 0.45, 'Cargo hold fitted: a hatch creaks and closes'),
  sound('guide_greet', 0.45, 'A guide panel opens: three soft notes, no voice'),
  sound('guide_hint', 0.4, 'A guide offers a hint: two soft notes'),
  sound('word_pick', 0.35, 'Language game: a word or number card is picked up'),
  sound('word_match', 0.45, 'Language game: the pair matches, two rising notes'),
  sound('word_try_again', 0.38, 'Language game: not yet, have another go. A gentle step down and back up, no buzzer'),
  sound('word_round_complete', 0.45, 'Language game: the round is finished, a short happy figure'),
];

export const ACT2_ARABIAN_STINGERS = [
  sound('region_complete', 0.6, 'The Arabia region is complete: a rising figure settling into a warm chord',
    { category: 'stinger', bus: 'music', mood: 'reward' }),
];

export const ACT2_ARABIAN_RIDE = [
  sound('dhow_sailing', 0.3, 'Sailing: water along the hull, steady breeze, an occasional soft creak', { loop: true, mood: 'ride' }),
];

export const ACT2_ARABIAN_AMBIENCE = [
  sound('quiet_harbour', 0.22, 'Small wavelets against wooden hulls, mooring ropes, soft gusts',
    { category: 'ambient', loop: true, bus: 'ambient', mood: 'ambient' }),
];

export const ACT2_ARABIAN_AUDIO = [
  ...ACT2_ARABIAN_SFX, ...ACT2_ARABIAN_STINGERS, ...ACT2_ARABIAN_RIDE, ...ACT2_ARABIAN_AMBIENCE,
];
