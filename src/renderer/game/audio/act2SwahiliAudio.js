/**
 * Act 2 Swahili coast region audio (card #494). Same entry shape as audioManifest.js, kept in its
 * own file. Not yet part of ALL_ASSETS: the region scenes add it when they play these sounds.
 *
 * Effects and the ride loop sit at -20 LUFS, the stinger and the ambience at -16 LUFS; `volume`
 * sets how loud each plays. No voice, no tune or instrument of any tradition. The ambience is a
 * different place from the husbandry loop (#351); play one or the other, not both.
 * Built by scripts/audio/build_act2_swahili_audio.py; origin of every file in
 * scripts/audio/act2_swahili_provenance.json.
 */
const sound = (name, volume, description, extra = {}) => ({
  key: `swahili_${name}`,
  path: `/game/audio/act2-swahili/${name}`,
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

export const ACT2_SWAHILI_SFX = [
  sound('reef_boat_launch', 0.45, 'The keel slides over sand and the boat is afloat'),
  sound('reef_boat_wind_shift', 0.45, 'Wind trial: the wind drops, comes round and fills the sail'),
  sound('fit_lateen_sail', 0.45, 'Lateen sail fitted: cloth unfurls and fills'),
  sound('fit_hull_caulking', 0.45, 'Hull caulking fitted: four light mallet taps'),
  sound('fit_reef_keel', 0.45, 'Reef keel fitted: wood slides home with a soft thunk'),
  sound('fit_spice_cargo', 0.45, 'Spice cargo loaded: dry seeds pour and a lid closes'),
  sound('guide_greet', 0.45, 'A guide panel opens: three soft notes, no voice'),
  sound('guide_hint', 0.4, 'A guide offers a hint: two soft notes'),
  sound('word_pick', 0.35, 'Language game: a word or number card is picked up'),
  sound('word_match', 0.45, 'Language game: the pair matches, two rising notes'),
  sound('word_try_again', 0.38, 'Language game: not yet, have another go. A gentle step down and back up, no buzzer'),
  sound('word_round_complete', 0.45, 'Language game: the round is finished, a short happy figure'),
];

export const ACT2_SWAHILI_STINGERS = [
  sound('region_complete', 0.6, 'The Swahili coast region is complete: a rising figure settling into a warm chord',
    { category: 'stinger', bus: 'music', mood: 'reward' }),
];

export const ACT2_SWAHILI_RIDE = [
  sound('reef_boat_sailing', 0.3, 'Sailing: quick small ripples in shallow water, a warm steady wind', { loop: true, mood: 'ride' }),
];

export const ACT2_SWAHILI_AMBIENCE = [
  sound('mangrove_creek', 0.22, 'A tidal creek among roots: slow water, tiny mud pops, leaves, a few insects and birds',
    { category: 'ambient', loop: true, bus: 'ambient', mood: 'ambient' }),
];

export const ACT2_SWAHILI_AUDIO = [
  ...ACT2_SWAHILI_SFX, ...ACT2_SWAHILI_STINGERS, ...ACT2_SWAHILI_RIDE, ...ACT2_SWAHILI_AMBIENCE,
];
