import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  shouldOfferQuestSwitch,
  recordDeclinedQuestOffer,
  questOfferDeclineKey,
} from '../src/renderer/game/systems/questDialog.js';
import {
  syncForageStepWithInventory,
  getCurrentStep,
} from '../src/renderer/game/systems/questSystem.js';
import {
  COMPANION_FOLLOW_DISTANCE,
  COMPANION_MIN_SEPARATION,
  stepCompanionPosition,
} from '../src/renderer/game/systems/companionSystem.js';
import { pickNearestInteractTarget } from '../src/renderer/game/systems/interactPriority.js';
import { getQuestRowGuidance } from '../src/renderer/game/data/questBoard.js';
import { SCENE_OBSTACLES } from '../src/renderer/game/data/obstacles.js';

const ROOT = process.cwd();
const readSrc = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Issue 1: GameContainer auto-closes Crafting Bench and other panels on dialog and captures Escape', () => {
  const gc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(
    gc,
    /useEffect\(\(\) => \{\s*if \(!dialog\) return;\s*closeGamePanels\(\);/,
    'GameContainer must auto-close open panels (including Crafting Bench) whenever a dialog opens',
  );
  assert.match(
    gc,
    /window\.addEventListener\('keydown', onKeyDown, true\)/,
    'Escape modal-close handler must listen in capture phase so focused controls or Phaser cannot swallow Esc',
  );
});

test('Issue 2: Declining a quest-switch offer suppresses repeating it for Jamilla and Mrs. Ramirez until active quest changes', () => {
  const declined = new Set();
  const key = questOfferDeclineKey('mrs_ramirez', 'flat_tire_repair', 'desert_infection');
  assert.equal(shouldOfferQuestSwitch({ npcId: 'mrs_ramirez', offerQuestId: 'flat_tire_repair', activeQuestId: 'desert_infection', declinedOffers: declined }), true);

  recordDeclinedQuestOffer(declined, 'mrs_ramirez', 'flat_tire_repair', 'desert_infection');
  assert.ok(declined.has(key));
  assert.equal(
    shouldOfferQuestSwitch({ npcId: 'mrs_ramirez', offerQuestId: 'flat_tire_repair', activeQuestId: 'desert_infection', declinedOffers: declined }),
    false,
    'Mrs. Ramirez must not repeat the same quest-switch offer after "Not right now"',
  );

  // Changing or finishing the active quest re-enables the offer naturally.
  assert.equal(
    shouldOfferQuestSwitch({ npcId: 'mrs_ramirez', offerQuestId: 'flat_tire_repair', activeQuestId: null, declinedOffers: declined }),
    true,
  );

  // Same suppression applies to Jamilla across scenes.
  recordDeclinedQuestOffer(declined, 'jamilla', 'desert_healer', 'chain_repair');
  assert.equal(
    shouldOfferQuestSwitch({ npcId: 'jamilla', offerQuestId: 'desert_healer', activeQuestId: 'chain_repair', declinedOffers: declined }),
    false,
    'Jamilla must not repeat the same quest-switch offer after "Not right now"',
  );

  const street = readSrc('src/renderer/game/scenes/StreetBlockScene.js');
  const base = readSrc('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(street, /shouldOfferQuestSwitch/, 'StreetBlockScene must check declined quest offers');
  assert.match(base, /shouldOfferQuestSwitch/, 'LocalSceneBase must check declined quest offers for companions');
});

test('Issue 3: Desert Infection and Desert Healer forage steps advance immediately when creosote_leaves is in inventory', () => {
  const infectionAtForage = {
    completedQuests: ['flat_tire_repair'],
    activeQuest: { id: 'desert_infection', stepIndex: 2 },
    inventory: ['creosote_leaves'],
    upgrades: [],
    observations: [],
    zuzubucks: 0,
    xp: 0,
    reputation: 0,
  };
  assert.equal(getCurrentStep(infectionAtForage)?.id, 'find_antimicrobial');
  const synced = syncForageStepWithInventory(infectionAtForage);
  assert.equal(
    getCurrentStep(synced)?.id,
    'quiz_contamination',
    'Desert Infection must immediately advance past find_antimicrobial when creosote_leaves is in inventory',
  );

  const healerAtForage = {
    completedQuests: ['flat_tire_repair'],
    activeQuest: { id: 'desert_healer', stepIndex: 1 },
    inventory: ['creosote_leaves'],
    upgrades: [],
    observations: [],
    zuzubucks: 0,
    xp: 0,
    reputation: 0,
  };
  const syncedHealer = syncForageStepWithInventory(healerAtForage);
  assert.equal(
    getCurrentStep(syncedHealer)?.id,
    'learn_creosote',
    'Desert Healer must immediately advance past find_creosote when creosote_leaves is in inventory',
  );

  const scenery = readSrc('src/renderer/game/systems/foragingScenery.js');
  assert.match(
    scenery,
    /syncForageStepWithInventory|advanceQuest/,
    'foragingScenery must advance the active forage step immediately on pickup instead of waiting for dialog dismissal',
  );
});

test('Issue 4: Jamilla keeps comfortable separation from Zuzu and never hijacks E from nearby NPCs or world props', () => {
  assert.ok(COMPANION_FOLLOW_DISTANCE >= 76, 'Expected follow distance >= 76, got ' + COMPANION_FOLLOW_DISTANCE);
  assert.ok(COMPANION_MIN_SEPARATION >= 56, 'Expected min separation >= 56, got ' + COMPANION_MIN_SEPARATION);

  // If Zuzu walks right onto Jamilla (dist = 10px), she steps back to restore separation.
  const stepped = stepCompanionPosition({ x: 100, y: 100 }, { x: 110, y: 100 }, 200);
  const newDist = Math.hypot(stepped.x - 110, stepped.y - 100);
  assert.ok(newDist > 10, 'Expected companion to step away from overlap, got dist=' + newDist);

  // Interaction priority: NPC or world prop in range ALWAYS beats companion even if companion is closer.
  const chosenVsProp = pickNearestInteractTarget([
    { kind: 'companion', target: { id: 'jamilla' }, dist: 25 },
    { kind: 'prop', target: { id: 'creosote' }, dist: 65 },
  ]);
  assert.equal(chosenVsProp?.kind, 'prop');

  const chosenVsNpc = pickNearestInteractTarget([
    { kind: 'companion', target: { id: 'jamilla' }, dist: 20 },
    { kind: 'npc', target: { id: 'mrs_ramirez' }, dist: 70 },
  ]);
  assert.equal(chosenVsNpc?.kind, 'npc');

  // Companion is still chosen when no NPC or prop is in range.
  const chosenAlone = pickNearestInteractTarget([
    { kind: 'companion', target: { id: 'jamilla' }, dist: 60 },
  ]);
  assert.equal(chosenAlone?.kind, 'companion');
});

test('Issue 5: Quest Board rows are interactive and provide clear where-to-go guidance', () => {
  const guidance = getQuestRowGuidance(
    { id: 'chain_repair', title: "Fix Mr. Chen's Slipped Chain", giver: 'mr_chen', tier: 1 },
    { completedQuests: ['flat_tire_repair'], activeQuest: null },
  );
  assert.ok(guidance.whereText.includes('Mr. Chen'), 'Expected giver in guidance, got: ' + guidance.whereText);
  assert.ok(guidance.canStart, 'Available quest should allow direct Start/Track from Quest Board');

  const gc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /getQuestRowGuidance/, 'QuestBoardPanel must use getQuestRowGuidance');
  assert.match(gc, /data-testid=\{`quest-board-row-/, 'QuestBoardPanel rows must be interactive buttons with testids');
});

test('Issue 6: Home Street Workshop Door enters MaterialLabScene instead of showing a stub welcome outside', () => {
  const gate = SCENE_OBSTACLES.StreetBlockScene.obstacles.find((o) => o.id === 'locked_workshop');
  assert.equal(gate?.enterScene, 'MaterialLabScene', 'locked_workshop must transition into MaterialLabScene');
  assert.equal(gate?.returnScene, 'StreetBlockScene', 'locked_workshop must return to StreetBlockScene');
  assert.ok(gate?.returnPos && typeof gate.returnPos.x === 'number', 'locked_workshop must define a safe returnPos outside the door');

  const obsSys = readSrc('src/renderer/game/systems/obstacleSystem.js');
  assert.match(obsSys, /obstacle\.enterScene/, 'obstacleSystem must transition on gates with enterScene');
  const labBase = readSrc('src/renderer/game/scenes/LabRigBase.js');
  assert.match(labBase, /returnScene/, 'LabRigBase must support returning to the scene the player entered from');
});

test('EB3 note: "Back to Street" from the Workshop Door lands at the door return spot (850, 275), not the street default spawn', () => {
  const gate = SCENE_OBSTACLES.StreetBlockScene.obstacles.find((o) => o.id === 'locked_workshop');
  assert.deepEqual(gate?.returnPos, { x: 850, y: 275 }, 'Workshop Door return spot must be (850, 275)');

  const labBase = readSrc('src/renderer/game/scenes/LabRigBase.js');
  const leaveStart = labBase.indexOf('this.leaveScene = () => {');
  assert.ok(leaveStart > 0, 'LabRigBase must define leaveScene');
  const leaveEnd = labBase.indexOf('return true;', leaveStart);
  const leaveBody = labBase.slice(leaveStart, leaveEnd);
  const transitionAt = leaveBody.indexOf('transitionTo(this, returnScene, returnSpawn');
  const applyAt = leaveBody.indexOf('applyReturnSpot()');
  assert.ok(transitionAt > 0, 'leaveScene must transition back to the return scene');
  assert.ok(applyAt > transitionAt,
    'leaveScene must apply the return spot AFTER transitionTo, which otherwise overwrites state.player with the named spawn');

  // The return spot is written into state.player for the return scene, guarded so a refused transition does not move the player.
  assert.match(labBase, /const applyReturnSpot = \(\) => \{\s*if \(!this\._transitioning\) return;/,
    'applyReturnSpot must only run once the transition has actually started');
  assert.match(labBase, /scene: returnScene, x: returnTarget\.pos\.x, y: returnTarget\.pos\.y/,
    'applyReturnSpot must write returnTarget.pos into state.player for the return scene');

  // Walking into / tapping the bottom exit strip uses the same return spot.
  assert.match(labBase, /onAfterTransition: returnTarget \? applyReturnSpot : undefined/,
    'lab exit strip must apply the same return spot');
  const localBase = readSrc('src/renderer/game/scenes/LocalSceneBase.js');
  const hookCalls = localBase.match(/onAfterTransition\?\.\(\)/g) || [];
  assert.ok(hookCalls.length >= 2, 'LocalSceneBase must call onAfterTransition for both walk-in and tap exits');
});

test('P2 MUST 2: on-screen E / talk buttons act on click (pointer-up) and dialog choices ignore ghost taps right after a dialog opens', () => {
  const gc = readSrc('src/renderer/game/GameContainer.jsx');

  const eAt = gc.indexOf('aria-label="Talk or use"');
  assert.ok(eAt > 0, 'd-pad centre E button missing');
  const eBtn = gc.slice(eAt, gc.indexOf('</button>', eAt));
  assert.match(eBtn, /onClick=\{onAction\}/, 'on-screen E must interact on click (pointer-up), not pointer-down');
  assert.doesNotMatch(eBtn, /onPointerDown=\{onAction\}/, 'on-screen E must not fire on pointer-down');

  const talkAt = gc.indexOf('aria-label="Talk or use the thing you are standing next to"');
  assert.ok(talkAt > 0, 'round talk button missing');
  const talkBtn = gc.slice(talkAt, gc.indexOf('</button>', talkAt));
  assert.match(talkBtn, /onClick=\{\(\) => \{\s*triggerWorldAction\(\);/, 'round talk button must interact on click');
  assert.doesNotMatch(talkBtn, /onPointerDown=\{\(\) => \{\s*triggerWorldAction/, 'round talk button must not fire on pointer-down');

  assert.match(gc, /const isGhostDialogClick = \(e\) => \{/, 'dialog buttons must detect ghost clicks (no pointer-down on the button)');
  const guarded = gc.match(/if \(isGhostDialogClick\(e\)\) return;/g) || [];
  assert.ok(guarded.length >= 2, 'both dialog choice buttons and the Continue button must ignore ghost clicks');
  const marked = gc.match(/markDialogPointerDown\(\); \}\}/g) || [];
  assert.ok(marked.length >= 2, 'dialog choice and Continue buttons must record pointer-down on themselves');
  assert.doesNotMatch(gc, /DIALOG_CHOICE_GUARD_MS/, 'no time-based guard that would swallow deliberate quick taps');
});

test('P2 NICE 1 + 3: loaded saves sync forage steps with inventory; Start & Track Quest has a 44px phone tap height', () => {
  const gc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /const savedState = syncForageStepWithInventory\(loadGame\(\)\);/, 'loading a save must sync forage steps with inventory');
  const btnAt = gc.indexOf('data-testid={`quest-board-start-${questRow.id}`}');
  assert.ok(btnAt > 0, 'Start & Track button missing');
  const btn = gc.slice(btnAt, gc.indexOf('</button>', btnAt));
  assert.match(btn, /min-h-\[44px\]/, 'Start & Track Quest must be at least 44px tall on phones');
});
