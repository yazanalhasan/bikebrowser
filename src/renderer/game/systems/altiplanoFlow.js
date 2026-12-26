/**
 * Altiplano slice: the conversation with the signs, the counter and the route
 * board, as a pure state machine.
 *
 * `openStation(state, id)` returns the first dialog for a station.
 * `applyAction(state, action, now)` applies ONE choice and returns
 * `{ state, dialog, effects }`. The scene only draws the dialog, saves the
 * state and plays the effects, so every rule here is covered by unit tests
 * and the browser spec drives the same path with the real mouse.
 *
 * A dialog is `{ speaker, text, choices: [{ label, action }] | null,
 * step: { type: 'altiplano', next: action | null } }`. With no choices the
 * Continue button runs `step.next`.
 *
 * There is no named character: the speakers are signs and windows.
 */

import {
  PHRASES, PHRASE_BY_ID, SITUATION_BY_ID, TRUST_LEVELS, JAR_LABELS, BRINE_JAR_ID, SLEEVE,
  ASSISTS, ROUTE, ROUTE_LIMITS, PREDICTION_BANDS, RECORDS, GUIDE_LINES, ITEM_IDS, COMPLETION_REWARD,
} from '../data/altiplano.js';
import {
  getAltiplanoState, isPhraseLearned, learnPhrase, sayPhrase, trustLevel, trustLevelInfo, trustPoints,
  isSituationOpen, isSituationDone, buySleeve, loanSleeve, sleeveOwned, sleevePrice, canReadRecords,
  markRecordsRead, recordsRead, matchJar, canPlanRide, runRide, pondsOpen, takeBrine, takeResource,
  isAltiplanoComplete, finishAltiplano, altiplanoDesign, bestPossibleReserve, verifiedRoute,
} from './altiplanoQuest.js';
import { legSpeedKmh, failureText, bandForReserve } from './altiplanoRoute.js';
import { specSheet, resolveDesign } from './ebikeBench.js';
import { openAndesStation, applyAndesAction } from './andesFlow.js';
import { syncAndesQuests } from './andesQuests.js';

const STEP = (next = null) => ({ type: 'altiplano', next });

function dlg(speaker, text, choices = null, next = null) {
  return { speaker, text, choices, step: STEP(next) };
}

const CLOSE = { t: 'close' };
const closeChoice = (label = 'Leave it for now') => ({ label, action: CLOSE });

function pct(x) { return `${Math.round(Math.max(0, x) * 100)}%`; }

// ── Station entry points ────────────────────────────────────────────────────

export function openStation(state, id) {
  switch (id) {
    case 'guide': return guideDialog(0);
    case 'courtesy': return courtesyIndex(state);
    case 'gate': return situationDialog(state, 'gate_arrive');
    case 'weighhouse': return situationDialog(state, 'weigh_pass');
    case 'records': return recordsDialog(state);
    case 'records_thanks': return situationDialog(state, 'records_thanks');
    case 'counter': return counterDialog(state);
    case 'routeboard': return routeIntro(state);
    case 'ebike': return ebikeDialog(state);
    case 'brine': return brineDialog(state);
    case 'silver': return resourceDialog(state, ITEM_IDS.silver, 'Silver Ore', 'Grey rock threaded with bright metal: silver ore, from the hills above the plain. Silver carries electricity better than copper does, but it costs far more, so wires are copper.');
    case 'quinoa': return resourceDialog(state, ITEM_IDS.quinoa, 'Quinoa', 'Quinoa heads are heavy with seed in red, gold and cream. Quinoa is a relative of beets and spinach, not a true grain. It grows here because terraces hold soil and warmth on the slope.');
    default: return openAndesStation(state, id) || dlg('Zuzu', 'Nothing to do here yet.', null, CLOSE);
  }
}

// ── Guide ───────────────────────────────────────────────────────────────────

function guideDialog(i) {
  const last = i >= GUIDE_LINES.length - 1;
  return dlg('Region guide post', GUIDE_LINES[i], null, last ? CLOSE : { t: 'guide', i: i + 1 });
}

// ── Courtesy board: learn phrases ───────────────────────────────────────────

function courtesyIndex(state) {
  const learned = PHRASES.filter((p) => isPhraseLearned(state, p.id)).length;
  const text = `Courtesy Board. Words that open doors here. Read one to learn it, then use it where it fits.\n\nLearned: ${learned} of ${PHRASES.length}.`;
  const choices = PHRASES.map((p) => ({
    label: `${isPhraseLearned(state, p.id) ? '[done] ' : ''}${p.text}${p.language === 'qu' ? '  (Quechua, optional)' : ''}`,
    action: { t: 'learn_open', phrase: p.id },
  }));
  choices.push(closeChoice('Done reading'));
  return dlg('Courtesy board', text, choices);
}

function phraseCard(state, phraseId, justLearned = false) {
  const p = PHRASE_BY_ID[phraseId];
  const lines = [
    `${p.text}`,
    `Sound it out: ${p.sound}`,
    `It means: ${p.meaning}`,
    p.use,
  ];
  if (p.language === 'qu') {
    lines.push('Quechua is spoken by millions of people across the Andes, and it changes from valley to valley. This is one common way to say it.');
  }
  if (justLearned) lines.push('You learned it. It will be on your list at the gate.');
  return dlg('Courtesy board', lines.join('\n'), [
    { label: justLearned || isPhraseLearned(state, phraseId) ? 'Back to the board' : 'Got it, I will use it', action: isPhraseLearned(state, phraseId) || justLearned ? { t: 'open', station: 'courtesy' } : { t: 'learn', phrase: phraseId } },
  ]);
}

// ── Situations (gate, weigh house, records window) ──────────────────────────

function situationDialog(state, situationId) {
  const def = SITUATION_BY_ID[situationId];
  const speaker = speakerFor(def);
  if (!isSituationOpen(state, situationId)) {
    return dlg(speaker, def.station === 'weighhouse'
      ? 'The weigh house is busy. Say hello at the gate first.'
      : 'Nobody here yet. Start at the cooperative gate.', null, CLOSE);
  }
  if (isSituationDone(state, situationId)) {
    return dlg(speaker, `${def.done}\n\nYou already did this one.`, null, CLOSE);
  }
  const choices = def.options.map((pid) => {
    const p = PHRASE_BY_ID[pid];
    const learned = isPhraseLearned(state, pid);
    return learned
      ? { label: `${p.text}  (${p.meaning.split(' (')[0]})`, action: { t: 'say', situation: situationId, phrase: pid } }
      : { label: 'A phrase you have not learned yet. Read the Courtesy Board.', action: { t: 'say_locked', situation: situationId } };
  });
  choices.push({ label: 'Say it in English', action: { t: 'say_english', situation: situationId } });
  return dlg(speaker, def.scene, choices);
}

const STATION_FOR_SITUATION = { gate_arrive: 'gate', weigh_pass: 'weighhouse', records_ask: 'records', records_thanks: 'records_thanks' };

function speakerFor(def) {
  return def.station === 'gate' ? 'Cooperative gate' : def.station === 'weighhouse' ? 'Weigh house' : 'Records window';
}

function sayResult(state, action) {
  const res = sayPhrase(state, action.situation, action.phrase);
  const def = SITUATION_BY_ID[action.situation];
  if (!res.ok) return { state, dialog: dlg('Zuzu', 'That does not work here yet.', null, CLOSE), effects: [] };
  if (!res.fits) {
    const p = PHRASE_BY_ID[action.phrase];
    return {
      state: res.state,
      dialog: dlg(speakerFor(def),
        `${p.text} is a good phrase, but it is not quite the one for this moment. Nobody minds. Think about what is happening and try another.`,
        [{ label: 'Try again', action: { t: 'open', station: STATION_FOR_SITUATION[def.id] } }, closeChoice()]),
      effects: [{ type: 'sfx', key: 'ui_error' }],
    };
  }
  const level = trustLevelInfo(res.state);
  let text = `${def.done}\n\nTrust: ${trustPoints(res.state)} points. ${level.label}.`;
  if (res.bonus) text += '\nYou used the local language too. That counts for extra.';
  if (res.leveledUp) text += `\nNow open to you: ${level.opens}`;
  return {
    state: res.state,
    dialog: dlg('Cooperative', text, null, CLOSE),
    effects: [{ type: 'sfx', key: 'ui_success' }, ...(res.leveledUp ? [{ type: 'trust_level', level: res.level }] : [])],
  };
}

// ── Records window ──────────────────────────────────────────────────────────

function recordsDialog(state) {
  if (!isSituationDone(state, 'records_ask')) {
    if (!isSituationOpen(state, 'records_ask')) {
      return dlg('Records window', 'The shutter is down. Say hello at the gate and ask to pass at the weigh house first.', null, CLOSE);
    }
    return situationDialog(state, 'records_ask');
  }
  return recordIndex(state);
}

function recordIndex(state) {
  const level = trustLevel(state);
  const seen = getAltiplanoState(state).records.seen;
  const text = `Records window. Two test cards from the cooperative's battery shed: how much of its energy a fresh pack gives back at different temperatures.\n\nTrust level ${level}: ${trustLevelInfo(state).label}.`;
  const choices = [
    { label: `${seen.nmc ? '[done] ' : ''}Read Record A (NMC pack)`, action: { t: 'record', which: 'nmc' } },
    { label: `${seen.lfp ? '[done] ' : ''}Read Record B (LFP pack)`, action: { t: 'record', which: 'lfp' } },
    { label: 'Read the sample jar tags', action: { t: 'jars' } },
  ];
  if (recordsRead(state) && isSituationOpen(state, 'records_thanks') && !isSituationDone(state, 'records_thanks')) {
    choices.push({ label: 'Say thank you', action: { t: 'open', station: 'records_thanks' } });
  }
  choices.push(closeChoice('Step back'));
  return dlg('Records window', text, choices);
}

function recordCard(state, which) {
  const rec = RECORDS[which];
  const rows = rec.points.map(([t, f]) => `  ${String(t).padStart(3)} °C : ${Math.round(f * 100)}%`).join('\n');
  const own = resolveDesign(altiplanoDesign(state)).chemistry.id;
  const text = `${rec.title}\nShare of the 20 °C energy that comes out:\n${rows}\n\nYour pack uses ${own.toUpperCase()} cells.`;
  const readState = markRecordsRead(state, which);
  return {
    state: readState.state,
    dialog: dlg('Records window', text, [{ label: 'Back to the window', action: { t: 'open', station: 'records' } }]),
    effects: [],
  };
}

function jarsDialog(state) {
  const text = 'Three sample jars sit on the sill, each with a tag. One holds the brine from the ponds. Which tag is the brine?\n\n' +
    JAR_LABELS.map((j) => `  ${j.text}: ${j.meaning}`).join('\n');
  const choices = JAR_LABELS.map((j) => ({ label: `The jar tagged "${j.text}"`, action: { t: 'jar', jar: j.id } }));
  choices.push({ label: 'Back to the window', action: { t: 'open', station: 'records' } });
  return dlg('Records window', text, choices);
}

// ── Counter ─────────────────────────────────────────────────────────────────

function counterDialog(state) {
  const level = trustLevel(state);
  if (level < 1) {
    return dlg('Trade counter', 'Nobody comes to the counter. A card says: "We trade with people who say hello." Try the gate first.', null, CLOSE);
  }
  if (sleeveOwned(state)) {
    return dlg('Trade counter', `You already have a ${SLEEVE.name}. ${SLEEVE.note}`, null, CLOSE);
  }
  const price = sleevePrice(state);
  const choices = [{ label: `Buy one for ${price} Zuzubucks`, action: { t: 'buy' } }];
  if (level >= 2) choices.push({ label: 'Borrow the cooperative\'s sleeve (free)', action: { t: 'loan' } });
  choices.push(closeChoice());
  return dlg('Trade counter',
    `${SLEEVE.name}. ${SLEEVE.note}\n\nPrice at your trust level: ${price} Zuzubucks (it was ${SLEEVE.basePrice} for a stranger). You have ${state.zuzubucks || 0}.`, choices);
}

// ── Route board ─────────────────────────────────────────────────────────────

function packReadout(state) {
  const design = altiplanoDesign(state);
  const spec = specSheet(design);
  const r = resolveDesign(design);
  return { design, spec, r, line: `Your pack: ${spec.nominalV} V, ${spec.ah} Ah, ${r.chemistry.label} cells = ${spec.wh} Wh printed on the label.` };
}

function ebikeDialog(state) {
  const { line, spec } = packReadout(state);
  const fault = spec.errors.length ? ' It has a bench fault, so it cannot be ridden yet: go back to the bench.' : '';
  const cold = 'Cold lowers what a pack can deliver. The records window has the cooperative\'s test cards.';
  return dlg('Your e-bike', `${line}${fault}\n${cold}`, null, CLOSE);
}

function routeIntro(state) {
  const gate = canPlanRide(state);
  if (!gate.ok) {
    const text = gate.reason === 'no_trust'
      ? 'Route board. The cooperative only plans trips with people it knows. Start with a hello at the gate, then ask politely at the weigh house and the records window.'
      : 'Route board. Before you plan: read the cooperative\'s two test cards at the records window. They say how a cold pack behaves, and you will need those figures.';
    return dlg('Route board', text, null, CLOSE);
  }
  const { line, spec } = packReadout(state);
  const legs = ROUTE.map((l, i) => `${i + 1}. ${l.name}: ${l.km} km, ${Math.round(l.grade * 100)}% grade, ${l.ambientC} °C, ${l.altitudeM.toLocaleString('en-US')} m`).join('\n');
  const total = ROUTE.reduce((s, l) => s + l.km, 0);
  const text = `Route board. Ride out to the brine ponds and back, ${total} km.\n${legs}\n\n${line}\nThe ponds close at dusk: ${ROUTE_LIMITS.daylightHours} hours of riding. Keep ${Math.round(ROUTE_LIMITS.reserveFraction * 100)}% of the pack in hand.`;
  const choices = [{ label: 'Plan the ride', action: { t: 'plan_predict' } }, { label: 'Three questions about range', action: { t: 'andes_quiz' } }];
  const own = verifiedRoute(state);
  if (own) choices.unshift({ label: `Your recorded ride: ${pct(own.reserve)} left. Plan another?`, action: { t: 'plan_predict' } });
  if (spec.errors.length) choices.unshift({ label: 'Your e-bike has a bench fault. Fix it at the bench first.', action: CLOSE });
  choices.push(closeChoice());
  return dlg('Route board', text, choices);
}

function predictDialog() {
  return dlg('Route board',
    'Before you ride: predict how it will end. A wrong guess costs nothing. Your guess is kept next to the real result.',
    [
      ...PREDICTION_BANDS.map((b) => ({ label: b.label, action: { t: 'plan_leg', leg: 0, plan: [], prediction: b.id } })),
      closeChoice(),
    ]);
}

function legDialog(state, action) {
  const i = action.leg;
  const leg = ROUTE[i];
  const design = altiplanoDesign(state);
  const choices = ASSISTS.map((a) => ({
    label: `${a.label}: about ${legSpeedKmh(design, i, a.id)} km/h`,
    action: { t: 'plan_leg', leg: i + 1, plan: [...action.plan, a.id], prediction: action.prediction },
  }));
  const text = `Leg ${i + 1} of ${ROUTE.length}: ${leg.name}\n${leg.km} km, ${Math.round(leg.grade * 100)}% grade, ${leg.ambientC} °C, ${leg.altitudeM.toLocaleString('en-US')} m.\nHow much assist? Your own pedalling is weaker up here: thin air.`;
  return dlg('Route board', text, choices);
}

function sleeveAsk(state, action) {
  if (!sleeveOwned(state)) {
    return { ...runPlan(state, { plan: action.plan, useSleeve: false, prediction: action.prediction }) };
  }
  return {
    state,
    dialog: dlg('Route board', 'Fit the pack sleeve for this ride? The pack keeps a little of its own warmth.', [
      { label: 'Fit the sleeve', action: { t: 'plan_run', plan: action.plan, sleeve: true, prediction: action.prediction } },
      { label: 'Ride without it', action: { t: 'plan_run', plan: action.plan, sleeve: false, prediction: action.prediction } },
    ]),
    effects: [],
  };
}

function runPlan(state, { plan, useSleeve, prediction }) {
  const res = runRide(state, { plan, useSleeve, prediction });
  if (!res.ok) {
    return { state, dialog: routeIntro(state), effects: [] };
  }
  const ride = res.ride;
  const rows = ride.legs.map((l, i) => `${i + 1}. ${l.assist.toUpperCase()}: ${l.speedKmh} km/h, ${l.hours.toFixed(2)} h, pack ${l.packTempC} °C (${Math.round(l.coldFactor * 100)}%), ${Math.round(l.nominalWh)} Wh of the label, ${pct(l.reserveAfter)} left`).join('\n');
  const guess = PREDICTION_BANDS.find((b) => b.id === prediction);
  const actualBand = ride.broken ? 'short' : bandForReserve(ride.reserve);
  const actual = PREDICTION_BANDS.find((b) => b.id === actualBand);
  let verdict;
  if (ride.passed && res.predictionRight) {
    verdict = `You made it home with ${pct(ride.reserve)} in hand, in ${ride.hours.toFixed(1)} hours. Your guess matched. The pond gate is yours.`;
  } else if (ride.passed) {
    verdict = `The ride passed with ${pct(ride.reserve)} left, but it did not match your guess (${guess.label.split(':')[0]}). Read the numbers and guess again, then ride again to record it.`;
  } else {
    verdict = failureText(ride);
    const best = bestPossibleReserve(altiplanoDesign(state), ride.hasSleeve);
    if (ride.failure === 'pack_empty' && (best == null || best < ROUTE_LIMITS.reserveFraction)) {
      verdict += `\nEven the gentlest plan only leaves ${best == null ? 'nothing' : pct(best)}. This pack is too small for the trip: go back to the bench and add capacity.`;
    }
  }
  const text = `${rows}\n\nTotal ${ride.hours.toFixed(2)} h, ${pct(ride.reserve)} of the usable pack left. Your guess: ${guess.label.split(':')[0]}. Actual: ${actual.label.split(':')[0]}.\n\n${verdict}`;
  return {
    state: res.state,
    dialog: dlg('Route board', text, [
      { label: 'Plan it again', action: { t: 'plan_predict' } },
      closeChoice('Leave the board'),
    ]),
    effects: [{ type: 'sfx', key: ride.passed && res.predictionRight ? 'ui_success' : 'ui_error' }],
  };
}

// ── Brine pond and resources ────────────────────────────────────────────────

function brineDialog(state) {
  if (isAltiplanoComplete(state)) {
    return dlg('Brine pond', 'You already carried a jar home. The pond stays full for the next visitor.', null, CLOSE);
  }
  if (!pondsOpen(state)) {
    return dlg('Brine pond',
      trustLevel(state) < 2
        ? 'A rope and a hand-lettered card across the pond path. The cooperative lets people it knows sample the ponds. Earn that through the gate, the weigh house and the records window.'
        : 'The pond path is roped off until the cooperative sees your ride plan. Plan the trip at the route board.', null, CLOSE);
  }
  if (!getAltiplanoState(state).jars.matched) {
    return dlg('Brine pond', 'The pond is open to you. Take one sample, in the right jar. Check the jar tags at the records window first.', null, CLOSE);
  }
  return dlg('Brine pond',
    'Shallow ponds in rows, each at a different stage. Sun and wind do the work over many months. The cooperative lets you take ONE jar, because the water is what is scarce here.',
    [{ label: 'Fill one jar of salmuera', action: { t: 'take_brine' } }, closeChoice()]);
}

function resourceDialog(state, itemId, name, blurb) {
  const have = (state.inventory || []).includes(itemId);
  if (have) return dlg(name, `${blurb}\n\nYou already took some.`, null, CLOSE);
  return dlg(name, blurb, [{ label: `Take a little ${name.toLowerCase()}`, action: { t: 'take', item: itemId } }, closeChoice()]);
}

// ── The reducer ─────────────────────────────────────────────────────────────

export function applyAction(state, action, now = Date.now()) {
  const result = reduceAction(state, action, now);
  // Any choice can finish a region job (a ride, an answer, a knot): record it.
  return result.state === state ? result : { ...result, state: syncAndesQuests(result.state) };
}

function reduceAction(state, action, now) {
  const a = action || CLOSE;
  switch (a.t) {
    case 'close': return { state, dialog: null, effects: [] };
    case 'open': {
      const d = openStation(state, a.station);
      return { state, dialog: d, effects: [] };
    }
    case 'guide': return { state, dialog: guideDialog(a.i), effects: [] };
    case 'learn_open': return { state, dialog: phraseCard(state, a.phrase), effects: [] };
    case 'learn': {
      const res = learnPhrase(state, a.phrase);
      return { state: res.state, dialog: phraseCard(res.state, a.phrase, true), effects: res.firstTime ? [{ type: 'sfx', key: 'ui_tap' }] : [] };
    }
    case 'say': return sayResult(state, a);
    case 'say_locked': return {
      state,
      dialog: dlg('Zuzu', 'You have not read that phrase yet. The Courtesy Board by the path teaches them.', null, CLOSE),
      effects: [],
    };
    case 'say_english': {
      const def = SITUATION_BY_ID[a.situation];
      return {
        state,
        dialog: dlg('Cooperative', `People understand you and smile, but they notice you did not try a local word yet. Nothing is lost. ${def.station === 'gate' ? 'The courtesy board has a few to try.' : 'Try a phrase from the Courtesy Board.'}`, [
          { label: 'Try again', action: { t: 'open', station: STATION_FOR_SITUATION[def.id] } }, closeChoice(),
        ]),
        effects: [],
      };
    }
    case 'record': {
      return recordCard(state, a.which);
    }
    case 'jars': return { state, dialog: jarsDialog(state), effects: [] };
    case 'jar': {
      const res = matchJar(state, a.jar);
      if (!res.ok) return { state, dialog: dlg('Records window', 'Read the two test cards first.', null, CLOSE), effects: [] };
      if (!res.correct) {
        return { state, dialog: dlg('Records window', 'That tag does not say brine. Brine is very salty water from under the salt flat, and the Spanish word is on one of the other tags. Try again.', [{ label: 'Look at the tags again', action: { t: 'jars' } }]), effects: [{ type: 'sfx', key: 'ui_error' }] };
      }
      return { state: res.state, dialog: dlg('Records window', 'Yes: salmuera is brine. Pond samples go in that jar. The tag is the only thing that says what is inside, so read it every time.', [{ label: 'Back to the window', action: { t: 'open', station: 'records' } }]), effects: [{ type: 'sfx', key: 'ui_success' }] };
    }
    case 'buy': {
      const res = buySleeve(state);
      if (!res.ok) {
        const text = res.reason === 'cannot_afford' ? `That costs ${res.price} Zuzubucks and you have ${state.zuzubucks || 0}. A level 2 neighbour can borrow one for free.` : 'The counter has nothing to sell you right now.';
        return { state, dialog: dlg('Trade counter', text, null, CLOSE), effects: [{ type: 'sfx', key: 'ui_error' }] };
      }
      return { state: res.state, dialog: dlg('Trade counter', `Sold: one ${SLEEVE.name}, ${res.price} Zuzubucks. Fit it at the route board.`, null, CLOSE), effects: [{ type: 'sfx', key: 'item_pickup' }] };
    }
    case 'loan': {
      const res = loanSleeve(state);
      if (!res.ok) return { state, dialog: dlg('Trade counter', 'Not right now.', null, CLOSE), effects: [] };
      return { state: res.state, dialog: dlg('Trade counter', `The cooperative lends you a ${SLEEVE.name}. Bring it back one day. Fit it at the route board.`, null, CLOSE), effects: [{ type: 'sfx', key: 'item_pickup' }] };
    }
    case 'plan_predict': return { state, dialog: predictDialog(), effects: [] };
    case 'plan_leg': {
      if (a.leg >= ROUTE.length) return sleeveAsk(state, a);
      return { state, dialog: legDialog(state, a), effects: [] };
    }
    case 'plan_run': return runPlan(state, { plan: a.plan, useSleeve: a.sleeve, prediction: a.prediction });
    case 'take_brine': {
      const res = takeBrine(state);
      if (!res.ok) return { state, dialog: dlg('Brine pond', 'The jar is not ready to fill yet.', null, CLOSE), effects: [] };
      let next = res.state;
      const fin = finishAltiplano(next);
      if (fin.ok && fin.rewarded) next = fin.state;
      const text = `One jar of salmuera, sealed and labelled. Brine like this is where lithium for batteries comes from, so a pack like yours starts life as salty water on a plain like this one.${fin.rewarded ? `\n\nThe cooperative adds a thank-you: +${COMPLETION_REWARD.zuzubucks} Zuzubucks, +${COMPLETION_REWARD.reputation} reputation.` : ''}`;
      return { state: next, dialog: dlg('Brine pond', text, null, CLOSE), effects: [{ type: 'sfx', key: 'item_pickup' }, { type: 'pond_taken' }] };
    }
    case 'take': {
      const res = takeResource(state, a.item);
      if (!res.ok) return { state, dialog: dlg('Zuzu', 'You already have some.', null, CLOSE), effects: [] };
      return { state: res.state, dialog: dlg('Zuzu', 'Taken. A small handful, so there is plenty for the next person.', null, CLOSE), effects: [{ type: 'sfx', key: 'item_pickup' }] };
    }
    default:
      return applyAndesAction(state, a, now) || { state, dialog: null, effects: [] };
  }
}

/** The choice or Continue button a dialog offers, as an action. Null for a stale index. */
export function actionForChoice(dialog, choiceIndex) {
  if (!dialog || dialog.step?.type !== 'altiplano') return null;
  if (choiceIndex == null) return dialog.step.next || CLOSE;
  return dialog.choices?.[choiceIndex]?.action || null;
}

export { ITEM_IDS, BRINE_JAR_ID, TRUST_LEVELS, canReadRecords };
