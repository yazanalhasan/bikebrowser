/**
 * Soft animal cues for the husbandry culture cards (card #346): dog, cat, horse, cattle, fox.
 * Same entry shape as audioManifest.js, kept in its own file. Not yet part of ALL_ASSETS: the
 * culture-card scene adds it when it plays them.
 *
 * Original soft stand-ins (no real recording): a harmonic tone through moving formant resonances
 * and a little breath. Files sit at -14 LUFS; `volume` keeps them quiet in play. Each is under
 * 2 s, rounded at both ends, and friendly: nothing alarming, nothing that sounds like pain.
 * Built by scripts/audio/build_hus_culture_cues.py.
 */
const call = (animal, volume, description) => ({
  key: `hus_culture_${animal}`,
  path: `/game/audio/husbandry-culture/${animal}`,
  formats: ['.ogg', '.mp3'],
  category: 'sfx_world',
  loop: false,
  volume,
  bus: 'sfx',
  style: 'modern',
  mood: 'world',
  description,
});

export const HUS_CULTURE_SFX = [
  call('dog', 0.25, 'Two soft, friendly woofs'),
  call('cat', 0.25, 'A small, friendly meow'),
  call('horse', 0.25, 'A warm, low nicker'),
  call('cattle', 0.25, 'A calm, low moo'),
  call('fox', 0.22, 'Three small, bright, playful chirps'),
];
