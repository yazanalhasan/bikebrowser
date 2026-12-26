/**
 * Biology spine lesson data, stages 0 to 6 (card #515; map in docs/BIOLOGY_SPINE.md, #281).
 *
 * PURE data. No Phaser, no save writes. Stage 7 is the space capstone bench.
 *
 * - `sliderIds`, `metric`, `concept` and `predict` repeat data/labModules.js (#617)
 *   word for word; tests/bio-spine-data.test.mjs compares them when that file is
 *   present. #650 should read them from labModules.js once it is merged.
 * - `geneModuleIds` and `lessonIds` are ids from data/geneModules.js (#371).
 * - `sources` were opened on `SOURCES_OPENED_ON`; `quote` is text on that page.
 * - `unverified` claims have no opened source. Keep them out of screen text
 *   unless `onScreen` says they are a game rule or worded as a maybe.
 * - `packQuest` is the region pack's own field quest, kept beside the lesson.
 *
 * Act 2 workbench quests (#183) and the dose-response assay (#189) are separate
 * pieces of work: no stage here replaces them or reuses their ids.
 */

export const SOURCES_OPENED_ON = '2026-12-25';

export const BIO_SPINE_LESSONS = deepFreeze([
  {
    stage: 0,
    labModuleId: 'life_needs',
    regionId: 'arizona',
    theme: 'What living things need: balance',
    sliderIds: ['water', 'light', 'nutrient'],
    metric: { id: 'health', label: 'Plant health' },
    concept: 'Too little hurts. Too much hurts too. Life needs balance.',
    predict: {
      question: 'You give the plant way too much water. What happens?',
      choices: ['It gets sick', 'It grows bigger and bigger', 'Nothing changes'],
      answer: 0,
    },
    geneModuleIds: [],
    lessonIds: [],
    packQuest: null,
    sources: [
      {
        id: 'S0-1',
        claim: 'Plants make food from carbon dioxide and water using light.',
        url: 'https://en.wikipedia.org/wiki/Photosynthesis',
        quote: 'synthesize food directly from carbon dioxide and water using energy from light',
      },
      {
        id: 'S0-2',
        claim: 'Plants need oxygen, including at the roots.',
        url: 'https://en.wikipedia.org/wiki/Waterlogging_(agriculture)',
        quote: 'require air (specifically, oxygen) to respire',
      },
      {
        id: 'S0-3',
        claim: 'Plants need mineral nutrients, such as nitrogen, usually from the soil.',
        url: 'https://en.wikipedia.org/wiki/Plant_nutrition',
        quote: 'nitrogen are typically obtained from the soil',
      },
      {
        id: 'S0-4',
        claim: 'Too much water takes oxygen away from roots.',
        url: 'https://extension.umd.edu/resource/overwatered-indoor-plants',
        quote: 'Excess water reduces oxygen in the soil, which damages fine roots',
      },
      {
        id: 'S0-6',
        claim: 'Too much fertilizer salt can harm a plant.',
        url: 'https://extension.umd.edu/resource/mineral-and-fertilizer-salt-deposits-indoor-plants',
        quote: 'causing desiccation or "burning" of tissues',
      },
      {
        id: 'S0-7',
        claim: 'Too much light can lower photosynthesis.',
        url: 'https://en.wikipedia.org/wiki/Photoinhibition',
        quote: 'light-induced reduction in the photosynthetic capacity',
      },
    ],
    unverified: [
      {
        id: 'S0-5',
        claim: 'Too little water stops the plant from moving nutrients.',
        why: 'No source opened. Screen text says only "too little hurts".',
        onScreen: false,
      },
    ],
  },
  {
    stage: 1,
    labModuleId: 'alpine_microbes',
    regionId: 'andes',
    theme: 'Energy in extreme conditions',
    sliderIds: ['temperature', 'oxygen', 'uv'],
    metric: { id: 'survival', label: 'Microbes alive' },
    concept: 'Living in a hard place takes special tricks to get and save energy.',
    predict: {
      question: 'Our model microbe needs oxygen. We give it half as much. What happens?',
      choices: ['More microbes stay alive', 'Nothing changes', 'Fewer microbes stay alive'],
      answer: 2,
    },
    geneModuleIds: ['slow_burner', 'repair_crew'],
    lessonIds: ['energy_under_extreme_conditions', 'uv_damage_repair'],
    packQuest: {
      id: 'Q3',
      title: 'Biology: warm the seed bed',
      branch: 'docs/region-pack-andes',
      ref: 'a7376d53',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S1-1',
        claim: 'High up there is less oxygen to breathe in because the pressure is lower.',
        url: 'https://en.wikipedia.org/wiki/Effects_of_high_altitude_on_humans',
        quote: 'reduced partial pressure of oxygen',
      },
      {
        id: 'S1-2',
        claim: 'UV light is stronger at altitude.',
        url: 'https://www.who.int/news-room/fact-sheets/detail/ultraviolet-radiation',
        quote: 'UVR levels increase with altitude as the air is thinner',
      },
      {
        id: 'S1-3',
        claim: 'Not every microbe needs oxygen, so the lesson microbe is a model that does.',
        url: 'https://en.wikipedia.org/wiki/Anaerobic_organism',
        quote: 'does not require molecular oxygen for growth',
      },
      {
        id: 'S1-4',
        claim: 'Some cold-loving microbes keep their membranes bendy with special fats.',
        url: 'https://en.wikipedia.org/wiki/Psychrophile',
        quote: 'adapt lipid membrane structures that have a high content of short, unsaturated fatty acids',
      },
      {
        id: 'S1-6',
        claim: 'Llama blood takes up oxygen more strongly than human blood.',
        url: 'https://pubmed.ncbi.nlm.nih.gov/669574/',
        quote: 'increased oxygen affinity of the llama hemoglobin',
      },
      {
        id: 'S7-3',
        claim: 'Some bacteria resist DNA damage unusually well (behind Repair Crew).',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6300522/',
        quote: 'Deinococcus bacteria are famous for their extreme resistance to ionising radiation',
      },
    ],
    unverified: [
      {
        id: 'game-curve',
        claim: 'The shape of the microbe survival curve.',
        why: 'Game rule, not a measurement.',
        onScreen: true,
      },
    ],
  },
  {
    stage: 2,
    labModuleId: 'protein_folding',
    regionId: 'turkish',
    theme: 'Protecting proteins from heat',
    sliderIds: ['temperature'],
    metric: { id: 'folding', label: 'Protein shape' },
    concept: 'Heat-shock proteins are helpers. They help other proteins keep their shape.',
    predict: {
      question: 'A protein is a tiny folded chain. We make it much hotter. What happens?',
      choices: ['It comes unfolded', 'It folds up tighter', 'It stays the same'],
      answer: 0,
    },
    geneModuleIds: ['fold_keeper'],
    lessonIds: ['protein_protection'],
    packQuest: {
      id: 'T3',
      title: 'Biology: where wheat was first tamed',
      branch: 'docs/region-pack-turkish',
      ref: 'eeebf976',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S2-1',
        claim: 'Heat can make a protein lose its folded shape.',
        url: 'https://en.wikipedia.org/wiki/Denaturation_(biochemistry)',
        quote: 'easily affected by heat',
      },
      {
        id: 'S2-2',
        claim: 'Heat-shock proteins help refold heat-damaged proteins.',
        url: 'https://en.wikipedia.org/wiki/Heat_shock_protein',
        quote: 'chaperones in the refolding of proteins damaged by heat stress',
      },
      {
        id: 'S2-4',
        claim: 'Some heat damage cannot be undone.',
        url: 'https://en.wikipedia.org/wiki/Denaturation_(biochemistry)',
        quote: 'Denaturation can also be irreversible',
      },
      {
        id: 'S2-5',
        claim: 'Motor oil carries heat away from moving parts.',
        url: 'https://en.wikipedia.org/wiki/Motor_oil',
        quote: 'cools the engine by carrying heat away from moving parts',
      },
    ],
    unverified: [],
  },
  {
    stage: 3,
    labModuleId: 'water_retention',
    regionId: 'persian',
    theme: 'Water and salt balance',
    sliderIds: ['salt'],
    metric: { id: 'hydration', label: 'Water in the cell' },
    concept: 'Some cells make safe, sweet-like stuff inside. It helps them hold on to water.',
    predict: {
      question: 'We add lots of salt outside the cell. Will water go in or out?',
      choices: ['Water goes in', 'Water goes out', 'Water stays put'],
      answer: 1,
    },
    geneModuleIds: ['salt_shield'],
    lessonIds: ['osmotic_balance'],
    packQuest: {
      id: '3.3',
      title: 'Biology: "Who can live on the spoil heap?"',
      branch: 'docs/region-pack-persian',
      ref: '165ed9b9',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S3-1',
        claim: 'Water moves across a membrane toward the saltier side.',
        url: 'https://en.wikipedia.org/wiki/Osmosis',
        quote: 'region of higher solute concentration',
      },
      {
        id: 'S3-2',
        claim: 'A cell in salty water loses water.',
        url: 'https://en.wikipedia.org/wiki/Plasmolysis',
        quote: 'cells lose water in a hypertonic solution',
      },
      {
        id: 'S3-3',
        claim: 'Yeast makes glycerol inside to cope with a salty, sugary outside.',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC120784/',
        quote: 'Accumulation of the osmolyte glycerol',
      },
      {
        id: 'S3-4',
        claim: "A camel's hump stores fat, not water.",
        url: 'https://en.wikipedia.org/wiki/Camel',
        quote: 'reservoirs of fatty tissue',
      },
      {
        id: 'S3-5',
        claim: 'Reverse osmosis pushes water through a filter with pressure.',
        url: 'https://en.wikipedia.org/wiki/Reverse_osmosis',
        quote: 'applies pressure to overcome osmotic pressure',
      },
    ],
    unverified: [
      {
        id: 'S3-7',
        claim: 'Low water activity limits life.',
        why: 'Not opened for this card; not on screen.',
        onScreen: false,
      },
      {
        id: 'S3-potassium',
        claim: 'Some microbes take in potassium instead of making solutes.',
        why: 'No source opened; not on screen.',
        onScreen: false,
      },
    ],
  },
  {
    stage: 4,
    labModuleId: 'membrane_transport',
    regionId: 'arabian',
    theme: 'Transport across membranes',
    sliderIds: ['difference'],
    metric: { id: 'diffusion', label: 'Speed across' },
    concept: 'A difference in crowding drives diffusion. Diffusion means spreading out. "Drives" means "makes it happen."',
    predict: {
      question: 'One side is crowded with tiny pieces. We make the difference twice as big. How fast do they cross now?',
      choices: ['The same speed', 'About twice as fast', 'Slower'],
      answer: 1,
    },
    // "About twice as fast" is true of simple diffusion only (S4-1, S4-2).
    predictCondition: 'Ask and test this with the helper doors closed.',
    geneModuleIds: ['gate_pumps'],
    lessonIds: ['membrane_transport'],
    packQuest: {
      id: '3.3',
      title: 'Biology: "A tree that drinks the sea"',
      branch: 'docs/region-pack-arabian',
      ref: 'd3a0c19f',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S4-1',
        claim: 'Simple diffusion speeds up in step with the concentration difference.',
        url: 'https://en.wikipedia.org/wiki/Fick%27s_laws_of_diffusion',
        quote: "directly proportional to the particle's concentration gradient",
      },
      {
        id: 'S4-2',
        claim: 'Transport through proteins levels off when the proteins are all busy.',
        url: 'https://openstax.org/books/biology-2e/pages/5-2-passive-transport',
        quote: 'they are saturated and the rate of transport is at its maximum',
      },
      {
        id: 'S4-3',
        claim: 'Simple diffusion costs the cell no energy.',
        url: 'https://openstax.org/books/biology-2e/pages/5-2-passive-transport',
        quote: 'Diffusion expends no energy',
      },
      {
        id: 'S4-4',
        claim: 'Wind blows because of differences in air pressure.',
        url: 'https://en.wikipedia.org/wiki/Wind',
        quote: 'Wind is caused by differences in atmospheric pressure',
      },
    ],
    unverified: [],
  },
  {
    stage: 5,
    labModuleId: 'coral_reef',
    regionId: 'swahili',
    theme: 'Partners and networks',
    sliderIds: ['temperature', 'light', 'pollution'],
    metric: { id: 'bleaching', label: 'Coral color' },
    concept: 'Coral and tiny algae are partners. Stress can break the team.',
    predict: {
      question: 'The sea gets warmer than usual and stays warm for weeks. What happens to the coral?',
      choices: ['It turns bright green', 'It stays the same', 'It turns white'],
      answer: 2,
    },
    geneModuleIds: ['reef_partner'],
    lessonIds: ['symbiosis'],
    packQuest: {
      id: '2.2',
      title: 'Biology: "Who can drink salty water?"',
      branch: 'docs/region-packs-swahili-chinese',
      ref: 'f9e4e3c6',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S5-1',
        claim: 'Tiny algae give coral its color and food.',
        url: 'https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html',
        quote: 'Zooxanthellae cells provide corals with their color',
      },
      {
        id: 'S5-2',
        claim: 'Stressed coral pushes out its algae and turns white.',
        url: 'https://oceanservice.noaa.gov/facts/coral_bleach.html',
        quote: 'they expel the symbiotic algae living in their tissues, causing them to turn completely white',
      },
      {
        id: 'S5-3',
        claim: 'A bleached coral is not dead yet.',
        url: 'https://oceanservice.noaa.gov/facts/coral_bleach.html',
        quote: 'When a coral bleaches, it is not dead',
      },
    ],
    unverified: [
      {
        id: 'S5-5',
        claim: 'A set number of degrees bleaches coral.',
        why: 'No threshold page opened.',
        onScreen: false,
      },
      {
        id: 'S5-weeks',
        claim: 'The predict question says the warm water stays "for weeks".',
        why: 'Game pacing; no opened source gives a length of time.',
        onScreen: true,
      },
      {
        id: 'S5-6',
        claim: 'A sail catches the wind and the mast holds it up.',
        why: 'Everyday engineering; no source opened. Used in the garage card.',
        onScreen: true,
      },
      {
        id: 'S5-7',
        claim: 'Warburgia is overharvested in East Africa.',
        why: 'Not opened; not on screen.',
        onScreen: false,
      },
      {
        id: 'S5-8',
        claim: 'Many extreme microbes depend on partners.',
        why: 'Not opened; not on screen.',
        onScreen: false,
      },
    ],
  },
  {
    stage: 6,
    labModuleId: 'low_pressure_plant',
    regionId: 'chinese',
    theme: 'Photosynthesis and thin air',
    sliderIds: ['air'],
    metric: { id: 'leaf_size', label: 'Leaf size' },
    concept: 'In thin air, this lettuce grew smaller. It also made more red stuff that helps protect it.',
    predict: {
      question: 'We pump out air until it is thin. Will the lettuce leaves grow bigger or smaller?',
      choices: ['Bigger', 'Smaller', 'Just the same'],
      answer: 1,
    },
    // Source ids behind each concept sentence, and behind the predict answer.
    backing: { concept: [['S6-1', 'S6-4'], ['S6-8', 'S6-9']], answer: ['S6-1'] },
    geneModuleIds: ['thin_air_leaf', 'sun_pigment'],
    lessonIds: ['photosynthesis_low_pressure', 'protective_compounds'],
    packQuest: {
      id: '2.2',
      title: 'Biology: "Life in the second storey"',
      branch: 'docs/region-packs-swahili-chinese',
      ref: 'f9e4e3c6',
      relation: 'kept beside this lesson',
    },
    sources: [
      {
        id: 'S6-1',
        claim: 'In one study, red lettuce in low pressure had shorter, smaller leaves.',
        url: 'https://www.techscience.com/phyton/v95n1/65798',
        quote: 'leaf length and leaf area decreased significantly with reduced pressure',
      },
      {
        id: 'S6-4',
        claim: 'Low oxygen, not low pressure alone, lowered lettuce growth.',
        url: 'https://www.ps.ueb.cas.cz/pdfs/phs/2013/03/17.pdf',
        quote: 'Hypobaria had no adverse effect on plant gas exchange or growth',
      },
      {
        id: 'S6-6',
        claim: 'A plane speeds up more slowly on takeoff in thin air.',
        url: 'https://en.wikipedia.org/wiki/Density_altitude',
        quote: 'accelerate more slowly on takeoff',
      },
      {
        id: 'S6-8',
        claim: 'In the same study, the red lettuce made more red pigment in low pressure.',
        url: 'https://www.techscience.com/phyton/v95n1/65798',
        quote: 'strong induction of anthocyanins',
      },
      {
        id: 'S6-9',
        claim: 'Red pigments can help protect plant cells from damage (a general statement the authors cite, not their measurement).',
        url: 'https://www.techscience.com/phyton/v95n1/65798/TSP_Phyton-95-73450.pdf',
        quote: 'Anthocyanins are powerful antioxidants that protect cell membranes and photosystems from oxidative damage',
      },
    ],
    unverified: [
      {
        id: 'S6-runway',
        claim: 'So the plane may need more runway.',
        why: 'An inference from S6-6; the text says "may".',
        onScreen: true,
      },
      {
        id: 'sun-shield',
        claim: 'The red pigment shields the plant from harsh light (behind Sun Pigment).',
        why: 'No opened page states it plainly. The module is invented; do not present this as fact.',
        onScreen: false,
      },
    ],
  },
]);

/** The lesson for this stage number, or null. */
export function getBioSpineLesson(stage) {
  return BIO_SPINE_LESSONS.find((l) => l.stage === stage) || null;
}

function deepFreeze(o) {
  if (o && typeof o === 'object') Object.values(o).forEach(deepFreeze);
  return Object.freeze(o);
}
