/**
 * The last of the round-4 polish list.
 *
 *   #8  The HUD quest card sat over the workbench's own caption and prompt,
 *       and over both lab doors, in the garage.
 *   #10 A map node's difficulty stars printed through the second line of a
 *       name that wrapped ("Abandoned Copper Mine"), and "← Back to
 *       Neighborhood" was both clipped at the left edge and underneath the
 *       on-screen arrow pad.
 *   #11 A wrong answer in the mine was never marked wrong: `resolveChallenge`
 *       had no callers anywhere, so the answer fell through to the main
 *       quest's advance and the child got "Grab a steel bracket…".
 *   #12 Nobody in this world is called "System", and the weighing quiz
 *       opened with "You weighed each sample. (no measurements yet)".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { challengeDialogAction } from '../src/renderer/game/systems/subSceneDialog.js';
import { NARRATOR, speakerFor } from '../src/renderer/game/systems/questDialog.js';
import QUESTS from '../src/renderer/game/data/quests.js';
import {
  PROP_CAPTION_DEPTH, PROP_PROMPT_DEPTH,
} from '../src/renderer/game/systems/labelLayout.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/**
 * Every live game source. The caption sweep below walks these rather than
 * naming one file, which is how the old version of that test kept passing
 * while pointing at a scene that no longer existed.
 */
function gameSources() {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${dir}/${entry.name}`);
      else if (/\.(js|jsx)$/.test(entry.name)) out.push(`${dir}/${entry.name}`);
    }
  };
  walk('src/renderer/game');
  return out;
}

const SRC = [
  'src/renderer/game/scenes/LocalSceneBase.js',
  'src/renderer/game/scenes/WorldMapScene.js',
  'src/renderer/game/scenes/BaseSubScene.js',
  'src/renderer/game/systems/obstacleSystem.js',
  'src/renderer/game/systems/sceneTransition.js',
];

// ── #11: a challenge answer is graded ──────────────────────────────────────

test('answering a challenge asks the scene to grade it', () => {
  const dialog = {
    speaker: NARRATOR,
    choices: [{ label: '2 kg', correct: false }, { label: '4 kg', correct: true }],
    step: { type: 'embedded_challenge', challengeId: 'challenge_CopperMineScene_0' },
  };
  assert.deepEqual(challengeDialogAction(dialog, 0),
    { challengeId: 'challenge_CopperMineScene_0', choiceIndex: 0 });
  assert.deepEqual(challengeDialogAction(dialog, 1),
    { challengeId: 'challenge_CopperMineScene_0', choiceIndex: 1 });
});

test('closing a challenge without answering grades nothing', () => {
  const dialog = { step: { type: 'embedded_challenge', challengeId: 'c1' } };
  assert.equal(challengeDialogAction(dialog, undefined), null);
});

test('other dialogs are left to the quest systems', () => {
  assert.equal(challengeDialogAction({ step: { type: 'quiz' } }, 0), null);
  assert.equal(challengeDialogAction({ step: { isSideQuest: true, questId: 'x' } }, 0), null);
  assert.equal(challengeDialogAction(null, 0), null);
});

test('the scene actually calls it', () => {
  // resolveChallenge existed and was never reached; that is the whole bug.
  const base = read('src/renderer/game/scenes/BaseSubScene.js');
  assert.match(base, /this\.resolveChallenge\(challenge\.challengeId, challenge\.choiceIndex\)/);
});

// ── #12: nobody is called "System" ─────────────────────────────────────────

test('no dialog speaks as "System"', () => {
  for (const path of SRC) {
    assert.doesNotMatch(read(path), /speaker: 'System'/,
      `${path} still has a dialog spoken by "System"`);
  }
});

test('a challenge is posed by the notebook, not by "Challenge"', () => {
  const base = read('src/renderer/game/scenes/BaseSubScene.js');
  assert.doesNotMatch(base, /speaker: 'Challenge'/);
  assert.equal(NARRATOR, "Zuzu's notebook");
});

// ── #12: the weighing quiz has something to weigh ──────────────────────────

test('the child weighs the samples before being quizzed on their weight', () => {
  const steps = QUESTS.bridge_collapse.steps;
  const weigh = steps.findIndex((s) => s.id === 'weigh_samples');
  const quiz = steps.findIndex((s) => s.id === 'quiz_weight');
  assert.ok(weigh >= 0, 'there is no step that weighs anything');
  assert.ok(weigh < quiz, 'the quiz comes before the weighing');
  assert.equal(steps[weigh].requiredObservation, 'masses_measured');
  assert.equal(steps[weigh].scene, 'MaterialLabScene');
});

test('the weighing step mirrors the strength step that already worked', () => {
  const steps = QUESTS.bridge_collapse.steps;
  const weigh = steps.find((s) => s.id === 'weigh_samples');
  const strength = steps.find((s) => s.id === 'test_material');
  assert.equal(weigh.type, strength.type);
  assert.ok(weigh.hint, 'a blocked step needs to say what to do');
});

// ── #10: the map ───────────────────────────────────────────────────────────

test('map stars sit under whatever the name came to', () => {
  const map = read('src/renderer/game/scenes/WorldMapScene.js');
  assert.doesNotMatch(map, /text\(x, y \+ 48, stars/, 'the fixed star offset is back');
  assert.doesNotMatch(map, /text\(0, 48, stars/, 'the fixed star offset is back');
  const stacked = map.match(/nameLabel\.y \+ nameLabel\.height/g) || [];
  assert.equal(stacked.length, 2, 'both node renderers must stack the stars');
});

test('the way off the map is readable and out from under the arrow pad', () => {
  const map = read('src/renderer/game/scenes/WorldMapScene.js');
  // This used to pin the literal `text(190, height - 35, ...)`. That
  // position is right on a desktop and wrong on a phone, where the
  // d-pad, the chat button and the legend all want the same row — so
  // the button is placed from a `narrow` branch now (plan 0.12), and
  // what is actually guaranteed is measured in
  // tests/e2e/overlap-coverage.smoke.spec.js at 390x844.
  assert.match(map, /'Back to Neighborhood'[\s\S]{0,260}setOrigin\(0, 0\.5\)/,
    'left-anchored, or the first word runs off the screen');
  assert.match(map, /const narrow = width < 600;/,
    'the bottom row has to know it is on a phone');
  assert.match(map, /const backY = narrow \?/,
    'the back button moves clear of the d-pad on a phone');
});

// ── #8: the HUD gets out of the way at a prop ──────────────────────────────

test('the quest column fades while Zuzu is at something he can use', () => {
  const container = read('src/renderer/game/GameContainer.jsx');
  assert.match(container, /registry\.get\('propPromptVisible'\)/);
  // Faded AND out of the way of taps: an invisible chip that still
  // took a tap sat over the garage workbench (review of 537f25b).
  assert.ok(container.includes("atProp ? 'opacity-0 [&_*]:!pointer-events-none' : 'opacity-100'"),
    'the column must fade, and take no taps while it is faded');
  const base = read('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(base, /registry\.set\('propPromptVisible', anyPrompting\)/,
    'the scene must publish it for the HUD to read');
});

// ── banded captions obey the self-naming rule ──────────────────────────────

test('a caption that names the NPC is read by the notebook', () => {
  // The quest-completion caption is written as narration: "The tire is
  // fixed! Mrs. Ramirez is so happy." Spoken BY her it reads as someone
  // talking about herself. `_emitEnrichedDialog` used to assign the NPC
  // directly and skip the rule that already existed for this.
  const line = 'The tire is fixed! Mrs. Ramirez is so happy.';
  assert.equal(speakerFor({ type: 'dialogue' }, line, 'Mrs. Ramirez', true), NARRATOR);
});

test('a line in her own voice is still hers', () => {
  const line = '"Thank you so much, Zuzu! You\'re a real bike mechanic!"';
  assert.equal(speakerFor({ type: 'dialogue' }, line, 'Mrs. Ramirez', true), 'Mrs. Ramirez');
});

test('the one place captions are built routes them through the rule', () => {
  // This used to read NeighborhoodScene, which assigned the speaker
  // directly in `_emitEnrichedDialog`. That scene is gone (MUST 0.15) and
  // `questDialog` is now the only thing that builds a quest caption, so
  // the rule is checked where the caption is actually made.
  const dialog = read('src/renderer/game/systems/questDialog.js');
  assert.match(dialog, /speaker: speakerFor\(step, text, giverName, giverPresent\)/);
});

test('nothing anywhere assigns a caption speaker behind the rule', () => {
  // The guard the old test was reaching for, over the whole live tree
  // rather than one file: a caption that sets `speaker` next to enriched
  // text has bypassed `speakerFor`, and an NPC starts narrating about
  // herself again.
  const offenders = [];
  for (const file of gameSources()) {
    const src = read(file);
    const direct = src.match(/speaker,\s*\n\s+text: (?:immediateText|enrichedText)/g) || [];
    if (direct.length) offenders.push(`${file} (${direct.length})`);
  }
  assert.deepEqual(offenders, []);
});

// ── the polish tail ────────────────────────────────────────────────────────

test('only the closest prop prompts', () => {
  const p0 = read('src/renderer/game/scenes/LocalSceneBase.js');
  // Two "💬 Interact" chips side by side at the lab doors told the child
  // they could press E on either; E only ever uses the nearest.
  const base = read('src/renderer/game/scenes/LocalSceneBase.js');
  // Plan 0.2 added `&& !suppressed` (a station's own button stands the
  // prompt down); plan 0.3 made the winner whatever E would actually use,
  // which may be an NPC rather than this prop.
  assert.match(p0, /prop\.prompt\.setVisible\(prop === propWins && !suppressed\)/);
  assert.doesNotMatch(base, /prop\.prompt\.setVisible\(prop\._nearby\)/);
});

test('a prompt is drawn above the child standing at it', () => {
  assert.ok(PROP_PROMPT_DEPTH > 6, 'characters are at depth 6');
  assert.ok(PROP_CAPTION_DEPTH > 6);
  assert.ok(PROP_PROMPT_DEPTH > PROP_CAPTION_DEPTH, 'the prompt is the one to read first');
});

test('the HUD chips stay off an open overlay or panel', () => {
  const c = read('src/renderer/game/GameContainer.jsx');
  assert.match(c, /const anyPanelOpen = /);
  // the 💬 button, the first-room hint, the action hint, the physics pop-up
  const gated = c.match(/!anyPanelOpen/g) || [];
  assert.ok(gated.length >= 4, `only ${gated.length} HUD pieces honour the panels`);
  assert.match(c, /physicsQuestion && !dialog && !paused && !overlayOpen && !craftResult/);
});

test("the quiz cards have no empty caption bar", () => {
  const cq = read('src/renderer/game/scenes/CognitiveQuestScene.js');
  assert.doesNotMatch(cq, /fillRoundedRect\(-56, captionY/,
    'the blank pale-blue bar is back');
});

test('the explainer instruction box clears the PATCH tile', () => {
  const layout = JSON.parse(read('public/layouts/flat-tire-explainer.layout.json')).objects;
  const patchRight = layout.patch.x + layout.patch.w / 2;
  const instructionLeft = layout.instruction.x - layout.instruction.w / 2;
  // The drawn box is its border and padding wider than `w`.
  assert.ok(instructionLeft - patchRight >= 24,
    `only ${instructionLeft - patchRight}px between the tile and the box`);
});

// ── P11 / P13 / O7 ─────────────────────────────────────────────────────────

test('a hazard shimmers where it is, instead of flashing the screen red', () => {
  const obs = read('src/renderer/game/systems/obstacleSystem.js');
  assert.doesNotMatch(obs, /cameras\.main\.flash/,
    'the Scorching Pavement sits on the way to the Workshop; it flashed the whole screen every pass');
  assert.match(obs, /function _shimmerHazard/);
});

test('scene titles are off the top edge', () => {
  for (const file of ['copper-mine', 'desert-foraging', 'dry-wash', 'mountain', 'salt-river', 'desert-edge']) {
    const objs = JSON.parse(read(`public/layouts/${file}.layout.json`)).objects;
    for (const [key, value] of Object.entries(objs)) {
      if (!/title|scene_label/.test(key) || typeof value?.y !== 'number') continue;
      assert.ok(value.y >= 46, `${file}/${key} sits at y=${value.y}, where it gets clipped`);
    }
  }
});

test('panels keep their own header and footer opaque', () => {
  const c = read('src/renderer/game/GameContainer.jsx');
  assert.match(c, /shrink-0 rounded-b-xl bg-white px-3 py-1\.5 border-t/,
    'the crafting footer must not let the last card show through');
  assert.match(c, /shrink-0 rounded-t-xl bg-white flex items-center justify-between/,
    'the assistant header must not let the feed scroll through it');
});

test('the assistant feed collapses a repeated line', () => {
  const c = read('src/renderer/game/GameContainer.jsx');
  assert.match(c, /prev\[prev\.length - 1\]\.message === value\.message/);
  assert.match(c, /repeats: \(last\.repeats \|\| 1\) \+ 1/);
});

test('no alert title is a raw id', () => {
  const c = read('src/renderer/game/GameContainer.jsx');
  assert.match(c, /\['side_quest_', 'Side quest'\]/);
  assert.match(c, /\['challenge_', 'Challenge'\]/);
});
