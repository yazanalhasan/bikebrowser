// Bio bench brief, Phase B: the data behind the Act 1 instruments, and
// the safety rules that data has to keep.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

import { PLANTS, COMPOUNDS } from '../src/renderer/game/data/plantChemistry.js';
import ITEMS from '../src/renderer/game/data/items.js';
import { extractChemicals } from '../src/renderer/game/systems/chemistrySystem.js';
import { FEATURES, checkFeatureFlags, isFeatureOn } from '../src/renderer/game/data/featureFlags.js';
import {
  ASSAYS, ASSAY_MIN_PURITY, ASSAY_TARGETS, BENCH_OBSERVATIONS, CHROMATOGRAMS, EXTRACTION_SPECS,
  FAILURE_MODES, FINGERPRINTS, HEAT_BANDS, ONSCREEN_COMPOUNDS, SOLVENT_CLASSES, effectAt,
  getOnscreenCompound, harmAt, isOnscreenCompound, judgeBand, judgeDose, judgeExtraction,
  judgeFingerprint, onscreenName,
} from '../src/renderer/game/data/pharmacodynamics.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const TEN = [
  'nordihydroguaiaretic_acid', 'larreatricin', 'methyleugenol', 'elemicin', 'thymol',
  'alpha_pinene', 'limonene', 'cellulose_unit', 'coniferyl_alcohol', 'jojoba_wax_ester',
];

// ── Shared ids ─────────────────────────────────────────────────────────────

test('every compound id used in a plant part exists in COMPOUNDS', () => {
  const missing = [];
  for (const plant of Object.values(PLANTS)) {
    for (const [partKey, part] of Object.entries(plant.parts)) {
      for (const id of part.chemistry) {
        if (!COMPOUNDS[id]) missing.push(`${plant.id}.${partKey}: ${id}`);
      }
    }
  }
  assert.deepEqual(missing, []);
  for (const [id, c] of Object.entries(COMPOUNDS)) assert.equal(c.id, id);
});

test('NDGA is a real compound record, with the liver risk, on creosote', () => {
  const ndga = COMPOUNDS.nordihydroguaiaretic_acid;
  assert.equal(ndga.label, 'NDGA');
  assert.equal(ndga.organRisk, 'liver_toxicity');
  assert.ok(PLANTS.creosote.parts.resin.chemistry.includes('nordihydroguaiaretic_acid'));
  assert.ok(PLANTS.creosote.parts.leaves.chemistry.includes('nordihydroguaiaretic_acid'));
});

test('the three Act 1 forage plants are in the chemistry table, honestly', () => {
  for (const id of ['ephedra', 'yerba_mansa', 'desert_lavender']) assert.equal(PLANTS[id].id, id);
  // Yerba mansa: a mixture with chemotypes, no single active part.
  const root_ = PLANTS.yerba_mansa.parts.root;
  assert.deepEqual(root_.chemistry, ['methyleugenol', 'elemicin', 'thymol']);
  assert.ok(root_.chemotypes.length >= 2);
  for (const type of root_.chemotypes) assert.ok(root_.chemistry.includes(type.leads));
  // Desert lavender: an oil mix.
  assert.deepEqual(PLANTS.desert_lavender.parts.flowers.chemistry, ['alpha_pinene', 'limonene']);
  // Food stays food.
  assert.deepEqual(PLANTS.mesquite.parts.pods.chemistry, ['sugars', 'protein', 'fiber']);
  assert.ok(PLANTS.jojoba.parts.seeds.chemistry.includes('wax_esters'));
  // The part ids are the inventory item ids.
  assert.ok(ITEMS[PLANTS.ephedra.parts.stems.id]);
  assert.ok(ITEMS[PLANTS.yerba_mansa.parts.root.id]);
  assert.ok(ITEMS[PLANTS.desert_lavender.parts.flowers.id]);
});

test('North American ephedra has no ephedrine: not on the plant, not as a compound, not as a yield', () => {
  assert.equal(PLANTS.ephedra.ephedrine_alkaloids.present, false);
  const everything = JSON.stringify({ PLANTS: { ...PLANTS, ephedra: { ...PLANTS.ephedra, ephedrine_alkaloids: undefined } }, COMPOUNDS });
  assert.equal(/"(pseudo)?ephedrine"/.test(everything), false);
  assert.equal(COMPOUNDS.ephedrine, undefined);
  assert.equal(COMPOUNDS.pseudoephedrine, undefined);
  for (const part of Object.values(PLANTS.ephedra.parts)) {
    assert.equal(part.chemistry.some((c) => /ephedrine/.test(c)), false);
  }
  for (const spec of Object.values(EXTRACTION_SPECS)) {
    assert.notEqual(spec.plantId, 'ephedra', 'there is no extraction of ephedra');
    assert.equal(spec.yields.some((y) => /ephedrine/.test(y.compoundId)), false);
  }
  const bench = read('src/renderer/game/data/pharmacodynamics.js');
  assert.equal(/compoundId: '[^']*ephedrine/.test(bench), false);
});

test('the battery pipeline gives what it gave before the new records were added', () => {
  // Before: the resin's NDGA had no record and was skipped. It still is.
  const resin = extractChemicals('creosote', 'resin').chemicals.map((c) => c.id || c.compoundId || c.name);
  assert.equal(resin.length, 2, 'hydrocarbons and phenolic compounds, as before');
  assert.equal(extractChemicals('mesquite', 'pods').chemicals.length, 0, 'pods had no records before');
  assert.equal(extractChemicals('creosote', 'leaves').chemicals.length, 0);
  assert.equal(extractChemicals('agave', 'fiber').chemicals.length, 2);
  for (const id of ['nordihydroguaiaretic_acid', 'sugars', 'thymol']) assert.equal(COMPOUNDS[id].pipeline, false);
  assert.equal(COMPOUNDS.cellulose.pipeline, undefined);
});

// ── Solvents, extraction ───────────────────────────────────────────────────

test('solvent classes are only water, oil and alcohol-like, and no reagent is named', () => {
  assert.deepEqual(Object.keys(SOLVENT_CLASSES).sort(), ['alcohol_like', 'oil', 'water']);
  assert.deepEqual(HEAT_BANDS, ['cool', 'warm', 'hot']);
  for (const spec of Object.values(EXTRACTION_SPECS)) {
    assert.ok(SOLVENT_CLASSES[spec.solventClass], spec.id);
    assert.ok(HEAT_BANDS.includes(spec.heatBand), spec.id);
  }
  const bench = read('src/renderer/game/data/pharmacodynamics.js').toLowerCase();
  for (const reagent of ['ethanol', 'methanol', 'acetone', 'hexane', 'chloroform', 'ether', 'isopropyl',
    'dichloromethane', 'toluene', 'acid wash', 'lye', 'naoh', 'hcl']) {
    assert.equal(new RegExp(`\\b${reagent}\\b`).test(bench), false, `a real reagent is named: ${reagent}`);
  }
});

test('extraction: the spec is consistent, and each way to fail is declared and reachable', () => {
  const spec = EXTRACTION_SPECS.creosote_leaf_extract;
  const part = PLANTS[spec.plantId].parts[spec.partId];
  assert.equal(part.id, spec.inputItem);
  assert.ok(ITEMS[spec.inputItem] && ITEMS[spec.outputItem]);
  for (const y of spec.yields) {
    assert.ok(COMPOUNDS[y.compoundId], y.compoundId);
    assert.ok(part.chemistry.includes(y.compoundId), `${y.compoundId} is not in that part`);
    assert.ok(y.amount > 0 && y.amount <= 1);
  }
  const good = { partId: 'leaves', solventClass: 'alcohol_like', heatBand: 'warm' };
  assert.deepEqual(judgeExtraction(spec.id, good), { ok: true, failure: null, item: 'creosote_crude_extract' });
  assert.equal(judgeExtraction(spec.id, { ...good, heatBand: 'cool' }).ok, true);
  assert.equal(judgeExtraction(spec.id, { ...good, solventClass: 'water' }).failure, 'wrong_solvent');
  assert.equal(judgeExtraction(spec.id, { ...good, heatBand: 'hot' }).failure, 'too_hot');
  assert.equal(judgeExtraction(spec.id, { ...good, partId: 'resin' }).failure, 'wrong_part');
  assert.deepEqual([...spec.failureModes].sort(), ['too_hot', 'wrong_part', 'wrong_solvent']);
  assert.equal(judgeExtraction('nope', good).ok, false);
});

// ── Chromatography, fingerprints ───────────────────────────────────────────

test('chromatography: bands are in range, one band is the target, smear and wrong band are reachable', () => {
  for (const run of Object.values(CHROMATOGRAMS)) {
    assert.ok(['paper', 'column'].includes(run.method));
    assert.ok(ITEMS[run.sampleId] && ITEMS[run.outputItem]);
    for (const band of run.bands) {
      assert.ok(band.rf >= 0 && band.rf <= 1 && band.purity >= 0 && band.purity <= 1);
      assert.match(band.color, /^#[0-9a-f]{6}$/);
      for (const id of band.compoundIds) assert.ok(COMPOUNDS[id], id);
    }
    assert.equal(run.bands.filter((b) => b.compoundIds.includes(run.targetCompoundId)).length, 1);
    const rfs = run.bands.map((b) => b.rf);
    assert.deepEqual(rfs, [...rfs].sort((a, b) => a - b));
  }
  const id = 'creosote_crude_extract';
  const ok = judgeBand(id, { bandIndex: 1, load: 0.4 });
  assert.equal(ok.ok, true);
  assert.equal(ok.item, 'creosote_lignan_fraction');
  assert.ok(ok.purity >= ASSAY_MIN_PURITY, 'the cut band is pure enough to assay');
  assert.equal(judgeBand(id, { bandIndex: 0, load: 0.4 }).failure, 'wrong_band');
  assert.equal(judgeBand(id, { bandIndex: 1, load: 0.9 }).failure, 'smear');
  assert.equal(judgeBand(id, { bandIndex: 9, load: 0.1 }).failure, 'wrong_band');
});

test('fingerprints: patterns are game shapes in 0..1, distinct, for named compounds only', () => {
  const seen = new Set();
  for (const [id, f] of Object.entries(FINGERPRINTS)) {
    assert.equal(f.compoundId, id);
    assert.ok(isOnscreenCompound(id), `${id} is shown by name, so it must be on the allow-list`);
    assert.equal(f.peakPattern.length, 8);
    for (const p of f.peakPattern) assert.ok(p >= 0 && p <= 1);
    assert.ok(f.uvHue >= 0 && f.uvHue <= 1);
    const key = f.peakPattern.join(',');
    assert.equal(seen.has(key), false, 'two compounds share a pattern');
    seen.add(key);
  }
  const a = 'nordihydroguaiaretic_acid';
  assert.equal(judgeFingerprint({ purity: 0.85, pickedCompoundId: a, actualCompoundId: a }).ok, true);
  assert.equal(judgeFingerprint({ purity: 0.5, pickedCompoundId: a, actualCompoundId: a }).failure, 'mixed_fingerprint');
  assert.equal(judgeFingerprint({ purity: 0.9, pickedCompoundId: 'larreatricin', actualCompoundId: a }).ok, false);
});

// ── Assays ─────────────────────────────────────────────────────────────────

test('every assay names a real compound and target, with a window inside 0..1 that ends before harm', () => {
  for (const assay of Object.values(ASSAYS)) {
    assert.ok(COMPOUNDS[assay.compoundId], assay.id);
    assert.ok(ASSAY_TARGETS[assay.targetId], assay.id);
    const { ec50, emax, toxicOnset } = assay.curve;
    for (const n of [ec50, emax, toxicOnset]) assert.ok(n >= 0 && n <= 1, `${assay.id}: ${n}`);
    if (assay.window) {
      const [low, high] = assay.window;
      assert.ok(low >= 0 && high <= 1 && low < high, assay.id);
      assert.ok(toxicOnset >= high, `${assay.id}: harm starts inside the useful window`);
    } else {
      assert.ok(typeof assay.noWindowReason === 'string' && assay.noWindowReason.length > 20, `${assay.id} has no window and does not say why`);
    }
  }
  // The brief's own example, to the number.
  assert.deepEqual(ASSAYS.ndga_inflammation.curve, { ec50: 0.4, emax: 0.9, toxicOnset: 0.7 });
  assert.deepEqual(ASSAYS.ndga_inflammation.window, [0.35, 0.65]);
  assert.equal(ASSAYS.ndga_inflammation.organRisk, 'liver_toxicity');
  assert.deepEqual(Object.keys(ASSAY_TARGETS).sort(), ['inflammation_marker', 'liver_stress', 'microbe_growth']);
});

test('the same compound helps and harms: too little, a useful window, then too much', () => {
  const id = 'ndga_inflammation';
  const { curve } = ASSAYS[id];
  // The curve rises with dose and never passes its ceiling.
  let last = -1;
  for (let d = 0; d <= 1.0001; d += 0.05) {
    const e = effectAt(curve, d);
    assert.ok(e >= last && e <= curve.emax + 1e-9);
    last = e;
  }
  assert.ok(Math.abs(effectAt(curve, curve.ec50) - curve.emax / 2) < 1e-9, 'half the best effect at ec50');
  assert.equal(harmAt(curve, 0.7), 0);
  assert.ok(harmAt(curve, 0.85) > 0 && harmAt(curve, 1) === 1);

  assert.equal(judgeDose(id, { dose: 0.1 }).failure, 'dose_too_low');
  const good = judgeDose(id, { dose: 0.5 });
  assert.deepEqual([good.ok, good.failure, good.inWindow, good.harm], [true, null, true, 0]);
  assert.ok(good.effect > 0.5);
  const over = judgeDose(id, { dose: 0.9 });
  assert.equal(over.failure, 'dose_too_high');
  assert.ok(over.harm > 0, 'the liver warning is on');
  assert.equal(judgeDose(id, { dose: 0.5, purity: 0.4 }).failure, 'impure_sample');
  assert.equal(judgeDose('ndga_liver', { dose: 0.5 }).ok, true);
  assert.equal(judgeDose('ndga_liver', { dose: 0.9 }).failure, 'dose_too_high');
});

// ── Failure messages ───────────────────────────────────────────────────────

test('every failure mode has a kid message with nothing a person could follow as a recipe', () => {
  const required = ['wrong_solvent', 'too_hot', 'wrong_part', 'smear', 'wrong_band', 'mixed_fingerprint',
    'dose_too_low', 'dose_too_high', 'impure_sample'];
  assert.deepEqual(Object.keys(FAILURE_MODES).sort(), [...required].sort());
  for (const [id, mode] of Object.entries(FAILURE_MODES)) {
    assert.equal(mode.id, id);
    assert.ok(mode.message.length >= 20 && /[.!]$/.test(mode.message), id);
    assert.equal(/\d/.test(mode.message), false, `${id}: a digit in a failure message`);
    assert.equal(/\b(ml|mL|litre|liter|gram|degrees?|celsius|fahrenheit|percent|minutes?|hours?)\b|[%°]/.test(mode.message), false, id);
    // Plain speech: no symbols for text-to-speech to trip on.
    assert.match(mode.message, /^[A-Za-z' ,.]+$/, id);
  }
  // Each station's declared failures are real modes.
  const declared = [
    ...Object.values(EXTRACTION_SPECS), ...Object.values(CHROMATOGRAMS), ...Object.values(ASSAYS),
  ].flatMap((s) => s.failureModes);
  for (const id of declared) assert.ok(FAILURE_MODES[id], id);
  // The brief's four example lines, word for word.
  assert.equal(FAILURE_MODES.wrong_solvent.message, "The flask stayed pale. That liquid did not dissolve this plant's useful part.");
  assert.equal(FAILURE_MODES.smear.message, 'The bands ran together. The sample was too heavy for the paper.');
  assert.equal(FAILURE_MODES.dose_too_low.message, 'Nothing changed. That amount was too small.');
  assert.equal(FAILURE_MODES.dose_too_high.message, 'The liver warning lit up. The same amount that helped a little is now too much.');
});

test('no player-facing line in the bench data prints a quantity', () => {
  const lines = [
    ...Object.values(FAILURE_MODES).map((m) => m.message),
    ...ONSCREEN_COMPOUNDS.map((c) => c.note),
    ...Object.values(ASSAY_TARGETS).map((t) => t.label),
    ...Object.values(SOLVENT_CLASSES).map((s) => s.label),
    ASSAYS.ndga_liver.noWindowReason,
    ITEMS.creosote_crude_extract.description, ITEMS.creosote_lignan_fraction.description,
  ];
  for (const line of lines) {
    assert.equal(/\d+\s*(ml|mL|l|g|mg|kg|c|f|%|°)\b|\d+\s*degrees|heat to|add \d/i.test(line), false, line);
  }
});

// ── New items ──────────────────────────────────────────────────────────────

test('the two bench items exist, stack, and carry no emoji stand-in', () => {
  for (const id of ['creosote_crude_extract', 'creosote_lignan_fraction']) {
    const item = ITEMS[id];
    assert.equal(item.id, id);
    assert.equal(item.stackable, true);
    assert.equal(item.plantSource, 'creosote');
    assert.equal('icon' in item, false, `${id} must not get an emoji icon`);
    assert.equal(/soak for|heat|boil|filter|\d/.test(item.description), false, 'a description names the idea, not a protocol');
  }
  assert.deepEqual(BENCH_OBSERVATIONS, {
    fractionMade: 'creosote_lignan_fraction_made', windowFound: 'creosote_dose_window_found',
  });
});

// ── Feature flags ──────────────────────────────────────────────────────────

test('both flags ship off', () => {
  assert.equal(FEATURES.molecularBioBench, false);
  assert.equal(FEATURES.dirtySpringRequiresTestedFraction, false);
  assert.equal(isFeatureOn('molecularBioBench'), false);
  assert.equal(isFeatureOn('not_a_flag'), false);
  assert.throws(() => { FEATURES.molecularBioBench = true; }, TypeError);
});

test('Dirty Spring can never ask for the fraction while the bench is off', () => {
  assert.deepEqual(checkFeatureFlags(), []);
  assert.deepEqual(checkFeatureFlags({ molecularBioBench: true, dirtySpringRequiresTestedFraction: true }), []);
  assert.deepEqual(checkFeatureFlags({ molecularBioBench: true, dirtySpringRequiresTestedFraction: false }), []);
  assert.equal(checkFeatureFlags({ molecularBioBench: false, dirtySpringRequiresTestedFraction: true }).length, 1);
  // The spring still takes raw leaves today.
  assert.match(read('src/renderer/game/data/obstacles.js'), /items: \['creosote_leaves', 'creosote_resin', 'yerba_mansa_root'\]/);
});

// ── The ten names ──────────────────────────────────────────────────────────

test('exactly the ten approved compounds may be named on screen, and ephedrine is not one', () => {
  assert.ok(ONSCREEN_COMPOUNDS.length <= 10);
  assert.deepEqual(ONSCREEN_COMPOUNDS.map((c) => c.id), TEN);
  for (const c of ONSCREEN_COMPOUNDS) {
    assert.equal(/ephedrine/i.test(`${c.id} ${c.label} ${c.fullName} ${c.note}`), false);
  }
  assert.equal(isOnscreenCompound('ephedrine'), false);
  assert.equal(isOnscreenCompound('pseudoephedrine'), false);
  assert.equal(onscreenName('thymol'), 'Thymol');
  assert.equal(onscreenName('phenols'), 'a mix');
  assert.equal(onscreenName('ephedrine'), 'a mix');
  assert.equal(getOnscreenCompound('waxes'), null);
  // The two that are labelled as stand-ins say so.
  assert.match(getOnscreenCompound('cellulose_unit').note, /repeating unit, not a free sugar/);
  assert.match(getOnscreenCompound('jojoba_wax_ester').note, /^One example/);
});

test('every named compound has a SMILES string from a PubChem record and a committed structure', () => {
  const made = JSON.parse(read('public/assets/game/act1/compounds/structures.json'));
  const byId = Object.fromEntries(made.structures.map((s) => [s.id, s]));
  for (const c of ONSCREEN_COMPOUNDS) {
    assert.ok(typeof c.smiles === 'string' && c.smiles.length >= 8, c.id);
    assert.ok(Number.isInteger(c.pubchemCid) && c.pubchemCid > 0, c.id);
    assert.match(c.formula, /^C\d+H\d+(O\d*)?$/, c.id);
    assert.equal(c.structure, `/assets/game/act1/compounds/${c.id}.svg`);
    const file = new URL(`public${c.structure}`, root);
    assert.ok(existsSync(file), `${c.structure} is not committed`);
    const svg = readFileSync(file, 'utf8');
    assert.match(svg, /<svg[^>]*viewBox=/);
    // The drawing on disk is the one made from this SMILES string.
    const record = byId[c.id];
    assert.equal(record.smiles, c.smiles, `${c.id}: the drawing was made from a different SMILES`);
    assert.equal(record.formula, c.formula);
    assert.equal(record.pubchemCid, c.pubchemCid);
    assert.equal(createHash('sha256').update(svg.replace(/\r\n/g, '\n')).digest('hex'), record.sha256, `${c.id}.svg was changed by hand`);
  }
  const files = readdirSync(new URL('public/assets/game/act1/compounds/', root)).filter((f) => f.endsWith('.svg'));
  assert.deepEqual(files.sort(), TEN.map((id) => `${id}.svg`).sort(), 'a structure file with no allow-list entry');
});

test('structures load from files: nothing in the data or the drawings reaches the network', () => {
  for (const file of ['pharmacodynamics.js', 'reactions.js', 'featureFlags.js']) {
    const src = read(`src/renderer/game/data/${file}`);
    for (const banned of ['http', 'https', 'fetch(', 'WebSocket', 'XMLHttpRequest', 'import(']) {
      assert.equal(src.includes(banned), false, `${file} contains ${banned}`);
    }
  }
  for (const c of ONSCREEN_COMPOUNDS) {
    const svg = read(`public${c.structure}`);
    // The SVG namespace is a name, not a request. Nothing else may look like a link.
    const links = (svg.match(/https?:\/\/[^'"\s>]+/g) || []).filter((u) => u !== 'http://www.w3.org/2000/svg');
    assert.deepEqual(links, [], c.id);
    for (const banned of ['<script', '<image', 'href', '@import', 'url(']) {
      assert.equal(svg.includes(banned), false, `${c.id}.svg contains ${banned}`);
    }
  }
});
