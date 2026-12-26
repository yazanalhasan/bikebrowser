/**
 * Boat / dhow progress. Saved under gameState.boatBuild.
 * Pure. No Phaser, no storage.
 */

import { BOAT_QUEST_IDS, getBoatQuest } from './boatModel.js';

const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function emptyBoatBuild() {
  return { quests: {} };
}

export function getBoatState(state) {
  const boat = isRecord(state?.boatBuild) ? state.boatBuild : {};
  return { ...emptyBoatBuild(), ...boat, quests: isRecord(boat.quests) ? boat.quests : {} };
}

export function migrateBoatFields(data) {
  return { ...data, boatBuild: getBoatState(data) };
}

function cleanRecord(raw) {
  return {
    prediction: typeof raw?.prediction === 'string' ? raw.prediction : null,
    runs: Array.isArray(raw?.runs) ? raw.runs.filter((n) => Number.isFinite(n)) : [],
    named: typeof raw?.named === 'string' ? raw.named : null,
  };
}

export function questProgress(state, questId) {
  const quest = getBoatQuest(questId);
  if (!quest) return null;
  const record = cleanRecord(getBoatState(state).quests[questId]);
  const seen = new Set(record.runs.map((s) => quest.run(s)?.outcome).filter(Boolean));
  const missing = quest.needs.filter((o) => !seen.has(o));
  let step = 'predict';
  if (record.prediction) step = missing.length ? 'test' : record.named === quest.name ? 'done' : 'name';
  return { ...record, step, missing, done: step === 'done' };
}

function withQuest(state, questId, record) {
  const boat = getBoatState(state);
  return { ...state, boatBuild: { ...boat, quests: { ...boat.quests, [questId]: record } } };
}

export function recordPrediction(state, questId, prediction) {
  const quest = getBoatQuest(questId);
  if (!quest || !quest.predictions.includes(prediction)) return { ok: false, state };
  const progress = questProgress(state, questId);
  if (progress.runs.length) return { ok: false, state };
  return { ok: true, state: withQuest(state, questId, { ...progress, prediction, runs: progress.runs, named: progress.named }) };
}

export function recordTest(state, questId, setting) {
  const quest = getBoatQuest(questId);
  const progress = questProgress(state, questId);
  if (!quest || !progress?.prediction) return { ok: false, state, result: null };
  const result = quest.run(setting);
  if (!result) return { ok: false, state, result: null };
  const runs = progress.runs.includes(setting) ? progress.runs : [...progress.runs, setting];
  return {
    ok: true,
    result,
    state: withQuest(state, questId, { prediction: progress.prediction, runs, named: progress.named }),
  };
}

export function recordName(state, questId, nameId) {
  const quest = getBoatQuest(questId);
  const progress = questProgress(state, questId);
  if (!quest || progress.step !== 'name' || nameId !== quest.name) return { ok: false, state };
  let next = withQuest(state, questId, {
    prediction: progress.prediction, runs: progress.runs, named: nameId,
  });
  if (isBoatComplete(next) && !next.builds?.boat) {
    next = {
      ...next,
      builds: { ...(next.builds || {}), boat: { quests: [...BOAT_QUEST_IDS], completedAt: Date.now() } },
    };
  }
  return { ok: true, state: next };
}

export function isBoatComplete(state) {
  return BOAT_QUEST_IDS.every((id) => questProgress(state, id)?.done);
}

export function nextBoatQuest(state) {
  return BOAT_QUEST_IDS.find((id) => !questProgress(state, id)?.done) || null;
}
