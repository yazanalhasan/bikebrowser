/**
 * Yunnan forest ambience (card #352): damp forest air, a small stream, insects and small birds,
 * a water buffalo lowing, and a distant, calm elephant rumble. Extends the pack's "distant
 * elephant rumble" cue (docs/regions/chinese.md). The rumble stays far away and slow, never a
 * trumpet and never close. Same entry shape as audioManifest.js, kept in its own file; not yet
 * part of ALL_ASSETS or SCENE_AMBIENT: the Yunnan scenes add it. No voice and no music.
 *
 * A 32 s seamless loop at about -16 LUFS. Built by scripts/audio/build_hus_ambience_yunnan.py.
 */
export const HUS_YUNNAN_AMBIENCE = [
  {
    key: 'hus_yunnan_forest_ambience',
    path: '/game/audio/husbandry-yunnan/forest',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.22,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Damp forest: a small stream, insects and small birds, a buffalo low, a far and calm elephant rumble',
  },
];
