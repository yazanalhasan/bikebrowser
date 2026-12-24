/**
 * Plant Chemistry Data — property-based plant definitions for the
 * chemistry→battery pipeline.
 *
 * Each plant has:
 *   - harvestable parts (fiber, sap, resin, wood, fruit, root)
 *   - chemical compounds present in each part
 *   - numeric properties that drive system behavior
 *
 * Properties flow through the pipeline:
 *   plant.part.property → extractedChemical.property → refinedMaterial.property
 *                       → batteryComponent.performance → simulation.result
 *
 * Nothing is recipe-based. Performance emerges from properties.
 */

// ── Plant Definitions ────────────────────────────────────────────────────────

export const PLANTS = {
  agave: {
    id: 'agave',
    name: 'Agave',
    biome: 'sonoran_desert',
    icon: '🌱',
    parts: {
      fiber: {
        id: 'agave_fiber',
        label: 'Agave Fiber',
        chemistry: ['cellulose', 'lignin'],
        properties: {
          fiber_strength: 0.85,
          tensile_modulus: 0.7,
          flexibility: 0.6,
          water_content: 0.15,
          density: 0.4,
        },
        harvestYield: 3,
        description: 'Strong plant fiber — tough enough for rope, mats, and structural reinforcement.',
      },
      sap: {
        id: 'agave_sap',
        label: 'Agave Sap',
        chemistry: ['fructans', 'saponins', 'organic_acids'],
        properties: {
          sugar_content: 0.7,
          viscosity: 0.6,
          water_content: 0.8,
          mineral_content: 0.15,
          pH: 5.5,
        },
        harvestYield: 2,
        description: 'Sweet sap with organic compounds. Fermentable and mildly acidic.',
      },
    },
  },

  creosote: {
    id: 'creosote',
    name: 'Creosote Bush',
    biome: 'desert_scrub',
    icon: '🌿',
    parts: {
      resin: {
        id: 'creosote_resin',
        label: 'Creosote Resin',
        chemistry: ['nordihydroguaiaretic_acid', 'hydrocarbons', 'phenolic_compounds'],
        properties: {
          resin_content: 0.9,
          viscosity: 0.8,
          hydrophobicity: 0.85,
          thermal_stability: 0.7,
          dielectric_strength: 0.65,
          toxicity: 0.3,
        },
        harvestYield: 2,
        description: 'Aromatic resin — water-repellent, insulating, and antimicrobial.',
      },
      leaves: {
        id: 'creosote_leaves',
        label: 'Creosote Leaves',
        // The resin that coats the leaf carries the lignan NDGA.
        chemistry: ['nordihydroguaiaretic_acid', 'volatile_oils', 'waxes', 'phenols'],
        properties: {
          oil_content: 0.4,
          water_content: 0.2,
          resin_content: 0.3,
          mineral_content: 0.1,
        },
        harvestYield: 4,
        description: 'Fragrant leaves coated in protective resin.',
      },
    },
  },

  yucca: {
    id: 'yucca',
    name: 'Yucca',
    biome: 'sonoran_desert',
    icon: '🌴',
    parts: {
      fiber: {
        id: 'yucca_fiber',
        label: 'Yucca Fiber',
        chemistry: ['cellulose', 'hemicellulose'],
        properties: {
          fiber_strength: 0.75,
          tensile_modulus: 0.65,
          flexibility: 0.7,
          water_content: 0.2,
          porosity: 0.6,
        },
        harvestYield: 3,
        description: 'Flexible fiber excellent for weaving and filtration.',
      },
      root: {
        id: 'yucca_root',
        label: 'Yucca Root',
        chemistry: ['saponins', 'steroidal_compounds'],
        properties: {
          saponin_content: 0.8,
          surfactant_strength: 0.75,
          water_content: 0.5,
          foaming_capacity: 0.7,
        },
        harvestYield: 1,
        description: 'Rich in saponins — natural soap for cleaning and surfactant extraction.',
      },
    },
  },

  mesquite: {
    id: 'mesquite',
    name: 'Mesquite',
    biome: 'desert_scrub',
    icon: '🌳',
    parts: {
      wood: {
        id: 'mesquite_wood',
        label: 'Mesquite Wood',
        chemistry: ['cellulose', 'lignin', 'carbon_compounds'],
        properties: {
          carbon_content: 0.75,
          density: 0.85,
          hardness: 0.8,
          thermal_stability: 0.6,
          ash_mineral_content: 0.35,
        },
        harvestYield: 2,
        description: 'Dense hardwood — excellent carbon source when charred.',
      },
      ash: {
        id: 'mesquite_ash',
        label: 'Mesquite Ash',
        chemistry: ['potassium_carbonate', 'calcium_compounds', 'trace_minerals'],
        properties: {
          mineral_content: 0.9,
          potassium_content: 0.45,
          alkalinity: 0.8,
          solubility: 0.7,
          conductivity_potential: 0.5,
        },
        harvestYield: 1,
        description: 'Mineral-rich ash — source of potassium for electrolyte production.',
        requiresProcessing: 'burning', // must burn wood first
      },
      pods: {
        id: 'mesquite_pods',
        label: 'Mesquite Pods',
        chemistry: ['sugars', 'protein', 'fiber'],
        properties: {
          sugar_content: 0.6,
          protein_content: 0.15,
          water_content: 0.1,
        },
        harvestYield: 3,
        description: 'Nutritious pods — food source, not chemistry material.',
      },
    },
  },

  barrel_cactus: {
    id: 'barrel_cactus',
    name: 'Barrel Cactus',
    biome: 'sonoran_desert',
    icon: '🌵',
    parts: {
      pulp: {
        id: 'cactus_pulp',
        label: 'Cactus Pulp',
        chemistry: ['organic_acids', 'mucilage', 'electrolyte_minerals'],
        properties: {
          water_content: 0.85,
          mineral_content: 0.25,
          conductivity_potential: 0.3,
          pH: 4.5,
          viscosity: 0.5,
        },
        harvestYield: 2,
        description: 'Watery pulp with dissolved minerals — weak natural electrolyte.',
      },
    },
  },

  prickly_pear: {
    id: 'prickly_pear',
    name: 'Prickly Pear',
    biome: 'desert_scrub',
    icon: '🌵',
    parts: {
      fruit: {
        id: 'prickly_pear_fruit',
        label: 'Prickly Pear Fruit',
        chemistry: ['betalains', 'organic_acids', 'sugars', 'trace_minerals'],
        properties: {
          water_content: 0.8,
          sugar_content: 0.5,
          mineral_content: 0.2,
          conductivity_potential: 0.25,
          pH: 5.0,
        },
        harvestYield: 2,
        description: 'Sweet fruit with trace minerals — mild electrolyte source.',
      },
      pads: {
        id: 'prickly_pear_pads',
        label: 'Prickly Pear Pads',
        chemistry: ['mucilage', 'cellulose', 'organic_acids'],
        properties: {
          water_content: 0.9,
          mucilage_content: 0.4,
          fiber_strength: 0.3,
          viscosity: 0.6,
        },
        harvestYield: 3,
        description: 'Mucilaginous pads — gel-like substance useful as binder.',
      },
    },
  },

  jojoba: {
    id: 'jojoba',
    name: 'Jojoba',
    biome: 'chaparral',
    icon: '🫒',
    parts: {
      seeds: {
        id: 'jojoba_seeds',
        label: 'Jojoba Seeds',
        chemistry: ['wax_esters', 'fatty_acids'],
        properties: {
          oil_content: 0.85,
          viscosity: 0.5,
          thermal_stability: 0.75,
          hydrophobicity: 0.8,
          dielectric_strength: 0.5,
        },
        harvestYield: 2,
        description: 'Liquid wax — stable oil with insulating properties.',
      },
    },
  },

  // ── Act 1 forage plants the bench knows about (2026-11-29) ────────────────
  //
  // These three were in foragePlants.js but not here. The chemistry is
  // what is known, said plainly; none of them is a single-drug plant.

  ephedra: {
    id: 'ephedra',
    name: 'Mormon Tea (Ephedra)',
    biome: 'desert_scrub',
    // North American species. Not a source of ephedrine: no ephedrine
    // or pseudoephedrine may be listed on any part, and there is no
    // extraction spec for this plant.
    ephedrine_alkaloids: {
      present: false,
      note: 'North American species generally lack ephedrine; Asian Ephedra sinica is the pharmaceutical source.',
    },
    parts: {
      stems: {
        id: 'ephedra_stems',
        label: 'Ephedra Stems',
        chemistry: ['tannins'],
        properties: {
          water_content: 0.2,
        },
        harvestYield: 2,
        description: 'Green jointed stems, brewed as a traditional desert tea.',
      },
    },
  },

  yerba_mansa: {
    id: 'yerba_mansa',
    name: 'Yerba Mansa',
    biome: 'desert_scrub',
    parts: {
      root: {
        id: 'yerba_mansa_root',
        label: 'Yerba Mansa Root',
        // A mixture. No one compound is "the" active part.
        chemistry: ['methyleugenol', 'elemicin', 'thymol'],
        // Different plants carry different mixes. Each entry is one
        // mix that has been reported, as the compound that leads it.
        chemotypes: [
          { id: 'methyleugenol_rich', leads: 'methyleugenol' },
          { id: 'elemicin_rich', leads: 'elemicin' },
          { id: 'thymol_rich', leads: 'thymol' },
        ],
        properties: {
          oil_content: 0.3,
          water_content: 0.6,
        },
        harvestYield: 1,
        description: 'A root gathered near water. Its oil is a mixture that varies from plant to plant.',
      },
    },
  },

  desert_lavender: {
    id: 'desert_lavender',
    name: 'Desert Lavender',
    biome: 'sonoran_desert',
    parts: {
      flowers: {
        id: 'desert_lavender_flowers',
        label: 'Desert Lavender Flowers',
        // A scented oil mix. No single calming compound is claimed.
        chemistry: ['alpha_pinene', 'limonene'],
        possibleCompounds: ['ledene', 'borneol'],
        properties: {
          oil_content: 0.35,
          water_content: 0.3,
        },
        harvestYield: 2,
        description: 'Purple flowers with a scented oil that is a mix of several compounds.',
      },
    },
  },
};

// ── Chemical Compound Definitions ────────────────────────────────────────────

/**
 * Properties of extractable chemical compounds.
 * These define what each compound can become when refined.
 */
export const COMPOUNDS = {
  cellulose: {
    id: 'cellulose',
    label: 'Cellulose',
    category: 'structural',
    baseProperties: {
      fiber_strength: 0.7,
      porosity: 0.5,
      thermal_stability: 0.4,
      carbonizable: true,
    },
    description: 'Plant cell wall material. Strong fiber, can be carbonized into electrode material.',
  },
  lignin: {
    id: 'lignin',
    label: 'Lignin',
    category: 'structural',
    baseProperties: {
      hardness: 0.8,
      carbon_content: 0.65,
      thermal_stability: 0.5,
      carbonizable: true,
    },
    description: 'Binding polymer in wood. High carbon content — good for electrodes when charred.',
  },
  potassium_carbonate: {
    id: 'potassium_carbonate',
    label: 'Potassium Carbonate (K₂CO₃)',
    category: 'ionic',
    baseProperties: {
      solubility: 0.85,
      conductivity_potential: 0.65,
      alkalinity: 0.9,
      stability: 0.7,
    },
    description: 'Ionic salt from wood ash. Dissolves in water to create conductive electrolyte.',
  },
  organic_acids: {
    id: 'organic_acids',
    label: 'Organic Acids',
    category: 'ionic',
    baseProperties: {
      conductivity_potential: 0.35,
      pH: 4.0,
      stability: 0.5,
      reactivity: 0.6,
    },
    description: 'Weak acids from fruit and pulp. Mildly conductive when dissolved.',
  },
  electrolyte_minerals: {
    id: 'electrolyte_minerals',
    label: 'Electrolyte Minerals',
    category: 'ionic',
    baseProperties: {
      conductivity_potential: 0.4,
      solubility: 0.6,
      stability: 0.6,
    },
    description: 'Dissolved mineral salts. Carry charge when in solution.',
  },
  hydrocarbons: {
    id: 'hydrocarbons',
    label: 'Hydrocarbons',
    category: 'organic',
    baseProperties: {
      hydrophobicity: 0.9,
      dielectric_strength: 0.7,
      viscosity: 0.6,
      thermal_stability: 0.5,
    },
    description: 'Non-polar organic compounds. Excellent electrical insulators.',
  },
  phenolic_compounds: {
    id: 'phenolic_compounds',
    label: 'Phenolic Compounds',
    category: 'organic',
    baseProperties: {
      antioxidant: 0.8,
      thermal_stability: 0.65,
      dielectric_strength: 0.55,
    },
    description: 'Aromatic ring compounds. Thermally stable, useful in resin formulations.',
  },
  saponins: {
    id: 'saponins',
    label: 'Saponins',
    category: 'surfactant',
    baseProperties: {
      surfactant_strength: 0.8,
      foaming_capacity: 0.75,
      solubility: 0.7,
      wetting_ability: 0.8,
    },
    description: 'Natural surfactants — reduce surface tension. Help electrolyte wet electrode surfaces.',
  },
  wax_esters: {
    id: 'wax_esters',
    label: 'Wax Esters',
    category: 'organic',
    baseProperties: {
      hydrophobicity: 0.85,
      thermal_stability: 0.7,
      dielectric_strength: 0.6,
      viscosity: 0.4,
    },
    description: 'Liquid wax — moisture barrier and electrical insulator.',
  },
  mucilage: {
    id: 'mucilage',
    label: 'Mucilage',
    category: 'binder',
    baseProperties: {
      viscosity: 0.8,
      adhesion: 0.7,
      water_retention: 0.85,
      porosity: 0.3,
    },
    description: 'Gel-like plant substance — binder and separator material.',
  },

  // ── Compounds named by the molecular biology bench (2026-11-29) ───────────
  //
  // `pipeline: false` keeps a record out of the chemistry-to-battery
  // pipeline (chemistrySystem.extractChemicals skips it), so adding the
  // records below changes nothing that pipeline produced before.

  nordihydroguaiaretic_acid: {
    id: 'nordihydroguaiaretic_acid',
    label: 'NDGA',
    category: 'lignan',
    pipeline: false,
    baseProperties: {},
    organRisk: 'liver_toxicity',
    description: 'A lignan in creosote resin. A little calms swelling and slows germs; too much is hard on the liver.',
  },
  larreatricin: {
    id: 'larreatricin',
    label: 'Larreatricin',
    category: 'lignan',
    pipeline: false,
    baseProperties: {},
    description: 'A creosote lignan the plant makes on its way to NDGA.',
  },
  methyleugenol: {
    id: 'methyleugenol',
    label: 'Methyleugenol',
    category: 'essential_oil',
    pipeline: false,
    baseProperties: {},
    description: 'One part of yerba mansa root oil. Often plentiful, but not "the" active part: the oil is a mixture.',
  },
  elemicin: {
    id: 'elemicin',
    label: 'Elemicin',
    category: 'essential_oil',
    pipeline: false,
    baseProperties: {},
    description: 'One part of yerba mansa root oil. How much there is varies from plant to plant.',
  },
  thymol: {
    id: 'thymol',
    label: 'Thymol',
    category: 'essential_oil',
    pipeline: false,
    baseProperties: {},
    description: 'One part of yerba mansa root oil.',
  },
  alpha_pinene: {
    id: 'alpha_pinene',
    label: 'Alpha-pinene',
    category: 'essential_oil',
    pipeline: false,
    baseProperties: {},
    description: 'A scent compound in desert lavender oil, and in some yerba mansa oils.',
  },
  limonene: {
    id: 'limonene',
    label: 'Limonene',
    category: 'essential_oil',
    pipeline: false,
    baseProperties: {},
    description: 'A scent compound in desert lavender oil.',
  },
  tannins: {
    id: 'tannins',
    label: 'Tannins',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Bitter plant compounds found in many teas.',
  },

  // Classes that plant parts above already listed but that had no record.

  fructans: {
    id: 'fructans',
    label: 'Fructans',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Chains of fruit sugar that agave stores.',
  },
  volatile_oils: {
    id: 'volatile_oils',
    label: 'Volatile Oils',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Light scented oils that drift off into the air.',
  },
  waxes: {
    id: 'waxes',
    label: 'Waxes',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'A waxy coat that keeps water in a leaf.',
  },
  phenols: {
    id: 'phenols',
    label: 'Phenols',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'A family of ring-shaped plant compounds.',
  },
  hemicellulose: {
    id: 'hemicellulose',
    label: 'Hemicellulose',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Short branched sugar chains that sit between cellulose fibres.',
  },
  steroidal_compounds: {
    id: 'steroidal_compounds',
    label: 'Steroidal Compounds',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'A family of ring-shaped compounds in yucca root.',
  },
  carbon_compounds: {
    id: 'carbon_compounds',
    label: 'Carbon Compounds',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'The carbon-rich part of wood that is left as charcoal.',
  },
  calcium_compounds: {
    id: 'calcium_compounds',
    label: 'Calcium Compounds',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Calcium minerals left in wood ash.',
  },
  trace_minerals: {
    id: 'trace_minerals',
    label: 'Trace Minerals',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Small amounts of minerals a plant took up from the soil.',
  },
  sugars: {
    id: 'sugars',
    label: 'Sugars',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Plant sugars. In mesquite pods and cactus fruit these are food, not medicine.',
  },
  protein: {
    id: 'protein',
    label: 'Protein',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Plant protein. In mesquite pods this is food.',
  },
  fiber: {
    id: 'fiber',
    label: 'Fibre',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'The part of a food plant that does not break down into sugar.',
  },
  betalains: {
    id: 'betalains',
    label: 'Betalains',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'The red and purple colours in prickly pear fruit.',
  },
  fatty_acids: {
    id: 'fatty_acids',
    label: 'Fatty Acids',
    category: 'class',
    pipeline: false,
    baseProperties: {},
    description: 'Long chains that plants join up to make oils and waxes.',
  },
};

/**
 * Get plant by id.
 */
export function getPlant(plantId) {
  return PLANTS[plantId] || null;
}

/**
 * Get all harvestable parts for a plant.
 */
export function getHarvestableParts(plantId) {
  const plant = PLANTS[plantId];
  if (!plant) return [];
  return Object.entries(plant.parts).map(([key, part]) => ({
    partKey: key,
    ...part,
    plantId,
    plantName: plant.name,
  }));
}

/**
 * Get compound definition.
 */
export function getCompound(compoundId) {
  return COMPOUNDS[compoundId] || null;
}

/**
 * Get all plants that contain a specific compound.
 */
export function getPlantsWithCompound(compoundId) {
  const results = [];
  for (const [plantId, plant] of Object.entries(PLANTS)) {
    for (const [partKey, part] of Object.entries(plant.parts)) {
      if (part.chemistry.includes(compoundId)) {
        results.push({ plantId, plantName: plant.name, partKey, part });
      }
    }
  }
  return results;
}
