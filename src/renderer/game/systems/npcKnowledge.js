/**
 * NPC Knowledge Cards — tracks which neighbors and guides Zuzu has talked
 * to and formats their real unlocked role and knowledge topics for Zuzu's
 * Notebook (so NPC cards never stay stuck on `Knowledge: ? / ? / ?`).
 */

import { getNpcProfile } from '../data/npcProfiles.js';

const TOPIC_LABELS = {
  flat_tires: 'Flat Tires',
  tools: 'Bike Tools',
  bike_safety: 'Bike Safety',
  chains: 'Bike Chains',
  simple_machines: 'Simple Machines',
  energy_motion: 'Energy & Motion',
  mining: 'Mining',
  rocks: 'Rocks',
  minerals: 'Minerals',
  metals: 'Metals',
  desert_flora: 'Desert Plants',
  foraging: 'Foraging',
  ecology: 'Desert Ecology',
  water: 'Water Science',
  biology: 'Biology',
  plants: 'Plant Science',
  languages: 'Arabic Words',
};

function formatTopic(topic) {
  if (!topic || typeof topic !== 'string') return '';
  if (TOPIC_LABELS[topic]) return TOPIC_LABELS[topic];
  return topic
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Record that Zuzu has talked to `npcId`. Pure and idempotent.
 * @param {object} state
 * @param {string} npcId
 * @returns {object}
 */
export function recordNpcTalked(state, npcId) {
  if (!state || !npcId) return state;
  const met = Array.isArray(state.metNpcs) ? state.metNpcs : [];
  if (met.includes(npcId)) return state;
  return { ...state, metNpcs: [...met, npcId] };
}

/**
 * Build unlocked NPC knowledge cards for every NPC Zuzu has talked to
 * (including met companions).
 * @param {object} state
 * @returns {{ id: string, name: string, role: string, knowledge: string }[]}
 */
export function getNpcKnowledgeCards(state) {
  const ids = new Set(Array.isArray(state?.metNpcs) ? state.metNpcs : []);
  for (const [compId, rec] of Object.entries(state?.companions || {})) {
    if (rec?.met) ids.add(compId);
  }

  const cards = [];
  for (const id of ids) {
    const profile = getNpcProfile(id);
    if (!profile) continue;
    const topics = Array.isArray(profile.topics) && profile.topics.length > 0
      ? profile.topics.slice(0, 3).map(formatTopic).join(' / ')
      : (profile.role || 'Neighborhood Guide');
    cards.push({
      id: profile.id || id,
      name: profile.name || id,
      role: profile.role || 'Neighbor',
      knowledge: topics,
    });
  }
  return cards;
}
