/**
 * Mexico & Andes quest data (boards #259 to #261). Text for a nine year old.
 * Numbers about the ride are read from data/altiplano.js so the questions and
 * the range card cannot disagree.
 *
 * Pure data, no Phaser.
 */

import { RECORDS, ROUTE } from './altiplano.js';

const coldPoint = RECORDS.nmc.points[0];
const climb = ROUTE.reduce((a, b) => (b.grade > a.grade ? b : a));
const highest = Math.max(...ROUTE.map((l) => l.altitudeM));

export const RANGE_CARD = [
  'Range card',
  `Cold: at ${coldPoint[0]} °C an NMC pack gives ${Math.round(coldPoint[1] * 100)}% of what it gives at 20 °C.`,
  `Hill: "${climb.name}" climbs ${Math.round(climb.grade * 100)} metres for every 100 metres of road.`,
  `Height: the road reaches ${highest.toLocaleString('en-US')} metres, where each breath holds less oxygen.`,
].join('\n');

export const ALTITUDE_QUESTIONS = Object.freeze([
  Object.freeze({
    ask: 'It is a freezing morning. With the same full battery, how far can you ride?',
    options: Object.freeze(['Farther than on a warm day', 'Not as far as on a warm day', 'Exactly as far']),
    answer: 1,
    why: 'A cold pack gives back less of its energy. The card says how much less.',
  }),
  Object.freeze({
    ask: 'The road goes steeply uphill. What happens to the battery?',
    options: Object.freeze(['It empties faster', 'It empties more slowly', 'It fills up']),
    answer: 0,
    why: 'Going up means lifting you and the bike, and that takes energy.',
  }),
  Object.freeze({
    ask: 'Up very high your legs cannot push as hard. To keep the same speed, what must the motor do?',
    options: Object.freeze(['Do less work', 'Switch itself off', 'Do more of the work']),
    answer: 2,
    why: 'Thin air gives your muscles less oxygen, so the battery has to make up the difference. Thin air also drags on you a little less, but not enough to pay it back.',
  }),
]);

/** The three region jobs. All are the engineering arm (#263). */
export const ANDES_QUESTS = Object.freeze([
  Object.freeze({ id: 'andes_altitude', journal: 'Andes: I worked out why a battery takes me less far up high, and rode the route.' }),
  Object.freeze({ id: 'andes_counting', journal: 'Andes: I counted from one to ten in Quechua.' }),
  Object.freeze({ id: 'andes_repair', journal: 'Andes: I tested wool cord and tied the cracked cargo rack with it.' }),
]);

/** Jamilla's job: the husbandry arm a region needs to be complete (#303, #304). */
export const ANDES_HUSBANDRY_QUEST = Object.freeze({
  id: 'husbandry_andes_llama',
  speciesId: 'llama',
  journal: 'Andes: I helped Jamilla work out why a llama carries less on a high path.',
});

/**
 * Cuzco (Southern) Quechua numbers, as listed at
 * https://www.omniglot.com/language/numbers/quechua.htm (read 2026-12-25).
 * No native speaker has checked them; spelling and sound change by valley.
 */
export const QUECHUA_NUMBERS = Object.freeze([
  ['huk', 'uno'], ['iskay', 'dos'], ['kinsa', 'tres'], ['tawa', 'cuatro'], ['pisqa', 'cinco'],
  ['soqta', 'seis'], ['qanchis', 'siete'], ['pusaq', 'ocho'], ['isqon', 'nueve'], ['chunka', 'diez'],
].map(([quechua, spanish], i) => Object.freeze({ value: i + 1, quechua, spanish, needsNativeReview: true })));

/** The order the trays come in: every number once, easy ones early. */
export const COUNTING_ROUNDS = Object.freeze([2, 1, 3, 5, 4, 7, 6, 10, 8, 9]);

/**
 * The rack repair (#261). The region pack uses grass rope; the region data's
 * materials are copper and wool, so this uses wool cord. Strengths and the
 * crate are GAME VALUES, not measurements.
 */
export const REPAIR = Object.freeze({
  crateKg: 8,
  ropeKg: 0.2,
  margin: 2,
  strandN: 18,
  twistGain: 1.4,
  strands: Object.freeze([1, 2, 4, 8]),
  lays: Object.freeze([
    Object.freeze({ id: 'side', label: 'side by side' }),
    Object.freeze({ id: 'twisted', label: 'twisted together' }),
  ]),
});

/**
 * The four e-bike upgrades for the region (#262). Which four is the region
 * data's list; this says what each one changes. GAME VALUES.
 */
export const VEHICLE_BASE_STATS = Object.freeze({
  gravelComfort: 1, cargoKg: 5, thinAirLossPct: 7, wheelLoadKg: 100,
});

export const VEHICLE_UPGRADES = Object.freeze({
  suspension: Object.freeze({ label: 'Suspension fork', effect: 'Softer on loose gravel', stat: 'gravelComfort', value: 3 }),
  cargo_rack: Object.freeze({ label: 'Cargo rack', effect: 'Carries 15 kg, not 5 kg', stat: 'cargoKg', value: 15 }),
  altitude_battery: Object.freeze({ label: 'Altitude battery', effect: 'Loses less up in thin air', stat: 'thinAirLossPct', value: 4 }),
  spoke_reinforcement: Object.freeze({ label: 'Stronger spokes', effect: 'Wheels hold 130 kg', stat: 'wheelLoadKg', value: 130 }),
});

/** What the world map shows of the next region once the three jobs are done (#263). */
export const NEXT_REGION_MARKER = Object.freeze({
  region: 'turkish',
  name: 'Anatolia',
  mapPos: Object.freeze({ x: 0.76, y: 0.08 }),
  hint: 'Needs a finished motorcycle.',
});

export const ANDES_DONE_LINE = 'Andes: the region is finished. The road to Anatolia is on the map. It needs a finished motorcycle.';

/** The full path: every engineering job and Jamilla's job. A badge only, nothing is gated on it (#390). */
export const ANDES_MASTERED_LINE = 'Andes: every job is done, Zuzu\'s and Jamilla\'s. Andes mastered!';

/** Said on the map while the three engineering jobs are still open. */
export const NEXT_REGION_HERD_HINT = 'Finish three jobs, then build a motorcycle.';
