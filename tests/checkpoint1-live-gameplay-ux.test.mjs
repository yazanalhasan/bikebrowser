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

// ── Round 2 (P2 QA + P3 EB3 review of Draft PR #34) ─────────────────────────

function methodBody(src, signature) {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, 'missing ' + signature);
  // Grab until the next method at the same indentation (two spaces + identifier + '(').
  const rest = src.slice(start + signature.length);
  const next = rest.search(/\n  (?:\/\*\*|async )?[A-Za-z_$][\w$]*\s*\([^)]*\)\s*\{/);
  return src.slice(start, next >= 0 ? start + signature.length + next : undefined);
}

function ruleBody(css, selector, from = 0) {
  const at = css.indexOf(selector, from);
  assert.ok(at >= 0, 'missing CSS rule ' + selector);
  return { body: css.slice(at, css.indexOf('}', at)), at };
}

test('Round 2 / Issue 1: the 350ms post-dialog grace window really blocks world input', () => {
  const body = methodBody(LOCAL_SCENE_BASE, '_isUiBlockingWorldInput() {');
  assert.match(body, /registry\??\.get\??\.?\(\s*['"]dialogEvent['"]\s*\)/, 'guard must check an open dialog');
  assert.match(body, /registry\??\.get\??\.?\(\s*['"]uiPanelOpen['"]\s*\)/, 'guard must check an open HUD panel');
  const grace = body.match(/closedAt\s*&&\s*Date\.now\(\)\s*-\s*closedAt\s*<\s*(\d+)\s*\)\s*return true/);
  assert.ok(grace, 'guard must block for a grace window after dialogClosedAt');
  assert.ok(Number(grace[1]) >= 300 && Number(grace[1]) <= 600, 'grace window should be ~350ms, got ' + grace[1]);
  assert.match(body, /registry\??\.get\??\.?\(\s*['"]dialogClosedAt['"]\s*\)/, 'guard must read dialogClosedAt');

  // Scene-drop guard: exit taps and world pointer taps consult the guard.
  const takeExit = LOCAL_SCENE_BASE.slice(LOCAL_SCENE_BASE.indexOf('const takeExit'), LOCAL_SCENE_BASE.indexOf('const takeExit') + 350);
  assert.match(takeExit, /if \(this\._transitioning \|\| this\._isUiBlockingWorldInput\(\)\) return;/);
  const ptr = methodBody(LOCAL_SCENE_BASE, '_handlePointerInteract(pointer) {');
  assert.match(ptr.slice(0, 200), /if \(this\._isUiBlockingWorldInput\(\)\) return;/);

  // Both close paths stamp dialogClosedAt.
  const stamps = GAME_CONTAINER.match(/registry\??\.(?:set|set\??\.)\(\s*['"]dialogClosedAt['"]\s*,\s*Date\.now\(\)\s*\)/g) || [];
  assert.ok(stamps.length >= 2, 'dialogClosedAt must be stamped when a dialog closes (listener + Close button), got ' + stamps.length);
});

test('Round 2 / Issue 1: delayed repair-step dialogs never reopen after the scene is left', () => {
  const timers = [...STREET_BLOCK.matchAll(/this\._pendingStepTimer = this\.time\.delayedCall\(650, \(\) => \{([\s\S]*?)\n\s*\}\);/g)];
  assert.equal(timers.length, 2, 'expected the Ramirez and Chen repair delayed-step timers');
  for (const m of timers) {
    assert.match(m[1], /if \(!this\.scene\?\.isActive\?\.\(\)\) return;/, 'delayed step must bail out once the scene is no longer active');
  }
});

test('Round 2 / Issue 4: Escape closes the Quest Board specifically', () => {
  const at = GAME_CONTAINER.indexOf("const onKeyDown = (e) => {");
  assert.ok(at >= 0, 'Escape keydown handler missing');
  // Card #60 registers this listener with the capture flag, so match the
  // call with or without it; otherwise the slice ran to the end of the file and
  // matched unrelated dialogEvent code after the handler.
  const endRel = GAME_CONTAINER.slice(at).search(/window\.addEventListener\('keydown', onKeyDown\b/);
  assert.ok(endRel > 0, 'Escape keydown listener registration missing');
  const handler = GAME_CONTAINER.slice(at, at + endRel);
  assert.match(handler, /e\.key !== ['"]Escape['"]/);
  assert.match(handler, /else if \(showQuestBoard\) \{ setShowQuestBoard\(false\); \}/, 'Escape must close the Quest Board');
  assert.doesNotMatch(handler, /setDialog\(null\)|dialogEvent/, 'Escape must not close required quest dialogue');
});

test('Round 2 / Issue 3: phone toast stack and Quest Complete celebration use separate vertical bands', () => {
  const phoneAt = INDEX_CSS.indexOf('@media (max-width: 640px)');
  assert.ok(phoneAt >= 0, 'phone media query missing');
  const phoneRule = ruleBody(INDEX_CSS, '.game-toast-stack', phoneAt).body;
  const topRem = Number((phoneRule.match(/top:\s*([\d.]+)rem/) || [])[1]);
  assert.ok(topRem >= 12, 'phone toast must start below the top-left HUD stack (~190px), got ' + topRem + 'rem');
  const toastTop = topRem * 16;
  const toastBottom = toastTop + 80; // two-line toast measured ~59-78px tall at 390x844

  const cel = methodBody(STREET_BLOCK, '_showRewardCelebration(state, earned = {}) {');
  assert.match(cel, /const phonePortrait = viewW <= 640 && viewH > 500;/, 'celebration must detect narrow portrait phones');
  const branch = cel.match(/const cy = phonePortrait\s*\?\s*Math\.round\(cam\.height \* (0\.\d+)\)/);
  assert.ok(branch, 'celebration must pick the lower band only when phonePortrait is true');
  const frac = Number(branch[1]);
  assert.ok(frac >= 0.62 && frac <= 0.74, 'phone celebration centre should sit in the lower clear band, got ' + frac);
  const H = 844;
  const cy = Math.round(H * frac);
  const celTop = cy - 18;
  const celBottom = cy + 46;
  assert.ok(celTop >= toastBottom + 8, 'phone celebration top ' + celTop + ' must be below phone toast bottom ' + toastBottom);
  assert.ok(toastTop >= 192, 'phone toast top must clear the Zuzubucks chip (~190px)');
  assert.ok(toastBottom <= 296, 'phone toast bottom must stay above Zuzu name label (~302px)');
  assert.ok(celTop >= 505, 'phone celebration must start below Mr. Chen name label (~500px)');
  assert.ok(celBottom <= 675, 'phone celebration must end above the d-pad (~680px)');
});

test('Round 2 / NICE: toast stack paints below open HUD panels', () => {
  const base = ruleBody(INDEX_CSS, '.game-toast-stack {').body;
  const z = Number((base.match(/z-index:\s*(\d+)/) || [])[1]);
  assert.ok(z < 20, 'toast stack z-index must be below HUD panels (z-20), got ' + z);
  assert.ok(z >= 1, 'toast stack must stay above the canvas');
});
