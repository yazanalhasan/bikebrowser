/**
 * Act 2 ecology ambience (card #195): wind, water, insects and birds only.
 * Same entry shape as audioManifest.js, kept in its own file. Not yet part of
 * ALL_ASSETS or SCENE_AMBIENT: the region scenes add it when they use it.
 *
 * 32 s seamless loops at about -16 LUFS, like the existing ambient files.
 * The loader asks for .ogg first, which loops without a gap; .mp3 is the
 * fallback. Built by scripts/audio/build_act2_eco_ambience.py.
 *
 * The two-patches loop has no water on purpose: the child is working out why
 * the two patches differ, and the sound must not give an answer.
 */
const loop = (key, name, volume, description) => ({
  key,
  path: `/game/audio/act2-ecology/${name}`,
  formats: ['.ogg', '.mp3'],
  category: 'ambient',
  loop: true,
  volume,
  bus: 'ambient',
  style: 'modern',
  mood: 'ambient',
  description,
});

export const ACT2_ECO_AMBIENCE = [
  loop('altiplano_ambience', 'altiplano', 0.22, 'High open wind, a small water channel, a few far birds and insects'),
  loop('two_patches_ambience', 'two_patches', 0.22, 'Light breeze, soft insects and small birds by the two patches'),
];
