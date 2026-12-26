/**
 * Altiplano route: range planning at altitude and in the cold.
 *
 * Pure rules, no Phaser. The child's own e-bike (state.ebike.design, built at
 * the bench) rides a four-leg route out to the brine ponds and home. Three
 * things the bench did not have change the answer:
 *
 *   1. Cold. A lithium pack gives back less of its energy when it is cold, and
 *      the loss differs by chemistry. The curve is read from the cooperative's
 *      two test records (data/altiplano.js RECORDS), so the figures the child
 *      reads are the figures the ride uses.
 *   2. Altitude. Thin air means less drag (good), and less rider output (bad):
 *      a kid at 4,000 m puts out less sustained power than at sea level.
 *   3. Time. The ponds close at dusk, so the quietest assist setting is not
 *      always an answer.
 *
 * Energy is tracked in NOMINAL watt-hours (what is printed on the pack): a
 * watt-hour drawn in the cold costs more than one nominal watt-hour of the
 * pack, so each leg divides by the cold factor for that leg. That is the
 * same number the records show.
 *
 * Simplifications (printed in docs/act2-altiplano-slice.md): constant mass,
 * no regenerative braking, one average grade per leg, rolling resistance and
 * drag area as in the bench model.
 */

import { specSheet, resolveDesign, normalizeDesign, DEFAULT_DESIGN } from './ebikeBench.js';
import {
  ROUTE, ASSISTS, DEFAULT_PLAN, ROUTE_LIMITS, SLEEVE, RECORDS, PREDICTION_BANDS,
} from '../data/altiplano.js';
import { curveFraction } from '../data/husbandryProgress.js';

const G = 9.81;
const CRR = 0.012;
const CDA = 0.55;
const DRIVE_EFF = 0.95;
const RIDER_KG = 70;
const RIDER_W_SEA = 90;          // sustained pedalling power of a kid at sea level
const SPEED_CAP = 25 / 3.6;      // assist cut-off, m/s
const IDLE_W = 8;                // controller and display

/** Air density (kg/m3) at an altitude, standard atmosphere. */
export function airDensity(altitudeM) {
  const h = Math.max(0, altitudeM);
  return 1.225 * Math.pow(1 - 2.25577e-5 * h, 4.25588);
}

/** Sustained rider output (W) at an altitude. */
export function riderPower(altitudeM) {
  // The same curve the llama bench reads (data/husbandryProgress.js, #303).
  return RIDER_W_SEA * curveFraction('andes_altitude_load', altitudeM);
}

/** Linear interpolation on a sorted [x, y] list, clamped at both ends. */
export function interpolate(points, x) {
  if (x <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    if (x <= x1) {
      const [x0, y0] = points[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return last[1];
}

/** Fraction of the 20 C capacity a pack of this chemistry delivers at pack temperature `tempC`. */
export function coldFactor(chemistryId, tempC) {
  const record = RECORDS[chemistryId] || RECORDS.nmc;
  return interpolate(record.points, tempC);
}

/** Pack temperature on a leg: the air, plus the sleeve's warmth. */
export function packTemperature(ambientC, hasSleeve) {
  return ambientC + (hasSleeve ? SLEEVE.warmthC : 0);
}

function resistancePower(massKg, grade, v, rho) {
  const theta = Math.atan(grade);
  const force = massKg * G * (Math.sin(theta) + CRR * Math.cos(theta));
  return force * v + 0.5 * rho * CDA * v * v * v;
}

/** The speed (m/s, capped) at which resistance equals the wheel power. */
function solveSpeed(wheelW, massKg, grade, rho) {
  if (resistancePower(massKg, grade, SPEED_CAP, rho) <= wheelW) return SPEED_CAP;
  let lo = 0.2;
  let hi = SPEED_CAP;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (resistancePower(massKg, grade, mid, rho) > wheelW) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

function round1(x) { return Math.round(x * 10) / 10; }
function round3(x) { return Math.round(x * 1000) / 1000; }

export function normalizeAltiplanoPlan(plan) {
  const ids = new Set(ASSISTS.map((a) => a.id));
  return ROUTE.map((_, i) => (ids.has(plan?.[i]) ? plan[i] : DEFAULT_PLAN[i]));
}

/**
 * What one assist setting does on one leg (speed only; energy comes from the ride).
 * Used for the speed shown beside each choice, which is information, not the answer.
 */
export function legSpeedKmh(design, legIndex, assistId) {
  const r = resolveDesign(design);
  const spec = specSheet(design);
  const leg = ROUTE[legIndex];
  const assist = ASSISTS.find((a) => a.id === assistId) || ASSISTS[2];
  const massKg = RIDER_KG + spec.bikeKg;
  const rho = airDensity(leg.altitudeM);
  const motorMechW = assist.fraction * r.motor.powerW;
  const wheelW = (riderPower(leg.altitudeM) + motorMechW) * DRIVE_EFF;
  return round1(solveSpeed(wheelW, massKg, leg.grade, rho) * 3.6);
}

/**
 * Ride the route. Deterministic; reads only (design, plan, sleeve).
 *
 * @param {object} design  e-bike design ids (state.ebike.design)
 * @param {string[]} plan  assist id per leg
 * @param {boolean} hasSleeve  the pack is wearing the felted sleeve
 * @param {number} [extraKg]  load on the rack (the Andes repair replays the route with it)
 */
export function rideAltiplano(design, plan, hasSleeve = false, extraKg = 0) {
  const normalized = normalizeDesign(design || DEFAULT_DESIGN);
  const r = resolveDesign(normalized);
  const spec = specSheet(normalized);
  const assistPlan = normalizeAltiplanoPlan(plan);
  const massKg = RIDER_KG + spec.bikeKg + extraKg;
  const usableNominalWh = spec.wh * ROUTE_LIMITS.usableFraction;

  const legs = [];
  let nominalUsedWh = 0;
  let hours = 0;
  let broken = null;
  const faults = [];

  // A design that fails its own datasheet checks cannot ride at all.
  for (const e of spec.errors) faults.push({ code: e.code, text: e.text });

  for (let i = 0; i < ROUTE.length; i += 1) {
    const leg = ROUTE[i];
    const assist = ASSISTS.find((a) => a.id === assistPlan[i]);
    const rho = airDensity(leg.altitudeM);
    const riderW = riderPower(leg.altitudeM);
    const motorMechW = assist.fraction * r.motor.powerW;
    const wheelW = (riderW + motorMechW) * DRIVE_EFF;
    const v = solveSpeed(wheelW, massKg, leg.grade, rho);
    const legHours = (leg.km * 1000) / v / 3600;
    // Battery power: motor electrical input plus the controller's idle draw.
    const batteryW = motorMechW / r.motor.efficiency + (motorMechW > 0 ? IDLE_W : 0);
    const actualWh = batteryW * legHours;
    const tempC = packTemperature(leg.ambientC, hasSleeve);
    const factor = coldFactor(r.chemistry.id, tempC);
    const nominalWh = actualWh / factor;
    nominalUsedWh += nominalWh;
    hours += legHours;
    legs.push({
      id: leg.id, name: leg.name, km: leg.km, grade: leg.grade, altitudeM: leg.altitudeM,
      assist: assist.id, speedKmh: round1(v * 3.6), hours: round3(legHours),
      riderW: Math.round(riderW), motorW: Math.round(motorMechW),
      packTempC: round1(tempC), coldFactor: round3(factor),
      wh: round1(actualWh), nominalWh: round1(nominalWh),
      reserveAfter: round3(1 - nominalUsedWh / usableNominalWh),
    });
    if (!broken && nominalUsedWh > usableNominalWh) broken = { code: 'pack_empty', leg: i };
  }

  const reserve = round3(1 - nominalUsedWh / usableNominalWh);
  const finishedRiding = !broken;
  const withinDaylight = hours <= ROUTE_LIMITS.daylightHours;
  const enoughReserve = reserve >= ROUTE_LIMITS.reserveFraction;
  const designOk = faults.length === 0;

  const passed = designOk && finishedRiding && withinDaylight && enoughReserve;
  let failure = null;
  if (!designOk) failure = 'design_fault';
  else if (!finishedRiding) failure = 'pack_empty';
  else if (!withinDaylight) failure = 'too_slow';
  else if (!enoughReserve) failure = 'reserve_low';

  return {
    designKey: Object.values(normalized).join('|'),
    design: normalized,
    plan: assistPlan,
    hasSleeve: Boolean(hasSleeve),
    packWh: spec.wh,
    chemistry: r.chemistry.id,
    usableNominalWh: Math.round(usableNominalWh),
    legs,
    totalKm: ROUTE.reduce((s, l) => s + l.km, 0),
    hours: round3(hours),
    nominalUsedWh: round1(nominalUsedWh),
    reserve,
    broken,
    faults,
    failure,
    passed,
  };
}

/** Which prediction band a final reserve falls in. */
export function bandForReserve(reserve) {
  if (reserve < PREDICTION_BANDS[0].max) return PREDICTION_BANDS[0].id;
  if (reserve < PREDICTION_BANDS[1].max) return PREDICTION_BANDS[1].id;
  return PREDICTION_BANDS[2].id;
}

/**
 * A prediction is right when the band matches the band the ride really
 * landed in. Pack empty counts as the 'short' band.
 */
export function predictionMatches(predictionId, ride) {
  if (!ride) return false;
  const band = ride.broken ? 'short' : bandForReserve(ride.reserve);
  return predictionId === band;
}

/** One-line plain reading of why a ride did not pass. */
export function failureText(ride) {
  switch (ride.failure) {
    case 'design_fault':
      return 'The e-bike failed its own bench check, so it cannot make this trip. Fix it at the bench first.';
    case 'pack_empty': {
      const leg = ride.legs[ride.broken?.leg ?? 0];
      return `The pack ran out on "${leg.name}". Cold packs give back less than the label says.`;
    }
    case 'too_slow':
      return `You rode ${ride.hours.toFixed(1)} hours, past the ${ROUTE_LIMITS.daylightHours} hours of daylight. The ponds close at dusk.`;
    case 'reserve_low':
      return `The pack finished with ${Math.round(Math.max(0, ride.reserve) * 100)} percent left. The cooperative asks you to keep ${Math.round(ROUTE_LIMITS.reserveFraction * 100)} percent in hand.`;
    default:
      return '';
  }
}
