import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import QUESTS from '../src/renderer/game/data/quests.js';
import { getQuestSummary } from '../src/renderer/game/ui/gameHud.js';
import { decideForage } from '../src/renderer/game/systems/forageDecision.js';
import { COMPANIONS } from '../src/renderer/game/data/companions.js';
import {
  COMPANION_FOLLOW_DISTANCE,
} from '../src/renderer/game/systems/companionSystem.js';
import * as questDialog from '../src/renderer/game/systems/questDialog.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

test('Issue 1: Barrel Cactus foraging explains carefully and allows retry instead of daily lock', async () => {
  const forageMod = await import('../src/renderer/game/systems/forageDecision.js');
  assert.equal(
    typeof forageMod.describeForageDecline,
    'function',
    'forageDecision must export describeForageDecline()',
  );

  // Retrying barrel cactus after a free pick when player does not hold pulp must succeed (no daily lock)
  const retry = decideForage({
    state: { inventory: [] },
    species: 'barrel_cactus',
    pickedThisVisit: true,
  });
  assert.equal(retry.item, 'barrel_cactus_pulp', 'Barrel cactus must allow retry instead of locking out');
  assert.equal(retry.declined, null);
  assert.equal(retry.retried, true);

  // When player already holds barrel_cactus_pulp, explanation must be clear and kid-safe (never bare ⚠️)
  const msg = forageMod.describeForageDecline({
    species: 'barrel_cactus',
    label: 'Barrel Cactus',
    declined: 'have',
    firstItemName: 'Barrel Cactus Pulp',
    desc: 'Barrel cactus — moisture inside.',
  });
  assert.match(msg, /spine|careful|try|again/i);
  assert.doesNotMatch(msg, /^\s*⚠️\s*$/);
});

test('Issue 2: Rare quest items (Ephedra) have concrete zone hints and Overworld quest markers', async () => {
  const zoneHints = await import('../src/renderer/game/systems/questZoneHints.js');
  const zones = zoneHints.getZonesForItem('ephedra_stems');
  const keys = zones.map((z) => z.sceneKey).sort();
  assert.deepEqual(keys, ['DesertEdgeScene', 'DogParkScene']);

  const ephedraStepIdx = QUESTS.medicine_balance.steps.findIndex((s) => s.id === 'find_ephedra');
  assert.ok(ephedraStepIdx >= 0);
  const state = {
    activeQuest: { id: 'medicine_balance', stepIndex: ephedraStepIdx },
    completedQuests: ['desert_healer'],
    inventory: [],
  };

  const summary = getQuestSummary(state);
  assert.ok(summary.where, 'Ephedra forage step must expose a where hint');
  assert.match(summary.where, /Desert Edge/i, 'Ephedra hint must name Desert Edge');
  assert.match(summary.where, /Dog Park/i, 'Ephedra hint must name Dog Park');

  assert.equal(zoneHints.sceneHasActiveQuestTarget('DogParkScene', state), true);
  assert.equal(zoneHints.sceneHasActiveQuestTarget('StreetBlockScene', state), true);
  assert.equal(zoneHints.sceneHasActiveQuestTarget('ZuzuGarageScene', state), false);
});

test('Issue 3: Visible on-screen zone label covers all scenes with single non-overlapping HUD badge', async () => {
  const zoneLabelMod = await import('../src/renderer/game/ui/zoneLabel.js');
  assert.equal(zoneLabelMod.getZoneLabel('StreetBlockScene'), 'Home Street');
  assert.equal(zoneLabelMod.getZoneLabel('DesertEdgeScene'), 'Desert Edge');
  assert.equal(zoneLabelMod.getZoneLabel('DogParkScene'), 'Dog Park');
  assert.equal(zoneLabelMod.getZoneLabel('OverworldScene'), 'Neighborhood Map');
  assert.equal(zoneLabelMod.getZoneLabel('WorldMapScene'), 'World Map');
  assert.equal(zoneLabelMod.getZoneLabel('ZuzuGarageScene'), "Zuzu's Garage");

  const gc = read('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /data-testid="zone-label"/, 'GameContainer must render a zone-label HUD badge');
  assert.match(gc, /getZoneLabel/, 'GameContainer must derive zone label via getZoneLabel');
});

test('Issue 4: Jamilla popup frequency/cooldown is toned down and post-quest lines stay on topic', async () => {
  const compSys = await import('../src/renderer/game/systems/companionSystem.js');
  assert.equal(typeof compSys.COMPANION_TALK_PROMPT_RADIUS, 'number');
  assert.equal(typeof compSys.shouldShowCompanionPrompt, 'function');
  assert.ok(
    compSys.COMPANION_TALK_PROMPT_RADIUS < COMPANION_FOLLOW_DISTANCE,
    'Talk prompt radius must be smaller than follow distance so Jamilla does not spam Talk when trailing',
  );

  // At passive follow distance: no popup
  assert.equal(
    compSys.shouldShowCompanionPrompt({
      dist: COMPANION_FOLLOW_DISTANCE,
      otherPrompting: false,
      now: 10000,
      lastTalkedAt: 0,
    }),
    false,
  );
  // Deliberately close and cooldown elapsed: popup allowed
  assert.equal(
    compSys.shouldShowCompanionPrompt({
      dist: compSys.COMPANION_TALK_PROMPT_RADIUS - 10,
      otherPrompting: false,
      now: 10000,
      lastTalkedAt: 0,
    }),
    true,
  );
  // Immediately after talking: suppressed by cooldown
  assert.equal(
    compSys.shouldShowCompanionPrompt({
      dist: compSys.COMPANION_TALK_PROMPT_RADIUS - 10,
      otherPrompting: false,
      now: 10000,
      lastTalkedAt: 9000,
    }),
    false,
  );

  const compData = await import('../src/renderer/game/data/companions.js');
  assert.equal(typeof compData.pickCompanionQuestLine, 'function');

  // Post-quest line stays grounded in the just-completed quest instead of drifting
  const postQuest = compData.pickCompanionQuestLine(COMPANIONS.jamilla, {
    completedQuests: ['desert_healer'],
    languagePractice: { ar_hello: { practiced: 3 } },
  });
  assert.match(postQuest.text, /Desert Healer/i);

  // Active-quest line stays grounded in the active quest
  const activeQuest = compData.pickCompanionQuestLine(COMPANIONS.jamilla, {
    activeQuest: { id: 'medicine_balance', stepIndex: 1 },
    completedQuests: ['desert_healer'],
  });
  assert.match(activeQuest.text, /Balance the Medicine|ephedra/i);
});

test('Issue 5: Immediate per-question feedback on quizzes (both correct and wrong)', () => {
  assert.equal(
    typeof questDialog.buildQuizCorrectFeedback,
    'function',
    'questDialog must export buildQuizCorrectFeedback(step, state)',
  );

  const quizStep = QUESTS.medicine_balance.steps.find((s) => s.type === 'quiz');
  const state = { activeQuest: { id: 'medicine_balance', stepIndex: 6 }, completedQuests: [] };

  const okFb = questDialog.buildQuizCorrectFeedback(quizStep, state);
  assert.equal(okFb.quizFeedbackTone, 'correct');
  assert.match(okFb.quizFeedback, /correct|right|great|nice/i);

  const wrongFb = questDialog.buildQuizRetryDialog(quizStep, state, 'Hmm, not quite — try again!', 1);
  assert.equal(wrongFb.quizFeedbackTone, 'wrong');
  assert.match(wrongFb.quizFeedback, /not quite/i);

  const gc = read('src/renderer/game/GameContainer.jsx');
  assert.match(gc, /quizFeedbackTone === 'correct'/, 'GameContainer must style correct quiz feedback distinctly');
});

test('Issue 6: Talking to an NPC unlocks their real knowledge card instead of ? / ? / ?', async () => {
  const npcKnow = await import('../src/renderer/game/systems/npcKnowledge.js');
  const base = { metNpcs: [], completedQuests: [] };

  const before = npcKnow.getNpcKnowledgeCards(base);
  assert.equal(before.length, 0);

  const after1 = npcKnow.recordNpcTalked(base, 'mrs_ramirez');
  assert.deepEqual(after1.metNpcs, ['mrs_ramirez']);
  // Idempotent
  const after2 = npcKnow.recordNpcTalked(after1, 'mrs_ramirez');
  assert.equal(after2, after1);

  const cards = npcKnow.getNpcKnowledgeCards(after1);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].id, 'mrs_ramirez');
  assert.ok(cards[0].role && !cards[0].role.includes('?'));
  assert.ok(cards[0].knowledge && !cards[0].knowledge.includes('? / ?'));
});

test('Issue 7: Interact prompts are clear for mouse/touch as well as E', async () => {
  const promptMod = await import('../src/renderer/game/ui/interactPrompt.js');
  const desktopTalk = promptMod.formatInteractPrompt('Talk', { isTouch: false });
  const touchTalk = promptMod.formatInteractPrompt('Talk', { isTouch: true });
  const desktopUse = promptMod.formatInteractPrompt('Interact', { isTouch: false });

  assert.match(desktopTalk, /E/i);
  assert.match(desktopTalk, /Click/i);
  assert.match(desktopTalk, /Talk/i);

  assert.match(touchTalk, /Tap/i);
  assert.match(touchTalk, /Talk/i);

  assert.match(desktopUse, /E/i);
  assert.match(desktopUse, /Click/i);

  for (const rel of [
    'src/renderer/game/scenes/LocalSceneBase.js',
    'src/renderer/game/entities/Npc.js',
    'src/renderer/game/systems/companionSystem.js',
    'src/renderer/game/scenes/OverworldScene.js',
  ]) {
    assert.match(read(rel), /formatInteractPrompt/, `${rel} must use formatInteractPrompt`);
  }
});

test('Issue 8: Calendar date audit — Dec 7, 2026 is Monday (not Tue) and no stale hardcoded date exists in game code', () => {
  // Real calendar math: Dec 7, 2026 is Monday (getDay() === 1)
  const dec7 = new Date(2026, 11, 7);
  assert.equal(dec7.getDay(), 1, 'Dec 7, 2026 is Monday');

  // Verify no stale "Tue, Dec 7" or "Dec 7, 2026" string exists in game source
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|jsx)$/.test(name)) files.push(p);
    }
  };
  walk(join(ROOT, 'src/renderer/game'));
  for (const f of files) {
    const txt = readFileSync(f, 'utf8');
    assert.doesNotMatch(txt, /Tue,\s*Dec\s*7|Dec\s*7,\s*2026/i, `Stale date found in ${f}`);
  }
});
