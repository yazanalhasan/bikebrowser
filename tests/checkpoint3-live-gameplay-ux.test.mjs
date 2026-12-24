import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { getQuestSummary, getJournalEntries } from '../src/renderer/game/ui/gameHud.js';
import { pickNearestInteractTarget } from '../src/renderer/game/systems/interactPriority.js';
import { startQuest, advanceQuest } from '../src/renderer/game/systems/questSystem.js';
import { PROP_CAPTION_OFFSET, PROP_PROMPT_OFFSET } from '../src/renderer/game/systems/labelLayout.js';

const ROOT = process.cwd();
const readSrc = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

test('1. Top-left Back button navigates safely in-game and never calls bare navigate(-1)', async () => {
  const mod = await import('../src/renderer/game/systems/backNavigation.js');
  assert.equal(typeof mod.resolveInGameBackAction, 'function', 'resolveInGameBackAction helper must exist');

  // Open panel -> close panel first
  assert.deepEqual(
    mod.resolveInGameBackAction({ hasOpenPanel: true, activeScene: 'DesertEdgeScene', sceneHistory: ['StreetBlockScene'] }),
    { type: 'close_panel' },
  );

  // Previous scene in history -> pop and go to previous scene
  assert.deepEqual(
    mod.resolveInGameBackAction({ hasOpenPanel: false, activeScene: 'DesertEdgeScene', sceneHistory: ['ZuzuGarageScene', 'StreetBlockScene'] }),
    { type: 'scene', targetScene: 'StreetBlockScene', spawn: 'default', remainingHistory: ['ZuzuGarageScene'] },
  );

  // Empty history in DesertEdgeScene -> safe parent scene (StreetBlockScene)
  assert.deepEqual(
    mod.resolveInGameBackAction({ hasOpenPanel: false, activeScene: 'DesertEdgeScene', sceneHistory: [] }),
    { type: 'scene', targetScene: 'StreetBlockScene', spawn: 'fromDesert', remainingHistory: [] },
  );

  // Empty history in ZuzuGarageScene -> safe in-app home route '/', never history.back / blank page
  assert.deepEqual(
    mod.resolveInGameBackAction({ hasOpenPanel: false, activeScene: 'ZuzuGarageScene', sceneHistory: [] }),
    { type: 'route', to: '/' },
  );

  const gc = readSrc('src/renderer/game/GameContainer.jsx');
  // Literal `()` — parentheses must be escaped, otherwise they are empty
  // capture groups and the guard never matches the base handler.
  assert.doesNotMatch(gc, /navigate\(\s*-1\s*\)/, 'GameContainer must not call bare navigate(-1) anywhere');
  assert.doesNotMatch(gc, /history\.back\(/, 'GameContainer must not call history.back()');
  const backIdx = gc.indexOf('aria-label="Back"');
  assert.ok(backIdx > 0, 'Top-left Back button (aria-label="Back") must exist');
  const backStart = gc.lastIndexOf('<button', backIdx);
  const backButton = gc.slice(backStart, backIdx);
  assert.match(
    backButton,
    /onClick=\{\(\) => \{\s*const game = gameRef\.current;[\s\S]*resolveInGameBackAction\(\{[\s\S]*hasOpenPanel: anyPanelOpen,[\s\S]*sceneHistory,[\s\S]*\}\);/,
    'Back button onClick must be the safe in-game handler that calls resolveInGameBackAction with panel + scene history',
  );
  assert.match(backButton, /if \(action\.type === 'close_panel'\) \{\s*closeGamePanels\(\);\s*return;/, 'Back must close an open panel first');
  assert.match(
    backButton,
    /transitionTo\(activeScene, action\.targetScene, action\.spawn, \{ isBack: true \}\)/,
    'Back must transition to the previous in-game scene marked isBack',
  );
  assert.match(backButton, /navigate\(action\.to \|\| '\/'\)/, 'Back with no history must go to the in-app home route');
  assert.doesNotMatch(backButton, /navigate\(-/, 'Back button must not call navigate(-1)');
});

test('2. Surviving the Desert Sun Step 3/4 surfaces explicit Desert Edge Jojoba Seeds hint + labeled forage target', () => {
  // Step 3 (index 2): gather_resin (creosote_leaves)
  const step3 = getQuestSummary({
    activeQuest: { id: 'desert_coating', stepIndex: 2 },
    inventory: [],
  });
  assert.ok(step3?.stepHint, 'Forage step 3 must show a stepHint');
  assert.match(step3?.where || '', /Desert Edge/i, 'Step 3 Where-to-find hint must name Desert Edge');

  // Step 4 (index 3): gather_wax (jojoba_seeds)
  const step4 = getQuestSummary({
    activeQuest: { id: 'desert_coating', stepIndex: 3 },
    inventory: ['creosote_leaves'],
  });
  assert.match(step4?.stepHint || '', /Jojoba Seeds/i, 'Step 4 must show Jojoba Seeds in stepHint');
  assert.match(step4?.where || '', /Desert Edge/i, 'Step 4 Where-to-find hint must name Desert Edge');
  assert.match(step4?.where || '', /east|right/i, 'Step 4 Where-to-find hint must indicate where in Desert Edge');

  // Garage Workbench missing-ingredients text must name Desert Edge, not just "outside"
  const garage = readSrc('src/renderer/game/scenes/ZuzuGarageScene.js');
  assert.doesNotMatch(
    garage,
    /Forage from creosote bushes and jojoba shrubs outside./,
    'Workbench hint must not only say "outside"',
  );
  assert.match(garage, /Desert Edge/, 'Workbench missing-ingredients hint must name Desert Edge');

  // LocalSceneBase must keep quest-needed forage plant labels visible
  const lsb = readSrc('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(lsb, /_isQuestForageTarget\(prop\)/, 'Forage plant needed by active quest must be detected');
  assert.match(
    lsb,
    /const questForage = this\._isQuestForageTarget\(prop\);\s*prop\.nameLabel\.setVisible\(Boolean\(prop\.label\) && \(questForage \|\| dist < prop\.radius \+ NAME_LABEL_LEAD_PX\)\)/,
    'Quest forage plant name label must stay visible regardless of distance (label persistence)',
  );
  assert.match(
    lsb,
    /_isQuestForageTarget\(prop\) \{[\s\S]*?step\.type !== 'forage'[\s\S]*?prop\.grantsItems\.includes\(step\.requiredItem\)/,
    '_isQuestForageTarget must match the active forage step required item',
  );
});

test('3. Jamilla cannot hijack E at exits/doors/signs and cannot show two quest offers in a row across scenes', () => {
  // Exits beat trailing companions even when companion is closer
  const picked = pickNearestInteractTarget([
    { kind: 'companion', target: { id: 'jamilla' }, dist: 18 },
    { kind: 'exit', target: { targetScene: 'StreetBlockScene' }, dist: 52 },
  ]);
  assert.equal(picked?.kind, 'exit', 'Exit/door/sign must beat companion on E press');

  const lsb = readSrc('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(lsb, /kind:\s*'exit'/, 'LocalSceneBase._nearestTarget must include nearby exits');
  assert.match(lsb, /registry\.get\(['"]companionOffered['"]\)/, 'Companion offer cooldown must be read from the registry (persists across scenes)');
  assert.match(
    lsb,
    /registry\.set\(['"]companionOffered['"], \{ \.\.\.offeredMap, \[def\.id\]: turn\.kind === 'offer' \}\)/,
    'Companion offer cooldown must be written back to the registry (persists across scenes)',
  );
  assert.doesNotMatch(lsb, /this\._companionOffered/, 'Companion offer cooldown must not be a per-scene instance field');
  assert.match(lsb, /entry\.onInteract = takeExit/, 'Exit entries must expose onInteract so E can take the exit');
  assert.match(lsb, /registry\.set\(['"]exitPromptVisible['"], winner\?\.kind === 'exit'\)/, 'LocalSceneBase must flag when an exit wins E');

  // QA MUST: Jamilla's "Talk" chip hides while an exit wins E.
  const cs = readSrc('src/renderer/game/systems/companionSystem.js');
  const otherPrompting = cs.match(/const otherPrompting = ([\s\S]*?);\n/);
  assert.ok(otherPrompting, 'companionSystem must compute otherPrompting');
  for (const flag of ['propPromptVisible', 'npcPromptVisible', 'exitPromptVisible']) {
    assert.ok(otherPrompting[1].includes(flag), 'Jamilla Talk chip must yield while ' + flag + ' is true');
  }
  assert.match(cs, /prompt\.setVisible\(this\._nearby && !otherPrompting\)/, 'Jamilla Talk chip visibility must depend on otherPrompting');
});

test('4. Notebook deduplicates repeated Desert Infection completion/reward and New quest entries', () => {
  // Starting the same quest again must not duplicate "New quest: ..."
  const baseState = {
    inventory: [],
    upgrades: [],
    completedQuests: [],
    activeQuest: null,
    journal: ['New quest: Desert Infection'],
    zuzubucks: 0,
    reputation: 0,
  };
  const started = startQuest(baseState, 'desert_infection');
  const newQuestLines = started.journal.filter((l) => l === 'New quest: Desert Infection');
  assert.equal(newQuestLines.length, 1, 'startQuest must not duplicate New quest entry');

  // Finishing an already-completed quest must not duplicate reward/completion lines
  const alreadyDone = {
    ...baseState,
    completedQuests: ['desert_infection'],
    activeQuest: { id: 'desert_infection', stepIndex: 5 },
    journal: [
      'New quest: Desert Infection',
      'Quest complete: Desert Infection',
      'Earned 40 Zuzubucks!',
      'Reputation +20',
    ],
  };
  const finished = advanceQuest(alreadyDone);
  const doneLines = (finished.state?.journal || []).filter((l) => l === 'Quest complete: Desert Infection');
  assert.equal(doneLines.length, 1, 'finishQuest must not duplicate completion line');

  // Display-layer dedupe for pre-existing saves with duplicate entries
  const dirtySave = {
    journal: [
      "Zuzu's adventure begins!",
      'New quest: Desert Infection',
      'New quest: Desert Infection',
      'Quest complete: Desert Infection',
      'Earned 40 Zuzubucks!',
      'Reputation +20',
      'Quest complete: Desert Infection',
      'Earned 40 Zuzubucks!',
      'Reputation +20',
      'New quest: Surviving the Desert Sun',
      'Quest complete: Surviving the Desert Sun',
      'Earned 40 Zuzubucks!',
      'Reputation +20',
    ],
  };
  const entries = getJournalEntries(dirtySave);
  assert.equal(entries.filter((e) => e === 'New quest: Desert Infection').length, 1);
  assert.equal(entries.filter((e) => e === 'Quest complete: Desert Infection').length, 1);
  // Distinct quests with 40 Zuzubucks each should still both keep their reward line (2 total, not 3)
  assert.equal(entries.filter((e) => e === 'Earned 40 Zuzubucks!').length, 2);

  // Site A — "New quest" dedupe, non-consecutive so the consecutive rule cannot mask it
  const dupNew = getJournalEntries({
    journal: ['New quest: Desert Infection', 'Talked to Mr. Chen.', 'New quest: Desert Infection'],
  });
  assert.equal(dupNew.filter((e) => e === 'New quest: Desert Infection').length, 1, 'Non-consecutive duplicate New quest lines must be deduped');

  // Site B — "Quest complete" dedupe plus its repeated reward lines, non-consecutive
  const dupDone = getJournalEntries({
    journal: [
      'Quest complete: Desert Infection', 'Earned 40 Zuzubucks!', 'Reputation +20',
      'Talked to Mr. Chen.',
      'Quest complete: Desert Infection', 'Earned 40 Zuzubucks!', 'Reputation +20',
    ],
  });
  assert.equal(dupDone.filter((e) => e === 'Quest complete: Desert Infection').length, 1, 'Non-consecutive duplicate Quest complete lines must be deduped');
  assert.equal(dupDone.filter((e) => e === 'Earned 40 Zuzubucks!').length, 1, 'Rewards of a duplicate completion must be dropped');
  assert.equal(dupDone.filter((e) => e === 'Reputation +20').length, 1, 'Reputation of a duplicate completion must be dropped');

  // Consecutive identical non-quest lines are collapsed too
  const consec = getJournalEntries({ journal: ['Found a shiny bolt.', 'Found a shiny bolt.', 'Found a shiny bolt.'] });
  assert.equal(consec.filter((e) => e === 'Found a shiny bolt.').length, 1, 'Consecutive duplicate lines must be collapsed');

  // QA NICE: old save with the "Quest complete" line but the quest missing from completedQuests
  const oldSave = {
    inventory: [],
    upgrades: [],
    completedQuests: [],
    activeQuest: { id: 'desert_infection', stepIndex: 5 },
    journal: ['New quest: Desert Infection', 'Quest complete: Desert Infection', 'Earned 40 Zuzubucks!'],
    zuzubucks: 40,
    reputation: 20,
  };
  const repaired = advanceQuest(oldSave);
  assert.ok((repaired.state?.completedQuests || []).includes('desert_infection'), 'finishQuest must record the quest as completed for an old save whose journal already says Quest complete');
  assert.equal(repaired.state?.activeQuest ?? null, null, 'finishQuest must clear the active quest');
  assert.equal((repaired.state?.journal || []).filter((l) => l === 'Quest complete: Desert Infection').length, 1, 'finishQuest must not duplicate the completion line');
  assert.equal(repaired.state?.zuzubucks, 40, 'finishQuest must not pay an already-logged completion twice');
});

test('5. Garage labels have clean separation: Materials Lab vs Thermal Lab and Workbench vs Interact', () => {
  const layout = JSON.parse(readSrc('public/layouts/zuzu-garage.layout.json'));
  const lab = layout.objects.interact_lab;
  const thermal = layout.objects.interact_thermal;
  const workbench = layout.objects.interact_workbench;

  assert.ok(
    Math.abs(thermal.y - lab.y) >= 120,
    `Materials Lab (y=${lab.y}) and Thermal Lab (y=${thermal.y}) must be >= 120px apart vertically`,
  );
  assert.ok(
    PROP_PROMPT_OFFSET - PROP_CAPTION_OFFSET >= 24,
    `Caption (${PROP_CAPTION_OFFSET}) and prompt (${PROP_PROMPT_OFFSET}) must have >= 24px vertical gap`,
  );
  assert.ok(
    workbench.x >= 120 && workbench.y >= 120,
    `Workbench interact anchor (${workbench.x}, ${workbench.y}) must sit clear of the top-left HUD corner`,
  );
});

test('6. Clarifies Workbench vs Crafting Bench recipes and Thermal Lab names Mrs. Ramirez + When Heat Wins', () => {
  const gc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /Garage Workbench/i, 'CraftingPanel must mention Garage Workbench for quest recipes');
  assert.match(gc, /Protective Coating/i, 'CraftingPanel must clarify Protective Coating is at Garage Workbench');

  const garage = readSrc('src/renderer/game/scenes/ZuzuGarageScene.js');
  assert.match(garage, /Crafting Bench/i, 'Garage Workbench dialog must distinguish itself from Crafting Bench');
  assert.match(garage, /Mrs. Ramirez/, 'Thermal Lab locked hint must name Mrs. Ramirez');
  assert.match(garage, /When Heat Wins/, 'Thermal Lab locked hint must name "When Heat Wins"');
  assert.doesNotMatch(
    garage,
    /Come back when you've talked through the heat failure problem/,
    'Thermal Lab must not use vague "talked through the heat failure problem" text',
  );
});


test('7. Scene transitions record in-game history so Back can return to the previous scene', () => {
  const st = readSrc('src/renderer/game/systems/sceneTransition.js');
  assert.match(st, /import \{ pushSceneHistory \} from '\.\/backNavigation\.js'/, 'sceneTransition must import pushSceneHistory');
  assert.match(
    st,
    /if \(!opts\.isBack\) \{[\s\S]*?registry\.set\('sceneHistory', pushSceneHistory\(prevHistory, fromKey, targetSceneKey\)\)/,
    'Forward scene transitions must push the from-scene onto sceneHistory (Back transitions must not)',
  );
});
