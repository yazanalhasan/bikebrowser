/**
 * Bridge blueprints — data definitions for ConstructionSystem consumers.
 *
 * Each blueprint declares a set of placement slots (where parts go in
 * scene-space), a state key under which the placed-slot ids array is
 * persisted, and a completion contract (observation + dialog + quest tag).
 *
 * Three material variants share the exact same deck geometry
 * (BRIDGE_DECK_SPEC) so players can test Mesquite (holds), Steel (too heavy),
 * or Copper (too heavy) and see the real physics load-test outcome.
 */

/**
 * Shared deck geometry & anchor specification for DryWashScene and
 * BikeBrowser Art & 3D Studio (Card #55).
 *
 * All coordinates are in DryWashScene world space (900x600).
 * - Four planks span x = 155..675 (totalSpanWidth = 520) centered at y = 400.
 * - Each plank is 130x18 logically, rendered at 130x88 with origin (0.5, 0.5),
 *   so deckTopY = 356, deckBottomY = 444, and the wooden riding lane surface
 *   sits at rideSurfaceY = 394.
 * - zuzu_bike_idle (96x112, origin 0.5, 1) has its average tire contact line
 *   8px above the bottom of its sprite cell (front tire at row 107, rear tire
 *   at row 101).
 */
export const BRIDGE_DECK_SPEC = Object.freeze({
  spanX0: 155,
  spanX1: 675,
  totalSpanWidth: 520,
  slotCount: 4,
  slotWidth: 130,
  slotHeight: 18,
  plankDisplayHeight: 88,
  slotCenterY: 400,
  deckTopY: 356,
  deckBottomY: 444,
  rideSurfaceY: 394,
  bikeWheelContactFromBottom: 8,
  plankOrigin: Object.freeze({ x: 0.5, y: 0.5 }),
});

/** Canonical build banner & Mr. Chen tap instruction. */
export const BRIDGE_BUILD_PROMPT = 'Tap each outline to lay a plank';

const BRIDGE_SLOTS = Object.freeze([
  { id: 'beam_a', x: 220, y: BRIDGE_DECK_SPEC.slotCenterY, w: BRIDGE_DECK_SPEC.slotWidth, h: BRIDGE_DECK_SPEC.slotHeight, type: 'beam' },
  { id: 'beam_b', x: 350, y: BRIDGE_DECK_SPEC.slotCenterY, w: BRIDGE_DECK_SPEC.slotWidth, h: BRIDGE_DECK_SPEC.slotHeight, type: 'beam' },
  { id: 'beam_c', x: 480, y: BRIDGE_DECK_SPEC.slotCenterY, w: BRIDGE_DECK_SPEC.slotWidth, h: BRIDGE_DECK_SPEC.slotHeight, type: 'beam' },
  { id: 'beam_d', x: 610, y: BRIDGE_DECK_SPEC.slotCenterY, w: BRIDGE_DECK_SPEC.slotWidth, h: BRIDGE_DECK_SPEC.slotHeight, type: 'beam' },
]);

/**
 * Mesquite-beam bridge spanning the dry wash.
 *
 * @type {import('../../systems/construction/constructionSystem.js').ConstructionBlueprint}
 */
export const BRIDGE_MESQUITE_BLUEPRINT = {
  id: 'mesquite_bridge_v1',
  name: 'Mesquite Bridge',
  material: 'mesquite_wood',
  materialLabel: 'Mesquite',
  requiredItem: 'mesquite_wood_sample',
  tint: null,
  fallbackFill: 0x8b5a2b,
  fallbackStroke: 0x4a2e16,
  mode: 'drag',
  slots: BRIDGE_SLOTS.map((s) => ({ ...s })),
  stateKey: 'bridgeBuiltSlots',
  completion: {
    observation: 'bridge_built',
    stateFlag: 'bridgeBuilt',
    questId: 'bridge_collapse',
    dialogSpeaker: 'Mr. Chen',
    dialogPlacement: 'top',
    dialogText:
      'It holds! Watch — the bike rolled across without a creak. ' +
      "You picked the right material, and the bridge is your proof.\n\n" +
      "Mesquite is light, strong enough for the load, and dry-desert tough. " +
      "That's how engineers think.",
  },
};

/**
 * Steel-beam bridge variant — buildable so players can test it and watch
 * why 124 kg steel planks fail the load test, then retry with mesquite.
 */
export const BRIDGE_STEEL_BLUEPRINT = {
  id: 'steel_bridge_v1',
  name: 'Steel Bridge',
  material: 'structural_steel',
  materialLabel: 'Steel',
  requiredItem: 'steel_sample',
  tint: 0x94a3b8,
  fallbackFill: 0x64748b,
  fallbackStroke: 0x1e293b,
  mode: 'drag',
  slots: BRIDGE_SLOTS.map((s) => ({ ...s })),
  stateKey: 'bridgeBuiltSlots',
  completion: {
    observation: 'bridge_built',
    stateFlag: 'bridgeBuilt',
    questId: 'bridge_collapse',
    dialogSpeaker: 'Mr. Chen',
    dialogPlacement: 'top',
    dialogText: '',
  },
};

/**
 * Copper-beam bridge variant — buildable so players can test it and watch
 * why 142 kg copper planks fail the load test, then retry with mesquite.
 */
export const BRIDGE_COPPER_BLUEPRINT = {
  id: 'copper_bridge_v1',
  name: 'Copper Bridge',
  material: 'copper',
  materialLabel: 'Copper',
  requiredItem: 'copper_ore_sample',
  tint: 0xd97706,
  fallbackFill: 0xb45309,
  fallbackStroke: 0x451a03,
  mode: 'drag',
  slots: BRIDGE_SLOTS.map((s) => ({ ...s })),
  stateKey: 'bridgeBuiltSlots',
  completion: {
    observation: 'bridge_built',
    stateFlag: 'bridgeBuilt',
    questId: 'bridge_collapse',
    dialogSpeaker: 'Mr. Chen',
    dialogPlacement: 'top',
    dialogText: '',
  },
};

export const BRIDGE_BLUEPRINTS = Object.freeze({
  mesquite_wood: BRIDGE_MESQUITE_BLUEPRINT,
  structural_steel: BRIDGE_STEEL_BLUEPRINT,
  copper: BRIDGE_COPPER_BLUEPRINT,
});

/**
 * Resolve a bridge blueprint by materialId, defaulting to mesquite_wood.
 * @param {string} [materialId]
 */
export function getBridgeBlueprint(materialId) {
  return BRIDGE_BLUEPRINTS[materialId] || BRIDGE_MESQUITE_BLUEPRINT;
}

export default BRIDGE_MESQUITE_BLUEPRINT;
