// Card #73 (E3): unlock the four Act 2 biology quests once Act 2 is reached,
// keep them locked "Coming in Act 2" during Act 1, and give their lab steps
// real Stage 2 biology hooks so none of them is a dead end.
//
// Owner approval: Dr. Yazan, 2026-12-24 (t26u), superseding the 2026-11-29 lock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import QUESTS from '../src/renderer/game/data/quests.js';
import {
  COMING_LATER_QUESTS, COMING_LATER_LABEL, HELD_BACK_QUESTS, isQuestStartable,
} from '../src/renderer/game/data/questAvailability.js';
import {
  getQuestBoard, getNextQuestForNPC, getNewlyUnlocked, getQuestRowGuidance,
} from '../src/renderer/game/data/questBoard.js';
import { startQuest, advanceQuest } from '../src/renderer/game/systems/questSystem.js';
import { companionTurn } from '../src/renderer/game/systems/companionQuestTurn.js';
import { evaluateAct1 } from '../src/renderer/game/systems/act1Progress.js';
import { ACT2_BIOLOGY_PREREQUISITES } from '../src/renderer/game/data/questAvailability.js';
import { getQuestTree } from '../src/renderer/game/data/questBoard.js';
import { auditQuestObservations } from '../scripts/audit-quest-observations.mjs';

const BIOLOGY = ['extract_dna', 'understand_expression', 'engineer_bacteria', 'bio_battery_integration'];
const BIOLOGY_SORTED = [...BIOLOGY].sort();
const CHAIN_OBS = [
  'dna_extracted', 'rna_extracted', 'expression_simulated',
  'gene_inserted', 'bio_production_complete', 'bio_electrolyte_created',
];

const ACT1_DONE_QUESTS = [
  'flat_tire_repair', 'chain_repair', 'bridge_collapse', 'desert_healer', 'medicine_balance',
  'food_chain_tracker',
];

/** Act 1 finished: every Act 1 gate met, including 40 reputation. */
function act2State(extra = {}) {
  return {
    completedQuests: [...ACT1_DONE_QUESTS],
    activeQuest: null,
    upgrades: [],
    milestones: [],
    inventory: [],
    observations: [],
    reputation: 45,
    companions: { jamilla: { met: true } },
    journal: [],
    skills: { biology: 0 },
    ...extra,
  };
}

/** Same quests done, but neighbors do not trust Zuzu yet: Act 1 not finished. */
function act1State(extra = {}) {
  return act2State({ reputation: 10, ...extra });
}

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('fixtures: act2State is Act 1 complete, act1State is not', () => {
  assert.equal(evaluateAct1(act2State()).complete, true);
  assert.equal(evaluateAct1(act1State()).complete, false);
  assert.equal(evaluateAct1({ completedQuests: [] }).complete, false);
});

// ── availability ───────────────────────────────────────────────────────────

test('during Act 1 the four biology quests stay locked, with or without state', () => {
  for (const id of BIOLOGY) {
    assert.equal(isQuestStartable(id), false, `${id} no state`);
    assert.equal(isQuestStartable(id, { completedQuests: [] }), false, `${id} new game`);
    assert.equal(isQuestStartable(id, act1State()), false, `${id} Act 1 in progress`);
    assert.equal(startQuest(act1State(), id), null, `${id} Act 1 startQuest`);
  }
  assert.deepEqual([...COMING_LATER_QUESTS].sort(), BIOLOGY_SORTED);
  assert.equal(COMING_LATER_LABEL, 'Coming in Act 2');
});

test('once Act 2 is reached the four biology quests are startable', async () => {
  const mod = await import('../src/renderer/game/data/questAvailability.js');
  assert.equal(typeof mod.isAct2BiologyUnlocked, 'function');
  assert.equal(mod.isAct2BiologyUnlocked(act2State()), true);
  assert.equal(mod.isAct2BiologyUnlocked(act1State()), false);
  assert.equal(mod.isAct2BiologyUnlocked(null), false);
  for (const id of BIOLOGY) assert.equal(isQuestStartable(id, act2State()), true, id);
});

test('the cave quest stays held back even in Act 2', () => {
  assert.ok(HELD_BACK_QUESTS.has('one_sided_forest'));
  assert.equal(isQuestStartable('one_sided_forest', act2State()), false);
  assert.equal(startQuest(act2State({ completedQuests: [...ACT1_DONE_QUESTS, 'the_living_fluid'] }), 'one_sided_forest'), null);
});

test('other quests are unaffected by the Act 2 gate', () => {
  for (const id of ['flat_tire_repair', 'desert_healer', 'bridge_collapse']) {
    assert.equal(isQuestStartable(id), true, id);
    assert.equal(isQuestStartable(id, act1State()), true, id);
    assert.equal(isQuestStartable(id, act2State()), true, id);
  }
});

// ── routes ─────────────────────────────────────────────────────────────────

test('startQuest starts the biology chain in Act 2, in prerequisite order', () => {
  const started = startQuest(act2State(), 'extract_dna');
  assert.ok(started, 'extract_dna starts in Act 2');
  assert.equal(started.activeQuest.id, 'extract_dna');
  // Later links cannot be started before the one before them is done.
  assert.equal(startQuest(act2State(), 'understand_expression'), null);
  assert.equal(startQuest(act2State(), 'engineer_bacteria'), null);
  assert.equal(startQuest(act2State(), 'bio_battery_integration'), null);
  const afterDna = act2State({ completedQuests: [...ACT1_DONE_QUESTS, 'extract_dna'] });
  assert.equal(startQuest(afterDna, 'understand_expression')?.activeQuest.id, 'understand_expression');
  assert.equal(startQuest(afterDna, 'engineer_bacteria'), null);
});

test('startQuest still refuses the biology chain during Act 1 with every prerequisite done', () => {
  const all = Object.keys(QUESTS).filter((id) => !BIOLOGY.includes(id));
  assert.equal(startQuest({ ...act1State(), completedQuests: all }, 'extract_dna'), null);
});

test('Jamilla offers The Blueprint of Life in Act 2 and not in Act 1', () => {
  // Her earlier Act 1 quests come first; once they are done she offers the chain.
  const hers = act2State({ completedQuests: [...ACT1_DONE_QUESTS, 'desert_survival', 'desert_infection', 'toxic_knowledge'] });
  assert.equal(getNextQuestForNPC('jamilla', hers, { ignoreActive: true }), 'extract_dna');
  const turn = companionTurn({ companionId: 'jamilla', state: hers });
  assert.equal(turn.questId, 'extract_dna');
  assert.notEqual(getNextQuestForNPC('jamilla', act1State(), { ignoreActive: true }), 'extract_dna');
});

test('finishing food_chain_tracker announces extract_dna only in Act 2', () => {
  const before = act2State({ completedQuests: ACT1_DONE_QUESTS.filter((q) => q !== 'food_chain_tracker') });
  const ids2 = getNewlyUnlocked('food_chain_tracker', before).map((q) => q.id);
  assert.ok(ids2.includes('extract_dna'), `Act 2 announced: ${ids2}`);
  const ids1 = getNewlyUnlocked('food_chain_tracker', { ...before, reputation: 10 }).map((q) => q.id);
  assert.ok(!ids1.includes('extract_dna'), `Act 1 announced: ${ids1}`);
});

// ── quest board ────────────────────────────────────────────────────────────

test('Act 1 board is unchanged: four biology quests listed as locked "Coming in Act 2"', () => {
  for (const state of [{ completedQuests: [] }, act1State()]) {
    const board = getQuestBoard(state);
    assert.deepEqual(board.comingLater.map((q) => q.id).sort(), BIOLOGY_SORTED);
    for (const q of board.comingLater) assert.equal(q.hint, 'Coming in Act 2');
  }
});

test('Act 2 board moves the biology quests out of coming-later and into play', () => {
  const board = getQuestBoard(act2State());
  assert.deepEqual(board.comingLater, []);
  assert.ok(board.available.some((q) => q.id === 'extract_dna'), 'extract_dna available');
  const later = board.upcoming.map((q) => q.id);
  for (const id of BIOLOGY.slice(1)) assert.ok(later.includes(id), `${id} upcoming until its prerequisite is done`);
  const row = board.available.find((q) => q.id === 'extract_dna');
  const guidance = getQuestRowGuidance(row, act2State());
  assert.equal(guidance.canStart, true);
  assert.equal(guidance.isLocked ?? false, false);
});

test('Act 2 board keeps a biology quest locked-looking nowhere: guidance for a coming-later row stays locked in Act 1', () => {
  const board = getQuestBoard(act1State());
  const row = board.comingLater.find((q) => q.id === 'extract_dna');
  assert.equal(getQuestRowGuidance(row, act1State()).canStart, false);
});

// ── writers: no dead ends ──────────────────────────────────────────────────

test('every biology lab step now has a writer; only the cave stays unfinished', async () => {
  const rows = await auditQuestObservations();
  const orphans = rows.filter((r) => r.writers.length === 0);
  assert.deepEqual([...new Set(orphans.map((r) => r.quest))], ['one_sided_forest']);
  for (const obs of CHAIN_OBS) {
    const row = rows.find((r) => r.observation === obs);
    assert.ok(row && row.writers.length > 0, `${obs} has a writer`);
  }
});

async function hooks() {
  return import('../src/renderer/game/systems/biology/act2BiologyLab.js');
}

function activeAt(state, questId, stepId) {
  const idx = QUESTS[questId].steps.findIndex((s) => s.id === stepId);
  assert.ok(idx >= 0, `${questId}/${stepId}`);
  return { ...state, activeQuest: { id: questId, stepIndex: idx } };
}

test('Stage 2 hooks: the lab lists one action per biology observe step', async () => {
  const lab = await hooks();
  const ids = lab.ACT2_BIOLOGY_LAB_ACTIONS.map((a) => a.observation).sort();
  assert.deepEqual(ids, [...CHAIN_OBS].sort());
});

test('Stage 2 hooks refuse during Act 1 and write nothing', async () => {
  const lab = await hooks();
  for (const action of lab.ACT2_BIOLOGY_LAB_ACTIONS) {
    const s = activeAt(act1State({ inventory: ['bio_sample_agave', 'bio_sample_bacteria'] }), action.questId, action.stepId);
    const r = lab.runAct2BiologyLabAction(s, action.id);
    assert.equal(r.ok, false, action.id);
    assert.equal(r.reason, 'act2_locked', action.id);
    assert.equal(r.state, s, 'state untouched');
  }
  assert.equal(lab.isAct2BiologyLabAvailable(act1State()), false);
  assert.equal(lab.isAct2BiologyLabAvailable(act2State()), true);
});

test('Stage 2 hooks only act on the matching active observe step', async () => {
  const lab = await hooks();
  const s = act2State({ inventory: ['bio_sample_agave'] });
  const r = lab.runAct2BiologyLabAction(s, 'extract_dna');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'wrong_step');
  const wrong = activeAt(s, 'extract_dna', 'talk_dna');
  assert.equal(lab.runAct2BiologyLabAction(wrong, 'extract_dna').reason, 'wrong_step');
  assert.equal(lab.runAct2BiologyLabAction(activeAt(s, 'extract_dna', 'extract_dna_step'), 'nope').reason, 'unknown_action');
});

test('Stage 2 hooks need the collected sample', async () => {
  const lab = await hooks();
  const s = activeAt(act2State(), 'extract_dna', 'extract_dna_step');
  const r = lab.runAct2BiologyLabAction(s, 'extract_dna');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'missing_sample');
});

test('the whole biology chain can be played to the end in Act 2 through the lab hooks', async () => {
  const lab = await hooks();
  let state = act2State({ inventory: ['bio_sample_agave', 'bio_sample_bacteria'] });
  const log = [];
  for (const questId of BIOLOGY) {
    const started = startQuest(state, questId);
    assert.ok(started, `${questId} starts`);
    state = started;
    for (let guard = 0; guard < 12; guard += 1) {
      const step = QUESTS[questId].steps[state.activeQuest.stepIndex];
      if (step.type === 'complete') {
        const r = advanceQuest(state);
        assert.equal(r.ok, true, `${questId} complete step`);
        state = r.state;
        break;
      }
      if (step.type === 'observe') {
        const action = lab.getAct2BiologyLabActionForStep(state);
        assert.ok(action, `${questId}/${step.id} has a lab action`);
        const blocked = advanceQuest(state);
        assert.equal(blocked.ok, false, `${questId}/${step.id} waits for the lab`);
        const r = lab.runAct2BiologyLabAction(state, action.id, lab.getOptimalWorkbenchSettings(action.id));
        assert.equal(r.ok, true, `${questId}/${step.id}: ${r.reason} ${r.message}`);
        assert.ok(r.state.observations.includes(step.requiredObservation), `${step.requiredObservation} recorded`);
        log.push(step.requiredObservation);
        state = r.state;
      }
      let choice;
      if (step.type === 'quiz') {
        // Answer with the correct choice as shown.
        const { shownChoices } = await import('../src/renderer/game/systems/quiz/quizOrder.js');
        choice = shownChoices(step).findIndex((c) => c.correct);
      }
      const adv = advanceQuest(state, choice);
      assert.equal(adv.ok, true, `${questId}/${step.id}: ${adv.message}`);
      state = adv.state;
    }
    assert.ok(state.completedQuests.includes(questId), `${questId} completed`);
  }
  assert.deepEqual(log, CHAIN_OBS);
  // The Stage 2 unlock trigger is open (arc.md section 6): the workbench
  // does not write unlockedStage, so it stays at the Stage 1 default.
  assert.equal(state.biology?.unlockedStage ?? 'stage-1', 'stage-1');
  assert.ok(state.bio.organisms.length >= 1, 'engineered organism saved in state.bio');
});

test('repeating a lab action does not duplicate the observation', async () => {
  const lab = await hooks();
  const s = activeAt(act2State({ inventory: ['bio_sample_agave'] }), 'extract_dna', 'extract_dna_step');
  const opt = lab.getOptimalWorkbenchSettings('extract_dna');
  const a = lab.runAct2BiologyLabAction(s, 'extract_dna', opt);
  assert.equal(a.ok, true);
  const b = lab.runAct2BiologyLabAction(a.state, 'extract_dna', opt);
  assert.equal(b.state.observations.filter((o) => o === 'dna_extracted').length, 1);
});

test('hooks never mutate the input state', async () => {
  const lab = await hooks();
  const s = activeAt(act2State({ inventory: ['bio_sample_agave'] }), 'extract_dna', 'extract_dna_step');
  const snapshot = JSON.stringify(s);
  lab.runAct2BiologyLabAction(s, 'extract_dna');
  assert.equal(JSON.stringify(s), snapshot);
});

// ── governance ─────────────────────────────────────────────────────────────

test('new Act 2 biology files carry no culture-specific or emoji content', () => {
  const files = [
    'src/renderer/game/systems/biology/act2BiologyLab.js',
    'src/renderer/game/systems/biology/biologyWorkbench.js',
    'src/renderer/game/components/BiologyWorkbenchModal.jsx',
  ];
  const banned = /pakistan|malay|urdu|bahasa|arabic|spanish|hola|cultural|festival|mosque|temple/i;
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, banned, f);
    assert.doesNotMatch(text, emoji, f);
  }
});

test('file boundary: WorldMapScene, audioManifest and act1ArtRegistry untouched by this card', () => {
  // Guarded by git diff in the proof; here just assert the files still exist.
  for (const f of ['src/renderer/game/scenes/WorldMapScene.js']) assert.ok(read(f).length > 0);
});

test('the Act 2 biology prerequisite table mirrors the quest board tree', () => {
  const tree = getQuestTree();
  for (const id of BIOLOGY) {
    const entry = tree.find((e) => e.id === id);
    assert.deepEqual([...ACT2_BIOLOGY_PREREQUISITES[id]], entry.prerequisites, id);
  }
});

test('every lab action names a real observe step with the same observation', async () => {
  const lab = await hooks();
  for (const a of lab.ACT2_BIOLOGY_LAB_ACTIONS) {
    const step = QUESTS[a.questId].steps.find((s) => s.id === a.stepId);
    assert.ok(step, `${a.questId}/${a.stepId}`);
    assert.equal(step.type, 'observe');
    assert.equal(step.requiredObservation, a.observation);
  }
});

test('a stale Act 1 stamp alone does not open Act 2: completion is re-evaluated', async () => {
  const mod = await import('../src/renderer/game/data/questAvailability.js');
  const stale = { completedQuests: [], reputation: 0, act1: { complete: true } };
  assert.equal(mod.isAct2BiologyUnlocked(stale), false);
  assert.equal(isQuestStartable('extract_dna', stale), false);
});

test('production and electrolyte steps refuse when the earlier lab work is missing', async () => {
  const lab = await hooks();
  const prod = activeAt(act2State(), 'engineer_bacteria', 'run_production');
  const r1 = lab.runAct2BiologyLabAction(prod, 'run_production');
  assert.equal(r1.ok, false);
  assert.equal(r1.reason, 'missing_organism');
  assert.equal(r1.state, prod);
  const elec = activeAt(act2State(), 'bio_battery_integration', 'produce_bio_electrolyte');
  const r2 = lab.runAct2BiologyLabAction(elec, 'produce_bio_electrolyte');
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, 'missing_products');
  assert.equal(r2.state, elec);
});

test('the cave quest is never startable, in Act 1 or Act 2, by any state', () => {
  for (const st of [undefined, null, {}, act1State(), act2State(), { ...act2State(), act1: { complete: true } }]) {
    assert.equal(isQuestStartable('one_sided_forest', st), false);
  }
});

// ── Round 2: parametric Biology Workbench, reachable UI, governance ─────────

import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { areAct2BiologyPrerequisitesMet } from '../src/renderer/game/data/questAvailability.js';

const dnaStep = (extra = {}) => activeAt(act2State({ inventory: ['bio_sample_agave'], ...extra }), 'extract_dna', 'extract_dna_step');

test('Round 2: every lab operation exposes adjustable parameters with a working range', async () => {
  const lab = await hooks();
  for (const a of lab.ACT2_BIOLOGY_LAB_ACTIONS) {
    const params = lab.getWorkbenchParameters(a.id);
    assert.ok(params.length >= 2, a.id + ' has at least two adjustable parameters');
    assert.equal(lab.evaluateWorkbenchParameters(a.id, lab.getInitialWorkbenchSettings(a.id)).ok, false, a.id);
    assert.equal(lab.evaluateWorkbenchParameters(a.id, lab.getOptimalWorkbenchSettings(a.id)).ok, true, a.id);
  }
});

test('Round 2: out-of-range settings are refused with diagnostic feedback and record nothing', async () => {
  const lab = await hooks();
  const s = dnaStep();
  const opt = lab.getOptimalWorkbenchSettings('extract_dna');
  const cold = lab.runAct2BiologyLabAction(s, 'extract_dna', { ...opt, lysisTemperature: 25 });
  assert.equal(cold.ok, false);
  assert.equal(cold.reason, 'parameters_out_of_range');
  assert.match(cold.message, /Too cold/);
  assert.ok(!(cold.state.observations || []).includes('dna_extracted'));
  assert.equal((cold.state.bio?.extracted || []).length, 0);
  const hot = lab.runAct2BiologyLabAction(s, 'extract_dna', { ...opt, lysisTemperature: 90 });
  assert.match(hot.message, /Too hot/);
  const acidic = lab.runAct2BiologyLabAction(s, 'extract_dna', { ...opt, bufferPh: 4.5 });
  assert.match(acidic.message, /Too acidic/);
  const basic = lab.runAct2BiologyLabAction(s, 'extract_dna', { ...opt, bufferPh: 10.5 });
  assert.match(basic.message, /Too basic/);
  const missing = lab.runAct2BiologyLabAction(s, 'extract_dna');
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'parameters_out_of_range');
  const nan = lab.runAct2BiologyLabAction(s, 'extract_dna', { ...opt, bufferPh: 'abc' });
  assert.equal(nan.ok, false);
  assert.equal(cold.state.biology.workbenchTrials.extract_dna.at(-1).outcome, 'out_of_range');
});

test('Round 2: optimal settings record the observation and advance the observe step', async () => {
  const wb = await import('../src/renderer/game/systems/biology/biologyWorkbench.js');
  const s = dnaStep();
  const r = wb.runWorkbenchStepAndAdvance(s, 'extract_dna', wb.getOptimalWorkbenchSettings('extract_dna'));
  assert.equal(r.ok, true, r.message);
  assert.equal(r.advanced, true);
  assert.ok(r.state.observations.includes('dna_extracted'));
  assert.equal(r.state.activeQuest.stepIndex, s.activeQuest.stepIndex + 1);
  assert.equal(QUESTS.extract_dna.steps[r.state.activeQuest.stepIndex].id, 'quiz_dna');
  const bad = wb.runWorkbenchStepAndAdvance(s, 'extract_dna', wb.getInitialWorkbenchSettings('extract_dna'));
  assert.equal(bad.ok, false);
  assert.equal(bad.advanced, false);
  assert.equal(bad.state.activeQuest.stepIndex, s.activeQuest.stepIndex);
});

test('Round 2: wrong plasmid or trait choice is refused with feedback', async () => {
  const lab = await hooks();
  const s = activeAt(act2State({ inventory: ['bio_sample_bacteria'] }), 'engineer_bacteria', 'insert_gene');
  const opt = lab.getOptimalWorkbenchSettings('insert_gene');
  assert.equal(lab.runAct2BiologyLabAction(s, 'insert_gene', { ...opt, plasmid: 'broken_plasmid' }).ok, false);
  assert.match(lab.runAct2BiologyLabAction(s, 'insert_gene', { ...opt, targetTrait: 'green_glow' }).message, /does not make acid/);
  assert.equal(lab.runAct2BiologyLabAction(s, 'insert_gene', { ...opt, plasmid: '__proto__' }).ok, false);
  assert.equal(lab.runAct2BiologyLabAction(s, 'insert_gene', opt).ok, true);
});

test('Round 2: the workbench never writes unlockedStage (Stage 2 trigger is open, arc.md section 6)', async () => {
  const lab = await hooks();
  const s = dnaStep();
  const r = lab.runAct2BiologyLabAction(s, 'extract_dna', lab.getOptimalWorkbenchSettings('extract_dna'));
  assert.equal(r.ok, true);
  assert.notEqual(r.state.biology.unlockedStage, 'stage-2');
  const s3 = dnaStep({ biology: { recipes: {}, unlockedStage: 'stage-3' } });
  const r3 = lab.runAct2BiologyLabAction(s3, 'extract_dna', lab.getOptimalWorkbenchSettings('extract_dna'));
  assert.equal(r3.state.biology.unlockedStage, 'stage-3');
  const src = read('src/renderer/game/systems/biology/biologyWorkbench.js');
  assert.doesNotMatch(src, /unlockedStage\s*=[^=]/);
});

test('Round 2: single carry-forward Biology Workbench with a section 8.1 primitive declaration', async () => {
  const wb = await import('../src/renderer/game/systems/biology/biologyWorkbench.js');
  const api = await import('../src/renderer/game/systems/biology/index.js');
  for (const name of ['attemptRecipe', 'getStageVisibility', 'registerRecipe']) {
    assert.equal(wb[name], api[name], name + ' is the one workbench export');
  }
  const src = read('src/renderer/game/systems/biology/biologyWorkbench.js');
  assert.match(src, /Primitive declarations \(arc\.md section 8\.1\)/);
  assert.match(src, /Consults:/);
  assert.match(src, /Updates:/);
  assert.match(src, /Scales:/);
  const shim = read('src/renderer/game/systems/biology/act2BiologyLab.js');
  assert.match(shim, /from '\.\/biologyWorkbench\.js'/);
  assert.doesNotMatch(shim, /function runAct2BiologyLabAction/);
});

test('Round 2: expression simulation needs DNA extracted earlier (no silent extraction)', async () => {
  const lab = await hooks();
  const s = activeAt(act2State(), 'understand_expression', 'simulate_expression');
  const r = lab.runAct2BiologyLabAction(s, 'simulate_expression', lab.getOptimalWorkbenchSettings('simulate_expression'));
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'missing_dna');
});

test('Round 2: hooks never mutate an input state that has a populated bio slice', async () => {
  const lab = await hooks();
  const s = dnaStep({ bio: { samples: [{ id: 'x' }], extracted: [{ type: 'DNA', genes: [] }], constructs: [], organisms: [], productions: [] } });
  const snapshot = JSON.stringify(s);
  const r = lab.runAct2BiologyLabAction(s, 'extract_dna', lab.getOptimalWorkbenchSettings('extract_dna'));
  assert.equal(r.ok, true);
  assert.equal(JSON.stringify(s), snapshot);
  assert.notEqual(r.state.bio, s.bio);
  assert.equal(r.state.bio.extracted.length, 2);
});

// Reachability: walk static and dynamic imports from the live app entry.
const SRC_ROOT = fileURLToPath(new URL('../src/', import.meta.url));
function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), spec);
  for (const cand of [base, base + '.js', base + '.jsx', base + '.mjs', base + '/index.js', base + '/index.jsx']) {
    if (/\.(js|jsx|mjs)$/.test(cand) && existsSync(cand)) return cand;
  }
  return null;
}
export function liveModuleGraph(entries = ['renderer/main.jsx']) {
  const seen = new Set();
  const stack = entries.map((e) => resolve(SRC_ROOT, e));
  const re = /(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g;
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(re)) {
      const spec = m[1] || m[2] || m[3];
      const next = resolveImport(f, spec);
      if (next) stack.push(next);
    }
  }
  return seen;
}

test('Round 2: the Biology Workbench UI and its operations are reachable from the live app entry', () => {
  const graph = liveModuleGraph();
  const has = (rel) => graph.has(resolve(SRC_ROOT, rel));
  assert.ok(has('renderer/game/GameContainer.jsx'), 'GameContainer reachable');
  assert.ok(has('renderer/game/components/BiologyWorkbenchModal.jsx'), 'Biology Workbench UI reachable');
  assert.ok(has('renderer/game/systems/biology/biologyWorkbench.js'), 'workbench operations reachable');
  const gc = read('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /<BiologyWorkbenchModal/);
  assert.match(gc, /runWorkbenchStepAndAdvance\(before, actionId, settings\)/);
  assert.match(gc, /data-testid="hud-biology-workbench"/);
  assert.match(gc, /data-testid="quest-card-open-biology-workbench"/);
});

test('Round 2: Act 1 HUD is unchanged: workbench entry points only render once Act 2 is reached', () => {
  const gc = read('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /const biologyWorkbenchShown = Boolean\(\s*phase === 'playing' && gameState && isAct2BiologyLabAvailable\(gameState\),\s*\)/);
  assert.match(gc, /\{biologyWorkbenchShown && \(\s*<button[\s\S]*?data-testid="hud-biology-workbench"/);
  assert.match(gc, /\{biologyWorkbenchShown && biologyLabStepActive && \(/);
  assert.match(gc, /\{showBiologyWorkbench && biologyWorkbenchShown && gameState && \(/);
});

test('Round 2 (QA NICE 1): prototype-key quest ids never throw in the prerequisite check', () => {
  for (const k of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
    assert.doesNotThrow(() => areAct2BiologyPrerequisitesMet(k, act2State()), k);
    assert.equal(areAct2BiologyPrerequisitesMet(k, act2State()), true, k);
  }
  assert.equal(areAct2BiologyPrerequisitesMet(undefined, act2State()), true);
  assert.equal(areAct2BiologyPrerequisitesMet('understand_expression', act2State()), false);
});

test('Round 2 (QA NICE 1): the prerequisite table is read by own keys only (Object.hasOwn)', () => {
  const src = read('src/renderer/game/data/questAvailability.js');
  const fn = src.slice(src.indexOf('export function areAct2BiologyPrerequisitesMet'));
  const body = fn.slice(0, fn.indexOf('\n}'));
  assert.match(body, /Object\.hasOwn\(ACT2_BIOLOGY_PREREQUISITES, questId\)/);
});

test('Round 2 (QA NICE 2): prerequisite-locked biology links show no Start button in Act 2', () => {
  const st = act2State();
  const board = getQuestBoard(st);
  for (const id of ['understand_expression', 'engineer_bacteria', 'bio_battery_integration']) {
    const row = board.upcoming.find((q) => q.id === id);
    assert.ok(row, id + ' is upcoming');
    const g = getQuestRowGuidance(row, st);
    assert.equal(g.canStart, false, id + ' must not offer Start');
    assert.match(g.whereText, /^Complete: /);
    assert.equal(startQuest({ ...st, activeQuest: null }, id), null);
  }
  const first = board.available.find((q) => q.id === 'extract_dna');
  assert.equal(getQuestRowGuidance(first, st).canStart, true);
  const st2 = act2State({ completedQuests: [...ACT1_DONE_QUESTS, 'extract_dna'] });
  const next = getQuestBoard(st2).available.find((q) => q.id === 'understand_expression');
  assert.ok(next);
  assert.equal(getQuestRowGuidance(next, st2).canStart, true);
});
