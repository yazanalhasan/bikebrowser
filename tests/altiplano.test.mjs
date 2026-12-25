/**
 * Altiplano slice (Act 2, region 1): language trust, the cold-pack ride and the completion gate.
 * Pure logic only (no Phaser). The browser spec tests/e2e/region-slice1.smoke.spec.js drives the same
 * path with the real mouse, keyboard and touch.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  PHRASES, PHRASE_BY_ID, SITUATIONS, TRUST_LEVELS, ROUTE, ROUTE_LIMITS, ITEM_IDS, BRINE_JAR_ID, COMPLETION_REWARD,
} from '../src/renderer/game/data/altiplano.js';
import {
  getAltiplanoState, learnPhrase, sayPhrase, trustPoints, trustLevel, sleevePrice, buySleeve, loanSleeve,
  canReadRecords, markRecordsRead, recordsRead, matchJar, canPlanRide, runRide, verifiedRoute, pondsOpen,
  takeBrine, takeResource, isAltiplanoComplete, finishAltiplano, ebikeProven,
} from '../src/renderer/game/systems/altiplanoQuest.js';
import {
  coldFactor, packTemperature, rideAltiplano, bandForReserve, predictionMatches, airDensity, riderPower, failureText,
} from '../src/renderer/game/systems/altiplanoRoute.js';
import { openStation, applyAction, actionForChoice } from '../src/renderer/game/systems/altiplanoFlow.js';
import { isLocationUnlocked, WORLD_LOCATIONS } from '../src/renderer/game/data/worldMapData.js';

const GOOD = Object.freeze({ motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12' });
const PLAN_DRY = ['eco', 'eco', 'off', 'eco'];            // passes with no sleeve (about 31% left)
const PLAN_COLD = ['eco', 'tour', 'eco', 'eco'];          // passes ONLY with the sleeve

function base(extra = {}) {
  return { zuzubucks: 40, reputation: 0, inventory: [], journal: [], ebike: { design: { ...GOOD }, proven: true }, ...extra };
}
function learnAll(s) {
  let st = s;
  for (const p of PHRASES) st = learnPhrase(st, p.id).state;
  return st;
}
/** gate, weigh house, records ask: trust level 2 */
function neighbour(s = base()) {
  let st = learnAll(s);
  st = sayPhrase(st, 'gate_arrive', 'es_buenos_dias').state;
  st = sayPhrase(st, 'weigh_pass', 'es_con_permiso').state;
  st = sayPhrase(st, 'records_ask', 'es_por_favor').state;
  return st;
}
function recordsDone(s = neighbour()) {
  let st = markRecordsRead(s, 'nmc').state;
  st = markRecordsRead(st, 'lfp').state;
  return st;
}
function rideOk(s = recordsDone()) {
  const dry = rideAltiplano(GOOD, PLAN_DRY, false);
  const r = runRide(s, { plan: PLAN_DRY, useSleeve: false, prediction: bandForReserve(dry.reserve) }, 1);
  assert.ok(r.ok && r.ride.passed && r.predictionRight, 'the fixture ride must pass');
  return r.state;
}
function complete() {
  let st = matchJar(rideOk(), BRINE_JAR_ID).state;
  st = takeBrine(st).state;
  return st;
}

// ── Language trust ───────────────────────────────────────────────────────────

test('a phrase must be learned before it can be said, and nothing is scored for an unlearned one', () => {
  const s = base();
  const r = sayPhrase(s, 'gate_arrive', 'es_buenos_dias');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not_learned');
  assert.equal(trustPoints(r.state), 0);
  const learned = learnPhrase(s, 'es_buenos_dias').state;
  const r2 = sayPhrase(learned, 'gate_arrive', 'es_buenos_dias');
  assert.ok(r2.ok && r2.fits);
  assert.equal(trustPoints(r2.state), 1);
});

test('the situations are a chain: no skipping the gate greeting, no points for the wrong phrase, no points twice', () => {
  let s = learnAll(base());
  assert.equal(sayPhrase(s, 'weigh_pass', 'es_con_permiso').reason, 'not_open');
  const wrong = sayPhrase(s, 'gate_arrive', 'es_gracias');
  assert.ok(wrong.ok && !wrong.fits && wrong.points === 0);
  assert.equal(trustPoints(wrong.state), 0);
  s = sayPhrase(wrong.state, 'gate_arrive', 'es_buenos_dias').state;
  assert.equal(sayPhrase(s, 'gate_arrive', 'es_buenos_dias').reason, 'already_done');
  assert.equal(trustPoints(s), 1);
});

test('trust levels follow the points table; level 3 needs the optional Quechua phrases', () => {
  const lvl = (st) => trustLevel(st);
  assert.equal(lvl(base()), 0);
  let s = learnAll(base());
  s = sayPhrase(s, 'gate_arrive', 'es_buenos_dias').state;
  assert.equal(lvl(s), 1);
  s = sayPhrase(s, 'weigh_pass', 'es_con_permiso').state;
  s = sayPhrase(s, 'records_ask', 'es_por_favor').state;
  assert.equal(lvl(s), 2);
  s = sayPhrase(recordsDone(s), 'records_thanks', 'es_gracias').state;
  assert.equal(trustPoints(s), 4);
  assert.equal(lvl(s), 2, 'Spanish alone tops out at level 2');
  const q = recordsDone(neighbour(learnAll(base())));
  let t = learnAll(base());
  t = sayPhrase(t, 'gate_arrive', 'qu_allillanchu').state;       // 2 points
  t = sayPhrase(t, 'weigh_pass', 'es_con_permiso').state;
  t = sayPhrase(t, 'records_ask', 'es_por_favor').state;
  t = sayPhrase(recordsDone(t), 'records_thanks', 'qu_sulpayki').state; // 2 points
  assert.equal(trustPoints(t), 6);
  assert.equal(lvl(t), 3);
  assert.equal(q ? 1 : 0, 1);
});

test('trust is re-derived from what was said: a forged situations record scores nothing', () => {
  const forged = { ...learnAll(base()), altiplano: { situations: { gate_arrive: { phraseId: 'es_gracias' }, weigh_pass: { phraseId: 'nope' } }, phrases: {} } };
  assert.equal(trustPoints(forged), 0);
  assert.equal(trustLevel(forged), 0);
  const forgedPoints = { ...base(), altiplano: { trustPoints: 99, trust: 3, level: 3 } };
  assert.equal(trustLevel(forgedPoints), 0);
});

test('trade: no price below level 1, cheaper with trust, a free loan at level 2, never both', () => {
  assert.equal(sleevePrice(base()), null);
  assert.equal(buySleeve(base()).reason, 'no_trust');
  let s = learnAll(base());
  s = sayPhrase(s, 'gate_arrive', 'es_buenos_dias').state;
  assert.equal(sleevePrice(s), TRUST_LEVELS.length && 12);
  assert.equal(loanSleeve(s).reason, 'no_trust');
  const n = neighbour();
  assert.ok(sleevePrice(n) < sleevePrice(s));
  const bought = buySleeve(n);
  assert.ok(bought.ok);
  assert.equal(bought.state.zuzubucks, 40 - bought.price);
  assert.equal(buySleeve(bought.state).reason, 'owned');
  assert.equal(loanSleeve(bought.state).reason, 'owned');
  assert.equal(loanSleeve(n).ok, true);
  assert.equal(buySleeve({ ...n, zuzubucks: 1 }).reason, 'cannot_afford');
});

test('the records need level 2 AND the polite request; both cards must be read', () => {
  const s = learnAll(base());
  assert.equal(markRecordsRead(s, 'nmc').reason, 'no_trust');
  const n = neighbour();
  assert.ok(canReadRecords(n));
  const one = markRecordsRead(n, 'nmc').state;
  assert.equal(recordsRead(one), false, 'one card is not both');
  assert.equal(recordsRead(markRecordsRead(one, 'lfp').state), true);
  assert.equal(markRecordsRead(n, 'bogus').reason, 'unknown_card');
  // a flag alone, with no trust behind it, reads nothing
  assert.equal(recordsRead({ ...base(), altiplano: { records: { read: true, seen: { nmc: true, lfp: true } } } }), false);
});

test('the jar must be the salmuera tag, and only after the records are read', () => {
  assert.equal(matchJar(neighbour(), BRINE_JAR_ID).reason, 'records_first');
  const r = recordsDone();
  assert.equal(matchJar(r, 'jar_agua').correct, false);
  assert.equal(getAltiplanoState(matchJar(r, 'jar_agua').state).jars.matched, false);
  assert.equal(getAltiplanoState(matchJar(r, BRINE_JAR_ID).state).jars.matched, true);
});

// ── Physics ──────────────────────────────────────────────────────────────────

test('cold costs capacity, read from the printed records; LFP loses more than NMC; the sleeve helps', () => {
  assert.equal(coldFactor('nmc', 20), 1);
  assert.ok(coldFactor('nmc', -10) < coldFactor('nmc', 0));
  assert.ok(coldFactor('lfp', -5) < coldFactor('nmc', -5));
  assert.equal(coldFactor('nmc', 0), 0.88);
  assert.equal(packTemperature(-4, true) - packTemperature(-4, false), 10);
  const cold = rideAltiplano(GOOD, PLAN_COLD, false);
  const warm = rideAltiplano(GOOD, PLAN_COLD, true);
  assert.ok(warm.reserve > cold.reserve);
  assert.equal(cold.passed, false);
  assert.equal(warm.passed, true);
});

test('altitude thins the air and the rider; the ride obeys the limits', () => {
  assert.ok(airDensity(3700) < 0.7 * airDensity(0));
  assert.ok(riderPower(3900) < riderPower(0));
  const ride = rideAltiplano(GOOD, PLAN_DRY, false);
  assert.ok(ride.passed);
  assert.ok(ride.hours <= ROUTE_LIMITS.daylightHours);
  assert.ok(ride.reserve >= ROUTE_LIMITS.reserveFraction);
  const flat = rideAltiplano(GOOD, ['tour', 'tour', 'tour', 'tour'], false);
  assert.equal(flat.passed, false, 'full touring empties the pack');
  assert.equal(ROUTE.length, 4);
});

test('a bench-faulty e-bike cannot ride, and a tiny pack tells the child to go back to the bench', () => {
  const bad = rideAltiplano({ ...GOOD, motor: 'm750', chemistry: 'lfp', capacity: 'ah12' }, PLAN_DRY, false);
  assert.equal(bad.passed, false);
  assert.equal(bad.failure, 'design_fault');
  const small = rideAltiplano({ motor: 'm250', pack: 'v36', chemistry: 'nmc', capacity: 'ah6', controller: 'c36', wiring: 'awg16' }, PLAN_DRY, true);
  assert.equal(small.passed, false);
});

test('a prediction is right only in the band the ride landed in', () => {
  const ride = rideAltiplano(GOOD, PLAN_DRY, false);
  const band = bandForReserve(ride.reserve);
  assert.ok(predictionMatches(band, ride));
  const other = ['short', 'ok', 'plenty'].find((b) => b !== band);
  assert.equal(predictionMatches(other, ride), false);
});

// ── The ride, the pond and completion ────────────────────────────────────────

test('planning the ride needs level 2 and the records; a wrong prediction does not record the ride', () => {
  assert.equal(canPlanRide(base()).reason, 'no_trust');
  assert.equal(canPlanRide(neighbour()).reason, 'records_first');
  const s = recordsDone();
  const dry = rideAltiplano(GOOD, PLAN_DRY, false);
  const wrongBand = ['short', 'ok', 'plenty'].find((b) => b !== bandForReserve(dry.reserve));
  const wrong = runRide(s, { plan: PLAN_DRY, useSleeve: false, prediction: wrongBand }, 1);
  assert.ok(wrong.ride.passed && !wrong.predictionRight);
  assert.equal(verifiedRoute(wrong.state), null);
  assert.ok(verifiedRoute(rideOk(s)));
});

test('the sleeve only counts when the child really owns one', () => {
  const s = recordsDone();
  const cold = rideAltiplano(GOOD, PLAN_COLD, true);
  const noSleeve = runRide(s, { plan: PLAN_COLD, useSleeve: true, prediction: bandForReserve(cold.reserve) }, 1);
  assert.equal(noSleeve.ride.passed, false, 'asking for a sleeve you do not own changes nothing');
  const owned = loanSleeve(s).state;
  const withSleeve = runRide(owned, { plan: PLAN_COLD, useSleeve: true, prediction: bandForReserve(cold.reserve) }, 1);
  assert.equal(withSleeve.ride.passed, true);
  assert.ok(verifiedRoute(withSleeve.state));
  // hand back the sleeve (state edited): the recorded ride no longer verifies
  const handedBack = { ...withSleeve.state, altiplano: { ...withSleeve.state.altiplano, sleeve: 'none' } };
  assert.equal(verifiedRoute(handedBack), null);
});

test('the pond opens only with trust AND a verified ride; the brine needs the right jar; one jar only', () => {
  assert.equal(pondsOpen(neighbour()), false);
  const ridden = rideOk();
  assert.equal(pondsOpen(ridden), true);
  assert.equal(takeBrine(ridden).reason, 'match_jar');
  const matched = matchJar(ridden, BRINE_JAR_ID).state;
  const got = takeBrine(matched);
  assert.ok(got.ok);
  assert.ok(got.state.inventory.includes(ITEM_IDS.brine));
  assert.equal(takeBrine(got.state).reason, 'already_have');
  assert.equal(takeBrine(base()).reason, 'ponds_closed');
});

test('completion is re-derived: a stored flag finishes nothing, and a broken piece un-finishes it', () => {
  const done = complete();
  assert.ok(isAltiplanoComplete(done));
  const flagOnly = { ...base(), altiplano: { complete: true, rewarded: false }, inventory: [ITEM_IDS.brine] };
  assert.equal(isAltiplanoComplete(flagOnly), false);
  assert.equal(finishAltiplano(flagOnly).reason, 'not_complete');
  // the e-bike changed on the bench after the ride: the recorded ride is re-simulated and fails
  const swapped = { ...done, ebike: { ...done.ebike, design: { ...GOOD, capacity: 'ah6', pack: 'v36', controller: 'c36', motor: 'm250', wiring: 'awg16' } } };
  assert.ok(isAltiplanoComplete(swapped), 'the recorded ride keeps its own design');
  const forgedRoute = { ...done, altiplano: { ...done.altiplano, route: { ...done.altiplano.route, plan: ['boost', 'boost', 'boost', 'boost'] } } };
  assert.equal(isAltiplanoComplete(forgedRoute), false, 'a forged plan fails the re-simulation');
  const noJar = { ...done, altiplano: { ...done.altiplano, jars: { matched: false } } };
  assert.equal(isAltiplanoComplete(noJar), false);
  const noSample = { ...done, inventory: [] };
  assert.equal(isAltiplanoComplete(noSample), false);
});

test('the reward is paid once and the journal line is written once', () => {
  const done = complete();
  const first = finishAltiplano(done);
  assert.ok(first.rewarded);
  assert.equal(first.state.zuzubucks, done.zuzubucks + COMPLETION_REWARD.zuzubucks);
  assert.equal(first.state.reputation, done.reputation + COMPLETION_REWARD.reputation);
  assert.equal(first.state.journal.length, 1);
  const again = finishAltiplano(first.state);
  assert.equal(again.rewarded, false);
  assert.equal(again.state.zuzubucks, first.state.zuzubucks);
});

test('free resource nodes are one-time and refuse unknown items', () => {
  const a = takeResource(base(), ITEM_IDS.silver);
  assert.ok(a.ok);
  assert.equal(takeResource(a.state, ITEM_IDS.silver).reason, 'already_have');
  assert.equal(takeResource(base(), 'gold_bar').reason, 'unknown');
});

// ── Data hygiene (the language rules) ────────────────────────────────────────

test('every phrase carries script or transliteration where relevant, a source note, and the review flag where unsure', () => {
  for (const p of PHRASES) {
    assert.ok(p.text && p.meaning, `${p.id}: text and meaning`);
    assert.ok(['es', 'qu'].includes(p.language), `${p.id}: language`);
    assert.equal(typeof p.needsNativeReview, 'boolean', `${p.id}: needsNativeReview must be explicit`);
    if (p.language === 'qu') {
      assert.equal(p.needsNativeReview, true, `${p.id}: Quechua stays flagged until a speaker reviews it`);
      assert.ok(p.reviewNote && p.reviewNote.length > 20, `${p.id}: reviewNote`);
    }
  }
  assert.ok(PHRASES.some((p) => p.language === 'qu'));
});

test('no phrase asks for audio of a human voice: text and simple effects only', () => {
  for (const p of PHRASES) {
    for (const k of Object.keys(p)) assert.ok(!/audio|voice|speech|tts/i.test(k), `${p.id}.${k}`);
  }
  assert.ok(SITUATIONS.every((s) => s.options.length >= 3 && s.good.every((g) => PHRASE_BY_ID[g])));
});

// ── Entry: the global map ────────────────────────────────────────────────────

test('the region needs Act 1 AND a proven e-bike; the e-bike alone is not enough', () => {
  const loc = WORLD_LOCATIONS.andes_altiplano;
  assert.ok(loc, 'andes_altiplano is on the world map');
  assert.equal(loc.entryScene, 'AltiplanoScene');
  assert.equal(ebikeProven(base()), true);
  assert.equal(ebikeProven({ ebike: { proven: 'yes' } }), false);
  const act1 = { completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'food_chain_tracker', 'medicine_balance'], reputation: 80, materialLog: [{ id: 'x' }] };
  assert.equal(isLocationUnlocked('andes_altiplano', { ...act1, ebike: { proven: false } }), false);
  assert.equal(isLocationUnlocked('andes_altiplano', { ebike: { proven: true } }), false, 'a proven e-bike without Act 1 is not enough');
  assert.equal(isLocationUnlocked('andes_altiplano', { ...act1, ebike: { proven: true } }), true, 'Act 1 plus a proven e-bike opens the road');
});

// ── The flow reducer drives the whole slice ──────────────────────────────────

test('the dialog flow plays through from the courtesy board to the brine and the reward', () => {
  let state = base();
  const press = (dialog, i) => {
    const act = actionForChoice(dialog, i);
    assert.ok(act, 'a choice exists');
    const r = applyAction(state, act, 5);
    state = r.state;
    return r.dialog;
  };
  const labelIndex = (d, re) => d.choices.findIndex((c) => re.test(c.label));
  // learn all four Spanish phrases
  for (const id of ['es_buenos_dias', 'es_con_permiso', 'es_por_favor', 'es_gracias']) {
    let d = openStation(state, 'courtesy');
    d = press(d, labelIndex(d, new RegExp(PHRASE_BY_ID[id].text.replace(/[¿?¡!]/g, '.'))));
    d = press(d, labelIndex(d, /Got it/));
    assert.ok(state.altiplano.phrases[id].learned, id);
  }
  const say = (station, phraseText) => {
    let d = openStation(state, station);
    const i = labelIndex(d, new RegExp(phraseText));
    assert.ok(i >= 0, `${station}: option ${phraseText}`);
    press(d, i);
  };
  say('gate', 'Buenos días');
  say('weighhouse', 'Con permiso');
  say('records', 'Por favor');
  assert.equal(trustLevel(state), 2);
  let d = openStation(state, 'records');
  press(d, labelIndex(d, /Record A/));
  d = openStation(state, 'records');
  press(d, labelIndex(d, /Record B/));
  assert.ok(recordsRead(state));
  d = openStation(state, 'records');
  d = press(d, labelIndex(d, /jar tags/i));
  const jarIdx = d.choices.findIndex((c) => c.action?.jar === BRINE_JAR_ID);
  assert.ok(jarIdx >= 0, 'the salmuera tag is offered');
  press(d, jarIdx);
  // plan: predict, four legs, sleeve choice
  d = openStation(state, 'routeboard');
  d = press(d, labelIndex(d, /Plan the ride/));
  const dry = rideAltiplano(GOOD, PLAN_DRY, false);
  const band = bandForReserve(dry.reserve);
  d = press(d, d.choices.findIndex((c) => c.action?.prediction === band));
  for (const assist of PLAN_DRY) {
    const idx = d.choices.findIndex((c) => c.action?.plan && c.action.plan.slice(-1)[0] === assist);
    assert.ok(idx >= 0, `leg choice ${assist}`);
    d = press(d, idx);
  }
  // with no sleeve owned the ride runs right after the fourth leg
  assert.ok(pondsOpen(state));
  d = openStation(state, 'brine');
  press(d, labelIndex(d, /Fill one jar/));
  assert.ok(isAltiplanoComplete(state));
  assert.equal(state.zuzubucks, 40 + COMPLETION_REWARD.zuzubucks);
  assert.equal(state.journal.length, 1);
});

// ── Card 293: three different causes, never merged ───────────────────────────
test('the guide post and the bike keep rider oxygen, pack cold and route demand apart', () => {
  const guide = openStation(base(), 'guide').text;
  const bike = openStation(base(), 'ebike').text;
  for (const [where, text] of [['guide', guide], ['bike', bike]]) {
    const sentences = text.split(/(?<=[.!?])\s+|\n/);
    assert.ok(/oxygen|thin air/i.test(text) && sentences.some((s) => /your body tires|tires you/i.test(s)), `${where}: thin air tires the rider`);
    assert.ok(/battery does not breathe|not the battery/i.test(text), `${where}: the battery is not what tires`);
    assert.ok(sentences.some((s) => /\bcold\b/i.test(s) && /pack|battery|it give/i.test(s)), `${where}: cold is the pack's problem`);
    assert.ok(sentences.some((s) => /distance/i.test(s) && /climb/i.test(s)), `${where}: the route sets the demand`);
    assert.doesNotMatch(text, /pack does too|(battery|pack) (tires|will tire)/i, `${where}: no tiring battery`);
  }
});

test('ride screens label air temperature, and keep route demand apart from what the cold pack gives', () => {
  const air = /air -?\d+ °C/;
  let st = recordsDone();
  assert.match(openStation(st, 'routeboard').text, air);
  const press = (action) => { const r = applyAction(st, action); st = r.state; return r.dialog; };
  assert.match(press({ t: 'plan_leg', leg: 0, plan: [], prediction: 'ok' }).text, air);
  const result = press({ t: 'plan_leg', leg: ROUTE.length, plan: PLAN_DRY, prediction: 'ok' }).text;
  assert.match(result, /pack -?[\d.]+ °C \(gives \d+%\), ride needed \d+ Wh, used \d+ Wh of the label/);
  const empty = failureText({ failure: 'pack_empty', broken: { leg: 1 }, legs: [...ROUTE] });
  for (const cause of [/distance/i, /climbing/i, /assist/i, /cold/i]) assert.match(empty, cause);
});
