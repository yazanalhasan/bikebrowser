/**
 * Audio Manifest — defines every sound asset the game can use.
 *
 * Each entry specifies:
 *   key         – unique audio key
 *   path        – URL relative to the public/ folder (omit extension; loader tries .ogg then .mp3)
 *   formats     – only when the file does not ship in both formats: the
 *                 extensions that exist, so the loader asks for nothing
 *                 else (the eight music tracks are .mp3 only)
 *   procedural  – true for the few keys that have no file and are made
 *                 by the built-in synthesizer instead (no request is sent)
 *   category    – music | ambient | sfx_bike | sfx_ui | sfx_world | stinger
 *   loop        – whether the sound loops by default
 *   volume      – base volume (0-1) before bus scaling
 *   bus         – which volume bus controls it: music | sfx | ambient
 *   style       – soundtrack identity: 'modern' | 'arabic-inspired' | 'hybrid'
 *   mood        – contextual tag: 'garage' | 'ride' | 'discovery' | 'quest'
 *                 | 'reward' | 'ambient' | 'ui' | 'mechanic' | 'world'
 *   description – human-readable note for developers
 *
 * Style definitions:
 *   modern          — playful, driving, rhythmic; bike-riding momentum
 *   arabic-inspired — warm maqam-color melodies; oud, qanun, nay, strings;
 *                     emotional warmth, wonder, exploration, discovery
 *   hybrid          — modern rhythm fused with Arabic-inspired instrumentation
 *                     and melodic phrasing; the game's signature sound
 *
 * File format notes:
 *   • Ship every sound as .ogg (Vorbis) plus an .mp3 fallback
 *   • Place files under public/game/audio/<category>/
 *   • Every file must be listed in public/game/audio/AUDIO_CREDITS.md
 *     with its source and licence (tests/audio-files-present.test.mjs)
 *   • Loudness: effects -25.5 to -18 LUFS (level_sfx.py), ambient and stingers -16 LUFS, true
 *     peak no higher than -1 dBTP (scripts/audio/loudness_targets.json)
 *
 * To add a new sound:
 *   1. Drop the file into the correct public/game/audio/ subfolder
 *   2. Add an entry to the appropriate array below (include style + mood tags)
 *   3. The AudioManager picks it up automatically on next game load
 *   4. Use findByStyle() / findByMood() to query tracks dynamically
 */

// ---------------------------------------------------------------------------
// Music — looping background tracks
// ---------------------------------------------------------------------------
export const MUSIC = [
  // --- Modern tracks -------------------------------------------------------
  {
    key: 'garage_theme',
    path: '/game/audio/music/garage_theme',
    // No file, on purpose: this key is played by the built-in synthesizer
    // (audio/proceduralAudio.js). The loader does not go looking for a
    // file, so the browser makes no request that would 404. Adding real
    // music here is a music change and needs the owner's approval.
    procedural: true,
    category: 'music',
    loop: true,
    volume: 0.55,
    bus: 'music',
    style: 'modern',
    mood: 'garage',
    description: 'Playful, mid-tempo, bouncy groove — working in the garage',
  },
  {
    key: 'neighborhood_day',
    path: '/game/audio/music/neighborhood_day',
    // No file, on purpose: this key is played by the built-in synthesizer
    // (audio/proceduralAudio.js). The loader does not go looking for a
    // file, so the browser makes no request that would 404. Adding real
    // music here is a music change and needs the owner's approval.
    procedural: true,
    category: 'music',
    loop: true,
    volume: 0.55,
    bus: 'music',
    style: 'modern',
    mood: 'ride',
    description: 'Energetic, driving rhythm — riding around helping neighbors',
  },
  {
    key: 'quest_active',
    path: '/game/audio/music/quest_active',
    // No file, on purpose: this key is played by the built-in synthesizer
    // (audio/proceduralAudio.js). The loader does not go looking for a
    // file, so the browser makes no request that would 404. Adding real
    // music here is a music change and needs the owner's approval.
    procedural: true,
    category: 'music',
    loop: true,
    volume: 0.45,
    bus: 'music',
    style: 'modern',
    mood: 'quest',
    description: 'Lighter tension, focused problem-solving feel',
  },
  // --- Arabic-inspired tracks ----------------------------------------------
  {
    key: 'garage_warm_oud',
    path: '/game/audio/music/garage_warm_oud',
    formats: ['.ogg'],
    category: 'music',
    loop: true,
    volume: 0.5,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'garage',
    description: 'Warm workshop groove — oud, light percussion, soft strings; curious and welcoming',
  },
  {
    key: 'desert_discovery',
    path: '/game/audio/music/desert_discovery',
    // No file, on purpose: this key is played by the built-in synthesizer
    // (audio/proceduralAudio.js). The loader does not go looking for a
    // file, so the browser makes no request that would 404. Adding real
    // music here is a music change and needs the owner's approval.
    procedural: true,
    category: 'music',
    loop: true,
    volume: 0.45,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'discovery',
    description: 'Spacious, mysterious desert wonder — nay, light percussion, plucked strings, subtle drones',
  },
  {
    key: 'warm_hands_quiet_gears',
    path: '/game/audio/music/warm_hands_quiet_gears',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.5,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'garage',
    description: 'Warm Hands, Quiet Gears — gentle, soulful garage atmosphere; calm tinkering with oud-like warmth',
  },
  {
    key: 'qanun_jar_lid',
    path: '/game/audio/music/qanun_jar_lid',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.45,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'quest',
    description: 'Qanun Jar Lid — plucked qanun-inspired melody; curious, inventive mood for quest and discovery moments',
  },
  {
    key: 'workshop_tarab',
    path: '/game/audio/music/workshop_tarab',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.45,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'garage',
    description: 'Workshop Tarab — short tarab-infused garage groove; emotional warmth meets hands-on repair',
  },
  // --- Hybrid tracks -------------------------------------------------------
  {
    key: 'neighborhood_hybrid_ride',
    path: '/game/audio/music/neighborhood_hybrid_ride',
    formats: ['.ogg'],
    category: 'music',
    loop: true,
    volume: 0.55,
    bus: 'music',
    style: 'hybrid',
    mood: 'ride',
    description: 'Upbeat neighborhood riding theme — modern rhythm with Arabic-inspired melodic colors; catchy and adventurous',
  },
  {
    key: 'quest_focus_hybrid',
    path: '/game/audio/music/quest_focus_hybrid',
    formats: ['.ogg'],
    category: 'music',
    loop: true,
    volume: 0.4,
    bus: 'music',
    style: 'hybrid',
    mood: 'quest',
    description: 'Lower intensity focused repair/problem-solving — light pulse with melodic fragments',
  },
  // --- Act 2 region loops --------------------------------------------------
  {
    key: 'altiplano_loop',
    path: '/game/audio/music/altiplano_loop',
    category: 'music',
    loop: true,
    volume: 0.5,
    bus: 'music',
    style: 'modern',
    mood: 'discovery',
    description: 'Altiplano cooperative (Mexico & Andes): an original procedural loop, minor-pentatonic flute over a plucked strum and a soft drum. No voice. See scripts/audio/build_altiplano_loop.py',
  },
  // --- Pixel Pedal Parade — real recorded tracks ---------------------------
  {
    key: 'pixel_pedal_parade',
    path: '/game/audio/music/pixel_pedal_parade',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.55,
    bus: 'music',
    style: 'modern',
    mood: 'ride',
    description: 'Pixel Pedal Parade — signature upbeat chiptune bike anthem; main title / menu theme',
  },
  {
    key: 'pixel_pedal_parade_v2',
    path: '/game/audio/music/pixel_pedal_parade_v2',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.55,
    bus: 'music',
    style: 'modern',
    mood: 'ride',
    description: 'Pixel Pedal Parade v2 — extended version; neighborhood riding and exploration',
  },
  {
    key: 'pixel_pedal_parade_v3',
    path: '/game/audio/music/pixel_pedal_parade_v3',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.45,
    bus: 'music',
    style: 'modern',
    mood: 'quest',
    description: 'Pixel Pedal Parade v3 — lighter arrangement; quest focus and puzzle moments',
  },
  {
    key: 'pixel_pedal_parade_v4',
    path: '/game/audio/music/pixel_pedal_parade_v4',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.5,
    bus: 'music',
    mood: 'garage',
    style: 'modern',
    description: 'Pixel Pedal Parade v4 — workshop groove variant; garage tinkering vibes',
  },
  {
    key: 'pyramid_sandwalk',
    path: '/game/audio/music/pyramid_sandwalk',
    formats: ['.mp3'],
    category: 'music',
    loop: true,
    volume: 0.46,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'quest',
    description: 'Pyramid Sandwalk — desert bridge-building and careful construction focus',
  },
];

// ---------------------------------------------------------------------------
// Stingers — short one-shot music cues (non-looping)
// ---------------------------------------------------------------------------
export const STINGERS = [
  {
    key: 'reward_stinger',
    path: '/game/audio/stingers/reward_stinger',
    category: 'stinger',
    loop: false,
    volume: 0.7,
    bus: 'music',
    style: 'modern',
    mood: 'reward',
    description: 'Short celebratory cue when quest is completed',
  },
  {
    key: 'upgrade_unlock',
    path: '/game/audio/stingers/upgrade_unlock',
    category: 'stinger',
    loop: false,
    volume: 0.7,
    bus: 'music',
    style: 'modern',
    mood: 'reward',
    description: 'Short exciting upgrade unlock cue',
  },
  {
    key: 'reward_tarabi_stinger',
    path: '/game/audio/stingers/reward_tarabi_stinger',
    formats: ['.ogg'],
    category: 'stinger',
    loop: false,
    volume: 0.7,
    bus: 'music',
    style: 'arabic-inspired',
    mood: 'reward',
    description: 'Bright celebratory cue — qanun/oud/string sparkle; satisfying and memorable',
  },
  {
    key: 'upgrade_unlock_hybrid',
    path: '/game/audio/stingers/upgrade_unlock_hybrid',
    formats: ['.ogg'],
    category: 'stinger',
    loop: false,
    volume: 0.7,
    bus: 'music',
    style: 'hybrid',
    mood: 'reward',
    description: 'Exciting but elegant — mechanical + musical flourish; modern hit with Arabic-inspired ornament',
  },
];

// ---------------------------------------------------------------------------
// Ambient — looping environmental layers
// ---------------------------------------------------------------------------
export const AMBIENT = [
  {
    key: 'neighborhood_ambience',
    path: '/game/audio/ambient/neighborhood_ambience',
    category: 'ambient',
    loop: true,
    volume: 0.3,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Light neighborhood outdoor ambience — distant birds, soft wind',
  },
  {
    key: 'garage_ambience',
    path: '/game/audio/ambient/garage_ambience',
    category: 'ambient',
    loop: true,
    volume: 0.25,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Subtle workshop ambience — faint hum, gentle metallic tones',
  },
  {
    key: 'desert_wind',
    path: '/game/audio/ambient/desert_wind',
    category: 'ambient',
    loop: true,
    volume: 0.2,
    bus: 'ambient',
    style: 'modern',
    mood: 'ambient',
    description: 'Soft desert wind',
  },
];

// ---------------------------------------------------------------------------
// Bike / Mechanic SFX
// ---------------------------------------------------------------------------
export const SFX_BIKE = [
  { key: 'wheel_roll', path: '/game/audio/sfx/bike/wheel_roll', category: 'sfx_bike', loop: true, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'ride' },
  { key: 'gravel_roll', path: '/game/audio/sfx/bike/gravel_roll', category: 'sfx_bike', loop: true, volume: 0.43, bus: 'sfx', style: 'modern', mood: 'ride' },
  { key: 'bike_stop', path: '/game/audio/sfx/bike/bike_stop', category: 'sfx_bike', loop: false, volume: 0.55, bus: 'sfx', style: 'modern', mood: 'ride' },
  { key: 'brake_tap', path: '/game/audio/sfx/bike/brake_tap', category: 'sfx_bike', loop: false, volume: 0.35, bus: 'sfx', style: 'modern', mood: 'ride' },
  { key: 'chain_click', path: '/game/audio/sfx/bike/chain_click', category: 'sfx_bike', loop: false, volume: 0.35, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'freewheel_tick', path: '/game/audio/sfx/bike/freewheel_tick', category: 'sfx_bike', loop: false, volume: 0.31, bus: 'sfx', style: 'modern', mood: 'ride' },
  { key: 'tire_pump', path: '/game/audio/sfx/bike/tire_pump', category: 'sfx_bike', loop: false, volume: 0.77, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'patch_apply', path: '/game/audio/sfx/bike/patch_apply', category: 'sfx_bike', loop: false, volume: 0.45, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'wrench_turn', path: '/game/audio/sfx/bike/wrench_turn', category: 'sfx_bike', loop: false, volume: 0.52, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'ratchet_click', path: '/game/audio/sfx/bike/ratchet_click', category: 'sfx_bike', loop: false, volume: 0.35, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'toolbox_open', path: '/game/audio/sfx/bike/toolbox_open', category: 'sfx_bike', loop: false, volume: 0.4, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'toolbox_close', path: '/game/audio/sfx/bike/toolbox_close', category: 'sfx_bike', loop: false, volume: 0.4, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'item_pickup', path: '/game/audio/sfx/bike/item_pickup', category: 'sfx_bike', loop: false, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'reward' },
  { key: 'upgrade_install', path: '/game/audio/sfx/bike/upgrade_install', category: 'sfx_bike', loop: false, volume: 0.84, bus: 'sfx', style: 'modern', mood: 'reward' },
  // Bridge Quest (Card #56): the loaded bike crossing the test deck.
  { key: 'bridge_bike_roll', path: '/game/audio/sfx/bike/bridge_bike_roll', formats: ['.ogg', '.mp3'], category: 'sfx_bike', loop: false, volume: 0.44, bus: 'sfx', style: 'modern', mood: 'ride', description: 'Tyre roll and wooden plank clatter as the bike crosses the bridge deck' },
  // Act 2 workshop (card #45): scripts/audio/build_act2_sfx.py.
  { key: 'ebike_motor_whirr', path: '/game/audio/sfx/bike/ebike_motor_whirr', category: 'sfx_bike', loop: false, volume: 0.59, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  { key: 'bike_bell', path: '/game/audio/sfx/bike/bike_bell', category: 'sfx_bike', loop: false, volume: 0.68, bus: 'sfx', style: 'modern', mood: 'ride' },
];

// ---------------------------------------------------------------------------
// UI SFX
// ---------------------------------------------------------------------------
export const SFX_UI = [
  { key: 'ui_hover', path: '/game/audio/sfx/ui/hover', category: 'sfx_ui', loop: false, volume: 0.2, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_tap', path: '/game/audio/sfx/ui/tap', category: 'sfx_ui', loop: false, volume: 0.35, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_panel_open', path: '/game/audio/sfx/ui/panel_open', category: 'sfx_ui', loop: false, volume: 0.47, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_panel_close', path: '/game/audio/sfx/ui/panel_close', category: 'sfx_ui', loop: false, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_notebook_open', path: '/game/audio/sfx/ui/notebook_open', category: 'sfx_ui', loop: false, volume: 0.3, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_quest_accept', path: '/game/audio/sfx/ui/quest_accept', category: 'sfx_ui', loop: false, volume: 0.84, bus: 'sfx', style: 'modern', mood: 'quest' },
  { key: 'ui_quest_complete', path: '/game/audio/sfx/ui/quest_complete', category: 'sfx_ui', loop: false, volume: 0.93, bus: 'sfx', style: 'modern', mood: 'reward' },
  { key: 'ui_error', path: '/game/audio/sfx/ui/error', category: 'sfx_ui', loop: false, volume: 0.69, bus: 'sfx', style: 'modern', mood: 'ui' },
  { key: 'ui_success', path: '/game/audio/sfx/ui/success', category: 'sfx_ui', loop: false, volume: 0.66, bus: 'sfx', style: 'modern', mood: 'ui' },
  // Quiet on purpose: it marks a line appearing and must never cover the words.
  { key: 'dialog_blip', path: '/game/audio/sfx/ui/dialog_blip', category: 'sfx_ui', loop: false, volume: 0.2, bus: 'sfx', style: 'modern', mood: 'ui' },
];

// ---------------------------------------------------------------------------
// World / Character SFX
// ---------------------------------------------------------------------------
export const SFX_WORLD = [
  { key: 'footstep', path: '/game/audio/sfx/world/footstep', category: 'sfx_world', loop: false, volume: 0.25, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'interaction_ping', path: '/game/audio/sfx/world/interaction_ping', category: 'sfx_world', loop: false, volume: 0.4, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'object_inspect', path: '/game/audio/sfx/world/object_inspect', category: 'sfx_world', loop: false, volume: 0.42, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'door_interact', path: '/game/audio/sfx/world/door_interact', category: 'sfx_world', loop: false, volume: 0.4, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'collectible_pickup', path: '/game/audio/sfx/world/collectible_pickup', category: 'sfx_world', loop: false, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'reward' },
  { key: 'checkpoint_ping', path: '/game/audio/sfx/world/checkpoint_ping', category: 'sfx_world', loop: false, volume: 0.69, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'splash', path: '/game/audio/sfx/world/splash', category: 'sfx_world', loop: false, volume: 0.4, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'lab_bubbling', path: '/game/audio/sfx/world/lab_bubbling', category: 'sfx_world', loop: false, volume: 0.47, bus: 'sfx', style: 'modern', mood: 'world' },
  { key: 'battery_lead_clip', path: '/game/audio/sfx/world/battery_lead_clip', category: 'sfx_world', loop: false, volume: 0.55, bus: 'sfx', style: 'modern', mood: 'mechanic' },
  // Bridge Quest (Card #56): building and testing the dry-wash bridge.
  { key: 'bridge_plank_thud', path: '/game/audio/sfx/world/bridge_plank_thud', formats: ['.ogg', '.mp3'], category: 'sfx_world', loop: false, volume: 0.55, bus: 'sfx', style: 'modern', mood: 'world', description: 'A hollow mesquite plank laid across the bridge beams, with a gentle settle click' },
  { key: 'bridge_wood_creak', path: '/game/audio/sfx/world/bridge_wood_creak', formats: ['.ogg', '.mp3'], category: 'sfx_world', loop: false, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'quest', description: 'Warm timber flex and creak as the loaded bike rolls onto the deck' },
  { key: 'bridge_comic_collapse', path: '/game/audio/sfx/world/bridge_comic_collapse', formats: ['.ogg', '.mp3'], category: 'sfx_world', loop: false, volume: 0.5, bus: 'sfx', style: 'modern', mood: 'quest', description: 'Playful wood clatter, soft slide-whistle and a light splash when the bridge does not hold' },
  { key: 'bridge_hold_chime', path: '/game/audio/sfx/world/bridge_hold_chime', formats: ['.ogg', '.mp3'], category: 'sfx_world', loop: false, volume: 0.75, bus: 'sfx', style: 'modern', mood: 'reward', description: 'Warm marimba and harp C-major sparkle when the bridge holds' },
];

// ---------------------------------------------------------------------------
// Combined manifest (flat array for preloading)
// ---------------------------------------------------------------------------
export const ALL_ASSETS = [
  ...MUSIC,
  ...STINGERS,
  ...AMBIENT,
  ...SFX_BIKE,
  ...SFX_UI,
  ...SFX_WORLD,
];

/** Quick lookup by key */
export const ASSET_MAP = Object.fromEntries(ALL_ASSETS.map((a) => [a.key, a]));

// ---------------------------------------------------------------------------
// Scene → default track mappings
//
// Each scene has a primary and an optional alternate (Arabic-inspired or
// hybrid). The game can choose between them based on context or progression.
// ---------------------------------------------------------------------------
// NOTE: 'desert_discovery' has no real audio file on disk (only a 0-byte
// placeholder .ogg). Any scene that mapped to it used to go silent after the
// fade-out. Remapped those to tracks that actually exist, and added the
// sub-scenes (copper mine / desert foraging / salt river / world map) that
// were missing entirely — without an entry here, AudioManager.transitionToScene
// silently keeps the previous scene's music, which breaks when the previous
// scene was WorldMap.
export const SCENE_MUSIC = {
  ZuzuGarageScene: 'pixel_pedal_parade_v4',
  OverworldScene: 'pixel_pedal_parade_v2',
  StreetBlockScene: 'pixel_pedal_parade_v2',
  // NOT 'desert_discovery' — see the note above; that file is a 0-byte
  // placeholder and the scene would fade out and stay silent.
  DesertEdgeScene: 'qanun_jar_lid',
  DogParkScene: 'neighborhood_hybrid_ride',
  LakeEdgeScene: 'warm_hands_quiet_gears',
  SportsFieldsScene: 'neighborhood_hybrid_ride',
  CommunityPoolScene: 'neighborhood_hybrid_ride',
  DesertTrailScene: 'qanun_jar_lid',
  MountainScene: 'qanun_jar_lid',
  // Sub-scenes under BaseSubScene
  WorldMapScene: 'quest_focus_hybrid',
  CopperMineScene: 'qanun_jar_lid',
  DesertForagingScene: 'qanun_jar_lid',
  SaltRiverScene: 'warm_hands_quiet_gears',
  DryWashScene: 'pyramid_sandwalk',
  // Act 2 regions
  AltiplanoScene: 'altiplano_loop',
};

export const SCENE_MUSIC_ALT = {
  ZuzuGarageScene: 'warm_hands_quiet_gears',
  OverworldScene: 'neighborhood_hybrid_ride',
  StreetBlockScene: 'neighborhood_hybrid_ride',
  DesertEdgeScene: 'neighborhood_hybrid_ride',
};

export const SCENE_AMBIENT = {
  ZuzuGarageScene: 'garage_ambience',
  OverworldScene: 'neighborhood_ambience',
  StreetBlockScene: 'neighborhood_ambience',
  DesertEdgeScene: 'neighborhood_ambience',
  DogParkScene: 'neighborhood_ambience',
  // Without its own bed the garage or street ambience (birds) carried on up here.
  AltiplanoScene: 'desert_wind',
};

// ---------------------------------------------------------------------------
// Query helpers — find assets by style, mood, or both
// ---------------------------------------------------------------------------

/**
 * Return all assets matching a given style.
 * @param {'modern'|'arabic-inspired'|'hybrid'} style
 */
export function findByStyle(style) {
  return ALL_ASSETS.filter((a) => a.style === style);
}

/**
 * Return all assets matching a given mood.
 * @param {string} mood — e.g. 'garage', 'ride', 'discovery', 'quest', 'reward'
 */
export function findByMood(mood) {
  return ALL_ASSETS.filter((a) => a.mood === mood);
}

/**
 * Return all assets matching both style and mood.
 * @param {'modern'|'arabic-inspired'|'hybrid'} style
 * @param {string} mood
 */
export function findByStyleAndMood(style, mood) {
  return ALL_ASSETS.filter((a) => a.style === style && a.mood === mood);
}

/**
 * Return all music tracks (category === 'music') for a given style.
 * Useful for building playlists or scene-overrides by feel.
 * @param {'modern'|'arabic-inspired'|'hybrid'} style
 */
export function getMusicByStyle(style) {
  return MUSIC.filter((a) => a.style === style);
}

/**
 * Return all stingers for a given style.
 * @param {'modern'|'arabic-inspired'|'hybrid'} style
 */
export function getStingersByStyle(style) {
  return STINGERS.filter((a) => a.style === style);
}
