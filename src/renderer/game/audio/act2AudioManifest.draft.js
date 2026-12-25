/**
 * Act 2 Audio Manifest — DRAFT (Work Board Card #69, AU1).
 *
 * Standalone draft for the Act 2 region-neutral transition and global map
 * audio. This file is NOT imported by audioManifest.js, AudioManager or any
 * scene, so Act 1 behaviour is unchanged. A later wiring card can merge or
 * import these entries once Act 2 scenes exist.
 *
 * Same entry shape as src/renderer/game/audio/audioManifest.js:
 *   key, path (no extension; loader tries .ogg then .mp3), formats,
 *   category, loop, volume, bus, style, mood, description
 * plus:
 *   act           – 2
 *   cultureNeutral – true (Wave 1 culture gate: no cultural music,
 *                    instruments tied to a culture, or spoken lines)
 *   status        – 'draft'
 *
 * Files live in a NEW folder, public/game/act2/audio/, outside
 * public/game/audio/. Provenance: public/game/act2/audio/ACT2_AU1_AUDIO_PROVENANCE.md
 * Generator: scripts/audio/build_act2_au1_map_audio.py
 */

export const ACT2_AUDIO_MANIFEST_DRAFT = {
  version: 1,
  act: 2,
  status: 'draft',
  card: 69,
  cultureNeutral: true,
  wired: false,
};

export const ACT2_STINGERS = [
  {
    key: 'act2_transition_stinger',
    path: '/game/act2/audio/stingers/act2_transition_stinger',
    formats: ['.ogg', '.mp3'],
    category: 'stinger',
    loop: false,
    volume: 0.6,
    bus: 'sfx',
    style: 'modern',
    mood: 'discovery',
    act: 2,
    cultureNeutral: true,
    description: 'Warm rising bell arpeggio over a soft airy swell, for the Act 1 to Act 2 transition',
  },
];

export const ACT2_AMBIENT = [
  {
    key: 'act2_global_map_ambience',
    path: '/game/act2/audio/ambient/act2_global_map_ambience',
    formats: ['.ogg', '.mp3'],
    category: 'ambient',
    loop: true,
    volume: 0.4,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    act: 2,
    cultureNeutral: true,
    description: 'Gentle airy bed, warm open pad and sparse soft shimmer for the global map (seamless 24 s loop)',
  },
];

export const ACT2_SFX_MAP = [
  {
    key: 'act2_map_open',
    path: '/game/act2/audio/sfx/act2_map_open',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.45,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Soft rising airy unfold with a light two-note chime when the global map opens',
  },
  {
    key: 'act2_map_close',
    path: '/game/act2/audio/sfx/act2_map_close',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.45,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Soft falling airy fold with a muted two-note chime when the global map closes',
  },
  {
    key: 'act2_map_pin_hover',
    path: '/game/act2/audio/sfx/act2_map_pin_hover',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.25,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Tiny soft tick when hovering a map pin',
  },
  {
    key: 'act2_map_pin_select',
    path: '/game/act2/audio/sfx/act2_map_pin_select',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.45,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Friendly two-note glass ding when a map pin is chosen',
  },
  {
    key: 'act2_map_zoom_in',
    path: '/game/act2/audio/sfx/act2_map_zoom_in',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.35,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Short soft rising airy sweep for zooming the map in',
  },
  {
    key: 'act2_map_zoom_out',
    path: '/game/act2/audio/sfx/act2_map_zoom_out',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.35,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Short soft falling airy sweep for zooming the map out',
  },
  {
    key: 'act2_region_travel',
    path: '/game/act2/audio/sfx/act2_region_travel',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_world',
    loop: false,
    volume: 0.45,
    bus: 'sfx',
    style: 'modern',
    mood: 'discovery',
    act: 2,
    cultureNeutral: true,
    description: 'Gentle whoosh and warm arrival chime for travelling between map nodes',
  },
  {
    key: 'act2_locked_soft',
    path: '/game/act2/audio/sfx/act2_locked_soft',
    formats: ['.ogg', '.mp3'],
    category: 'sfx_ui',
    loop: false,
    volume: 0.4,
    bus: 'sfx',
    style: 'modern',
    mood: 'ui',
    act: 2,
    cultureNeutral: true,
    description: 'Soft, kind "not yet" falling two-note cue for a locked node, never a buzzer',
  },
];

export const ACT2_ALL_ASSETS = [...ACT2_STINGERS, ...ACT2_AMBIENT, ...ACT2_SFX_MAP];

export const ACT2_ASSET_MAP = Object.fromEntries(ACT2_ALL_ASSETS.map((a) => [a.key, a]));
