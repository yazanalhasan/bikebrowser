/**
 * Swahili coast herd ambience (card #351): soft sea, a breeze in the palms, far-off cattle and
 * sheep, and a working dog's bark in the distance. Extends the Swahili pack's coast ambience
 * (docs/regions/swahili.md) without replacing it. Same entry shape as audioManifest.js, kept in
 * its own file; not yet part of ALL_ASSETS or SCENE_AMBIENT: the Swahili scenes add it.
 * No voice and no music.
 *
 * A 32 s seamless loop at about -16 LUFS. Built by scripts/audio/build_hus_ambience_swahili.py.
 */
export const HUS_SWAHILI_AMBIENCE = [
  {
    key: 'hus_swahili_herd_ambience',
    path: '/game/audio/husbandry-swahili/coast_herd',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.2,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Coast pasture: soft sea, breeze in palms, far cattle and sheep, a far working-dog bark',
  },
];
