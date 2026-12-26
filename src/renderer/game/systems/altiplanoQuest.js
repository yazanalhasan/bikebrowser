/**
 * Altiplano slice: language trust, trade and the pond-sample quest.
 *
 * Pure state rules, no Phaser, no dialog text (that is altiplanoFlow.js).
 * Everything here reads or writes `state.altiplano` and returns a NEW state.
 *
 * The design in one paragraph. The cooperative is met through a gate, a
 * weigh house, a records window and a trade counter, with no named person.
 * Courtesy phrases are LEARNED at the Courtesy Board, then USED at those
 * stations; using the right phrase at the right moment earns trust, once per
 * situation. Trust gates the records (the cold-pack test data the route
 * model needs), the pond gate, the price at the counter and a loaned pack
 * sleeve. The engineering half is altiplanoRoute.js: the child's own e-bike
 * rides to the ponds and back. COMPLETION IS NEVER STORED: isAltiplanoComplete
 * re-derives it from the phrases used, the recorded ride (re-simulated) and
 * the sample in the pack, so a hand-edited flag cannot finish the slice.
 *
 * Primitive declarations (arc.md section 8.1):
 * - Consults: state.ebike (the bench design), state.zuzubucks, state.inventory.
 * - Updates: state.altiplano, state.inventory, state.zuzubucks, state.reputation.
 * - Scales: the phrase / situation / trust shape is region-neutral; the next
 *   region swaps data/altiplano.js for its own file.
 */

import {
  PHRASE_BY_ID, SITUATIONS, SITUATION_BY_ID, TRUST_LEVELS, SLEEVE, BRINE_JAR_ID,
  ITEM_IDS, COMPLETION_REWARD, ROUTE_LIMITS,
} from '../data/altiplano.js';
import { getEbikeState } from './ebikeBench.js';
import { rideAltiplano, predictionMatches, normalizeAltiplanoPlan } from './altiplanoRoute.js';

export const ALTIPLANO_JOURNAL_LINE = 'Altiplano: I asked politely, read the cold-pack records, rode the e-bike to the brine ponds and brought one sample home.';

export function defaultAltiplanoState() {
  return {
    phrases: {},
    situations: {},
    records: { read: false, seen: { nmc: false, lfp: false } },
    jars: { matched: false },
    sleeve: 'none',
    route: null,
    samplesTaken: { brine: false },
    rewarded: false,
  };
}

/** The altiplano slice of a save, with defaults for any missing key. Never throws. */
export function getAltiplanoState(gameState) {
  const base = defaultAltiplanoState();
  const s = gameState?.altiplano;
  if (!s || typeof s !== 'object') return base;
  const objectOr = (v, d) => (v && typeof v === 'object' && !Array.isArray(v) ? v : d);
  return {
    phrases: objectOr(s.phrases, base.phrases),
    situations: objectOr(s.situations, base.situations),
    records: {
      read: s.records?.read === true && s.records?.seen?.nmc === true && s.records?.seen?.lfp === true,
      seen: { nmc: s.records?.seen?.nmc === true, lfp: s.records?.seen?.lfp === true },
    },
    jars: { matched: s.jars?.matched === true },
    sleeve: s.sleeve === 'bought' || s.sleeve === 'loaned' ? s.sleeve : 'none',
    route: s.route && typeof s.route === 'object' ? s.route : null,
    samplesTaken: { brine: s.samplesTaken?.brine === true },
    rewarded: s.rewarded === true,
  };
}

function withAltiplano(gameState, patch) {
  return { ...gameState, altiplano: { ...getAltiplanoState(gameState), ...patch } };
}

// ── Language: learn and use ─────────────────────────────────────────────────

export function isPhraseLearned(gameState, phraseId) {
  return getAltiplanoState(gameState).phrases[phraseId]?.learned === true;
}

/** Mark a phrase learned. Unknown ids are refused. */
export function learnPhrase(gameState, phraseId) {
  if (!PHRASE_BY_ID[phraseId]) return { ok: false, state: gameState };
  const cur = getAltiplanoState(gameState);
  const prev = cur.phrases[phraseId] || { learned: false, uses: 0 };
  return {
    ok: true,
    state: withAltiplano(gameState, { phrases: { ...cur.phrases, [phraseId]: { ...prev, learned: true } } }),
    firstTime: !prev.learned,
  };
}

/** Trust points earned so far: one per solved situation, plus one per bonus phrase used. */
export function trustPoints(gameState) {
  const sit = getAltiplanoState(gameState).situations;
  let total = 0;
  for (const def of SITUATIONS) {
    const rec = sit[def.id];
    if (!rec || !PHRASE_BY_ID[rec.phraseId]) continue;
    // Re-derived from what was said, never from a stored number.
    if (!def.good.includes(rec.phraseId)) continue;
    total += 1;
    if (def.bonus.includes(rec.phraseId)) total += 1;
  }
  return total;
}

export function trustLevel(gameState) {
  const pts = trustPoints(gameState);
  let level = 0;
  for (const t of TRUST_LEVELS) if (pts >= t.min) level = t.level;
  return level;
}

export function trustLevelInfo(gameState) {
  return TRUST_LEVELS.find((t) => t.level === trustLevel(gameState)) || TRUST_LEVELS[0];
}

/** Is a situation open to the child (its earlier situation is done)? */
export function isSituationOpen(gameState, situationId) {
  const def = SITUATION_BY_ID[situationId];
  if (!def) return false;
  if (!def.requires) return true;
  return isSituationDone(gameState, def.requires);
}

export function isSituationDone(gameState, situationId) {
  const rec = getAltiplanoState(gameState).situations[situationId];
  const def = SITUATION_BY_ID[situationId];
  return Boolean(rec && def && def.good.includes(rec.phraseId));
}

/**
 * The child says one phrase in one situation.
 *
 * Refused: a situation that is not open yet, a phrase that was not learned,
 * a situation already solved (no points twice). A phrase that does not fit
 * earns nothing and costs nothing; the reply says why, kindly.
 */
export function sayPhrase(gameState, situationId, phraseId) {
  const def = SITUATION_BY_ID[situationId];
  if (!def) return { ok: false, reason: 'unknown_situation', state: gameState };
  if (!isSituationOpen(gameState, situationId)) return { ok: false, reason: 'not_open', state: gameState };
  if (isSituationDone(gameState, situationId)) return { ok: false, reason: 'already_done', state: gameState };
  if (!PHRASE_BY_ID[phraseId]) return { ok: false, reason: 'unknown_phrase', state: gameState };
  if (!isPhraseLearned(gameState, phraseId)) return { ok: false, reason: 'not_learned', state: gameState };

  const cur = getAltiplanoState(gameState);
  const prev = cur.phrases[phraseId] || { learned: true, uses: 0 };
  const phrases = { ...cur.phrases, [phraseId]: { ...prev, uses: (prev.uses || 0) + 1 } };

  if (!def.good.includes(phraseId)) {
    return {
      ok: true, fits: false, points: 0, reason: 'does_not_fit',
      state: withAltiplano(gameState, { phrases }),
    };
  }
  const before = trustLevel(gameState);
  const next = withAltiplano(gameState, {
    phrases,
    situations: { ...cur.situations, [situationId]: { phraseId } },
  });
  const points = def.bonus.includes(phraseId) ? 2 : 1;
  return {
    ok: true, fits: true, points, bonus: def.bonus.includes(phraseId), reason: null,
    leveledUp: trustLevel(next) > before, level: trustLevel(next),
    state: next,
  };
}

// ── Trade ───────────────────────────────────────────────────────────────────

export function sleeveOwned(gameState) {
  return getAltiplanoState(gameState).sleeve !== 'none';
}

/** The counter's price in Zuzubucks, or null when the counter will not trade yet. */
export function sleevePrice(gameState) {
  const level = trustLevel(gameState);
  if (level < 1) return null;
  return SLEEVE.priceByLevel[Math.min(3, level)] ?? SLEEVE.basePrice;
}

export function buySleeve(gameState) {
  if (sleeveOwned(gameState)) return { ok: false, reason: 'owned', state: gameState };
  const price = sleevePrice(gameState);
  if (price == null) return { ok: false, reason: 'no_trust', state: gameState };
  const bucks = gameState?.zuzubucks || 0;
  if (bucks < price) return { ok: false, reason: 'cannot_afford', price, state: gameState };
  return {
    ok: true, price,
    state: withAltiplano({ ...gameState, zuzubucks: bucks - price }, { sleeve: 'bought' }),
  };
}

/** At level 2 the cooperative lends a sleeve for free: nobody is stuck for want of a few coins. */
export function loanSleeve(gameState) {
  if (sleeveOwned(gameState)) return { ok: false, reason: 'owned', state: gameState };
  if (trustLevel(gameState) < 2) return { ok: false, reason: 'no_trust', state: gameState };
  return { ok: true, state: withAltiplano(gameState, { sleeve: 'loaned' }) };
}

// ── Records, jars, route ────────────────────────────────────────────────────

/** The records window opens once the child has asked politely (level 2). */
export function canReadRecords(gameState) {
  return trustLevel(gameState) >= 2 && isSituationDone(gameState, 'records_ask');
}

/** The child opens one test card ('nmc' or 'lfp'). The records count as read once BOTH cards have been opened. */
export function markRecordsRead(gameState, which) {
  if (!canReadRecords(gameState)) return { ok: false, reason: 'no_trust', state: gameState };
  if (which !== 'nmc' && which !== 'lfp') return { ok: false, reason: 'unknown_card', state: gameState };
  const seen = { ...getAltiplanoState(gameState).records.seen, [which]: true };
  return { ok: true, state: withAltiplano(gameState, { records: { read: seen.nmc && seen.lfp, seen } }) };
}

export function recordsRead(gameState) {
  return getAltiplanoState(gameState).records.read && canReadRecords(gameState);
}

/** Match a sample jar label to the brine pond. Only 'salmuera' is brine. */
export function matchJar(gameState, jarId) {
  if (!recordsRead(gameState)) return { ok: false, reason: 'records_first', state: gameState };
  if (jarId !== BRINE_JAR_ID) return { ok: true, correct: false, state: gameState };
  return { ok: true, correct: true, state: withAltiplano(gameState, { jars: { matched: true } }) };
}

/** The child's e-bike design for the route (the bench design, or the bench default). */
export function altiplanoDesign(gameState) {
  return getEbikeState(gameState).design;
}

/** Does the child's pack wear a sleeve when it rides? (Owned and chosen.) */
export function sleeveFitted(gameState, wanted) {
  return Boolean(wanted) && sleeveOwned(gameState);
}

/** Can the ride be planned now? Records read first: the model needs those figures. */
export function canPlanRide(gameState) {
  if (trustLevel(gameState) < 2) return { ok: false, reason: 'no_trust' };
  if (!recordsRead(gameState)) return { ok: false, reason: 'records_first' };
  return { ok: true, reason: null };
}

/**
 * Ride the route with a plan and a prediction. The ride is recorded only
 * when it passes AND the prediction was right; either way the child may plan
 * again, as often as they like. Nothing in the result is taken from the caller
 * except the plan, the sleeve choice and the prediction band.
 */
export function runRide(gameState, { plan, useSleeve, prediction }, now = Date.now()) {
  const gate = canPlanRide(gameState);
  if (!gate.ok) return { ok: false, reason: gate.reason, state: gameState, ride: null };
  const fitted = sleeveFitted(gameState, useSleeve);
  const design = altiplanoDesign(gameState);
  const ride = rideAltiplano(design, normalizeAltiplanoPlan(plan), fitted);
  const right = predictionMatches(prediction, ride);
  const cur = getAltiplanoState(gameState);
  // Keep the last recorded success; a later failed attempt does not erase it.
  let state = gameState;
  if (ride.passed && right) {
    state = withAltiplano(gameState, {
      route: {
        design: ride.design, plan: ride.plan, hasSleeve: fitted, prediction,
        reserve: ride.reserve, hours: ride.hours, at: now,
      },
    });
  } else if (!cur.route) {
    state = gameState;
  }
  return { ok: true, reason: null, state, ride, predictionRight: right };
}

/** The recorded ride, re-simulated from its design, plan and sleeve. Null if none or it no longer passes. */
export function verifiedRoute(gameState) {
  const route = getAltiplanoState(gameState).route;
  if (!route?.design || !route?.plan) return null;
  const ride = rideAltiplano(route.design, route.plan, route.hasSleeve === true);
  if (!ride.passed) return null;
  if (!predictionMatches(route.prediction, ride)) return null;
  // The sleeve only counts if the child really owns one.
  if (route.hasSleeve && !sleeveOwned(gameState)) return null;
  return ride;
}

/** The pond gate opens when the cooperative trusts the child AND the ride is proven. */
export function pondsOpen(gameState) {
  return trustLevel(gameState) >= 2 && recordsRead(gameState) && verifiedRoute(gameState) !== null;
}

/**
 * Take the brine sample. The jar must be matched (the child read the label
 * "salmuera") and the ride must be proven: the e-bike had to carry the
 * child there.
 */
export function takeBrine(gameState) {
  if (!pondsOpen(gameState)) return { ok: false, reason: 'ponds_closed', state: gameState };
  if (!getAltiplanoState(gameState).jars.matched) return { ok: false, reason: 'match_jar', state: gameState };
  if (hasItem(gameState, ITEM_IDS.brine)) return { ok: false, reason: 'already_have', state: gameState };
  return {
    ok: true,
    state: withAltiplano(
      { ...gameState, inventory: [...(gameState.inventory || []), ITEM_IDS.brine] },
      { samplesTaken: { brine: true } },
    ),
  };
}

function hasItem(gameState, id) {
  return (gameState?.inventory || []).includes(id);
}

/** Free resource nodes (silver ore, quinoa grain): collected once, no gating. */
export function takeResource(gameState, itemId) {
  if (itemId !== ITEM_IDS.silver && itemId !== ITEM_IDS.quinoa) return { ok: false, reason: 'unknown', state: gameState };
  if (hasItem(gameState, itemId)) return { ok: false, reason: 'already_have', state: gameState };
  return { ok: true, state: { ...gameState, inventory: [...(gameState.inventory || []), itemId] } };
}

// ── Completion (always re-derived) ──────────────────────────────────────────

export function isAltiplanoComplete(gameState) {
  return trustLevel(gameState) >= 2
    && recordsRead(gameState)
    && verifiedRoute(gameState) !== null
    && getAltiplanoState(gameState).jars.matched === true
    && hasItem(gameState, ITEM_IDS.brine);
}

/** Pay the reward once and write the journal line. Refused unless the slice is really complete. */
export function finishAltiplano(gameState) {
  if (!isAltiplanoComplete(gameState)) return { ok: false, reason: 'not_complete', state: gameState };
  if (getAltiplanoState(gameState).rewarded) return { ok: true, reason: 'already', rewarded: false, state: gameState };
  const journal = gameState.journal || [];
  const next = withAltiplano({
    ...gameState,
    zuzubucks: (gameState.zuzubucks || 0) + COMPLETION_REWARD.zuzubucks,
    reputation: (gameState.reputation || 0) + COMPLETION_REWARD.reputation,
    journal: journal.includes(ALTIPLANO_JOURNAL_LINE) ? journal : [...journal, ALTIPLANO_JOURNAL_LINE],
  }, { rewarded: true });
  return { ok: true, reason: null, rewarded: true, state: next };
}

// ── Gate: who may travel here ───────────────────────────────────────────────

/**
 * The e-bike is what opens the road (arc.md section 3.1). The child may
 * travel once the bench has proven the e-bike. Act 1 completion is checked
 * by the world map's own region gate.
 */
export function ebikeProven(gameState) {
  return gameState?.ebike?.proven === true;
}

/** How many of the best-case plans could pass (for the "your pack is too small" hint). */
export function bestPossibleReserve(design, withSleeve) {
  const ids = ['off', 'eco', 'tour', 'boost'];
  let best = -Infinity;
  for (const a of ids) for (const b of ids) for (const c of ids) for (const d of ids) {
    const ride = rideAltiplano(design, [a, b, c, d], withSleeve);
    if (ride.hours <= ROUTE_LIMITS.daylightHours && !ride.broken && ride.reserve > best) best = ride.reserve;
  }
  return best === -Infinity ? null : best;
}
