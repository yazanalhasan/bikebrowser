/**
 * Act 2 biology lab hooks (Act 2 Wave 1, Card #73 E3).
 *
 * Gives the six lab steps of the Act 2 biology chain a real writer, so
 * each quest can be finished once Act 2 is reached:
 *
 *   extract_dna / extract_dna_step             -> dna_extracted
 *   understand_expression / extract_rna_step    -> rna_extracted
 *   understand_expression / simulate_expression -> expression_simulated
 *   engineer_bacteria / insert_gene             -> gene_inserted
 *   engineer_bacteria / run_production          -> bio_production_complete
 *   bio_battery_integration / produce_bio_electrolyte -> bio_electrolyte_created
 *
 * Each action runs the existing pure biology systems (biologySystem.js,
 * geneticEngineering.js, batteryChemistry.js) and, on success, records the
 * step's observation in state.observations, which is what advanceQuest
 * checks for an observe step.
 *
 * Rules:
 * - Refuses unless Act 2 is reached (Act 1 complete), so Act 1 never sees it.
 * - Only acts when the matching observe step is the active quest step.
 * - Needs the sample the quest asked the child to collect.
 * - Pure: returns a new state and never mutates its input. Persisting is
 *   the caller's job (same convention as questSystem.js).
 * - Kid-safe feedback; failure is information, never punishment.
 * - Universal science only (arc.md sections 4 and 8).
 *
 * Stage 2 (Parametric Biology, biology-substrate.md section 2) begins here:
 * the first successful Act 2 lab action raises state.biology.unlockedStage
 * from 'stage-1' to 'stage-2'. Stage 3 is untouched.
 *
 * No scene imports. Nothing calls this yet from a scene; a later card
 * mounts the lab UI and calls runAct2BiologyLabAction.
 */

import { isAct2BiologyUnlocked } from '../../data/questAvailability.js';
import { collectSample, extractDNA, extractRNA, simulateExpression } from '../biologySystem.js';
import {
  createConstruct, insertGene, createOrganism, runProductionCycle, convertProductsToChemicals,
} from '../geneticEngineering.js';
import { createElectrolyte } from '../batteryChemistry.js';
import { hasItem } from '../inventorySystem.js';
import { ensureBiologyState } from './biologyState.js';
import QUESTS from '../../data/quests.js';

const PLANT_SAMPLE_ITEM = 'bio_sample_agave';
const BACTERIA_SAMPLE_ITEM = 'bio_sample_bacteria';
const ENGINEERING_GENE = 'acid_production';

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

/** Is the Act 2 biology lab open for this save? */
export function isAct2BiologyLabAvailable(state) {
  return isAct2BiologyUnlocked(state);
}

function activeStep(state) {
  const active = state?.activeQuest;
  if (!active?.id) return null;
  return { questId: active.id, stepIndex: active.stepIndex ?? 0 };
}

/**
 * The lab action for the active quest step, or null when the active step
 * is not one of the six biology lab steps. Step ids are matched through
 * the quest definition so a save that stores only stepIndex still works.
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

function fail(state, reason, message) {
  return { state, ok: false, reason, message, observation: null };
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

/** Run one lab action. Returns { state, ok, reason, message, observation, details }. */
export function runAct2BiologyLabAction(state, actionId) {
  const base = state && typeof state === 'object' ? state : {};
  const action = ACT2_BIOLOGY_LAB_ACTIONS.find((a) => a.id === actionId);
  if (!action) return fail(state, 'unknown_action', 'That lab action does not exist.');
  if (!isAct2BiologyLabAvailable(base)) {
    return fail(state, 'act2_locked', 'The molecular biology lab opens in Act 2.');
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
      let dna = latest(bio.extracted, (m) => m?.type === 'DNA');
      if (!dna) dna = extractDNA(freshPlantSample(base), skill(base)).material;
      const geneId = dna?.genes?.[0];
      const r = simulateExpression(dna, geneId, skill(base));
      if (!r.intermediates) return fail(state, 'simulation_failed', r.explanation);
      details = { geneId, intermediates: r.intermediates, proteinMade: Boolean(r.protein) };
      // Watching the simulation is the lesson, even when the protein misfolds:
      // failure is feedback (arc.md section 2).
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
      if (!organism) return fail(state, 'missing_organism', 'Insert the gene into bacteria first.');
      const r = runProductionCycle(organism, 120, skill(base));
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
      if (bio.productions.length === 0) {
        return fail(state, 'missing_products', 'Run a production cycle with your engineered bacteria first.');
      }
      const chemicals = convertProductsToChemicals(bio.productions);
      const feedstock = chemicals.find((c) => c && (c.properties?.conductivity_potential || 0) > 0) || chemicals[0];
      if (!feedstock) return fail(state, 'missing_products', 'No bio-produced chemicals to use yet.');
      // Bio-produced ionic compounds act as the ionic feedstock for the electrolyte.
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

  const next = { ...base, bio, observations: nextObservations };
  const biology = { ...ensureBiologyState({ biology: base.biology ? { ...base.biology } : undefined }) };
  if (biology.unlockedStage !== 'stage-3') biology.unlockedStage = 'stage-2';
  next.biology = biology;

  return { state: next, ok: true, reason: null, message, observation: action.observation, details };
}
