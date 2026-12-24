/**
 * Act 2 world map data — region-neutral regions and pins beyond the
 * Wider Earth gate (Act 2 Wave 1, E1).
 *
 * Governance (arc.md sections 4 and 8):
 * - ZERO culture-specific content. Regions are named by the science or
 *   engineering they teach, never by a country, people, language, or
 *   cultural practice. No regional NPCs, language words, stories, or
 *   architecture.
 * - Every region and pin declares an educationalDomain (section 8.3).
 * - Data only: no scene or system imports. Nothing here is wired into
 *   WorldMapScene yet; later cards read it through the gate system.
 *
 * Kept separate from REGIONS / WORLD_LOCATIONS in worldMapData.js on
 * purpose: the Act 1 world map draws every entry of WORLD_LOCATIONS, so
 * adding Act 2 pins there would change Act 1 map behavior.
 *
 * Primitive declarations (section 8.1):
 * - Consults: nothing environmental directly; regions name a biome class
 *   only as a curriculum anchor.
 * - Updates: none (pure data).
 * - Scales Act 1 -> Act 3: same region/pin shape as worldMapData.js
 *   (id, name, description, mapPos, unlockReq, educationalDomain).
 */

function freezeDeep(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}

/** The Act 1 ending node this data hangs off. */
export const ACT2_ENTRY_GATE_ID = 'wider_earth_gate';

/** Act 2 regions. Neutral labels; each anchored to one curriculum domain. */
export const ACT2_REGIONS = freezeDeep({
  act2_materials_yard: {
    id: 'act2_materials_yard',
    name: 'Materials Yard',
    description: 'Test benches for strength, heat, and conductivity. Compare materials before you trust them.',
    act: 2,
    mapPos: { x: 0.25, y: 0.35 },
    unlockReq: { widerEarthGate: true },
    educationalDomain: 'materials science — strength, heat, and conductivity',
  },
  act2_survey_coast: {
    id: 'act2_survey_coast',
    name: 'Survey Coast',
    description: 'A shoreline survey site for measuring distance, tides, and moving water.',
    act: 2,
    mapPos: { x: 0.2, y: 0.75 },
    unlockReq: { widerEarthGate: true },
    educationalDomain: 'measurement and fluid motion',
  },
  act2_ridge_observatory: {
    id: 'act2_ridge_observatory',
    name: 'Ridge Observatory',
    description: 'A high ridge for navigation practice with the sky, a compass, and simple instruments.',
    act: 2,
    mapPos: { x: 0.72, y: 0.22 },
    unlockReq: { widerEarthGate: true },
    educationalDomain: 'navigation and observation',
  },
  act2_assembly_range: {
    id: 'act2_assembly_range',
    name: 'Assembly Range',
    description: 'A workshop range for planning spacecraft modules and checking that parts fit and hold.',
    act: 2,
    mapPos: { x: 0.7, y: 0.7 },
    unlockReq: { widerEarthGate: true },
    educationalDomain: 'systems engineering — spacecraft modules',
  },
});

/**
 * Act 2 pins (map nodes). entryScene stays null in Wave 1: no Act 2 scene
 * is registered yet, so nothing here can route a child into a dead end.
 *
 * unlockReq (all optional, evaluated by systems/act2WiderEarthGate.js):
 *   pinsVisitedAny — any one of these Act 2 pins visited
 *   pinsVisitedAll — every one of these Act 2 pins visited
 * The Wider Earth gate itself is always required first.
 */
export const ACT2_PINS = freezeDeep({
  act2_pin_strength_bench: {
    id: 'act2_pin_strength_bench',
    name: 'Strength Bench',
    description: 'Pull, bend, and press samples to see which ones hold a load.',
    region: 'act2_materials_yard',
    type: 'material',
    mapPos: { x: 0.2, y: 0.3 },
    entryScene: null,
    unlockReq: null,
    educationalDomain: 'forces and material strength',
  },
  act2_pin_heat_rack: {
    id: 'act2_pin_heat_rack',
    name: 'Heat Rack',
    description: 'Warm samples side by side and measure which ones pass heat fastest.',
    region: 'act2_materials_yard',
    type: 'material',
    mapPos: { x: 0.3, y: 0.4 },
    entryScene: null,
    unlockReq: null,
    educationalDomain: 'thermal conduction and insulation',
  },
  act2_pin_tide_gauge: {
    id: 'act2_pin_tide_gauge',
    name: 'Tide Gauge',
    description: 'Read the water level over time and chart how it rises and falls.',
    region: 'act2_survey_coast',
    type: 'exploration',
    mapPos: { x: 0.15, y: 0.72 },
    entryScene: null,
    unlockReq: null,
    educationalDomain: 'measurement over time',
  },
  act2_pin_current_channel: {
    id: 'act2_pin_current_channel',
    name: 'Current Channel',
    description: 'Float markers down a channel and time how fast the water carries them.',
    region: 'act2_survey_coast',
    type: 'exploration',
    mapPos: { x: 0.27, y: 0.8 },
    entryScene: null,
    unlockReq: { pinsVisitedAny: ['act2_pin_tide_gauge'] },
    educationalDomain: 'fluid motion and speed',
  },
  act2_pin_compass_course: {
    id: 'act2_pin_compass_course',
    name: 'Compass Course',
    description: 'Follow bearings between markers and check your route on a map.',
    region: 'act2_ridge_observatory',
    type: 'exploration',
    mapPos: { x: 0.66, y: 0.26 },
    entryScene: null,
    unlockReq: null,
    educationalDomain: 'navigation — bearings and maps',
  },
  act2_pin_star_marker: {
    id: 'act2_pin_star_marker',
    name: 'Star Marker',
    description: 'Use fixed stars to find direction when the compass is put away.',
    region: 'act2_ridge_observatory',
    type: 'exploration',
    mapPos: { x: 0.78, y: 0.18 },
    entryScene: null,
    unlockReq: { pinsVisitedAny: ['act2_pin_compass_course'] },
    educationalDomain: 'navigation — celestial reference points',
  },
  act2_pin_module_frame: {
    id: 'act2_pin_module_frame',
    name: 'Module Frame',
    description: 'Lay out a frame and check that each module bolts on and carries its share of the load.',
    region: 'act2_assembly_range',
    type: 'material',
    mapPos: { x: 0.64, y: 0.66 },
    entryScene: null,
    unlockReq: { pinsVisitedAll: ['act2_pin_strength_bench'] },
    educationalDomain: 'structures — load paths',
  },
  act2_pin_systems_board: {
    id: 'act2_pin_systems_board',
    name: 'Systems Board',
    description: 'Connect power, heat, and structure modules and see how one change affects the others.',
    region: 'act2_assembly_range',
    type: 'material',
    mapPos: { x: 0.76, y: 0.74 },
    entryScene: null,
    unlockReq: { pinsVisitedAll: ['act2_pin_module_frame', 'act2_pin_heat_rack'] },
    educationalDomain: 'systems thinking — interdependent subsystems',
  },
});

/** All pins that belong to one Act 2 region. */
export function getAct2PinsByRegion(regionId) {
  return Object.values(ACT2_PINS).filter((p) => p.region === regionId);
}
