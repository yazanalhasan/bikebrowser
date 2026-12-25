/**
 * Act 2 Anatolia region audio (card #470). Same entry shape as audioManifest.js, kept in its
 * own file. Not yet part of ALL_ASSETS: the region scenes add it when they play these sounds.
 *
 * Effects and the ride loop sit at -20 LUFS, the stinger and the ambience at -16 LUFS; `volume`
 * sets how loud each plays. No voice, no tune or instrument of any tradition. The ambience is a
 * different place from the husbandry loop (#348, hus_anatolia_pasture_ambience); play one or the other, not both.
 * Built by scripts/audio/build_act2_turkish_audio.py; origin of every file in
 * scripts/audio/act2_turkish_provenance.json.
 */
const sound = (name, volume, description, extra = {}) => ({
  key: `anatolia_${name}`,
  path: `/game/audio/act2-turkish/${name}`,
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

export const ACT2_TURKISH_SFX = [
  sound('motorcycle_start', 0.45, 'Two soft kicks and the motorcycle engine catches, then settles'),
  sound('motorcycle_climb', 0.45, 'Mountain trial: the engine labours up the hill, then runs free over the crest'),
  sound('fit_fuel_tank', 0.45, 'Fuel tank fitted: a small slosh and a cap'),
  sound('fit_knobby_tires', 0.45, 'Knobby tires fitted: a rubber thump and tread bumps'),
  sound('fit_windshield', 0.45, 'Windshield fitted: a slide and two light clicks'),
  sound('fit_tool_roll', 0.45, 'Tool roll fitted: canvas unrolls, three small tool tinks'),
  sound('guide_greet', 0.45, 'A guide panel opens: three soft notes, no voice'),
  sound('guide_hint', 0.4, 'A guide offers a hint: two soft notes'),
  sound('word_pick', 0.35, 'Language game: a word or number card is picked up'),
  sound('word_match', 0.45, 'Language game: the pair matches, two rising notes'),
  sound('word_try_again', 0.38, 'Language game: not yet, have another go. A gentle step down and back up, no buzzer'),
  sound('word_round_complete', 0.45, 'Language game: the round is finished, a short happy figure'),
];

export const ACT2_TURKISH_STINGERS = [
  sound('region_complete', 0.6, 'The Anatolia region is complete: a rising figure settling into a warm chord',
    { category: 'stinger', bus: 'music', mood: 'reward' }),
];

export const ACT2_TURKISH_RIDE = [
  sound('motorcycle_ride', 0.3, 'Riding: an easy, quiet single engine with a little road noise', { loop: true, mood: 'ride' }),
];

export const ACT2_TURKISH_AMBIENCE = [
  sound('mountain_road', 0.22, 'High road: open wind, a small stream, far soft workshop taps, a few birds',
    { category: 'ambient', loop: true, bus: 'ambient', mood: 'ambient' }),
];

export const ACT2_TURKISH_AUDIO = [
  ...ACT2_TURKISH_SFX, ...ACT2_TURKISH_STINGERS, ...ACT2_TURKISH_RIDE, ...ACT2_TURKISH_AMBIENCE,
];
