/**
 * gameHud.js — Non-Phaser HUD helpers.
 *
 * The actual HUD rendering is done by React in GameContainer.jsx.
 * This module provides derived-state helpers so the React layer can
 * quickly compute what to show without reaching into quest/item internals.
 */

import QUESTS from '../data/quests.js';
import ITEMS, { itemName } from '../data/items.js';
import { formatZoneHintForItem } from '../systems/questZoneHints.js';
import {
  formatWorkbenchRecipeNote,
  getKnownWorkbenchRecipes,
} from '../data/workbenchRecipes.js';

/** Return a short quest tracker string for the HUD. */
export function getQuestSummary(state) {
  if (!state?.activeQuest) return null;

  const quest = QUESTS[state.activeQuest.id];
  if (!quest) return null;

  const step = quest.steps[state.activeQuest.stepIndex];
  const progress = `${state.activeQuest.stepIndex + 1}/${quest.steps.length}`;

  let stepHint = null;
  if (step?.type === 'use_item') {
    stepHint = `Need: ${ITEMS[step.requiredItem]?.icon || ''} ${ITEMS[step.requiredItem]?.name || step.requiredItem}`;
  } else if (step?.type === 'forage' && step?.requiredItem) {
    stepHint = `Forage: ${ITEMS[step.requiredItem]?.icon || ''} ${ITEMS[step.requiredItem]?.name || step.requiredItem}`;
  } else if (step?.type === 'observe') {
    stepHint = step.hint ? 'Next step ready' : 'Try it out!';
  } else if (step?.type === 'quiz') {
    stepHint = 'Answer the question!';
  } else if (step?.type === 'dialogue') {
    stepHint = 'Talk to continue...';
  } else if (step?.type === 'inspect') {
    stepHint = 'Look closely...';
  } else if (step?.type === 'complete') {
    stepHint = 'Almost done!';
  }

  // Where to go for it. Surface step hints for use_item, forage, and observe
  // steps so the child can always tap "Where do I find it?" for directions.
  const rawWhere = (step?.type === 'use_item' || step?.type === 'forage' || step?.type === 'observe')
    ? (step.hint || null)
    : null;
  const where = (step?.type === 'use_item' || step?.type === 'forage') && step?.requiredItem
    ? formatZoneHintForItem(step.requiredItem, rawWhere)
    : rawWhere;

  return { title: quest.title, progress, stepHint, where };
}

/** Build a displayable inventory list. */
export function getInventoryDisplay(itemIds = []) {
  const counts = {};
  for (const id of itemIds) {
    counts[id] = (counts[id] || 0) + 1;
  }

  return Object.entries(counts).map(([id, count]) => {
    const item = ITEMS[id] || fallbackItem(id);
    return { ...item, count };
  });
}

/**
 * Synthesize display metadata for an item id that isn't registered in
 * ITEMS. Prevents collected items from silently vanishing when a scene
 * adds a resource whose id hasn't been wired into data/items.js yet.
 */
function fallbackItem(id) {
  const name = id
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    id,
    name,
    icon: '📦',
    category: 'misc',
    stackable: true,
    description: 'Collected item.',
  };
}

/** Build deduplicated journal entries for the notebook panel. */
export function getJournalEntries(state) {
  const raw = [...(state?.journal || [])];
  const seenQuestEvents = new Set();
  const journal = [];
  let skipDuplicateRewards = false;

  const isRewardLine = (line) =>
    typeof line === 'string' && (
      line.startsWith('Received: ')
      || /^Earned \d+ Zuzubucks!$/.test(line)
      || /^Reputation \+\d+$/.test(line)
    );

  for (const stored of raw) {
    // Older saves wrote item ids, or the ids' words, into these two lines.
    const entry = typeof stored === 'string'
      ? stored.replace(/^(Received|Purchased): ([a-z0-9]+(?:[_ ][a-z0-9]+)*)(?= for |$)/,
        (_line, verb, id) => `${verb}: ${itemName(id.replace(/ /g, '_'))}`)
      : stored;
    if (typeof entry === 'string') {
      if (entry.startsWith('Quest complete: ')) {
        if (seenQuestEvents.has(entry)) {
          skipDuplicateRewards = true;
          continue;
        }
        seenQuestEvents.add(entry);
        skipDuplicateRewards = false;
      } else if (skipDuplicateRewards && isRewardLine(entry)) {
        continue;
      } else {
        skipDuplicateRewards = false;
      }

      if (entry.startsWith('New quest: ')) {
        if (seenQuestEvents.has(entry)) continue;
        seenQuestEvents.add(entry);
      }

      if (journal.length > 0 && journal[journal.length - 1] === entry) {
        continue;
      }
    } else {
      skipDuplicateRewards = false;
    }
    journal.push(entry);
  }

  const recipeNotes = getKnownWorkbenchRecipes(state).map(formatWorkbenchRecipeNote);

  for (const note of recipeNotes) {
    if (!journal.includes(note)) journal.push(note);
  }

  return journal.reverse();
}

