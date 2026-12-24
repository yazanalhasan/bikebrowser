/**
 * Companions — the people who travel with the player.
 *
 * Jamilla is Zuzu's older sister (family brief approved by the owner,
 * 2026-11-29). They are a mixed Levantine family, separate from Mariam's
 * household; parents stay off-screen and there is no last name or age.
 * She is also the kid biologist of Act 1: the quests she gives are in
 * `data/quests.js` (`giver: 'jamilla'`), not here.
 *
 * Canonical data for `systems/companionSystem.js`. Adding a companion is a
 * row here plus their character sheets in the art registry; no code change.
 *
 * Cultural scope. Jamilla only ever repeats a word Mariam has already taught,
 * and Act 1 teaches Modern Standard Arabic (owner decision, 2026-11-26).
 * Her word lines therefore carry a `{term}` placeholder that is filled from
 * the canonical `ar_*` row in `./languages.js` — no word is spelled out
 * here, so the dialect can never drift away from the vocabulary data. The
 * colloquial forms this file used to hard-code (mar7aba / mayy / salli7)
 * were not owner-authorised and have been removed.
 *
 * Her greeting is English. She has no Spanish (the approved street-words
 * addendum leaves open whether she may ever repeat one); adding Spanish,
 * new Arabic, or Indigenous or religious content needs owner sign-off
 * first. Jamilla never introduces a word Mariam has not already taught.
 * Her four lines are the approved sister wording, word for word.
 */

import { getVocabItem } from './languages.js';
import QUESTS from './quests.js';

export const COMPANIONS = {
  jamilla: {
    id: 'jamilla',
    name: 'Jamilla',
    walkSheet: 'jamilla_walk',
    idleSheet: 'jamilla_idle',
    /**
     * Scenes Jamilla appears in: the neighborhood, the desert and the
     * lake. She is absent from the instrument rigs (UTM, thermal), where a
     * follower would just crowd the apparatus. The family garage is
     * allowed by the quest brief for when the bench ships; she is not
     * mounted there yet.
     */
    scenes: [
      'StreetBlockScene',
      'DesertEdgeScene',
      'OverworldScene',
      'DesertTrailScene',
      'DesertForagingScene',
      'DryWashScene',
      // She leads the Dirty Spring puzzle here (owner default, 2026-11-29).
      'LakeEdgeScene',
    ],
    /**
     * Where Zuzu meets her. She is on the street from the first time he
     * steps outside — "early in Act 1" per the brief — and only tags along
     * to the other scenes once they have actually met, so she is never
     * just waiting in the desert for a boy who has never seen her.
     */
    meetScene: 'StreetBlockScene',
    /**
     * Short lines for when Zuzu talks to her. `requiresCard` gates a line
     * on Mariam having taught that term first, so Jamilla never gets there
     * ahead of the mentor.
     */
    lines: [
      {
        id: 'jamilla_greet',
        text: 'Come on, Zuzu. I’ll go with you — let’s see what’s down the street.',
      },
      {
        id: 'jamilla_hello',
        requiresCard: 'ar_hello',
        text: '{term}! That’s the one Mariam taught us. You try it too.',
      },
      {
        id: 'jamilla_water',
        requiresCard: 'ar_water',
        text: '{term}. That’s the word for water. Take some before we ride — it’s hot out here, and I’m not letting you forget.',
      },
      {
        id: 'jamilla_repair',
        requiresCard: 'ar_fix',
        text: '{term}! You fixed it. That’s Mariam’s word for making something work again. I knew you could.',
      },
    ],
  },
};

/**
 * Companions that should be mounted in the given scene.
 *
 * A companion shows up in her meet scene always, and elsewhere only after
 * the player has met her (`state.companions[id].met`).
 */
export function getCompanionsForScene(sceneKey, state) {
  return Object.values(COMPANIONS).filter((c) => {
    if (!c.scenes.includes(sceneKey)) return false;
    if (sceneKey === c.meetScene) return true;
    return Boolean(state?.companions?.[c.id]?.met);
  });
}

/** Record that the player has met a companion. Idempotent. */
export function markCompanionMet(state, companionId) {
  const companions = { ...(state?.companions || {}) };
  if (companions[companionId]?.met) return state;
  companions[companionId] = { ...(companions[companionId] || {}), met: true };
  return { ...state, companions };
}

/**
 * Fill a line's `{term}` placeholder from the canonical vocabulary row for
 * its `requiresCard`, sentence-cased so it can open the sentence.
 *
 * A line with no placeholder is returned untouched. A missing row leaves the
 * placeholder visible rather than inventing a word — loud, and caught by the
 * companion-line test.
 */
function resolveLineTerm(line) {
  if (!line || !line.text.includes('{term}') || !line.requiresCard) return line;
  const row = getVocabItem(line.requiresCard);
  if (!row) return line;
  const term = row.transliteration.charAt(0).toUpperCase() + row.transliteration.slice(1);
  return { ...line, text: line.text.replace('{term}', term) };
}

/**
 * Pick Jamilla's next line: prefer a word she has seen Mariam teach (so she is
 * practising, not introducing), else her plain greeting.
 */
export function pickCompanionLine(companion, state) {
  const practice = state?.languagePractice || {};
  const practised = (companion.lines || []).filter(
    (line) => line.requiresCard && practice[line.requiresCard]?.practiced > 0,
  );
  if (practised.length > 0) {
    const turn = Object.values(practice).reduce((n, rec) => n + (rec.practiced || 0), 0);
    return resolveLineTerm(practised[turn % practised.length]);
  }
  return (companion.lines || []).find((line) => !line.requiresCard) || null;
}

/**
 * Pick a quest-grounded companion line so post-quest and mid-quest chatter
 * stays on topic instead of drifting onto unrelated lines.
 * Falls back to `pickCompanionLine` when no quest context is present.
 */
export function pickCompanionQuestLine(companion, state) {
  const activeId = state?.activeQuest?.id;
  if (activeId && QUESTS[activeId]) {
    const quest = QUESTS[activeId];
    const step = quest.steps?.[state.activeQuest.stepIndex ?? 0];
    const hint = step?.hint ? ` ${step.hint}` : '';
    return {
      id: `companion_active_${activeId}`,
      text: `We're working on ${quest.title} right now, Zuzu.${hint}`,
    };
  }

  const completed = Array.isArray(state?.completedQuests) ? state.completedQuests : [];
  if (completed.length > 0) {
    const lastId = completed[completed.length - 1];
    const lastQuest = QUESTS[lastId];
    if (lastQuest) {
      return {
        id: `companion_post_${lastId}`,
        text: `Nice job finishing ${lastQuest.title}, Zuzu! Ready to check the Quest Board for what's next?`,
      };
    }
  }

  return pickCompanionLine(companion, state);
}

export default COMPANIONS;
