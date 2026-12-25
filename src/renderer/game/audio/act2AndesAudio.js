/**
 * Act 2 Andes region cues (card #272). Same entry shape as audioManifest.js, kept in
 * its own file. Not yet part of ALL_ASSETS: the Altiplano scenes add it when they play
 * these cues (see the wiring note on the board).
 *
 * Install click and number match are effects at -20 LUFS; region complete is a stinger
 * at -16 LUFS like the other stingers. `volume` sets how loud each plays. None of them
 * has a voice or a tune from any tradition. Built by scripts/audio/build_act2_andes_cues.py.
 */
const cue = (name, volume, description) => ({
  key: `andes_${name}`,
  path: `/game/audio/act2-andes/${name}`,
  formats: ['.ogg', '.mp3'],
  category: 'sfx_world',
  loop: false,
  volume,
  bus: 'sfx',
  style: 'modern',
  mood: 'world',
  description,
});

export const ACT2_ANDES_SFX = [
  cue('install_click', 0.5, 'An upgrade part seats on the bench: two soft clicks, a small wooden thock, a rising pair'),
  cue('number_match', 0.5, 'Two counted numbers agree: two soft bell chimes, a third apart'),
];

export const ACT2_ANDES_STINGERS = [
  {
    key: 'andes_region_complete',
    path: '/game/audio/act2-andes/region_complete',
    formats: ['.ogg', '.mp3'],
    category: 'stinger',
    loop: false,
    volume: 0.6,
    bus: 'music',
    style: 'modern',
    mood: 'reward',
    description: 'The Andes region is complete: a short rising figure settling into a warm chord',
  },
];

export const ACT2_ANDES_AUDIO = [...ACT2_ANDES_SFX, ...ACT2_ANDES_STINGERS];
