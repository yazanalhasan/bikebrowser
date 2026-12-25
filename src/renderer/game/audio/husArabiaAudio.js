/**
 * Arabian coast ambience (card #350): gentle surf, a sea breeze, palm leaves, a camel's low
 * rumble and a horse's nicker in the distance. Original loop only: no music of any kind, no
 * stereotyped cue, no voice and no call or recitation (docs/regions/arabian.md, task A9).
 * Same entry shape as audioManifest.js, kept in its own file; not yet part of ALL_ASSETS or
 * SCENE_AMBIENT: the Arabia scenes add it.
 *
 * A 32 s seamless loop at about -16 LUFS. Built by scripts/audio/build_hus_ambience_arabia.py.
 */
export const HUS_ARABIA_AMBIENCE = [
  {
    key: 'hus_arabia_coast_ambience',
    path: '/game/audio/husbandry-arabia/coast',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.22,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Warm coast: soft surf, sea breeze, palm leaves, a far camel rumble and a far horse nicker',
  },
];
