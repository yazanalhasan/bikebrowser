/**
 * Anatolian pasture ambience (card #348): soft sheep and goat bells, far bleats, wind in grass,
 * a few insects and small birds. Same entry shape as audioManifest.js, kept in its own file; not
 * yet part of ALL_ASSETS or SCENE_AMBIENT: the Anatolia scenes add it. No tune of any tradition:
 * the bells ring irregularly, as animals walk.
 *
 * A 32 s seamless loop at about -16 LUFS. Built by scripts/audio/build_hus_ambience_anatolia.py.
 * The Anatolia pack's audio list (docs/regions/turkish.md, task T-J) asks for no voice and no
 * cultural music; this has neither.
 */
export const HUS_ANATOLIA_AMBIENCE = [
  {
    key: 'hus_anatolia_pasture_ambience',
    path: '/game/audio/husbandry-anatolia/pasture',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.22,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Open pasture: wind in grass, soft animal bells, far bleats, a few insects and small birds',
  },
];
