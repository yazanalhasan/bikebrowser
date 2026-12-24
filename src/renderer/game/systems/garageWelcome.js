/**
 * Zuzu's welcome to the garage is said once.
 *
 * Owner playtest, 2026-11-28: "Welcome to my garage! I'm Zuzu..." kept
 * coming back. The garage used to decide to show it, wait 600 ms, show
 * it, and only THEN write `hasSeenOnboarding`. For those 600 ms - and for
 * good, if anything wrote an older copy of the save over the flag - the
 * next visit to the garage decided to show it again.
 *
 * Two things stop that:
 *   - the flag is claimed BEFORE the line is shown, in the same tick as
 *     the decision, so there is no window;
 *   - a claim is remembered for the life of the page, per save, so a
 *     save that loses the flag still cannot welcome the child twice in
 *     one sitting. A new adventure has a new saveId and is welcomed.
 */

const welcomedSaves = new Set();

const saveKey = (state) => state?.saveId || 'save-without-id';

/**
 * Decide whether the welcome should be shown now.
 *
 * @param {object} state - the game state the garage was created with
 * @returns {object|null} the state to store (flag set) when the welcome
 *   should be shown; null when it must not be.
 */
export function claimGarageWelcome(state) {
  if (!state || state.hasSeenOnboarding) return null;
  const key = saveKey(state);
  if (welcomedSaves.has(key)) return null;
  welcomedSaves.add(key);
  return { ...state, hasSeenOnboarding: true };
}

/** Tests only: forget every claim. */
export function resetGarageWelcomeForTests() {
  welcomedSaves.clear();
}
