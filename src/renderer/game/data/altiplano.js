/**
 * Altiplano slice data (Act 2, Mexico & Andes, slice 1).
 *
 * Why this region first: arc.md section 3.1 ("Build 2: the e-bike") sends the
 * finished e-bike to Mexico & Andes, where a battery technician shares pack
 * test records and the lithium brine flats supply later upgrades. The
 * committed row for the region is "Quechua + Spanish, highland, silver,
 * lithium brine, obsidian, copper, gold" (data/regions.js `andes`,
 * data/languages.js `andes`).
 *
 * Scope of this slice is the Andean altiplano (the high plain of Peru and
 * Bolivia). The Mexican half of the region is a later slice. Nothing here
 * adds a named person: arc.md defines none for this region, so the
 * cooperative is met through signs, a counter and a records window.
 *
 * LANGUAGE RULES
 *  - Spanish phrases are ordinary everyday Spanish used across the Andes.
 *  - Quechua is Southern Quechua (Cusco-Collao standard spelling), taken from
 *    the existing data/languages.js `qu_*` rows. Quechua varies a lot from
 *    valley to valley. Every Quechua line is flagged needsNativeReview and
 *    NOTHING in the main path depends on it: it is an optional bonus.
 *  - No audio of any person speaking. Text, transliteration and a
 *    kid-friendly sound-out only.
 *
 * Pure data, no Phaser.
 */

export const ALTIPLANO_LOCATION_ID = 'andes_altiplano';
export const ALTIPLANO_SCENE_KEY = 'AltiplanoScene';
export const ALTIPLANO_REGION_ID = 'andes';

/**
 * Phrases the child can learn from the Courtesy Board.
 *
 * `needsNativeReview` marks anything a native or heritage speaker should
 * confirm before the owner treats it as final. The Spanish rows are standard
 * and low risk, but they are still listed for a Spanish-speaker pass over the
 * kid-friendly pronunciation.
 */
export const PHRASES = Object.freeze([
  Object.freeze({
    id: 'es_buenos_dias', language: 'es', text: 'Buenos días', sound: 'BWEH-nohs DEE-ahs',
    meaning: 'good morning / hello (in the daytime)',
    use: 'Say it when you arrive and meet people. It is how a day starts, even on a bike trip.',
    kind: 'greeting', needsNativeReview: false,
  }),
  Object.freeze({
    id: 'es_con_permiso', language: 'es', text: 'Con permiso', sound: 'kon pehr-MEE-soh',
    meaning: 'excuse me / with your permission',
    use: 'Say it when you step through a door or past someone who is working.',
    kind: 'passing', needsNativeReview: false,
  }),
  Object.freeze({
    id: 'es_por_favor', language: 'es', text: 'Por favor', sound: 'por fah-VOR',
    meaning: 'please',
    use: 'Say it when you ask for something, like to read a record.',
    kind: 'asking', needsNativeReview: false,
  }),
  Object.freeze({
    id: 'es_gracias', language: 'es', text: 'Gracias', sound: 'GRAH-syahs',
    meaning: 'thank you',
    use: 'Say it after someone has helped you.',
    kind: 'thanks', needsNativeReview: false,
  }),
  Object.freeze({
    id: 'qu_allillanchu', language: 'qu', text: 'Allillanchu?', sound: 'ah-yee-YAN-choo',
    meaning: 'hello, are you well? (a Quechua greeting)',
    use: 'A greeting in Quechua. Using it shows you made an effort to learn the local language too.',
    kind: 'greeting', vocabId: 'qu_hello', needsNativeReview: true,
    reviewNote: 'Southern Quechua greeting taken from data/languages.js qu_hello. Confirm spelling, the kid-friendly sound-out and whether the greeting is used this way at an altiplano cooperative. Other varieties say it differently.',
  }),
  Object.freeze({
    id: 'qu_sulpayki', language: 'qu', text: 'Sulpayki', sound: 'sool-PIE-kee',
    meaning: 'thank you (in Quechua)',
    use: 'Thanks in Quechua. Spanish thanks works everywhere, this one is a bonus.',
    kind: 'thanks', vocabId: 'qu_thanks', needsNativeReview: true,
    reviewNote: 'Southern Quechua thanks taken from data/languages.js qu_thanks. Some regions say yusulpayki or another form; confirm which to teach.',
  }),
]);

export const PHRASE_BY_ID = Object.freeze(Object.fromEntries(PHRASES.map((p) => [p.id, p])));

/**
 * Words on the sample jars at the records window (label match).
 * Spanish science words a child can read on a real sample tag.
 */
export const JAR_LABELS = Object.freeze([
  Object.freeze({ id: 'jar_salmuera', text: 'salmuera', meaning: 'brine (very salty water pumped from under the salt flat)', needsNativeReview: false }),
  Object.freeze({ id: 'jar_agua', text: 'agua', meaning: 'water', needsNativeReview: false }),
  Object.freeze({ id: 'jar_sal', text: 'sal', meaning: 'salt', needsNativeReview: false }),
]);
export const BRINE_JAR_ID = 'jar_salmuera';

/**
 * Situations: a moment on the cooperative's yard where one phrase fits.
 * `good` is the phrase ids that fit; a Quechua greeting also fits the gate.
 * `bonus` is the phrase ids that earn one extra point of trust (respect for
 * the local language). Points are awarded once per situation.
 */
export const SITUATIONS = Object.freeze([
  Object.freeze({
    id: 'gate_arrive', station: 'gate', order: 1,
    scene: 'The cooperative yard gate stands open. People are working inside. You have just ridden in. What do you say?',
    good: Object.freeze(['es_buenos_dias', 'qu_allillanchu']),
    bonus: Object.freeze(['qu_allillanchu']),
    options: Object.freeze(['es_buenos_dias', 'es_gracias', 'qu_allillanchu', 'es_con_permiso']),
    requires: null,
    done: 'Heads turn and someone nods. You said hello before you asked for anything.',
  }),
  Object.freeze({
    id: 'weigh_pass', station: 'weighhouse', order: 2,
    scene: 'The weigh house door is half open. Someone inside is weighing sacks of grain. To reach the records window you must step past the scale. What do you say?',
    good: Object.freeze(['es_con_permiso']),
    bonus: Object.freeze([]),
    options: Object.freeze(['es_por_favor', 'es_con_permiso', 'es_buenos_dias', 'es_gracias']),
    requires: 'gate_arrive',
    done: 'The scale is nudged aside so you can pass. Asking to pass first is the polite way.',
  }),
  Object.freeze({
    id: 'records_ask', station: 'records', order: 3,
    scene: 'At the records window you want to read the cooperative\'s battery test records. What do you say as you ask?',
    good: Object.freeze(['es_por_favor']),
    bonus: Object.freeze([]),
    options: Object.freeze(['es_gracias', 'es_por_favor', 'es_con_permiso', 'es_buenos_dias']),
    requires: 'weigh_pass',
    done: 'The shutter slides up and two record cards are pushed across the sill.',
  }),
  Object.freeze({
    id: 'records_thanks', station: 'records', order: 4,
    scene: 'You have read both record cards. They were shared with you. What do you say?',
    good: Object.freeze(['es_gracias', 'qu_sulpayki']),
    bonus: Object.freeze(['qu_sulpayki']),
    options: Object.freeze(['es_gracias', 'qu_sulpayki', 'es_por_favor', 'es_con_permiso']),
    requires: 'records_ask',
    done: 'A hand lifts from behind the shutter. Thanks goes a long way here.',
  }),
]);
export const SITUATION_BY_ID = Object.freeze(Object.fromEntries(SITUATIONS.map((s) => [s.id, s])));

/** Trust points needed for each level. Level 3 needs the bonus (Quechua) points. */
export const TRUST_LEVELS = Object.freeze([
  Object.freeze({ level: 0, min: 0, label: 'Visitor', opens: 'You can read the signs.' }),
  Object.freeze({ level: 1, min: 1, label: 'Greeted', opens: 'The trade counter will deal with you.' }),
  Object.freeze({ level: 2, min: 3, label: 'Neighbour', opens: 'The records, the pond gate and a loaned pack sleeve.' }),
  Object.freeze({ level: 3, min: 5, label: 'Friend of the cooperative', opens: 'A better price at the counter.' }),
]);

/** Pack sleeve (a felted-wool jacket for the battery). Trade price in Zuzubucks by trust level. */
export const SLEEVE = Object.freeze({
  id: 'pack_sleeve',
  name: 'Wool-felt pack sleeve',
  basePrice: 12,
  // Zuzubucks by trust level. Level 0: no trade. Level 2 and up the cooperative will also lend one.
  priceByLevel: Object.freeze({ 1: 12, 2: 10, 3: 8 }),
  warmthC: 10,
  note: 'A felted-wool jacket around the pack. The cells make a little heat of their own and the felt keeps some of it in.',
});

/**
 * The two test cards at the records window. The model reads its cold-capacity
 * curve FROM THESE POINTS, so what the child reads is exactly what the ride
 * uses. Fraction of the 20 C capacity that a fresh pack delivers.
 */
export const RECORDS = Object.freeze({
  nmc: Object.freeze({
    id: 'record_a', title: 'Record A: NMC pack, discharge test', chemistry: 'nmc',
    points: Object.freeze([[-10, 0.78], [0, 0.88], [10, 0.95], [20, 1.0]]),
  }),
  lfp: Object.freeze({
    id: 'record_b', title: 'Record B: LFP pack, discharge test', chemistry: 'lfp',
    points: Object.freeze([[-10, 0.66], [0, 0.80], [10, 0.92], [20, 1.0]]),
  }),
});

/**
 * The route to the brine ponds and back. Real altiplano numbers: the plain
 * sits near 3,700 to 4,000 m and nights are below freezing most of the year.
 * `ambientC` is the afternoon figure the cooperative gives for the leg.
 */
export const ROUTE = Object.freeze([
  Object.freeze({ id: 'leg1', name: 'Cooperative to the quinoa terraces', km: 6, grade: 0.03, ambientC: 6, altitudeM: 3700 }),
  Object.freeze({ id: 'leg2', name: 'The long climb to the high plain', km: 5, grade: 0.08, ambientC: 0, altitudeM: 3950 }),
  Object.freeze({ id: 'leg3', name: 'Across the plain to the brine ponds', km: 9, grade: 0.0, ambientC: -4, altitudeM: 4000 }),
  Object.freeze({ id: 'leg4', name: 'Home, the same way back', km: 20, grade: 0.012, ambientC: -3, altitudeM: 3900 }),
]);

/** Assist settings: the share of the motor's rated power that is applied. */
export const ASSISTS = Object.freeze([
  Object.freeze({ id: 'off', label: 'Off', fraction: 0 }),
  Object.freeze({ id: 'eco', label: 'Eco', fraction: 0.3 }),
  Object.freeze({ id: 'tour', label: 'Tour', fraction: 0.6 }),
  Object.freeze({ id: 'boost', label: 'Boost', fraction: 1 }),
]);
export const DEFAULT_PLAN = Object.freeze(['tour', 'tour', 'tour', 'tour']);

/** What the cooperative says about the trip. The ponds close at dusk. */
export const ROUTE_LIMITS = Object.freeze({
  daylightHours: 2.5,       // total riding time before dusk
  reserveFraction: 0.15,    // the pack must still hold 15 percent of its usable energy
  usableFraction: 0.9,      // the battery management system keeps the bottom and the top
});

/** Prediction bands for the final reserve (prediction before the ride). */
export const PREDICTION_BANDS = Object.freeze([
  Object.freeze({ id: 'short', label: 'Not enough: under 15% left, or I do not make it', min: -Infinity, max: 0.15 }),
  Object.freeze({ id: 'ok', label: 'Enough: 15% to 40% left', min: 0.15, max: 0.4 }),
  Object.freeze({ id: 'plenty', label: 'Plenty: more than 40% left', min: 0.4, max: Infinity }),
]);

/** Items this slice hands out (ids added to data/items.js). */
export const ITEM_IDS = Object.freeze({
  brine: 'brine_sample_andes',
  silver: 'silver_ore_andes',
  quinoa: 'quinoa_grain',
});

/** The reward for finishing the slice (once). */
export const COMPLETION_REWARD = Object.freeze({ zuzubucks: 25, reputation: 10 });

/** Teaching text for the region guide post. Facts checked against public sources, see docs/act2-altiplano-slice.md. */
export const GUIDE_LINES = Object.freeze([
  'The altiplano is a high plain between two mountain ranges of the Andes, about 3,700 m above sea level. The air holds about two thirds of the oxygen it does at sea level, so your body tires sooner. A battery does not breathe. Cold makes it give less energy. The motor uses that energy: more distance, climbing and motor help use more.',
  'Salt flats here sit on brine: salty water rich in lithium. Cooperatives pump it into shallow ponds and let sun and wind evaporate it for many months. Water in a dry land is the real cost, so ponds are sampled and never drained.',
  'The stone-faced steps up the hillside are terraces. Soil and warmth are held behind the wall, so quinoa and potatoes can grow on a steep slope. Terraces here are far older than any machine on this plain.',
]);
