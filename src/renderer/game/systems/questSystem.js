/**
 * Quest system — drives quest progression, step advancement, and rewards.
 *
 * Pure functions that operate on save state. The Phaser scene calls these
 * and then persists the result via saveSystem.
 */

import {
  isQuestStartable,
  COMING_LATER_QUESTS,
  isAct2BiologyUnlocked,
  areAct2BiologyPrerequisitesMet,
} from '../data/questAvailability.js';
import QUESTS from '../data/quests.js';
import { shownChoices } from './quiz/quizOrder.js';
import { addItem, hasItem } from './inventorySystem.js';
import { onRegionDiscovered } from './discoverySystem.js';
import DISCOVERY_UNLOCKS from '../data/discoveryUnlocks.js';
import { revealLocationsByQuestId } from './discoveryBridge.js';
import { runProgressionReachabilityAudit } from './progressionReachabilityAudit.js';
import { stampAct1 } from './act1Progress.js';
import { withStepId } from './questSteps.js';

// ── Discovery → Quest Bridge ─────────────────────────────────────────────────

/**
 * Pending quest unlocks queued by the discovery bridge.
 * Stored as an array of questId strings. Consumed by callers via
 * `consumePendingDiscoveryUnlocks(state)`.
 * @type {string[]}
 */
const _pendingDiscoveryUnlocks = [];

/**
 * Wire discovery events to quest unlocks.
 *
 * Call once at boot (e.g. from GameContainer after quest system is ready).
 * Registers an `onRegionDiscovered` listener that queues quest IDs for
 * non-pending entries in DISCOVERY_UNLOCKS. Queued IDs are consumed by
 * `consumePendingDiscoveryUnlocks(state)` which scenes call on their
 * next interaction checkpoint.
 *
 * Idempotent within a session — safe to call more than once (no duplicate
 * listeners are added because each call registers a distinct closure, but
 * calling multiple times is a no-op as both closures do the same work and
 * `startQuest` already guards against duplicate starts).
 */
export function initDiscoveryQuestBridge() {
  onRegionDiscovered(({ regionId }) => {
    const spec = DISCOVERY_UNLOCKS[regionId];
    if (!spec || spec.pending) return;
    const questId = spec.questId;
    if (!questId) return;
    if (!QUESTS[questId]) {
      // eslint-disable-next-line no-console
      console.warn(`[discovery, then quest] quest "${questId}" not found in QUESTS — skipping`);
      return;
    }
    if (!_pendingDiscoveryUnlocks.includes(questId)) {
      _pendingDiscoveryUnlocks.push(questId);
      // eslint-disable-next-line no-console
      console.log(`[discovery, then quest] queued unlock for quest "${questId}" (region: ${regionId})`);
    }
  });
}

/**
 * Consume any discovery-triggered quest unlock queue.
 *
 * Call this from scene checkpoints (e.g. NPC interaction, scene entry) where
 * it is natural to offer the player a new quest. The functional quest pattern
 * is preserved: this returns an updated state, leaving persistence to the caller.
 *
 * @param {object} state — current game save state
 * @returns {object} Updated state with any queued quests started (if none were
 *   active and the quests are valid). If nothing was consumed, returns `state`
 *   unchanged.
 */
export function consumePendingDiscoveryUnlocks(state) {
  if (_pendingDiscoveryUnlocks.length === 0) return state;

  let current = state;
  // Drain the queue — splice as we go so partial consumption is safe.
  while (_pendingDiscoveryUnlocks.length > 0) {
    const questId = _pendingDiscoveryUnlocks[0];
    const updated = startQuest(current, questId);
    if (updated) {
      // Successfully started — advance state.
      current = updated;
      _pendingDiscoveryUnlocks.splice(0, 1);
      // startQuest only allows one active quest at a time — stop if we started one.
      if (current.activeQuest) break;
    } else {
      // Can't start (busy / already done) — remove from queue and move on.
      _pendingDiscoveryUnlocks.splice(0, 1);
    }
  }

  return current;
}

/**
 * Start a quest by id. Returns updated save state, or null if already active.
 */
export function startQuest(state, questId) {
  if (state.activeQuest) return null; // one at a time for now
  if (state.completedQuests.includes(questId)) return null; // already done

  const quest = QUESTS[questId];
  if (!quest) return null;
  // Written but not playable yet (data/questAvailability.js): whatever
  // asked - the board, a giver, a discovery - the answer is no.
  if (!isQuestStartable(questId, state)) return null;
  // Act 2 biology chain: once unlocked, still only in prerequisite order.
  if (
    COMING_LATER_QUESTS.has(questId)
    && isAct2BiologyUnlocked(state)
    && !areAct2BiologyPrerequisitesMet(questId, state)
  ) return null;

  // Reverse discovery bridge — reveal any world-map locations associated
  // with this quest in DISCOVERY_UNLOCKS so the player can find their way.
  // Without this, fog-of-war (added in commit 5360e29 by world-node-gating)
  // hides quest-required locations and produces soft-locks like
  // bridge_collapse step 6 needing copper_ore_sample from a fogged mine.
  // If WorldMapScene isn't mounted, the reveal is queued and drained on
  // its next mount via _drainPendingReveals().
  try {
    revealLocationsByQuestId(questId);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[questSystem] revealLocationsByQuestId threw for', questId, e);
  }

  // DEV-only: post-activation reachability audit. Logs soft-lock candidates
  // but does NOT abort the quest start (signal, not gate).
  if (import.meta.env?.DEV) {
    try {
      const postState = {
        ...state,
        activeQuest: withStepId({ id: questId, stepIndex: 0 }),
      };
      runProgressionReachabilityAudit(postState, { silent: false });
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[questSystem] progression audit threw for', questId, e);
    }
  }

  const startLine = `New quest: ${quest.title}`;
  const existingJournal = Array.isArray(state.journal) ? state.journal : [];
  return {
    ...state,
    // The id travels with the number so a later insert into the step
    // list can be migrated without guessing.
    activeQuest: withStepId({ id: questId, stepIndex: 0 }),
    journal: existingJournal.includes(startLine)
      ? existingJournal
      : [...existingJournal, startLine],
  };
}

/** Get the current step object for the active quest, or null. */
export function getCurrentStep(state) {
  if (!state.activeQuest) return null;
  const quest = QUESTS[state.activeQuest.id];
  if (!quest) return null;
  return quest.steps[state.activeQuest.stepIndex] || null;
}

/** Get full quest metadata for the active quest. */
export function getActiveQuest(state) {
  if (!state.activeQuest) return null;
  return QUESTS[state.activeQuest.id] || null;
}

/**
 * Try to advance to the next step.
 *
 * For 'use_item' steps, verifies the item is in inventory.
 * For 'quiz' steps, the caller must pass `choiceIndex` for the selected answer.
 *
 * Returns { state, ok, message } — ok is false if blocked.
 */
export function advanceQuest(state, choiceIndex) {
  const step = getCurrentStep(state);
  if (!step) return { state, ok: false, message: 'No active quest.' };

  const quest = QUESTS[state.activeQuest.id];

  // --- Handle requirements based on step type ---------------------------------
  if (step.type === 'use_item') {
    if (!hasItem(state.inventory, step.requiredItem)) {
      return {
        state,
        ok: false,
        message: step.hint || `You need: ${step.requiredItem}`,
      };
    }
  }

  if (step.type === 'forage') {
    if (!hasItem(state.inventory, step.requiredItem)) {
      return {
        state,
        ok: false,
        message: step.hint || `Forage to find: ${step.requiredItem}`,
      };
    }
  }

  if (step.type === 'craft') {
    const resultItem = step.requiredRecipe;
    if (!hasItem(state.inventory, resultItem)) {
      return {
        state,
        ok: false,
        message: step.hint || `Craft the required item first.`,
      };
    }
  }

  if (step.type === 'observe') {
    if (
      step.requiredObservation &&
      !state.observations?.includes(step.requiredObservation)
    ) {
      return {
        state,
        ok: false,
        message: step.hint || `Observe: ${step.requiredObservation}`,
      };
    }
  }

  if (step.type === 'quiz') {
    if (choiceIndex === undefined || choiceIndex === null) {
      return { state, ok: false, message: 'Pick an answer first.' };
    }
    // The order the child was SHOWN, which is not the order in the
    // file: questDialog publishes a seeded shuffle, and indexing the
    // file here scored a correct answer as wrong.
    const choice = shownChoices(step)[choiceIndex];
    if (!choice?.correct) {
      return { state, ok: false, message: 'Hmm, not quite — try again!' };
    }
  }

  // --- Advance -----------------------------------------------------------------
  const nextIndex = state.activeQuest.stepIndex + 1;

  // If we just completed the last step, finish the quest.
  if (nextIndex >= quest.steps.length) {
    return finishQuest(state, quest);
  }

  return {
    state: {
      ...state,
      activeQuest: withStepId({ ...state.activeQuest, stepIndex: nextIndex }),
    },
    ok: true,
    message: null,
  };
}

/** Internal — complete the quest, grant rewards, clear active quest. */
function finishQuest(state, quest) {
  const existingJournal = Array.isArray(state.journal) ? state.journal : [];
  const completeLine = `Quest complete: ${quest.title}`;
  const completedQuests = Array.isArray(state.completedQuests) ? state.completedQuests : [];
  if (completedQuests.includes(quest.id)) {
    // Already recorded as completed: never pay or log the completion twice.
    return {
      state: stampAct1({
        ...state,
        activeQuest: null,
      }),
      ok: true,
      message: 'Quest complete!',
    };
  }

  if (existingJournal.includes(completeLine)) {
    // Old save: the journal already says "Quest complete" but the quest was
    // never recorded in completedQuests. Record it now (so unlocks and
    // follow-on quests see it) without logging or paying the completion
    // a second time.
    return {
      state: stampAct1({
        ...state,
        completedQuests: [...completedQuests, quest.id],
        activeQuest: null,
      }),
      ok: true,
      message: 'Quest complete!',
    };
  }

  let inventory = [...state.inventory];
  const upgrades = [...state.upgrades];

  // Grant reward items.
  for (const itemId of quest.reward?.items || []) {
    inventory = addItem(inventory, itemId);
    if (itemId === 'basic_pump' || itemId.startsWith('upgrade_')) {
      upgrades.push(itemId);
    }
  }

  const earnedBucks = quest.reward?.zuzubucks || 0;
  const earnedRep = quest.reward?.reputation || 0;

  const journalEntries = [
    `Quest complete: ${quest.title}`,
    ...(quest.reward?.items || []).map((id) => `Received: ${id}`),
  ];
  if (earnedBucks > 0) journalEntries.push(`Earned ${earnedBucks} Zuzubucks!`);
  if (earnedRep > 0) journalEntries.push(`Reputation +${earnedRep}`);

  return {
    state: stampAct1({
      ...state,
      inventory,
      upgrades,
      zuzubucks: (state.zuzubucks || 0) + earnedBucks,
      reputation: (state.reputation || 0) + earnedRep,
      completedQuests: [...state.completedQuests, quest.id],
      activeQuest: null,
      journal: [...state.journal, ...journalEntries],
    }),
    ok: true,
    message: 'Quest complete!',
  };
}

/**
 * Immediately advance any active 'forage' step whose requiredItem is already
 * in the player's inventory so the HUD tracker never lags behind pickups or
 * asks for items the child already collected.
 */
export function syncForageStepWithInventoryDetailed(state) {
  let next = state;
  const autoCompleted = [];
  for (let i = 0; i < 6; i++) {
    const step = getCurrentStep(next);
    if (!step || step.type !== 'forage' || !step.requiredItem) break;
    if (!hasItem(next.inventory, step.requiredItem)) break;
    const res = advanceQuest(next);
    if (!res.ok) break;
    autoCompleted.push({ stepId: step.id, itemId: step.requiredItem });
    next = res.state;
  }
  return { state: next, autoCompleted };
}

export function syncForageStepWithInventory(state) {
  return syncForageStepWithInventoryDetailed(state).state;
}

/**
 * Mint copper_ore_sample when the player mines surface_copper or deep_copper
 * during bridge_collapse step collect_copper, AND immediately sync the forage
 * step so the HUD advances 6/17 -> 7/17 right away (never staying stuck at 6/17
 * or jumping 6/17 -> 8/17 on a later pickup). Also self-heals saves already
 * holding copper_ore_sample while stuck on collect_copper.
 */
export function mintCopperOreSampleAndSync(state) {
  const aq = state?.activeQuest;
  if (aq?.id !== 'bridge_collapse') return { state, minted: false };
  const step = getCurrentStep(state);
  if (step?.id !== 'collect_copper') return { state, minted: false };

  const inv = state.inventory || [];
  const hasCanonical = inv.includes('copper_ore_sample');
  const hasMineCopper = inv.some((id) => id === 'surface_copper' || id === 'deep_copper');

  if (!hasCanonical && !hasMineCopper) return { state, minted: false };

  const minted = !hasCanonical;
  const withSample = minted
    ? { ...state, inventory: [...inv, 'copper_ore_sample'] }
    : state;
  const synced = syncForageStepWithInventory(withSample);
  return { state: synced, minted };
}

