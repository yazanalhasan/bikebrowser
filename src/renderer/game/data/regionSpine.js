/**
 * Region spine: the order of the six world regions, the ids other documents
 * use for them, and the per-region geography / language / vehicle data.
 *
 * The region rows themselves stay in data/regions.js (which re-exports these
 * helpers). The code's ids are canonical; the spec ids and the languages.js
 * ids are aliases (owner ruling, board #368 item 4).
 *
 * Phrases are ids of rows in data/languages.js, never copies of the text.
 * Source: WORLD-EXPANSION-SPEC-20261225 cards 1 to 7.
 *
 * Pure data, no Phaser, no imports.
 */

/** Spine order. Arizona (home) comes before it and is not part of it. */
export const REGION_ORDER = Object.freeze(['andes', 'turkish', 'persian', 'arabian', 'swahili', 'chinese']);

/** What follows the last region. The capstone leads to the space program (#283). */
export const CAPSTONE = 'capstone';
export const SPACE_PROGRAM = 'space_program';

export const REGION_ALIASES = Object.freeze({
  // spec ids
  mexico_andes: 'andes',
  anatolian_plateau: 'turkish',
  zagros_iranian: 'persian',
  east_africa_swahili: 'swahili',
  yunnan_xishuangbanna: 'chinese',
  // data/languages.js ids
  levant: 'arabian',
  anatolia: 'turkish',
  zagros: 'persian',
  swahili_coast: 'swahili',
  yunnan: 'chinese',
});

/** Canonical id for any known alias; other ids come back unchanged. */
export function resolveRegionId(id) {
  return Object.hasOwn(REGION_ALIASES, id) ? REGION_ALIASES[id] : id;
}

function deepFreeze(value) {
  if (value && typeof value === 'object') Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

export const REGION_SPINE = deepFreeze({
  andes: {
    template: true,
    geography: {
      biome: 'mountain',
      features: ['volcanoes', 'terraced_hills', 'colonial_towns', 'high_passes'],
      hazards: ['steep_climbs', 'altitude', 'loose_gravel'],
      materials: ['copper', 'silver', 'obsidian', 'wool', 'pottery_clay'],
      // Used in crafting only: they are not mine nodes in data/regions.js.
      craftOnly: ['wool', 'pottery_clay'],
    },
    languages: {
      primary: 'quechua',
      secondary: 'spanish',
      phrases: {
        greeting_quechua: 'qu_hello',
        thanks_quechua: 'qu_thanks',
        help_quechua: 'qu_help',
        bike_quechua: 'qu_bike',
        greeting_spanish: 'es_hello',
        thanks_spanish: 'es_thanks',
      },
    },
    vehicle: {
      type: 'ebike',
      base: 'mountain_ebike',
      upgrades: ['suspension', 'cargo_rack', 'altitude_battery', 'spoke_reinforcement'],
      unlocks: ['turkish'],
    },
    // Every fact below was read on the page in `source` (2026-12-25). Local
    // names come first or beside the common one (owner ruling #394).
    landmarks: [
      {
        id: 'machu_picchu', name: 'Machu Picchu', role: 'final_challenge', localName: 'Machu Pikchu',
        about: 'Its Quechua name is Machu Pikchu, often translated "old mountain" or "old peak". It is an Inca citadel built around 1450, on a mountain ridge 2,430 metres up.',
        source: 'https://en.wikipedia.org/wiki/Machu_Picchu',
      },
      {
        id: 'qhapaq_nan', name: 'Qhapaq Ñan', role: 'road_framework', localName: 'Qhapaq Ñan',
        about: 'Qhapaq Ñan means "royal road". The great Inca road runs through six countries: Colombia, Ecuador, Peru, Bolivia, Chile and Argentina. It has been a World Heritage Site since 2014.',
        source: 'https://en.wikipedia.org/wiki/Qhapaq_%C3%91an',
      },
      {
        id: 'lake_titicaca', name: 'Lake Titicaca', role: 'start_legend', localName: 'Titiqaqa',
        about: 'In Quechua and Aymara it is Titiqaqa. It is a large lake in the Andes on the border of Bolivia and Peru, 3,812 metres above the sea.',
        source: 'https://en.wikipedia.org/wiki/Lake_Titicaca',
      },
    ],
    // Roles only. Names wait on board #226; all three are fictional.
    guides: [
      { role: 'legend_guide', real: false },
      { role: 'altitude_guide', real: false },
      { role: 'counting_guide', real: false },
    ],
  },
  turkish: {
    template: false,
    geography: {
      biome: 'steppe',
      features: ['canyons', 'salt_flats', 'ancient_ruins', 'bridge_roads', 'fairy_chimneys'],
      hazards: ['headwind', 'long_distances', 'dust_storms'],
      materials: ['iron', 'limestone', 'tuff', 'carpet_fiber'],
      craftOnly: ['limestone', 'tuff', 'carpet_fiber'],
    },
    languages: {
      primary: 'turkish',
      phrases: {
        greeting_turkish: 'tr_hello',
        thanks_turkish: 'tr_thanks',
        help_turkish: 'tr_help',
        bike_turkish: 'tr_bike',
      },
    },
    vehicle: {
      type: 'motorcycle',
      base: 'trail_motorcycle',
      upgrades: ['fuel_tank', 'knobby_tires', 'windshield', 'tool_roll'],
      unlocks: ['persian'],
    },
    landmarks: [
      { id: 'cappadocia', name: 'Cappadocia', role: 'sky_backdrop' },
      { id: 'pamukkale', name: 'Pamukkale', role: 'rest_stop' },
      { id: 'gobekli_tepe', name: 'Göbekli Tepe', role: 'ruins_exploration' },
      { id: 'caravanserai_routes', name: 'Caravanserai Routes', role: 'resupply_and_repair' },
    ],
    // Role signs only, no names. A named figure needs a why-note and an opened source (#368 item 6).
    guides: [
      { role: 'story_mentor', primary: true, real: false },
      { role: 'fable_guide', real: false },
      { role: 'quiet_mentor', real: false },
    ],
  },
  persian: {
    template: false,
    geography: {
      biome: 'mountain_desert',
      features: ['salt_lakes', 'oasis_towns', 'stone_villages', 'mountain_passes', 'salt_domes'],
      hazards: ['extreme_heat', 'rough_terrain', 'water_scarcity'],
      materials: ['turquoise', 'copper', 'pistachio_wood', 'saffron', 'clay', 'salt'],
      // Used in crafting only: they are not mine nodes in data/regions.js.
      craftOnly: ['pistachio_wood', 'saffron', 'clay', 'salt'],
    },
    languages: {
      primary: 'kurdish',
      secondary: 'persian',
      phrases: {
        greeting_kurdish: 'ku_hello',
        thanks_kurdish: 'ku_thanks',
        greeting_persian: 'fa_hello',
        thanks_persian: 'fa_thanks',
        bike_kurdish: 'ku_bike',
      },
    },
    vehicle: {
      type: 'car',
      base: 'desert_car',
      upgrades: ['cooling_system', 'sand_tires', 'water_tank', 'roof_rack'],
      unlocks: ['arabian'],
    },
    landmarks: [
      { id: 'jashak_salt_dome', name: 'Jashak Salt Dome', role: 'salt_geology' },
      { id: 'bishapur', name: 'Bishapur Ancient City', role: 'cooling_repair' },
      { id: 'zagros_folds', name: 'Zagros Mountain Folds', role: 'geology_lookout' },
    ],
    // Roles only: card #248 asks for composite guides. Ruling #368 item 6 allows
    // the named real mentor in spec card 4 (it settled #237), but only with a
    // why-note and opened sources, which are not written yet.
    guides: [
      { role: 'dream_guide', real: false },
      { role: 'migration_guide', real: false },
    ],
  },
  arabian: {
    template: false,
    geography: {
      biome: 'desert_coast',
      features: ['dunes', 'pearl_coast', 'oasis', 'trading_ports', 'old_forts'],
      hazards: ['sandstorms', 'tides', 'heat', 'deep_water_channels'],
      materials: ['pearls', 'salt', 'frankincense', 'copper', 'dates'],
      craftOnly: ['pearls', 'dates'],
    },
    languages: {
      // data/languages.js teaches Modern Standard Arabic (owner, 2026-11-26).
      primary: 'arabic',
      phrases: {
        greeting_arabic: 'ar_hello',
        thanks_arabic: 'ar_thanks',
        help_arabic: 'ar_help',
        bike_arabic: 'ar_bike',
      },
    },
    vehicle: {
      type: 'boat',
      base: 'coastal_dhow',
      upgrades: ['sail_rigging', 'hull_reinforcement', 'navigation_light', 'cargo_hold'],
      unlocks: ['swahili'],
    },
    landmarks: [
      { id: 'hegra_alula', name: 'Hegra, AlUla', role: 'main_scene' },
      { id: 'elephant_rock', name: 'Elephant Rock (Jabal AlFil)', role: 'rock_landmark' },
      { id: 'jabal_ikmah', name: 'Jabal Ikmah', role: 'inscription_reading' },
      { id: 'hejaz_railway', name: 'Hejaz Railway', role: 'boat_to_land' },
    ],
    // Role signs for fictional composites, no names.
    guides: [
      { role: 'caravan_guide', real: false },
      { role: 'pearl_diving_guide', real: false },
    ],
  },
  swahili: {
    template: false,
    geography: {
      biome: 'savanna_coast',
      features: ['grasslands', 'acacia_trees', 'coral_reefs', 'dhow_ports', 'baobabs', 'mangroves'],
      hazards: ['wildlife', 'monsoon_winds', 'reefs', 'long_distances'],
      materials: ['coral', 'mangrove_wood', 'cotton', 'spices'],
      craftOnly: ['coral', 'mangrove_wood', 'cotton', 'spices'],
      // Coral is looked at, never harvested.
      observeOnly: ['coral'],
    },
    languages: {
      primary: 'swahili',
      phrases: {
        greeting_swahili: 'sw_hello',
        reply_swahili: 'sw_sijambo',
        thanks_swahili: 'sw_thanks',
        help_swahili: 'sw_help',
        bike_swahili: 'sw_bike',
        boat_swahili: 'sw_boat',
      },
    },
    vehicle: {
      type: 'boat',
      base: 'reef_boat',
      upgrades: ['lateen_sail', 'hull_caulking', 'reef_keel', 'spice_cargo'],
      unlocks: ['chinese'],
    },
    landmarks: [
      { id: 'saadani_national_park', name: 'Saadani National Park', role: 'core_scene' },
      { id: 'wami_river', name: 'Wami River', role: 'boat_navigation' },
      { id: 'zanzibar_ports', name: 'Zanzibar', role: 'trading_ports' },
    ],
    // Role signs only, no names. A named figure needs a why-note and an opened source (#368 item 6).
    guides: [
      { role: 'monsoon_guide', real: false },
      { role: 'story_guide', real: false },
      { role: 'port_guardian', real: false },
    ],
  },
  chinese: {
    template: false,
    geography: {
      biome: 'rainforest_highland',
      features: ['terraced_rice_fields', 'rainforest', 'tea_mountains', 'river_gorges', 'dai_villages'],
      hazards: ['monsoon_rain', 'mudslides', 'dense_jungle', 'high_humidity'],
      materials: ['puer_tea', 'bamboo', 'tin', 'rubber'],
      craftOnly: ['puer_tea', 'bamboo', 'tin', 'rubber'],
      // Jade is traded here, not mined (board #239).
      tradeOnly: ['jade'],
    },
    languages: {
      primary: 'mandarin',
      phrases: {
        greeting_mandarin: 'zh_hello',
        thanks_mandarin: 'zh_thanks',
        help_mandarin: 'zh_help',
        bike_mandarin: 'zh_bike',
        plane_mandarin: 'zh_plane',
      },
    },
    vehicle: {
      type: 'plane',
      base: 'highland_plane',
      upgrades: ['monsoon_radar', 'bamboo_frame_repair', 'cargo_bay', 'short_runway_gear'],
      unlocks: [SPACE_PROGRAM],
    },
    landmarks: [
      { id: 'manyuan_village', name: 'Manyuan Village', role: 'stilt_village_backdrop' },
      { id: 'terraced_rice_fields', name: 'Terraced Rice Fields', role: 'flight_backdrop' },
      { id: 'tea_mountains', name: 'Tea Mountains', role: 'material_collection' },
    ],
    // Role signs only, no names. A named figure needs a why-note and an opened source (#368 item 6).
    guides: [
      { role: 'weaving_and_pottery_guide', real: false },
      { role: 'tea_guide', real: false },
      { role: 'returning_farmer_guide', real: false },
    ],
  },
});

const isText = (v) => typeof v === 'string' && v.length > 0;
const isTextList = (v) => Array.isArray(v) && v.length > 0 && v.every(isText);

/** Field paths missing or malformed in a region's spine data; [] when complete. */
export function validateRegion(region) {
  const g = region?.geography;
  const l = region?.languages;
  const v = region?.vehicle;
  const checks = {
    'geography.biome': isText(g?.biome),
    'geography.features': isTextList(g?.features),
    'geography.hazards': isTextList(g?.hazards),
    'geography.materials': isTextList(g?.materials),
    'languages.primary': isText(l?.primary),
    'languages.phrases': isTextList(Object.values(l?.phrases || {})),
    'vehicle.type': isText(v?.type),
    'vehicle.base': isText(v?.base),
    'vehicle.upgrades': isTextList(v?.upgrades),
    'vehicle.unlocks': isTextList(v?.unlocks),
  };
  return Object.keys(checks).filter((path) => !checks[path]);
}

/** Lookups over the region rows of data/regions.js, by id or alias. */
export function createRegionLookup(regionMap) {
  /** The region row plus its spine data, or null for an unknown id. */
  function getRegion(id) {
    const key = resolveRegionId(id);
    if (!Object.hasOwn(regionMap, key)) return null;
    return { ...regionMap[key], ...REGION_SPINE[key] };
  }

  /** Id of the region after `id`, CAPSTONE after the last, null off the spine. */
  function getNextRegion(id) {
    const at = REGION_ORDER.indexOf(resolveRegionId(id));
    if (at < 0) return null;
    return REGION_ORDER[at + 1] ?? CAPSTONE;
  }

  return { getRegion, getNextRegion };
}
