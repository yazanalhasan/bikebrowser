/**
 * Pharmacodynamics data: the Act 1 molecular biology bench.
 *
 * Four instruments read this file: grind and extract, chromatography,
 * fingerprint matching, and the dose-response assay. The scene that
 * draws them is a renderer; what counts as success, and every way to
 * fail, is declared here next to it (arc.md section 4, Biology
 * Workbench; biology-substrate.md section 3.4).
 *
 * Safety rules this data keeps, and tests/pharmacodynamics.test.mjs
 * enforces:
 *   - Every number is a unitless game parameter between 0 and 1. None
 *     is a real quantity, volume or temperature.
 *   - A solvent is a class (water, oil, alcohol-like). No real reagent
 *     is named anywhere.
 *   - Nothing here isolates a drug or a precursor. North American
 *     ephedra has no ephedrine entry and no extraction spec.
 *   - At most ten real compound names may be shown on screen, each
 *     with its structure (ONSCREEN_COMPOUNDS). Everything else is "a
 *     mix", a colour or a band.
 *
 * Compound and plant ids are the ones in plantChemistry.js.
 */

// ── Classes ─────────────────────────────────────────────────────────────────

/** The only solvents there are. Classes, never reagents. */
export const SOLVENT_CLASSES = Object.freeze({
  water: Object.freeze({ id: 'water', label: 'Water' }),
  oil: Object.freeze({ id: 'oil', label: 'Oil' }),
  alcohol_like: Object.freeze({ id: 'alcohol_like', label: 'Alcohol-like liquid' }),
});

/** How warm the flask is kept. Bands, never temperatures. */
export const HEAT_BANDS = Object.freeze(['cool', 'warm', 'hot']);

/** What an assay can measure. Ids only; no real receptor or sequence. */
export const ASSAY_TARGETS = Object.freeze({
  inflammation_marker: Object.freeze({ id: 'inflammation_marker', label: 'Swelling signal', kind: 'benefit' }),
  microbe_growth: Object.freeze({ id: 'microbe_growth', label: 'Germ growth', kind: 'benefit' }),
  liver_stress: Object.freeze({ id: 'liver_stress', label: 'Liver warning', kind: 'harm' }),
});

// ── Failure modes (TTS-friendly, no numbers a person could follow) ──────────

export const FAILURE_MODES = Object.freeze({
  wrong_solvent: Object.freeze({
    id: 'wrong_solvent',
    station: 'extraction',
    message: "The flask stayed pale. That liquid did not dissolve this plant's useful part.",
  }),
  too_hot: Object.freeze({
    id: 'too_hot',
    station: 'extraction',
    message: 'The liquid turned dark and smelled burnt. Too much heat broke the useful part down.',
  }),
  wrong_part: Object.freeze({
    id: 'wrong_part',
    station: 'extraction',
    message: 'Almost nothing came out. The useful part is in a different piece of this plant.',
  }),
  smear: Object.freeze({
    id: 'smear',
    station: 'chromatography',
    message: 'The bands ran together. The sample was too heavy for the paper.',
  }),
  wrong_band: Object.freeze({
    id: 'wrong_band',
    station: 'chromatography',
    message: 'That band is a different part of the mix. Look for the band that matches the card.',
  }),
  mixed_fingerprint: Object.freeze({
    id: 'mixed_fingerprint',
    station: 'fingerprint',
    message: 'The pattern has extra peaks. More than one thing is in this sample.',
  }),
  impure_sample: Object.freeze({
    id: 'impure_sample',
    station: 'assay',
    message: 'The reading jumped around. The sample needs to be cleaned up before it can be tested.',
  }),
  dose_too_low: Object.freeze({
    id: 'dose_too_low',
    station: 'assay',
    message: 'Nothing changed. That amount was too small.',
  }),
  dose_too_high: Object.freeze({
    id: 'dose_too_high',
    station: 'assay',
    message: 'The liver warning lit up. The same amount that helped a little is now too much.',
  }),
});

// ── Extraction ──────────────────────────────────────────────────────────────

/**
 * ExtractionSpec { id, plantId, partId, solventClass, heatBand,
 *                  yields: [{ compoundId, amount }], outputItem }
 * `amount` is a 0..1 game parameter.
 */
export const EXTRACTION_SPECS = Object.freeze({
  creosote_leaf_extract: Object.freeze({
    id: 'creosote_leaf_extract',
    plantId: 'creosote',
    partId: 'leaves',
    inputItem: 'creosote_leaves',
    solventClass: 'alcohol_like',
    heatBand: 'warm',
    yields: Object.freeze([
      Object.freeze({ compoundId: 'nordihydroguaiaretic_acid', amount: 0.6 }),
      Object.freeze({ compoundId: 'phenols', amount: 0.25 }),
      Object.freeze({ compoundId: 'waxes', amount: 0.15 }),
    ]),
    outputItem: 'creosote_crude_extract',
    failureModes: Object.freeze(['wrong_solvent', 'too_hot', 'wrong_part']),
  }),
});

/**
 * Judge one extraction attempt. Returns { ok, failure, item }.
 * The order of the checks is the order a child would find them.
 */
export function judgeExtraction(specId, { partId, solventClass, heatBand } = {}) {
  const spec = EXTRACTION_SPECS[specId];
  if (!spec) return { ok: false, failure: null, item: null };
  if (partId !== spec.partId) return { ok: false, failure: 'wrong_part', item: null };
  if (solventClass !== spec.solventClass) return { ok: false, failure: 'wrong_solvent', item: null };
  if (HEAT_BANDS.indexOf(heatBand) > HEAT_BANDS.indexOf(spec.heatBand)) {
    return { ok: false, failure: 'too_hot', item: null };
  }
  return { ok: true, failure: null, item: spec.outputItem };
}

// ── Chromatography ──────────────────────────────────────────────────────────

/**
 * Chromatogram { sampleId, method, bands: [{ rf, color, compoundIds, purity }] }
 * `rf` is how far up the paper a band runs, 0..1. `maxLoad` is how much
 * sample the paper can take before the bands smear, 0..1.
 */
export const CHROMATOGRAMS = Object.freeze({
  creosote_crude_extract: Object.freeze({
    sampleId: 'creosote_crude_extract',
    method: 'paper',
    maxLoad: 0.6,
    bands: Object.freeze([
      Object.freeze({ rf: 0.2, color: '#7a5c2e', compoundIds: Object.freeze(['phenols']), purity: 0.5 }),
      Object.freeze({ rf: 0.55, color: '#c9a227', compoundIds: Object.freeze(['nordihydroguaiaretic_acid']), purity: 0.85 }),
      Object.freeze({ rf: 0.85, color: '#8fa35a', compoundIds: Object.freeze(['waxes']), purity: 0.4 }),
    ]),
    targetCompoundId: 'nordihydroguaiaretic_acid',
    outputItem: 'creosote_lignan_fraction',
    failureModes: Object.freeze(['smear', 'wrong_band']),
  }),
});

/** Judge cutting one band out of a run. */
export function judgeBand(sampleId, { bandIndex, load } = {}) {
  const run = CHROMATOGRAMS[sampleId];
  if (!run) return { ok: false, failure: null, item: null };
  if (load > run.maxLoad) return { ok: false, failure: 'smear', item: null };
  const band = run.bands[bandIndex];
  if (!band || !band.compoundIds.includes(run.targetCompoundId)) {
    return { ok: false, failure: 'wrong_band', item: null };
  }
  return { ok: true, failure: null, item: run.outputItem, purity: band.purity };
}

// ── Fingerprints ────────────────────────────────────────────────────────────

/**
 * Fingerprint { compoundId, peakPattern: number[], uvHue }
 * A stylized pattern for visual matching: eight peak heights, 0..1.
 * These are drawn shapes to compare by eye, not real spectra.
 */
export const FINGERPRINTS = Object.freeze({
  nordihydroguaiaretic_acid: Object.freeze({
    compoundId: 'nordihydroguaiaretic_acid',
    peakPattern: Object.freeze([0.1, 0.7, 0.2, 0.9, 0.3, 0.1, 0.5, 0.1]),
    uvHue: 0.14,
  }),
  larreatricin: Object.freeze({
    compoundId: 'larreatricin',
    peakPattern: Object.freeze([0.1, 0.6, 0.5, 0.3, 0.8, 0.1, 0.2, 0.1]),
    uvHue: 0.1,
  }),
  thymol: Object.freeze({
    compoundId: 'thymol',
    peakPattern: Object.freeze([0.8, 0.2, 0.1, 0.4, 0.1, 0.6, 0.1, 0.1]),
    uvHue: 0.55,
  }),
  methyleugenol: Object.freeze({
    compoundId: 'methyleugenol',
    peakPattern: Object.freeze([0.3, 0.1, 0.8, 0.1, 0.5, 0.2, 0.7, 0.1]),
    uvHue: 0.62,
  }),
});

/** A sample this pure or purer shows one clean pattern. */
export const CLEAN_FINGERPRINT_PURITY = 0.8;

/** Judge matching a sample's pattern to a card. */
export function judgeFingerprint({ purity, pickedCompoundId, actualCompoundId } = {}) {
  if (!(purity >= CLEAN_FINGERPRINT_PURITY)) return { ok: false, failure: 'mixed_fingerprint' };
  if (pickedCompoundId !== actualCompoundId) return { ok: false, failure: 'mixed_fingerprint' };
  return { ok: true, failure: null };
}

// ── Dose-response assays ────────────────────────────────────────────────────

/**
 * Assay { compoundId, targetId, curve: { ec50, emax, toxicOnset },
 *         window: [low, high] | null, organRisk }
 *
 * ec50        the dose where half of the best effect shows
 * emax        the best effect there is
 * toxicOnset  the dose where harm starts
 * window      the useful doses: enough to work, below harm
 *
 * A harm readout has no useful window; `noWindowReason` says so.
 */
export const ASSAYS = Object.freeze({
  ndga_inflammation: Object.freeze({
    id: 'ndga_inflammation',
    compoundId: 'nordihydroguaiaretic_acid',
    targetId: 'inflammation_marker',
    curve: Object.freeze({ ec50: 0.4, emax: 0.9, toxicOnset: 0.7 }),
    window: Object.freeze([0.35, 0.65]),
    organRisk: 'liver_toxicity',
    failureModes: Object.freeze(['impure_sample', 'dose_too_low', 'dose_too_high']),
  }),
  ndga_microbe: Object.freeze({
    id: 'ndga_microbe',
    compoundId: 'nordihydroguaiaretic_acid',
    targetId: 'microbe_growth',
    curve: Object.freeze({ ec50: 0.45, emax: 0.8, toxicOnset: 0.7 }),
    window: Object.freeze([0.4, 0.65]),
    organRisk: 'liver_toxicity',
    failureModes: Object.freeze(['impure_sample', 'dose_too_low', 'dose_too_high']),
  }),
  ndga_liver: Object.freeze({
    id: 'ndga_liver',
    compoundId: 'nordihydroguaiaretic_acid',
    targetId: 'liver_stress',
    curve: Object.freeze({ ec50: 0.85, emax: 1, toxicOnset: 0.7 }),
    window: null,
    noWindowReason: 'This is the harm readout. There is no useful amount of liver stress.',
    organRisk: 'liver_toxicity',
    failureModes: Object.freeze([]),
  }),
});

/** A sample must be at least this pure to give a steady reading. */
export const ASSAY_MIN_PURITY = 0.7;

/** How sharply the effect rises around ec50 (curve shape only). */
const HILL = 4;

/** The helpful effect at a dose, 0..emax. */
export function effectAt(curve, dose) {
  const d = Math.max(0, Math.min(1, dose));
  if (d === 0) return 0;
  const a = d ** HILL;
  return curve.emax * (a / (curve.ec50 ** HILL + a));
}

/** The harm at a dose: none below toxicOnset, rising to 1 at the top. */
export function harmAt(curve, dose) {
  const d = Math.max(0, Math.min(1, dose));
  if (d <= curve.toxicOnset) return 0;
  return (d - curve.toxicOnset) / (1 - curve.toxicOnset);
}

/**
 * Judge one dose on one assay.
 * Returns { ok, failure, effect, harm, inWindow }.
 */
export function judgeDose(assayId, { dose, purity = 1 } = {}) {
  const assay = ASSAYS[assayId];
  if (!assay) return { ok: false, failure: null, effect: 0, harm: 0, inWindow: false };
  const effect = effectAt(assay.curve, dose);
  const harm = harmAt(assay.curve, dose);
  if (purity < ASSAY_MIN_PURITY) return { ok: false, failure: 'impure_sample', effect, harm, inWindow: false };
  if (!assay.window) return { ok: harm === 0, failure: harm > 0 ? 'dose_too_high' : null, effect, harm, inWindow: false };
  const [low, high] = assay.window;
  if (dose < low) return { ok: false, failure: 'dose_too_low', effect, harm, inWindow: false };
  if (dose > high) return { ok: false, failure: 'dose_too_high', effect, harm, inWindow: false };
  return { ok: true, failure: null, effect, harm, inWindow: true };
}

/** Observations the bench may push (biology-substrate.md, Stage 1). */
export const BENCH_OBSERVATIONS = Object.freeze({
  fractionMade: 'creosote_lignan_fraction_made',
  windowFound: 'creosote_dose_window_found',
});

// ── Named compounds allowed on screen ───────────────────────────────────────

/**
 * The only real compound names that may appear on instrument glass, an
 * identify card or a pathway node. Ten, by the owner's cap; adding an
 * eleventh needs the owner. No ephedrine, no pseudoephedrine.
 *
 * `smiles` is copied from the PubChem record whose compound id (CID)
 * is given; none was written by hand. `structure` is a drawing made
 * once from that string by scripts/chem/render_compound_structures.py
 * and committed, so the game loads a file and never the network.
 */
export const ONSCREEN_COMPOUNDS = Object.freeze([
  Object.freeze({
    id: 'nordihydroguaiaretic_acid',
    label: 'NDGA',
    fullName: 'Nordihydroguaiaretic acid',
    plant: 'creosote',
    formula: 'C18H22O4',
    pubchemCid: 4534,
    smiles: 'CC(CC1=CC(=C(C=C1)O)O)C(C)CC2=CC(=C(C=C2)O)O',
    structure: '/assets/game/act1/compounds/nordihydroguaiaretic_acid.svg',
    note: 'A creosote lignan. The Act 1 teaching compound.',
  }),
  Object.freeze({
    id: 'larreatricin',
    label: 'Larreatricin',
    fullName: 'Larreatricin',
    plant: 'creosote',
    formula: 'C18H20O3',
    pubchemCid: 14213223,
    smiles: 'C[C@@H]1[C@@H]([C@@H](O[C@H]1C2=CC=C(C=C2)O)C3=CC=C(C=C3)O)C',
    structure: '/assets/game/act1/compounds/larreatricin.svg',
    note: 'A creosote lignan the plant makes on its way to NDGA.',
  }),
  Object.freeze({
    id: 'methyleugenol',
    label: 'Methyleugenol',
    fullName: 'Methyleugenol',
    plant: 'yerba_mansa',
    formula: 'C11H14O2',
    pubchemCid: 7127,
    smiles: 'COC1=C(C=C(C=C1)CC=C)OC',
    structure: '/assets/game/act1/compounds/methyleugenol.svg',
    note: 'One part of yerba mansa root oil. Often plentiful; not "the" active part.',
  }),
  Object.freeze({
    id: 'elemicin',
    label: 'Elemicin',
    fullName: 'Elemicin',
    plant: 'yerba_mansa',
    formula: 'C12H16O3',
    pubchemCid: 10248,
    smiles: 'COC1=CC(=CC(=C1OC)OC)CC=C',
    structure: '/assets/game/act1/compounds/elemicin.svg',
    note: 'One part of yerba mansa root oil. How much there is varies from plant to plant.',
  }),
  Object.freeze({
    id: 'thymol',
    label: 'Thymol',
    fullName: 'Thymol',
    plant: 'yerba_mansa',
    formula: 'C10H14O',
    pubchemCid: 6989,
    smiles: 'CC1=CC(=C(C=C1)C(C)C)O',
    structure: '/assets/game/act1/compounds/thymol.svg',
    note: 'One part of yerba mansa root oil.',
  }),
  Object.freeze({
    id: 'alpha_pinene',
    label: 'Alpha-pinene',
    fullName: 'alpha-Pinene',
    plant: 'desert_lavender',
    formula: 'C10H16',
    pubchemCid: 6654,
    smiles: 'CC1=CCC2CC1C2(C)C',
    structure: '/assets/game/act1/compounds/alpha_pinene.svg',
    note: 'A scent compound in desert lavender oil.',
  }),
  Object.freeze({
    id: 'limonene',
    label: 'Limonene',
    fullName: 'Limonene',
    plant: 'desert_lavender',
    formula: 'C10H16',
    pubchemCid: 22311,
    smiles: 'CC1=CCC(CC1)C(=C)C',
    structure: '/assets/game/act1/compounds/limonene.svg',
    note: 'A scent compound in desert lavender oil.',
  }),
  Object.freeze({
    id: 'cellulose_unit',
    label: 'Cellulose repeating unit',
    fullName: 'Cellulose repeating unit (drawn as cellobiose)',
    plant: 'yucca',
    formula: 'C12H22O11',
    pubchemCid: 439178,
    smiles: 'C([C@@H]1[C@H]([C@@H]([C@H]([C@@H](O1)O[C@@H]2[C@H](OC([C@@H]([C@H]2O)O)O)CO)O)O)O)O',
    structure: '/assets/game/act1/compounds/cellulose_unit.svg',
    note: 'Two sugar rings joined the way cellulose joins them. This piece repeats along the fibre; it is a repeating unit, not a free sugar.',
  }),
  Object.freeze({
    id: 'coniferyl_alcohol',
    label: 'Coniferyl alcohol',
    fullName: 'Coniferyl alcohol',
    plant: 'yucca',
    formula: 'C10H12O3',
    pubchemCid: 1549095,
    smiles: 'COC1=C(C=CC(=C1)/C=C/CO)O',
    structure: '/assets/game/act1/compounds/coniferyl_alcohol.svg',
    note: 'A building block of lignin.',
  }),
  Object.freeze({
    id: 'jojoba_wax_ester',
    label: 'A jojoba wax ester',
    fullName: 'Erucyl gondoate (an example jojoba wax ester)',
    plant: 'jojoba',
    formula: 'C42H80O2',
    pubchemCid: 72941623,
    smiles: 'CCCCCCCC/C=C\\CCCCCCCCCCCCOC(=O)CCCCCCCCC/C=C\\CCCCCCCC',
    structure: '/assets/game/act1/compounds/jojoba_wax_ester.svg',
    note: 'One example of the wax esters in jojoba oil. Jojoba makes a family of these, not one molecule.',
  }),
]);

/** Is this compound allowed to be named on screen? */
export function isOnscreenCompound(compoundId) {
  return ONSCREEN_COMPOUNDS.some((c) => c.id === compoundId);
}

/** The on-screen record for a compound, or null (then it stays "a mix"). */
export function getOnscreenCompound(compoundId) {
  return ONSCREEN_COMPOUNDS.find((c) => c.id === compoundId) || null;
}

/**
 * What to call a compound on screen: its short name if it is on the
 * allow-list, otherwise "a mix". Use this, never a compound's own
 * label, for anything a child reads on the bench.
 */
export function onscreenName(compoundId) {
  return getOnscreenCompound(compoundId)?.label || 'a mix';
}
