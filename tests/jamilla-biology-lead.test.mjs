// Jamilla, Zuzu's older sister, leads the Act 1 biology quests (family and
// quest briefs approved by the owner, 2026-11-29, 11:38 AM MST). These
// tests hold what those briefs decided and the limits they set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import QUESTS from '../src/renderer/game/data/quests.js';
import {
  getNextQuestForNPC, getQuestBoard, COMING_LATER_QUESTS, COMING_LATER_LABEL,
} from '../src/renderer/game/data/questBoard.js';
import { isQuestStartable } from '../src/renderer/game/data/questAvailability.js';
import { startQuest } from '../src/renderer/game/systems/questSystem.js';
import { dialogForStep, requiredNpcFor, NARRATOR } from '../src/renderer/game/systems/questDialog.js';
import { companionTurn } from '../src/renderer/game/systems/companionQuestTurn.js';
import { COMPANIONS, pickCompanionLine, getCompanionsForScene } from '../src/renderer/game/data/companions.js';
import NPC_PROFILES from '../src/renderer/game/data/npcProfiles.js';
import { SCENE_OBSTACLES } from '../src/renderer/game/data/obstacles.js';
import { puzzleTeacherHere } from '../src/renderer/game/systems/obstacleSystem.js';
import { LANGUAGE_CARDS } from '../src/renderer/game/systems/languageLayer.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const HERS = ['desert_healer', 'food_chain_tracker', 'desert_survival', 'desert_infection', 'medicine_balance', 'toxic_knowledge'];
const ACT2 = ['extract_dna', 'understand_expression', 'engineer_bacteria', 'bio_battery_integration'];
const KEPT = { engine_cleaning: 'mr_chen', desert_coating: 'mrs_ramirez', the_living_fluid: 'mr_chen' };

const questText = (id) => [QUESTS[id].title, QUESTS[id].description,
  ...QUESTS[id].steps.flatMap((s) => [s.text, s.hint, ...(s.choices || []).map((c) => c.label)])]
  .filter(Boolean).join('\n');

test('the six Act 1 biology quests are given by Jamilla, in the data and on the board', () => {
  const board = getQuestBoard({ completedQuests: [], activeQuest: null });
  const cards = [...(board.available || []), ...(board.upcoming || []), ...(board.locked || []),
    ...(board.completed || []), ...(board.active ? [board.active] : [])];
  for (const id of HERS) {
    assert.equal(QUESTS[id].giver, 'jamilla', id);
    const card = cards.find((c) => c.id === id);
    if (card && card.giver) assert.equal(card.giver, 'jamilla', `${id} on the board`);
  }
  const src = read('src/renderer/game/data/questBoard.js');
  for (const id of [...HERS, ...ACT2]) {
    const at = src.indexOf(`    id: '${id}',`);
    assert.match(src.slice(at, src.indexOf('  },', at)), /giver: 'jamilla',/, `${id} board entry`);
  }
});

test('Desert Healer is the first quest she offers, and the neighbours no longer offer hers', () => {
  const state = { completedQuests: ['flat_tire_repair', 'chain_repair'], activeQuest: null };
  assert.equal(getNextQuestForNPC('jamilla', state), 'desert_healer');
  for (const npc of ['mrs_ramirez', 'mr_chen']) {
    const done = [];
    for (let i = 0; i < 30; i += 1) {
      const next = getNextQuestForNPC(npc, { completedQuests: ['flat_tire_repair', 'chain_repair', ...HERS, ...done], activeQuest: null });
      if (!next) break;
      assert.equal(HERS.includes(next), false, `${npc} offered ${next}`);
      assert.equal(QUESTS[next].giver, npc);
      done.push(next);
    }
  }
  // Mr. Chen is not the teacher on the two ecology quests any more.
  for (const id of ['food_chain_tracker', 'desert_survival']) {
    assert.doesNotMatch(questText(id), /Mr\. Chen/, id);
  }
});

test('the quests the brief leaves with the neighbours are still theirs', () => {
  for (const [id, giver] of Object.entries(KEPT)) assert.equal(QUESTS[id].giver, giver, id);
});

test('the salve and the treatment need Mrs. Ramirez there, not Jamilla', () => {
  for (const [questId, stepId] of [['desert_healer', 'use_salve'], ['desert_infection', 'treat_infection']]) {
    const step = QUESTS[questId].steps.find((s) => s.id === stepId);
    assert.equal(requiredNpcFor(step), 'mrs_ramirez');
    assert.equal('requiresGiver' in step, false, `${stepId} must not use requiresGiver`);
    const state = { activeQuest: { id: questId, stepIndex: QUESTS[questId].steps.indexOf(step) } };

    // Jamilla is right there, the patient is not: nothing can be applied.
    const away = dialogForStep(step, state, 'Jamilla', { giverPresent: true, npcPresent: false, npcName: 'Mrs. Ramirez' });
    assert.equal(away.step, null);
    assert.equal(away.objective, true);
    assert.equal(away.text, 'Go and see Mrs. Ramirez.');

    // The patient is there and Jamilla is not: it can be done.
    const beside = dialogForStep(step, state, 'Jamilla', { giverPresent: false, npcPresent: true, npcName: 'Mrs. Ramirez' });
    assert.equal(beside.step, step);
    assert.equal(beside.speaker, NARRATOR);
  }
  // Both quests also finish at her side.
  for (const [questId, stepId] of [['desert_healer', 'complete_healer'], ['desert_infection', 'complete_infection']]) {
    assert.equal(QUESTS[questId].steps.find((s) => s.id === stepId).requiresNpc, 'mrs_ramirez');
  }
  // No step anywhere still uses the old flag for a patient.
  for (const quest of Object.values(QUESTS)) {
    for (const step of quest.steps) {
      if (step.requiresGiver) assert.notEqual(quest.giver, 'jamilla', `${quest.id}/${step.id}`);
    }
  }
});

test('Mrs. Ramirez is the patient and thanks them; Jamilla does the teaching', () => {
  const healer = QUESTS.desert_healer;
  const say = (id) => healer.steps.find((s) => s.id === id).text;
  assert.match(say('talk_healer'), /Mrs\. Ramirez scraped her arm/);
  assert.match(say('learn_creosote'), /creosote/i);
  assert.match(say('learn_creosote'), /hard on the liver/);
  assert.match(say('use_salve'), /Mrs\. Ramirez's arm/);
  assert.match(say('complete_healer'), /Jamilla grins: "You're not just a bike mechanic, Zuzu\. You're a desert healer too\."/);
  assert.match(say('complete_healer'), /"Thank you, both of you\./);
  // No heritage speech in a plant quest, and no new Arabic.
  for (const id of HERS) {
    assert.doesNotMatch(questText(id), /Levant|Mediterranean|grandmother|[؀-ۿ]/, id);
  }
  // The barrel-cactus emergency warning is kept.
  assert.match(QUESTS.desert_survival.steps.find((s) => s.id === 'learn_risk').text, /real emergency only/);
});

test('talking to her: hello first, then her quest, her parked quest, or an offer', () => {
  const done = ['flat_tire_repair'];
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: { completedQuests: done } }), { kind: 'line' });
  const met = { completedQuests: done, companions: { jamilla: { met: true } } };
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: met }),
    { kind: 'offer', questId: 'desert_healer', activeId: null });
  // She does not ask again straight after "not right now".
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: met, justOffered: true }), { kind: 'line' });
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: { ...met, activeQuest: { id: 'desert_healer', stepIndex: 2 } } }),
    { kind: 'step' });
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: { ...met, pausedQuests: { desert_healer: 3 } } }),
    { kind: 'resume', questId: 'desert_healer' });
  // Someone else's quest is running: she may still offer, as a swap.
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: { ...met, activeQuest: { id: 'chain_repair', stepIndex: 0 } } }),
    { kind: 'offer', questId: 'desert_healer', activeId: 'chain_repair' });
  // Before the flat tyre is fixed she has nothing to give.
  assert.deepEqual(companionTurn({ companionId: 'jamilla', state: { completedQuests: [], companions: { jamilla: { met: true } } } }),
    { kind: 'line' });
});

test('the scene wiring: a companion counts as the giver being here, and the patient can be talked to', () => {
  const base = read('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(base, /this\._companions\?\.some\(\(c\) => c\.id === giver\)/);
  assert.match(base, /onInteract: \(\) => this\._handleCompanionInteract\(def\)/);
  assert.match(base, /npcPresent: npcId \? Boolean\(this\._npcs\?\.\[npcId\]\) : true/);
  const street = read('src/renderer/game/scenes/StreetBlockScene.js');
  assert.match(street, /if \(requiredNpcFor\(patientStep\) === npcId\)/);
});

test('the four Act 2 biology quests name Jamilla and still cannot be started by any route', () => {
  assert.equal(COMING_LATER_LABEL, 'Coming in Act 2');
  const everything = Object.keys(QUESTS).filter((id) => !ACT2.includes(id));
  for (const id of ACT2) {
    assert.equal(COMING_LATER_QUESTS.has(id), true, id);
    assert.equal(isQuestStartable(id), false, id);
    assert.equal(QUESTS[id].giver, 'jamilla', id);
    // Every prerequisite done, nothing running: still no.
    const state = { completedQuests: everything, activeQuest: null, inventory: [], companions: { jamilla: { met: true } } };
    assert.equal(startQuest(state, id), null, `${id} started`);
    assert.notEqual(getNextQuestForNPC('jamilla', state), id);
    assert.notEqual(getNextQuestForNPC('jamilla', state, { ignoreActive: true }), id);
    const turn = companionTurn({ companionId: 'jamilla', state });
    assert.notEqual(turn.questId, id);
    const board = getQuestBoard(state);
    const card = Object.values(board).flat().filter(Boolean).find((c) => c && c.id === id);
    assert.ok(card, `${id} is on the board`);
    assert.equal(card.hint, COMING_LATER_LABEL, `${id} label`);
  }
  // With everything else done she offers nothing at all, rather than a locked quest.
  const all = { completedQuests: everything, activeQuest: null, companions: { jamilla: { met: true } } };
  assert.equal(getNextQuestForNPC('jamilla', all), null);
});

test('Mormon tea: a mild tea, never an ephedrine lesson', () => {
  const shipped = [
    questText('medicine_balance'), questText('toxic_knowledge'),
    read('src/renderer/game/data/plantEffects.js'), read('src/renderer/game/data/foragePlants.js'),
    read('src/renderer/game/data/items.js'), read('src/renderer/game/systems/craftingSystem.js'),
  ].join('\n');
  assert.doesNotMatch(shipped, /Modern ephedrine comes from this plant/i);
  assert.doesNotMatch(shipped, /powerful (natural |but risky )?stimulant/i);
  assert.doesNotMatch(shipped, /watch your heart|stresses the heart/i);
  // Nothing tells a child how to get a drug out of a plant.
  for (const id of ['medicine_balance', 'toxic_knowledge']) {
    assert.doesNotMatch(questText(id), /\b(isolat|extract|distil|purif|concentrat|precursor|solvent)\w*/i, id);
  }
  // Where ephedrine is named at all, it is to say this plant is not its source.
  for (const sentence of shipped.split(/(?<=[.!?])\s+/).filter((s) => /ephedrine/i.test(s))) {
    assert.match(sentence, /not|little or no|little or none|Asia|related|relative/i, sentence.slice(0, 120));
  }
  assert.match(read('src/renderer/game/data/plantEffects.js'), /Tests of the American plants find little or no ephedrine/);
  assert.match(read('src/renderer/game/data/foragePlants.js'), /North American Mormon '\s*\+ 'tea has little or none of that compound|little or none of that compound/);
  // The mild speed boost stays (owner decision); only the wording changed.
  assert.match(read('src/renderer/game/data/plantEffects.js'), /increaseSpeed: 0\.4/);
});

test('she introduces no Spanish and only repeats an Arabic word Mariam has taught', () => {
  const spanish = /\b(Hola|Gracias|Por favor|Agua|Sombra|Bici|Adiós|Adios|nopal\w*)\b|[¡¿]/i;
  for (const id of [...HERS, ...ACT2]) assert.doesNotMatch(questText(id), spanish, id);
  assert.doesNotMatch(JSON.stringify(COMPANIONS.jamilla.lines), spanish);
  assert.doesNotMatch(JSON.stringify(SCENE_OBSTACLES.LakeEdgeScene), spanish);
  assert.deepEqual(NPC_PROFILES.jamilla.languages, ['english', 'arabic_msa']);
  // Untaught: the plain English greeting, no Arabic.
  const greet = pickCompanionLine(COMPANIONS.jamilla, {});
  assert.equal(greet.id, 'jamilla_greet');
  assert.doesNotMatch(greet.text, /[؀-ۿ]|Marhaba|Maa'|Islaah/);
  // Each word line is gated on that card having been practised with Mariam.
  for (const line of COMPANIONS.jamilla.lines.filter((l) => l.id !== 'jamilla_greet')) {
    assert.ok(LANGUAGE_CARDS.some((c) => c.id === line.requiresCard && c.mentor === 'mariam'), line.id);
    assert.match(line.text, /^\{term\}/);
  }
  assert.equal(LANGUAGE_CARDS.length, 3, 'the Arabic deck is still three words');
});

test('the four sister lines are the approved wording, and nothing calls her a friend his age', () => {
  const lines = Object.fromEntries(COMPANIONS.jamilla.lines.map((l) => [l.id, l.text]));
  assert.deepEqual(lines, {
    jamilla_greet: 'Come on, Zuzu. I’ll go with you — let’s see what’s down the street.',
    jamilla_hello: '{term}! That’s the one Mariam taught us. You try it too.',
    jamilla_water: '{term}. That’s the word for water. Take some before we ride — it’s hot out here, and I’m not letting you forget.',
    jamilla_repair: '{term}! You fixed it. That’s Mariam’s word for making something work again. I knew you could.',
  });
  const p = NPC_PROFILES.jamilla;
  assert.equal(p.role, 'Zuzu’s older sister; she rides with him, looks out for him, and is the kid who teaches the plant and living-world lessons.');
  assert.equal(p.ageStyle, 'older than Zuzu — a big sister’s short, clear sentences, encouraging, not lecturing.');
  assert.doesNotMatch(JSON.stringify(p), /friend|about Zuzu|\b\d+\s*(years|yrs|-year)|grade/i);
  for (const f of ['src/renderer/game/data/companions.js', 'src/renderer/game/systems/companionSystem.js',
    'src/renderer/game/data/npcProfiles.js']) {
    assert.doesNotMatch(read(f), /kid companion|about Zuzu’s age|Zuzu’s friend|friends who travel/i, f);
  }
  // No invented age, last name or parents, and Mariam is not their family.
  const said = JSON.stringify(COMPANIONS.jamilla) + HERS.map(questText).join('\n');
  assert.doesNotMatch(said, /\bmom\b|\bmum\b|\bdad\b|mother|father|parents|Mariam is (our|my)/i);
});

test('Dirty Spring: she leads it at the lake, the same items solve it, and nothing is said about yerba mansa', () => {
  assert.ok(COMPANIONS.jamilla.scenes.includes('LakeEdgeScene'));
  assert.deepEqual(getCompanionsForScene('LakeEdgeScene', { companions: { jamilla: { met: true } } }).map((c) => c.id), ['jamilla']);
  for (const rig of ['MaterialLabScene', 'ThermalRigScene']) {
    assert.equal(COMPANIONS.jamilla.scenes.includes(rig), false, rig);
  }
  const spring = SCENE_OBSTACLES.LakeEdgeScene.puzzles.find((p) => p.id === 'contaminated_spring');
  assert.deepEqual(spring.solveCondition.items, ['creosote_leaves', 'creosote_resin', 'yerba_mansa_root']);
  assert.equal(spring.teacher.id, 'jamilla');
  assert.match(spring.teacher.failMessage, /germs/);
  assert.match(spring.teacher.hintMessage, /Creosote leaves fight germs/);
  assert.doesNotMatch(JSON.stringify(spring.teacher), /yerba|mansa|tradition|bench|fraction/i);
  // She teaches only when she is actually there.
  assert.deepEqual(puzzleTeacherHere({ _companions: [{ id: 'jamilla', name: 'Jamilla' }] }, spring), { id: 'jamilla', name: 'Jamilla' });
  assert.equal(puzzleTeacherHere({ _companions: [] }, spring), null);
  assert.equal(puzzleTeacherHere({}, spring), null);
});
