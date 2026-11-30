/**
 * parkedBikeTurn.js: what tapping Mr. Chen's parked bike should do
 * while his chain job is open.
 *
 * Before this, the bike only knew about the later motor-cleaning job.
 * During `chain_repair` it said "This is Mr. Chen's bike..." and the
 * whole repair had to be done by talking to Mr. Chen, with the bike it
 * was about standing next to him doing nothing. Mrs. Ramirez's bike
 * already worked the other way: look at the bike, work on the bike.
 * This makes the two the same (repair-scenes brief, section 3.2).
 *
 * Pure: it reads the save and answers; the scene does the acting. No
 * quest step is added, renamed or reordered.
 */

export const CHAIN_QUEST_ID = 'chain_repair';

/** The two tool steps that can be done at the bike, with their feedback. */
export const CHAIN_TOOL_STEPS = Object.freeze({
  use_wrench: Object.freeze({
    sfx: 'wrench_turn',
    line: 'The wrench eases the derailleur straight again.',
  }),
  use_lube: Object.freeze({
    sfx: 'chain_click',
    line: 'The lube soaks into the links. The chain runs smoothly and quietly.',
  }),
});

/** Said at the bike before Mr. Chen has been asked about it. */
export const CHAIN_ASK_FIRST = "Something is wrong with the chain on Mr. Chen's bike. I should ask him what happened first.";

/**
 * @param state  the save
 * @param step   the active quest's current step (or null)
 * @returns null when this tap is not about the chain job (the caller
 *          carries on with what it did before), otherwise one of:
 *   { kind: 'ask_first', line }        nobody has started the job
 *   { kind: 'advance' }                talk or inspect: move on, show the next step
 *   { kind: 'explainer', explainerId } the close-up, when the step is one
 *   { kind: 'use_tool', stepId, sfx, line }
 *   { kind: 'show_step' }              read the current step again
 */
export function chenBikeChainTurn(state, step) {
  const done = state?.completedQuests?.includes(CHAIN_QUEST_ID);
  if (done) return null;
  if (!state?.activeQuest) return { kind: 'ask_first', line: CHAIN_ASK_FIRST };
  if (state.activeQuest.id !== CHAIN_QUEST_ID) return null;
  if (!step) return null;
  if (step.type === 'explainer' && step.explainerId) {
    return { kind: 'explainer', explainerId: step.explainerId };
  }
  if (step.id === 'talk' || step.id === 'inspect') return { kind: 'advance' };
  if (step.type === 'use_item' && CHAIN_TOOL_STEPS[step.id]) {
    return { kind: 'use_tool', stepId: step.id, ...CHAIN_TOOL_STEPS[step.id] };
  }
  return { kind: 'show_step' };
}
