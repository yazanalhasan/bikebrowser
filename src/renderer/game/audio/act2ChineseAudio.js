/**
 * Act 2 Yunnan region audio (card #502). Same entry shape as audioManifest.js, kept in its
 * own file. Not yet part of ALL_ASSETS: the region scenes add it when they play these sounds.
 *
 * Effects and the ride loop sit at -20 LUFS, the stinger and the ambience at -16 LUFS; `volume`
 * sets how loud each plays. No voice, no tune or instrument of any tradition. The ambience is a
 * different place from the husbandry loop (#352); play one or the other, not both.
 * Built by scripts/audio/build_act2_chinese_audio.py; origin of every file in
 * scripts/audio/act2_chinese_provenance.json.
 */
const sound = (name, volume, description, extra = {}) => ({
  key: `yunnan_${name}`,
  path: `/game/audio/act2-chinese/${name}`,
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

export const ACT2_CHINESE_SFX = [
  sound('plane_start', 0.45, 'The propeller turns slowly, catches and settles to a hum'),
  sound('plane_take_off', 0.45, 'Take-off trial: wheels rumble faster, then the rumble stops and the air opens up'),
  sound('fit_monsoon_radar', 0.45, 'Monsoon radar fitted: one soft ping with two fading echoes'),
  sound('fit_bamboo_frame_repair', 0.45, 'Bamboo frame repaired: two hollow taps and a wrap of cord'),
  sound('fit_cargo_bay', 0.45, 'Cargo bay fitted: a door closes and latches'),
  sound('fit_short_runway_gear', 0.45, 'Short-runway gear fitted: a soft springy bounce'),
  sound('guide_greet', 0.45, 'A guide panel opens: three soft notes, no voice'),
  sound('guide_hint', 0.4, 'A guide offers a hint: two soft notes'),
  sound('word_pick', 0.35, 'Language game: a word or number card is picked up'),
  sound('word_match', 0.45, 'Language game: the pair matches, two rising notes'),
  sound('word_try_again', 0.38, 'Language game: not yet, have another go. A gentle step down and back up, no buzzer'),
  sound('word_round_complete', 0.45, 'Language game: the round is finished, a short happy figure'),
];

export const ACT2_CHINESE_STINGERS = [
  sound('region_complete', 0.6, 'The Yunnan region is complete: a rising figure settling into a warm chord',
    { category: 'stinger', bus: 'music', mood: 'reward' }),
];

export const ACT2_CHINESE_RIDE = [
  sound('plane_flight', 0.3, 'Flying: a steady rounded propeller hum and smooth air', { loop: true, mood: 'ride' }),
];

export const ACT2_CHINESE_AMBIENCE = [
  sound('rainy_airfield_night', 0.22, 'Night at the airfield: soft rain on broad leaves, slow drips, a few insects',
    { category: 'ambient', loop: true, bus: 'ambient', mood: 'ambient' }),
];

export const ACT2_CHINESE_AUDIO = [
  ...ACT2_CHINESE_SFX, ...ACT2_CHINESE_STINGERS, ...ACT2_CHINESE_RIDE, ...ACT2_CHINESE_AMBIENCE,
];
