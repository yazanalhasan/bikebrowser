/**
 * Andean herd ambience layer (card #347): soft llama and alpaca humming, hooves on gravel and a
 * breath of wind. A layer to play ON TOP of the altiplano loop (`altiplano_ambience`, card #195),
 * never instead of it; that file is untouched. Same entry shape as audioManifest.js, kept in its
 * own file; not yet part of ALL_ASSETS or SCENE_AMBIENT: the Altiplano scene adds it.
 *
 * A 32 s seamless loop at about -16 LUFS. Its manifest volume is lower than the altiplano loop's
 * (0.22), so the layer sits underneath it. Built by scripts/audio/build_hus_ambience_andes.py.
 */
export const HUS_ANDES_AMBIENCE = [
  {
    key: 'hus_andes_herd_ambience',
    path: '/game/audio/husbandry-andes/herd_layer',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.14,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Layer for the altiplano loop: soft llama and alpaca humming, slow hooves on gravel, a little wind',
  },
];
