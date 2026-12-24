/**
 * Biology Workbench - the single carry-forward workbench (arc.md section 4
 * "Biology Workbench": one workbench, three modes; arc.md section 8.6).
 *
 * This module is the public surface of that one workbench
 * (systems/biology/index.js). The Act 2 molecular lab steps of the biology
 * quest chain are operations of this same workbench, not a second lab:
 *
 *   extract_dna / extract_dna_step             -> dna_extracted
 *   understand_expression / extract_rna_step    -> rna_extracted
 *   understand_expression / simulate_expression -> expression_simulated
 *   engineer_bacteria / insert_gene             -> gene_inserted
 *   engineer_bacteria / run_production          -> bio_production_complete
 *   bio_battery_integration / produce_bio_electrolyte -> bio_electrolyte_created
 *
 * Parametric controls. Each operation exposes adjustable dials or choices
 * (temperature, pH, promoter strength, inducer, plasmid, trait, nutrients,
 * incubation time, salt concentration, mixing). A setting outside the
 * working range does not record the observation: it returns diagnostic,
 * kid-safe feedback that says which dial is off and which way to move it
 * (failure is curriculum, arc.md section 2). Optimal settings run the
 * existing pure biology systems and record the step's observation in
 * state.observations, which is what advanceQuest checks for an observe step.
 *
 * Stage gating. These controls do NOT write state.biology.unlockedStage.
 * The Stage 2 unlock trigger is an open question (arc.md section 6,
 * biology-substrate.md section 15.1), so the workbench leaves the stage
 * exactly as the save has it until Dr. Yazan rules on that trigger.
 *
 * Primitive declarations (arc.md section 8.1):
 * - Consults: Act 1 completion (evaluateAct1 through questAvailability),
 *   the active quest step (data/quests.js), inventory samples, state.bio
 *   (extracted molecules, constructs, organisms, productions), and the
 *   parameter settings chosen on the workbench. It reads no biome string
 *   and no culture-specific data.
 * - Updates: state.bio (cloned, never aliased), state.observations, and
 *   state.biology.workbenchTrials (a short per-operation trial log appended
 *   to the existing biology slice). It never writes unlockedStage, quest
 *   completion, ecology state, or discovery state.
 * - Scales: the same operation table (dials with a working range and
 *   diagnostic low/high feedback) can hold Stage 2 organism-design trials
 *   and Stage 3 simulation inputs later as data additions, with no
 *   Act-specific code fork.
 *
 * Rules:
 * - Refuses unless Act 2 is reached (Act 1 complete), so Act 1 never sees it.
 * - Only acts when the matching observe step is the active quest step.
 * - Needs the sample the quest asked the child to collect.
 * - Pure: returns a new state and never mutates its input.
 * - Universal science only (arc.md sections 4 and 8).
 *
 * No scene imports. The live UI that calls this is
 * src/renderer/game/components/BiologyWorkbenchModal.jsx, mounted by
 * GameContainer.jsx.
 */

export * from './index.js';

import { isAct2BiologyUnlocked } from '../../data/questAvailability.js';
import { collectSample, extractDNA, extractRNA, simulateExpression } from '../biologySystem.js';
import {
  createConstruct, insertGene, createOrganism, runProductionCycle, convertProductsToChemicals,
} from '../geneticEngineering.js';
import { createElectrolyte } from '../batteryChemistry.js';
import { hasItem } from '../inventorySystem.js';
import { ensureBiologyState } from './biologyState.js';
import { advanceQuest, getCurrentStep, syncForageStepWithInventoryDetailed } from '../questSystem.js';
import QUESTS from '../../data/quests.js';

const PLANT_SAMPLE_ITEM = 'bio_sample_agave';
const BACTERIA_SAMPLE_ITEM = 'bio_sample_bacteria';
const ENGINEERING_GENE = 'acid_production';
const MAX_TRIALS_PER_OPERATION = 10;

export const ACT2_BIOLOGY_LAB_ACTIONS = Object.freeze([
  Object.freeze({
    id: 'extract_dna',
    questId: 'extract_dna',
    stepId: 'extract_dna_step',
    observation: 'dna_extracted',
    label: 'Extract DNA',
    requiredItem: PLANT_SAMPLE_ITEM,
  }),
  Object.freeze({
    id: 'extract_rna',
    questId: 'understand_expression',
    stepId: 'extract_rna_step',
    observation: 'rna_extracted',
    label: 'Extract RNA',
    requiredItem: PLANT_SAMPLE_ITEM,
  }),
  Object.freeze({
    id: 'simulate_expression',
    questId: 'understand_expression',
    stepId: 'simulate_expression',
    observation: 'expression_simulated',
    label: 'Simulate gene expression',
    requiredItem: null,
  }),
  Object.freeze({
    id: 'insert_gene',
    questId: 'engineer_bacteria',
    stepId: 'insert_gene',
    observation: 'gene_inserted',
    label: 'Insert the acid production gene',
    requiredItem: BACTERIA_SAMPLE_ITEM,
  }),
  Object.freeze({
    id: 'run_production',
    questId: 'engineer_bacteria',
    stepId: 'run_production',
    observation: 'bio_production_complete',
    label: 'Run a production cycle',
    requiredItem: null,
  }),
  Object.freeze({
    id: 'produce_bio_electrolyte',
    questId: 'bio_battery_integration',
    stepId: 'produce_bio_electrolyte',
    observation: 'bio_electrolyte_created',
    label: 'Make the bio-enhanced electrolyte',
    requiredItem: null,
  }),
]);

const dial = (id, label, unit, min, max, step, initial, low, high, lowText, highText) => Object.freeze({
  id, label, unit, kind: 'range', min, max, step, initial, low, high, lowText, highText,
});
const choice = (id, label, initial, options) => Object.freeze({
  id, label, kind: 'choice', initial, options: Object.freeze(options.map((o) => Object.freeze(o))),
});

/**
 * Adjustable parameters per workbench operation. Living-system parameters
 * live in data (arc.md section 4, workbench discipline), so a new operation
 * or organism is a data addition.
 */
export const WORKBENCH_PARAMETERS = Object.freeze({
  extract_dna: Object.freeze([
    dial('lysisTemperature', 'Lysis temperature', 'C', 20, 95, 1, 25, 50, 65,
      'Too cold: the cell walls stay closed, so the DNA stays trapped inside. Raise the temperature.',
      'Too hot: the heat breaks the DNA strands apart. Lower the temperature.'),
    dial('bufferPh', 'Lysis buffer pH', '', 4, 11, 0.1, 5, 7.5, 8.5,
      'Too acidic: acid damages the DNA. Move the pH up toward neutral.',
      'Too basic: a very basic buffer pulls the two DNA strands apart. Move the pH down toward neutral.'),
  ]),
  extract_rna: Object.freeze([
    dial('extractionTemperature', 'Extraction temperature', 'C', 0, 60, 1, 37, 0, 8,
      'Below freezing is not needed here.',
      'Too warm: RNA breaks down quickly in warmth. Keep it cold, close to ice.'),
    dial('bufferPh', 'Extraction buffer pH', '', 4, 11, 0.1, 9.5, 6.5, 7.5,
      'Too acidic: acid cuts the fragile RNA into pieces. Move the pH up toward neutral.',
      'Too basic: a basic buffer breaks RNA apart. Move the pH down toward neutral.'),
  ]),
  simulate_expression: Object.freeze([
    dial('promoterStrength', 'Promoter strength', '%', 0, 100, 5, 10, 40, 90,
      'The promoter is too weak: almost no RNA is copied from the gene. Turn the promoter strength up.',
      'The promoter is too strong: the cell is overloaded with copies. Turn the promoter strength down a little.'),
    dial('inducerConcentration', 'Inducer concentration', 'mM', 0, 5, 0.1, 0, 0.5, 2,
      'Too little inducer: the gene stays switched off. Add more inducer.',
      'Too much inducer: the extra inducer stresses the cell and expression drops. Use less inducer.'),
  ]),
  insert_gene: Object.freeze([
    choice('plasmid', 'Plasmid carrier', 'none', [
      { value: 'none', label: 'No plasmid', ok: false,
        text: 'Without a plasmid there is nothing to carry the gene into the bacteria. Choose a plasmid.' },
      { value: 'standard_plasmid', label: 'Standard plasmid with antibiotic marker', ok: true },
      { value: 'broken_plasmid', label: 'Damaged plasmid', ok: false,
        text: 'This plasmid is damaged and cannot copy itself inside the bacteria. Choose the standard plasmid.' },
    ]),
    choice('targetTrait', 'Target trait', 'green_glow', [
      { value: 'green_glow', label: 'Green glow', ok: false,
        text: 'The green glow gene makes bacteria glow, but it does not make acid. Choose the acid production trait.' },
      { value: 'acid_production', label: 'Acid production', ok: true },
    ]),
  ]),
  run_production: Object.freeze([
    dial('nutrientLevel', 'Nutrient level', '%', 0, 100, 5, 5, 30, 80,
      'Too few nutrients: the bacteria stop growing and make almost nothing. Add nutrients.',
      'Too many nutrients: the broth gets crowded and waste builds up. Use fewer nutrients.'),
    dial('incubationHours', 'Incubation time', 'h', 1, 72, 1, 2, 12, 48,
      'Too short: the bacteria have not had time to grow and produce. Incubate longer.',
      'Too long: the culture runs out of food and production falls. Use a shorter incubation.'),
  ]),
  produce_bio_electrolyte: Object.freeze([
    dial('saltConcentration', 'Ionic compound concentration', '%', 0, 50, 1, 1, 5, 20,
      'Too dilute: there are too few ions to carry charge, so conductivity stays low. Add more ionic compound.',
      'Too concentrated: the ions crowd each other and move slowly, so conductivity drops. Dilute the mix.'),
    dial('mixingMinutes', 'Mixing time', 'min', 0, 30, 1, 1, 5, 20,
      'Not mixed enough: the ionic compound is not spread evenly yet. Mix longer.',
      'Mixed too long and too hard: air bubbles get trapped in the gel. Mix for less time.'),
  ]),
});

/** Parameter specs for an operation (empty array if unknown). */
export function getWorkbenchParameters(actionId) {
  return Object.hasOwn(WORKBENCH_PARAMETERS, actionId) ? WORKBENCH_PARAMETERS[actionId] : [];
}

/** The starting settings the UI shows: deliberately outside the working range so the child explores. */
export function getInitialWorkbenchSettings(actionId) {
  const out = {};
  for (const p of getWorkbenchParameters(actionId)) out[p.id] = p.initial;
  return out;
}

/** Settings in the middle of every working range (handy for tests and hints). */
export function getOptimalWorkbenchSettings(actionId) {
  const out = {};
  for (const p of getWorkbenchParameters(actionId)) {
    if (p.kind === 'range') out[p.id] = Math.round(((p.low + p.high) / 2) * 10) / 10;
    else out[p.id] = p.options.find((o) => o.ok)?.value;
  }
  return out;
}

/**
 * Evaluate chosen settings against the working ranges.
 * Returns { ok, issues: [{ parameter, status: 'low'|'high'|'missing'|'invalid', message }] }.
 */
export function evaluateWorkbenchParameters(actionId, settings) {
  const specs = getWorkbenchParameters(actionId);
  const given = settings && typeof settings === 'object' ? settings : {};
  const issues = [];
  for (const p of specs) {
    const raw = Object.hasOwn(given, p.id) ? given[p.id] : undefined;
    if (raw === undefined || raw === null || raw === '') {
      issues.push({ parameter: p.id, status: 'missing', message: `Set the ${p.label.toLowerCase()} first.` });
      continue;
    }
    if (p.kind === 'range') {
      const v = Number(raw);
      if (!Number.isFinite(v)) {
        issues.push({ parameter: p.id, status: 'invalid', message: `The ${p.label.toLowerCase()} needs a number.` });
      } else if (v < p.low) {
        issues.push({ parameter: p.id, status: 'low', message: p.lowText });
      } else if (v > p.high) {
        issues.push({ parameter: p.id, status: 'high', message: p.highText });
      }
    } else {
      const opt = p.options.find((o) => o.value === raw);
      if (!opt) issues.push({ parameter: p.id, status: 'invalid', message: `Choose one of the ${p.label.toLowerCase()} options.` });
      else if (!opt.ok) issues.push({ parameter: p.id, status: 'wrong_choice', message: opt.text });
    }
  }
  return { ok: issues.length === 0, issues };
}

/** Is the Biology Workbench's Act 2 lab open for this save? */
export function isAct2BiologyLabAvailable(state) {
  return isAct2BiologyUnlocked(state);
}

function activeStep(state) {
  const active = state?.activeQuest;
  if (!active?.id) return null;
  return { questId: active.id, stepIndex: active.stepIndex ?? 0 };
}

/**
 * The workbench operation for the active quest step, or null when the
 * active step is not one of the six biology lab steps.
 */
export function getAct2BiologyLabActionForStep(state) {
  const active = activeStep(state);
  if (!active) return null;
  const stepId = QUESTS[active.questId]?.steps?.[active.stepIndex]?.id;
  if (!stepId) return null;
  return ACT2_BIOLOGY_LAB_ACTIONS.find((a) => a.questId === active.questId && a.stepId === stepId) || null;
}

function skill(state) {
  const s = Number(state?.skills?.biology);
  return Number.isFinite(s) && s >= 1 ? s : 1;
}

function cloneBio(state) {
  const bio = state?.bio && typeof state.bio === 'object' ? state.bio : {};
  return {
    samples: Array.isArray(bio.samples) ? [...bio.samples] : [],
    extracted: Array.isArray(bio.extracted) ? [...bio.extracted] : [],
    constructs: Array.isArray(bio.constructs) ? [...bio.constructs] : [],
    organisms: Array.isArray(bio.organisms) ? [...bio.organisms] : [],
    productions: Array.isArray(bio.productions) ? [...bio.productions] : [],
  };
}

function fail(state, reason, message, extra = {}) {
  return { state, ok: false, reason, message, observation: null, ...extra };
}

function latest(list, predicate) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (predicate(list[i])) return list[i];
  }
  return null;
}

function freshPlantSample(state) {
  return collectSample('agave_tissue', skill(state)).sample;
}

function withTrial(base, actionId, settings, outcome) {
  const biology = { ...ensureBiologyState({ biology: base.biology ? { ...base.biology } : undefined }) };
  const trials = biology.workbenchTrials && typeof biology.workbenchTrials === 'object' ? biology.workbenchTrials : {};
  const prev = Array.isArray(trials[actionId]) ? trials[actionId] : [];
  const entry = { settings: settings && typeof settings === 'object' ? { ...settings } : {}, outcome };
  biology.workbenchTrials = { ...trials, [actionId]: [...prev, entry].slice(-MAX_TRIALS_PER_OPERATION) };
  return biology;
}

/** Run one workbench operation with the chosen parameter settings. */
export function runAct2BiologyLabAction(state, actionId, settings) {
  const base = state && typeof state === 'object' ? state : {};
  const action = ACT2_BIOLOGY_LAB_ACTIONS.find((a) => a.id === actionId);
  if (!action) return fail(state, 'unknown_action', 'That lab action does not exist.');
  if (!isAct2BiologyLabAvailable(base)) {
    return fail(state, 'act2_locked', 'The Biology Workbench lab opens in Act 2.');
  }
  const forStep = getAct2BiologyLabActionForStep(base);
  if (!forStep || forStep.id !== action.id) {
    return fail(state, 'wrong_step', 'This lab step is not the current quest step.');
  }
  if (action.requiredItem && !hasItem(base.inventory || [], action.requiredItem)) {
    return fail(state, 'missing_sample', 'Collect the sample this step asks for first.');
  }

  const bio = cloneBio(base);
  const observations = Array.isArray(base.observations) ? base.observations : [];

  // Earlier lab work must exist before later steps can run.
  if (action.id === 'simulate_expression' && !latest(bio.extracted, (m) => m?.type === 'DNA')) {
    return fail(state, 'missing_dna', 'Extract DNA first, then simulate how the cell reads it.');
  }
  if (action.id === 'run_production' && !latest(bio.organisms, (o) => o?.genes?.includes(ENGINEERING_GENE))) {
    return fail(state, 'missing_organism', 'Insert the gene into bacteria first.');
  }
  if (action.id === 'produce_bio_electrolyte' && bio.productions.length === 0) {
    return fail(state, 'missing_products', 'Run a production cycle with your engineered bacteria first.');
  }

  const verdict = evaluateWorkbenchParameters(action.id, settings);
  if (!verdict.ok) {
    const message = verdict.issues.map((i) => i.message).join(' ');
    const next = { ...base, biology: withTrial(base, action.id, settings, 'out_of_range') };
    return fail(next, 'parameters_out_of_range', message, { issues: verdict.issues });
  }

  let details = null;
  let message = '';

  switch (action.id) {
    case 'extract_dna': {
      const sample = freshPlantSample(base);
      const r = extractDNA(sample, skill(base));
      if (!r.material) return fail(state, 'extraction_failed', r.explanation);
      bio.samples.push(sample);
      bio.extracted.push(r.material);
      details = { purity: r.material.properties.purity };
      message = 'DNA extracted. You can read the instructions stored in the cells.';
      break;
    }
    case 'extract_rna': {
      const sample = freshPlantSample(base);
      const r = extractRNA(sample, skill(base));
      if (!r.material) return fail(state, 'extraction_failed', r.explanation);
      bio.samples.push(sample);
      bio.extracted.push(r.material);
      details = { purity: r.material.properties.purity };
      message = 'RNA extracted from a fresh sample. RNA is the messenger copy of a gene.';
      break;
    }
    case 'simulate_expression': {
      const dna = latest(bio.extracted, (m) => m?.type === 'DNA');
      const geneId = dna?.genes?.[0];
      const r = simulateExpression(dna, geneId, skill(base));
      if (!r.intermediates) return fail(state, 'simulation_failed', r.explanation);
      details = { geneId, intermediates: r.intermediates, proteinMade: Boolean(r.protein) };
      message = r.protein
        ? 'Simulation complete: DNA, then RNA, then Protein.'
        : 'Simulation complete: DNA, then RNA, then Protein. This time the protein misfolded, so you can see why folding matters.';
      break;
    }
    case 'insert_gene': {
      let construct = createConstruct('Acid production construct');
      let inserted = null;
      for (let attempt = 0; attempt < 3 && !inserted; attempt += 1) {
        const r = insertGene(construct, ENGINEERING_GENE, skill(base) + attempt);
        construct = r.construct;
        if (r.success) inserted = r;
      }
      if (!inserted) return fail(state, 'insertion_failed', 'The gene did not integrate. Check the construct and try again.');
      const made = createOrganism(construct, 'bacteria', skill(base));
      if (!made.organism) return fail(state, 'organism_failed', made.explanation);
      bio.constructs.push(construct);
      bio.organisms.push(made.organism);
      details = { geneId: ENGINEERING_GENE, organismId: made.organism.id };
      message = 'Gene inserted. Your bacteria now carry the acid production gene.';
      break;
    }
    case 'run_production': {
      const organism = latest(bio.organisms, (o) => o?.genes?.includes(ENGINEERING_GENE));
      const hours = Number(settings?.incubationHours) || 24;
      const r = runProductionCycle(organism, hours * 5, skill(base));
      if (!r.products || r.products.length === 0) {
        return fail(state, 'production_failed', r.explanation || 'The bacteria did not produce anything this cycle.');
      }
      bio.organisms = bio.organisms.map((o) => (o === organism ? r.organism : o));
      bio.productions.push(...r.products);
      details = { products: r.products.length, warnings: r.warnings };
      message = 'Production cycle complete. Your engineered bacteria made useful molecules.';
      break;
    }
    case 'produce_bio_electrolyte': {
      const chemicals = convertProductsToChemicals(bio.productions);
      const feedstock = chemicals.find((c) => c && (c.properties?.conductivity_potential || 0) > 0) || chemicals[0];
      if (!feedstock) return fail(state, 'missing_products', 'No bio-produced chemicals to use yet.');
      const ionic = feedstock.type === 'electrolyte' ? feedstock : { ...feedstock, type: 'electrolyte' };
      const r = createElectrolyte(ionic);
      if (!r || !r.component) return fail(state, 'electrolyte_failed', r?.explanation || 'The electrolyte did not form.');
      bio.productions.push({ ...r.component, bioEnhanced: true });
      details = { conductivity: r.component.properties?.conductivity ?? null };
      message = 'Bio-enhanced electrolyte created. Biology, chemistry, and batteries now connect.';
      break;
    }
    default:
      return fail(state, 'unknown_action', 'That lab action does not exist.');
  }

  const nextObservations = observations.includes(action.observation)
    ? [...observations]
    : [...observations, action.observation];

  // unlockedStage is deliberately left as the save has it (arc.md section 6 open question).
  const next = {
    ...base,
    bio,
    observations: nextObservations,
    biology: withTrial(base, action.id, settings, 'success'),
  };

  return { state: next, ok: true, reason: null, message, observation: action.observation, details };
}

/**
 * Live-game entry point used by the Biology Workbench UI: run the operation
 * for the active observe step and, on success, advance that observe step so
 * the quest moves on. Returns { state, ok, reason, message, advanced, ... }.
 */
export function runWorkbenchStepAndAdvance(state, actionId, settings) {
  const r = runAct2BiologyLabAction(state, actionId, settings);
  if (!r.ok) return { ...r, advanced: false };
  const step = getCurrentStep(r.state);
  if (!step || step.type !== 'observe' || step.requiredObservation !== r.observation) {
    return { ...r, advanced: false };
  }
  const adv = advanceQuest(r.state);
  if (!adv.ok) return { ...r, advanced: false };
  const synced = syncForageStepWithInventoryDetailed(adv.state);
  return { ...r, state: synced.state, advanced: true };
}
