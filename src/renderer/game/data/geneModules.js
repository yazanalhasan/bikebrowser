/**
 * Gene modules for the space capstone (CAP-D2, board card #371).
 *
 * PURE data, from docs/SPACE_CAPSTONE.md s5 and s9.2. This is THE gene-module
 * vocabulary: husbandry designLife knobs (#297) and biology progress (#281)
 * reference these ids and do not define a second set. Modules are invented
 * packages of a real idea; gains and upkeep are GAME units.
 * `existingGeneId` links to GENES in data/biology.js by id.
 */

const deepFreeze = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(deepFreeze);
  return Object.freeze(o);
};

export const GENE_MODULES = deepFreeze([
  {
    id: 'slow_burner',
    name: 'Slow Burner',
    invented: true,
    regionId: 'andes',
    lesson: 'energy under extreme conditions',
    existingGeneId: null,
    gains: { cold: 35, thin_air: 10 },
    upkeep: 8,
    conflicts: [],
    unlockedBy: { regionId: 'andes', lesson: 'energy_under_extreme_conditions' },
    realIdea: "keep the cell's energy engine running in cold, thin air",
    selectionKnob: null,
    kidText: 'Imagine a microbe whose engine keeps humming when it is cold and the air is thin.',
  },
  {
    id: 'repair_crew',
    name: 'Repair Crew',
    invented: true,
    regionId: 'andes',
    lesson: 'UV and damage repair',
    existingGeneId: null,
    gains: { radiation: 30 },
    upkeep: 6,
    conflicts: [],
    unlockedBy: { regionId: 'andes', lesson: 'uv_damage_repair' },
    realIdea: 'repair broken DNA quickly',
    selectionKnob: null,
    kidText: 'Imagine a tiny crew inside the cell that patches broken DNA.',
  },
  {
    id: 'fold_keeper',
    name: 'Fold Keeper',
    invented: true,
    regionId: 'turkish',
    lesson: 'protecting proteins from heat',
    existingGeneId: 'stress_tolerance',
    gains: { heat: 35 },
    upkeep: 7,
    conflicts: [],
    unlockedBy: { regionId: 'turkish', lesson: 'protein_protection' },
    realIdea: 'helper molecules that keep proteins from unfolding in heat',
    selectionKnob: null,
    kidText: "Imagine helpers that hold the cell's tools in shape when it gets hot.",
  },
  {
    id: 'salt_shield',
    name: 'Salt Shield',
    invented: true,
    regionId: 'persian',
    lesson: 'water and salt balance',
    existingGeneId: 'water_retention',
    gains: { salt: 35, dryness: 15 },
    upkeep: 7,
    conflicts: [],
    unlockedBy: { regionId: 'persian', lesson: 'osmotic_balance' },
    realIdea: 'protective solutes help a cell keep its water in salty places',
    selectionKnob: null,
    kidText: 'Imagine a cell that fills itself with a safe, sugary shield so salty water cannot pull it dry.',
  },
  {
    id: 'gate_pumps',
    name: 'Gate and Pumps',
    invented: true,
    regionId: 'arabian',
    lesson: 'transport across membranes',
    existingGeneId: 'ion_transport',
    gains: { poor_soil: 30, salt: 10 },
    upkeep: 9,
    conflicts: [],
    unlockedBy: { regionId: 'arabian', lesson: 'membrane_transport' },
    realIdea: 'channels and pumps move nutrients in and waste out',
    selectionKnob: null,
    kidText: 'Imagine tiny doors and pumps that pull scarce food in and push waste out.',
  },
  {
    id: 'reef_partner',
    name: 'Reef Partner',
    invented: true,
    regionId: 'swahili',
    lesson: 'symbiosis and networks',
    existingGeneId: null,
    gains: { poor_soil: 20, heat: 10 },
    upkeep: 6,
    conflicts: [],
    partnerRisk: { threshold: 0.4, loses: ['poor_soil', 'heat'] },
    unlockedBy: { regionId: 'swahili', lesson: 'symbiosis' },
    realIdea: 'partner organisms share food; both gain, and both can fail together',
    selectionKnob: null,
    kidText: 'Imagine two living things that trade food. Together they are strong, but if one fades, the other suffers.',
  },
  {
    id: 'thin_air_leaf',
    name: 'Thin-Air Leaf',
    invented: true,
    regionId: 'chinese',
    lesson: 'photosynthesis under low pressure',
    existingGeneId: 'carbon_fixation',
    gains: { thin_air: 35, dim_light: 20 },
    upkeep: 10,
    conflicts: ['sun_pigment'],
    unlockedBy: { regionId: 'chinese', lesson: 'photosynthesis_low_pressure' },
    realIdea: 'capture light and carbon dioxide where the air is thin',
    selectionKnob: null,
    kidText: 'Imagine a leaf built to make food from very little air and light.',
  },
  {
    id: 'sun_pigment',
    name: 'Sun Pigment',
    invented: true,
    regionId: 'chinese',
    lesson: 'protective compounds',
    existingGeneId: null,
    gains: { radiation: 20, dim_light: -10 },
    upkeep: 5,
    conflicts: ['thin_air_leaf'],
    unlockedBy: { regionId: 'chinese', lesson: 'protective_compounds' },
    realIdea: 'a pigment that shields from harmful light, at the price of blocking some useful light',
    selectionKnob: null,
    kidText: 'Imagine a cell that wears sunglasses: safer from harsh rays, but it sees less light to eat.',
  },
]);

/** The module with this id, or null. */
export function getGeneModule(id) {
  return GENE_MODULES.find((m) => m.id === id) || null;
}

/** All modules in region order (a fresh array). */
export function listGeneModules() {
  return [...GENE_MODULES];
}
