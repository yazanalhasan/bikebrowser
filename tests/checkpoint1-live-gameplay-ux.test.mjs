/**
 * Fail-before / pass-after regression tests for Work Board Card #59
 * (Checkpoint 1 live playthrough fixes on main @ f13e8d13).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { getQuestBoard } from '../src/renderer/game/data/questBoard.js';
import * as questDialog from '../src/renderer/game/systems/questDialog.js';
import QUESTS from '../src/renderer/game/data/quests.js';

const LOCAL_SCENE_BASE = readFileSync('src/renderer/game/scenes/LocalSceneBase.js', 'utf8');
const STREET_BLOCK = readFileSync('src/renderer/game/scenes/StreetBlockScene.js', 'utf8');
const GAME_CONTAINER = readFileSync('src/renderer/game/GameContainer.jsx', 'utf8');
const INDEX_CSS = readFileSync('src/renderer/index.css', 'utf8');

test('Issue 1: LocalSceneBase guards exit zones & pointer clicks while dialog/modal is open or just closed', () => {
  assert.match(
    LOCAL_SCENE_BASE,
    /_isUiBlockingWorldInput\s*\(/,
    'LocalSceneBase must define _isUiBlockingWorldInput() to block click-through to exit zones',
  );
  const takeExitBlock = LOCAL_SCENE_BASE.slice(
    LOCAL_SCENE_BASE.indexOf('const takeExit'),
    LOCAL_SCENE_BASE.indexOf('const takeExit') + 350,
  );
  assert.match(
    takeExitBlock,
    /_isUiBlockingWorldInput\(\)/,
    'takeExit must ignore pointerdown when a dialog/modal is open or just closed',
  );
  assert.match(
    GAME_CONTAINER,
    /dialogClosedAt/,
    'GameContainer must stamp dialogClosedAt in registry when closing a dialog',
  );
});

test('Issue 2: Quiz wrong-answer feedback replaces cleanly without stacking and adds a gentle hint after misses', () => {
  assert.equal(
    typeof questDialog.buildQuizRetryDialog,
    'function',
    'questDialog must export buildQuizRetryDialog(step, state, message, attempts)',
  );

  const chainQuiz = QUESTS.chain_repair.steps.find((s) => s.type === 'quiz');
  const state = { activeQuest: { id: 'chain_repair', stepIndex: 4 }, completedQuests: [] };

  const miss1 = questDialog.buildQuizRetryDialog(chainQuiz, state, 'Hmm, not quite — try again!', 1);
  const miss2 = questDialog.buildQuizRetryDialog(chainQuiz, state, 'Hmm, not quite — try again!', 2);
  const miss3 = questDialog.buildQuizRetryDialog(chainQuiz, state, 'Hmm, not quite — try again!', 3);

  assert.equal(miss1.quizFeedback, 'Hmm, not quite — try again!');
  assert.equal(miss2.quizFeedback, 'Hmm, not quite — try again!');
  assert.equal(miss3.quizFeedback, 'Hmm, not quite — try again!');
  assert.equal(miss1.text, chainQuiz.text);
  assert.equal(miss2.text, chainQuiz.text);
  assert.equal(miss3.text, chainQuiz.text);
  assert.equal((miss3.text.match(/not quite/gi) || []).length, 0);

  assert.equal(miss1.quizHint, null);
  assert.ok(typeof miss2.quizHint === 'string' && miss2.quizHint.length > 10, '2nd miss must include a gentle hint');
  assert.ok(typeof miss3.quizHint === 'string' && miss3.quizHint.length > 10, '3rd miss must include a gentle hint');

  assert.doesNotMatch(
    GAME_CONTAINER,
    /Not quite\. Try the other idea\.\\n\\n\$\{dialog\.text\}/,
    'GameContainer field lesson retry must not prepend onto dialog.text repeatedly',
  );
});

test('Issue 3: Street Block heat/hydration toast and Quest Complete banner stay clear of Zuzu and Mr. Chen', () => {
  const toastStart = INDEX_CSS.indexOf('.game-toast-stack {');
  const toastEnd = INDEX_CSS.indexOf('}', toastStart);
  const defaultRule = INDEX_CSS.slice(toastStart, toastEnd);
  assert.doesNotMatch(defaultRule, /bottom:\s*11rem/, 'default .game-toast-stack must not sit at bottom: 11rem over Zuzu');
  assert.match(defaultRule, /top:\s*[\d.]+rem/, 'default .game-toast-stack should anchor in the upper clear band');

  const celStart = STREET_BLOCK.indexOf('_showRewardCelebration(');
  const celBlock = STREET_BLOCK.slice(celStart, celStart + 1200);
  assert.doesNotMatch(
    celBlock,
    /cam\.scrollY\s*\+\s*cam\.height\s*\/\s*2/,
    'Quest Complete celebration must not sit at cam.height / 2 where Mr. Chen and his label stand',
  );
});

test('Issue 4: Pressing Escape closes open modals like Quest Board without breaking quest dialog', () => {
  assert.match(
    GAME_CONTAINER,
    /e\.key\s*[!=]==\s*['"]Escape['"]/,
    'GameContainer must listen for Escape keydown to close open modals',
  );
  assert.match(
    GAME_CONTAINER,
    /showQuestBoard[\s\S]{0,300}setShowQuestBoard\(false\)/,
    'Escape handler must close Quest Board when open',
  );
});

test('Issue 5: Clicking an NPC covers full body height and talks directly when npc.isNearby()', () => {
  const addNpcStart = LOCAL_SCENE_BASE.indexOf('addNpc(config)');
  const addNpcBlock = LOCAL_SCENE_BASE.slice(addNpcStart, addNpcStart + 2200);

  assert.match(
    addNpcBlock,
    /npc\.isNearby\(\)/,
    'NPC pointerdown must check npc.isNearby() directly so clicking an NPC in range talks even next to a bike',
  );
  assert.match(
    addNpcBlock,
    /cursor\s*=\s*['"]pointer['"]/,
    'NPC hit target must show pointer cursor on hover',
  );
  assert.doesNotMatch(
    addNpcBlock,
    /new Phaser\.Geom\.Rectangle\(-reach \/ 2,\s*-reach \/ 2,\s*reach,\s*reach\)/,
    'NPC hit rect must cover upper body/head above feet, not symmetric (-reach/2, -reach/2)',
  );
});

test('Issue 6: Quest Board Suggested list prioritizes unfinished T1 quests before T2 quests', () => {
  const board = getQuestBoard({
    completedQuests: ['flat_tire_repair'],
    activeQuest: null,
  });

  assert.ok(board.suggested.length >= 1, 'Suggested list should include unfinished T1 quest');
  assert.equal(board.suggested[0].id, 'chain_repair', 'Unfinished T1 chain_repair must be first in Suggested');
  assert.ok(
    board.suggested.every((q) => q.tier === 1),
    'Suggested list must not show T2 quests while T1 is incomplete; got: ' + board.suggested.map((q) => q.id + '(T' + q.tier + ')').join(', '),
  );

  const boardAfterT1 = getQuestBoard({
    completedQuests: ['flat_tire_repair', 'chain_repair'],
    activeQuest: null,
  });
  assert.ok(boardAfterT1.suggested.length > 0, 'After T1 is complete, T2 quests should appear in Suggested');
  assert.ok(boardAfterT1.suggested.every((q) => q.tier === 2), 'Suggested should prioritize T2 quests once T1 is complete');
});
