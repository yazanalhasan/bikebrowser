/**
 * Step-sequence rules for the repair rigs.
 *
 * Pure: no Phaser, no saves, no clock, no scene imports. A run is a plain
 * object and every call returns a new one, so a rig can be played to the
 * end in a unit test with nothing else loaded.
 */

/** A fresh attempt at a rig. */
export function createRun(rig) {
  return { rigId: rig.id, done: [], mistakes: 0, complete: false };
}

/** The step that should come next, or null when the rig is finished. */
export function nextStep(rig, run) {
  return rig.steps[run.done.length] || null;
}

/**
 * The child did something.
 *
 * A wrong step never undoes work already done: it counts a mistake and
 * answers with a hint. A step that is already done is not a mistake.
 *
 * @returns {{run: object, ok: boolean, completed: boolean, hint: string|null}}
 *   `completed` is true only on the move that finishes the rig.
 */
export function attemptStep(rig, run, stepId) {
  const same = { run, ok: false, completed: false, hint: null };
  if (!rig.steps.some((s) => s.id === stepId)) return same;
  if (run.done.includes(stepId)) return { ...same, hint: 'You have already done that one.' };
  const expected = nextStep(rig, run);
  if (!expected) return same;

  if (expected.id !== stepId) {
    const failure = (rig.failures || []).find(
      (f) => f.attempt === stepId && !run.done.includes(f.needs),
    );
    return {
      ...same,
      run: { ...run, mistakes: run.mistakes + 1 },
      hint: failure ? failure.message : `Not yet. ${expected.hint}`,
    };
  }

  const done = [...run.done, stepId];
  const complete = done.length === rig.steps.length;
  return {
    run: { ...run, done, complete }, ok: true, completed: complete, hint: null,
  };
}

/**
 * The order the step tiles are laid out in: mixed up, the same on every
 * visit, and never the answer read left to right.
 */
export function tileOrder(rig) {
  const hash = (text) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  };
  const mixed = rig.steps
    .map((s) => ({ s, k: hash(`${rig.id}:${s.id}`) }))
    .sort((a, b) => a.k - b.k)
    .map((e) => e.s);
  const unmixed = mixed.every((s, i) => s === rig.steps[i]);
  return unmixed ? [...mixed.slice(1), mixed[0]] : mixed;
}

/**
 * Has the child earned this rig?
 *
 * The caller says which regions are finished, because that is a rule of
 * the game and not of a rig.
 *
 * @param {object} rig
 * @param {object} state the game save (read only; may be empty)
 * @param {{alwaysOwned?: boolean, isRegionComplete?: (region: string) => boolean}} [ctx]
 */
export function isRigUnlocked(rig, state, ctx = {}) {
  const req = rig.unlock;
  if (!req) return true;
  if (req.kind === 'build_acquired') {
    return Boolean(ctx.alwaysOwned) || Boolean(state?.ownedBuilds?.includes(req.build));
  }
  if (req.kind === 'quest_complete') {
    // A build whose first quest does not exist yet stays locked.
    return Boolean(req.questId) && Boolean(state?.completedQuests?.includes(req.questId));
  }
  if (req.kind === 'region_complete') {
    return Boolean(ctx.isRegionComplete?.(req.region));
  }
  return false;
}

/** What to tell a child who taps a locked station. */
export function lockedReason(rig, questTitle) {
  const req = rig.unlock || {};
  if (req.kind === 'build_acquired') return 'Get this build first.';
  if (req.kind === 'quest_complete') {
    return questTitle ? `Finish the quest "${questTitle}" first.` : 'Finish this build\'s first quest.';
  }
  return 'Finish everything in this region first.';
}
