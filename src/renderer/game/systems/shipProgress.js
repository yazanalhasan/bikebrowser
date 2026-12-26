/**
 * Spaceship progress and its save fields (SHIP-2).
 *
 *   shipBuild          { quests: { [questId]: { prediction, seen, named } } }
 *   jamilla_microbiome null until Jamilla's arm writes it: { stages: { [id]: true } }
 *   spaceship_thrust   reserved here, WRITTEN by the airplane (planeProgress.js)
 *
 * The spaceship only READS spaceship_thrust and the car's spaceship_power.
 * The space capstone's `capstone` slice (card #375) is separate and untouched.
 *
 * The migration does not bump the save version: it only adds what is missing,
 * so it runs safely on any version and in any order next to other vehicles'
 * migrations.
 *
 * Pure. No Phaser, no storage.
 */

import { DEFAULT_INPUTS, INPUT_LIMITS, readShip, resolveInputs } from './shipModel.js';

/**
 * Quest rules. A quest is added here when its scene exists.
 *   predictions  the choices offered before the first test
 *   answer       the right guess (a wrong one costs nothing)
 *   mustSee      outcomes to try before the name step opens
 *   name         the choice that names the idea
 */
export const QUEST_RULES = Object.freeze({
  propellant: Object.freeze({
    predictions: Object.freeze(['both_up', 'start_down_end_up', 'both_down']),
    answer: 'start_down_end_up',
    mustSee: Object.freeze(['short', 'just_right', 'too_heavy']),
    names: Object.freeze(['always_faster', 'tradeoff', 'only_slower']),
    name: 'tradeoff',
  }),
  oxidizer: Object.freeze({
    predictions: Object.freeze(['own_oxidizer', 'nothing_burns', 'air_from_space']),
    answer: 'own_oxidizer',
    mustSee: Object.freeze(['no_burn', 'just_right', 'too_much']),
    names: Object.freeze(['air_in_space', 'own_supply', 'more_is_better']),
    name: 'own_supply',
  }),
  staging: Object.freeze({
    predictions: Object.freeze(['lighter', 'heavier', 'no_change']),
    answer: 'lighter',
    mustSee: Object.freeze(['short', 'just_right', 'extra_parts']),
    names: Object.freeze(['always_more', 'drop_empty', 'empty_weighs_nothing']),
    name: 'drop_empty',
  }),
  heatShield: Object.freeze({
    predictions: Object.freeze(['heavier', 'lighter', 'only_home']),
    answer: 'heavier',
    mustSee: Object.freeze(['burns_through', 'just_right', 'too_heavy']),
    names: Object.freeze(['thicker_better', 'wears_away', 'stays_new']),
    name: 'wears_away',
  }),
  launchWindow: Object.freeze({
    predictions: Object.freeze(['wait_long', 'go_tomorrow', 'catch_up']),
    answer: 'wait_long',
    mustSee: Object.freeze(['too_early', 'just_right', 'too_late']),
    names: Object.freeze(['any_day', 'aim_ahead', 'aim_at_now']),
    name: 'aim_ahead',
  }),
});

const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function emptyShipBuild() {
  return { quests: {} };
}

/** The ship's additions to a new save. */
export function emptyShipSaveFields() {
  return { shipBuild: emptyShipBuild(), jamilla_microbiome: null, spaceship_thrust: null };
}

export function getShipBuild(state) {
  const ship = isRecord(state?.shipBuild) ? state.shipBuild : {};
  return { ...emptyShipBuild(), ...ship, quests: isRecord(ship.quests) ? ship.quests : {} };
}

/** Add the ship fields to a save. Idempotent; other vehicles' fields are kept as they are. */
export function migrateShipFields(data) {
  return {
    ...data,
    shipBuild: getShipBuild(data),
    jamilla_microbiome: isRecord(data?.jamilla_microbiome) ? data.jamilla_microbiome : null,
    spaceship_thrust: data?.spaceship_thrust ?? null,
  };
}

/** What a save has earned elsewhere, as model inputs. Anything absent is the default. */
export function shipInputs(state) {
  const stages = state?.jamilla_microbiome?.stages;
  return resolveInputs({
    carVolts: state?.spaceship_power?.volts,
    planeThrust: state?.spaceship_thrust?.complete === true
      ? INPUT_LIMITS.planeThrust.max : DEFAULT_INPUTS.planeThrust,
    jamillaStages: isRecord(stages) ? Object.values(stages).filter(Boolean).length : undefined,
  });
}

const rulesFor = (quest) => {
  const rules = QUEST_RULES[quest];
  if (!rules) throw new RangeError(`no rules for ship quest: ${quest}`);
  return rules;
};

/** Where the child is: predict, test, name or done. */
export function questProgress(state, quest) {
  const rules = rulesFor(quest);
  const record = getShipBuild(state).quests[quest];
  const prediction = record?.prediction ?? null;
  const seen = Array.isArray(record?.seen) ? record.seen : [];
  const named = record?.named === true;
  let step = 'predict';
  if (named) step = 'done';
  else if (prediction) step = rules.mustSee.every((s) => seen.includes(s)) ? 'name' : 'test';
  return { step, prediction, seen, named, predictedRight: prediction === rules.answer };
}

function withQuest(state, quest, patch) {
  const ship = getShipBuild(state);
  const before = questProgress(state, quest);
  const record = {
    prediction: before.prediction, seen: before.seen, named: before.named, ...patch,
  };
  return { ...state, shipBuild: { ...ship, quests: { ...ship.quests, [quest]: record } } };
}

/** The first guess is the honest one; it is not rewritten. */
export function recordPrediction(state, quest, choice) {
  const rules = rulesFor(quest);
  if (!rules.predictions.includes(choice) || questProgress(state, quest).prediction) {
    return { ok: false, state };
  }
  return { ok: true, state: withQuest(state, quest, { prediction: choice }) };
}

/** A test counts only after a guess. The reading is returned either way. */
export function recordTest(state, quest, setting) {
  const result = readShip(quest, setting, shipInputs(state));
  const { prediction, seen } = questProgress(state, quest);
  if (!prediction) return { ok: false, state, result };
  const next = seen.includes(result.status)
    ? state
    : withQuest(state, quest, { seen: [...seen, result.status] });
  return { ok: true, state: next, result };
}

export function recordName(state, quest, choice) {
  const rules = rulesFor(quest);
  if (questProgress(state, quest).step !== 'name' || choice !== rules.name) return { ok: false, state };
  return { ok: true, state: withQuest(state, quest, { named: true }) };
}

export const SHIP_QUEST_IDS = Object.freeze(Object.keys(QUEST_RULES));

export function shipComplete(state) {
  return SHIP_QUEST_IDS.every((id) => questProgress(state, id).named);
}
