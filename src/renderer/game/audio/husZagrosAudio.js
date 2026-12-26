/**
 * Zagros camp ambience (card #349): mountain wind, water poured into a basin, a camel's soft
 * snort and low rumble, and goat bells. Extends the pack's goat-bell and water-drip cues
 * (docs/regions/persian.md, task Z9) with the camp around them. Same entry shape as
 * audioManifest.js, kept in its own file; not yet part of ALL_ASSETS or SCENE_AMBIENT: the
 * Zagros scenes add it. No voice, no recitation (sampled or imitated), no music.
 *
 * A 32 s seamless loop at about -16 LUFS. Built by scripts/audio/build_hus_ambience_zagros.py.
 */
export const HUS_ZAGROS_AMBIENCE = [
  {
    key: 'hus_zagros_camp_ambience',
    path: '/game/audio/husbandry-zagros/camp',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.22,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Mountain camp: wind over rock, water poured into a basin, a camel snort and rumble, goat bells',
  },
];
