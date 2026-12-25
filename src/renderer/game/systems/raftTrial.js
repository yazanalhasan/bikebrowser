/**
 * The raft trial at the Lake Edge dock: pick a hull material, place the cargo,
 * watch what the water does. The Floating Challenge is credited only after both
 * choices have been made and the raft floats level.
 *
 * Pure so it can be tested without Phaser. The dialog it returns carries
 * `step.type === 'raft_trial'`, which the scene routes back into `answerRaft`.
 */

import { shownChoices } from './quiz/quizOrder.js';

const STAGES = {
  hull: {
    text: 'Raft test, part 1 of 2: what should the hull be made of?',
    choices: [
      {
        label: 'Mesquite wood (0.83 g/cm³)',
        correct: true,
        result: 'The mesquite hull floats. It is less dense than water (1.0 g/cm³).',
      },
      {
        label: 'Copper bar (8.9 g/cm³)',
        correct: false,
        result: 'Splash! The solid copper hull sinks. It is much denser than water.',
      },
      {
        label: 'Solid steel (7.8 g/cm³)',
        correct: false,
        result: 'Splash! The solid steel hull sinks. It is much denser than water.',
      },
    ],
  },
  cargo: {
    text: 'Raft test, part 2 of 2: where should the cargo go?',
    choices: [
      {
        label: 'Low in the middle',
        correct: true,
        result: 'The raft sits level and stays steady.',
      },
      {
        label: 'All on one side',
        correct: false,
        result: 'The raft tilts toward the heavy side and the cargo slides off!',
      },
      {
        label: 'Stacked tall in the middle',
        correct: false,
        result: 'The first ripple rocks the tall stack and the raft tips over!',
      },
    ],
  },
};

/** The dialog for one stage, with feedback from the previous choice if any. */
export function raftDialog(stage, feedback = null) {
  const { text, choices } = STAGES[stage];
  const step = { id: `raft_${stage}`, type: 'raft_trial', stage, choices };
  return {
    speaker: 'Zuzu',
    text,
    choices: shownChoices(step),
    step,
    ...(feedback
      ? { quizFeedback: feedback.text, quizFeedbackTone: feedback.tone }
      : {}),
  };
}

/**
 * Judge a pick.
 *
 * @returns {{ passed: true }|{ passed: false, dialog: object }|null}
 *   null when nothing was picked.
 */
export function answerRaft(dialog, choiceIndex) {
  const stage = dialog?.step?.stage;
  const choice = dialog?.choices?.[choiceIndex];
  if (!STAGES[stage] || !choice) return null;
  if (!choice.correct) {
    return { passed: false, dialog: raftDialog(stage, { text: choice.result, tone: 'wrong' }) };
  }
  if (stage === 'hull') {
    return { passed: false, dialog: raftDialog('cargo', { text: choice.result, tone: 'correct' }) };
  }
  return { passed: true };
}
