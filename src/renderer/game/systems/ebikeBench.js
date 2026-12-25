/**
 * E-bike bench — the playable half of Act 2 Build 2 (arc.md s3.1).
 *
 * Pure rules, no Phaser. The bench scene (scenes/EbikeBenchScene.js) only
 * draws what this module computes, and tests/ebike-bench.test.mjs pins the
 * rules, so the game and the tests cannot drift apart.
 *
 * The player assembles an e-bike from real choices (motor, pack voltage,
 * cell chemistry, pack capacity, controller, wiring gauge), runs a bench
 * test (static readings at 22 C), then a proving ride over a four-segment
 * route where they plan assist per segment. The ride reports MEASURED
 * telemetry (charge, current, controller / motor / pack / wire
 * temperature). Nothing says "this is why it failed": the player reads the
 * traces and logs the segment where the controller ran closest to its
 * limit. Only a ride that passes on the exact assembled design, preceded by
 * a passing bench test and a correct log, completes the build.
 *
 * Built on the existing e-bike physics rather than beside it:
 *   - battery graph + battery simulation rules  (batterySystem.js)
 *   - bike weight from the bike part graph      (ebikeSystem.js / bikeParts.js)
 *   - motor figures from MOTOR_VARIANTS         (data/ebikeParts.js)
 *
 * Neutral engineering only. No NPCs, no culture content, no region unlocks.
 */

import { createBatteryGraph, installAllCells, installInfrastructure, validateBattery } from './batterySystem.js';
import { createBikeGraph, installFullBike, simulateBike } from './ebikeSystem.js';
import { MOTOR_VARIANTS } from '../data/ebikeParts.js';
import { checkMilestones, applyRewards } from './milestoneEngine.js';

// ── Constants ────────────────────────────────────────────────────────────────

export const EBIKE_BUILD_ID = 'ebike';
export const EBIKE_PROOF_BUILD_KEY = 'ebike_proving_run';
export const EBIKE_MILESTONE_ID = 'ms_ebike_proving_run';

const G = 9.81;
const CRR = 0.012;          // rolling resistance coefficient
const CDA = 0.55;           // drag area, m^2
const AIR = 1.2;            // kg/m^3
const DRIVE_EFF = 0.95;
const RIDER_KG = 70;        // Zuzu, the sensor kit and the water for the patches
const RIDER_W = 90;         // sustained pedalling power of a kid, W
const FRAME_ADDED_MASS_LIMIT = 9.5; // kg of parts the kid frame will carry
const CUTOFF_SOC = 0.05;    // BMS opens below this
const RESERVE_REQUIRED = 0.2;
const TIME_LIMIT_S = 100 * 60;
const STEP_S = 10;
const SAMPLE_EVERY_S = 60;
const PACK_RTH_KW = 1.5;    // pack case, K per watt of internal loss
const WIRE_RISE_AT_AMPACITY_K = 80;
const WIRE_RUN_M = 1.6;     // out and back, battery to controller

export const LIMITS = Object.freeze({
  controllerC: 85,
  motorC: 100,
  wireC: 105,
  reserve: RESERVE_REQUIRED,
  timeS: TIME_LIMIT_S,
  addedMassKg: FRAME_ADDED_MASS_LIMIT,
});

// ── Choices ──────────────────────────────────────────────────────────────────

const MOTOR_EXTRA = {
  basic_250w: { id: 'm250', weight: 2.2, torqueNm: 35, ironLossW: 6 },
  standard_500w: { id: 'm500', weight: 3.0, torqueNm: 55, ironLossW: 10 },
  performance_750w: { id: 'm750', weight: 4.2, torqueNm: 80, ironLossW: 16 },
};

export const MOTORS = Object.freeze(Object.entries(MOTOR_EXTRA).map(([variant, extra]) => {
  const v = MOTOR_VARIANTS[variant];
  return Object.freeze({
    id: extra.id,
    variant,
    label: `${v.power} W`,
    short: `${v.ratedVoltage} V rated`,
    powerW: v.power,
    ratedV: v.ratedVoltage,
    maxCurrentA: v.maxCurrent,
    maxSpeedKmh: 25, // the assist cut-off is the same for every motor
    topSpeedKmh: v.maxSpeed,
    efficiency: v.efficiency,
    weightKg: extra.weight,
    torqueNm: extra.torqueNm,
    ironLossW: extra.ironLossW,
  });
}));

export const PACK_VOLTAGES = Object.freeze([
  Object.freeze({ id: 'v36', label: '36 V', short: '10S NMC / 11S LFP', nominalV: 36, series: Object.freeze({ nmc: 10, lfp: 11 }) }),
  Object.freeze({ id: 'v48', label: '48 V', short: '13S NMC / 15S LFP', nominalV: 48, series: Object.freeze({ nmc: 13, lfp: 15 }) }),
  // The pack the child wired in the battery workshop (batteryPack.js). Its series count,
  // parallel count and cell type come from design.built, not from this record.
  Object.freeze({ id: 'built', label: 'My pack', short: 'you built it', nominalV: null, series: Object.freeze({}) }),
]);

export const BUILT_PACK_ID = 'built';

export const CHEMISTRIES = Object.freeze([
  Object.freeze({
    id: 'nmc', label: 'NMC', short: 'more energy',
    cellV: 3.7, fullCellV: 4.2, cellAh: 2.5, cellKg: 0.045, cellRohm: 0.06, cellMaxA: 5,
    tempLimitC: 60, vSag: 0.12, description: 'Lithium nickel-manganese-cobalt cells: the most energy for the weight, but they dislike heat.',
  }),
  Object.freeze({
    id: 'lfp', label: 'LFP', short: 'heat tolerant',
    cellV: 3.2, fullCellV: 3.65, cellAh: 1.5, cellKg: 0.042, cellRohm: 0.045, cellMaxA: 3,
    tempLimitC: 70, vSag: 0.04, description: 'Lithium iron-phosphate cells: less energy for the weight, but steady voltage and a higher heat limit.',
  }),
]);

export const CAPACITIES = Object.freeze([
  Object.freeze({ id: 'ah6', label: '6 Ah', ah: 6 }),
  Object.freeze({ id: 'ah9', label: '9 Ah', ah: 9 }),
  Object.freeze({ id: 'ah12', label: '12 Ah', ah: 12 }),
]);

/** Cells in parallel needed to reach a capacity choice: cells come whole, so round up. */
function parallelFor(capacityAh, chem) {
  return Math.max(1, Math.ceil(capacityAh / chem.cellAh));
}

/** The capacity button says what the pack will really hold with the chosen cells. */
export function capacityLabel(capacityId, chemistryId) {
  const capacity = byId(CAPACITIES, capacityId) || CAPACITIES[0];
  const chem = byId(CHEMISTRIES, chemistryId) || CHEMISTRIES[0];
  return `${round1(parallelFor(capacity.ah, chem) * chem.cellAh)} Ah`;
}

export const CONTROLLERS = Object.freeze([
  Object.freeze({ id: 'c36', label: 'Compact', short: '36 V · 15 A', ratedV: 36, maxInputV: 42, maxCurrentA: 15, ronOhm: 0.035, rthKW: 6.0, weightKg: 0.4 }),
  Object.freeze({ id: 'c48', label: 'Standard', short: '48 V · 20 A', ratedV: 48, maxInputV: 55, maxCurrentA: 20, ronOhm: 0.03, rthKW: 4.5, weightKg: 0.6 }),
  Object.freeze({ id: 'c52', label: 'Heavy duty', short: '52 V · 30 A', ratedV: 52, maxInputV: 63, maxCurrentA: 30, ronOhm: 0.02, rthKW: 3.0, weightKg: 0.9 }),
]);

export const WIRINGS = Object.freeze([
  Object.freeze({ id: 'awg16', label: '16 AWG', short: 'thin', ampacityA: 10, ohmPerM: 0.0132, weightKg: 0.2 }),
  Object.freeze({ id: 'awg14', label: '14 AWG', short: 'light', ampacityA: 15, ohmPerM: 0.00828, weightKg: 0.3 }),
  Object.freeze({ id: 'awg12', label: '12 AWG', short: 'medium', ampacityA: 20, ohmPerM: 0.00521, weightKg: 0.45 }),
  Object.freeze({ id: 'awg10', label: '10 AWG', short: 'heavy', ampacityA: 30, ohmPerM: 0.00328, weightKg: 0.7 }),
]);

export const DESIGN_SLOTS = Object.freeze([
  Object.freeze({ id: 'motor', label: 'Motor', options: MOTORS, art: 'ebike_motor_hub' }),
  Object.freeze({ id: 'pack', label: 'Pack voltage', options: PACK_VOLTAGES, art: 'ebike_battery_pack' }),
  Object.freeze({ id: 'chemistry', label: 'Cell chemistry', options: CHEMISTRIES, art: 'ebike_battery_pack' }),
  Object.freeze({ id: 'capacity', label: 'Capacity', options: CAPACITIES, art: 'ebike_battery_pack' }),
  Object.freeze({ id: 'controller', label: 'Controller', options: CONTROLLERS, art: 'ebike_controller' }),
  Object.freeze({ id: 'wiring', label: 'Wiring gauge', options: WIRINGS, art: 'ebike_wiring_loom' }),
]);

/** The starting bench: the smallest of everything, coherent but modest. */
export const DEFAULT_DESIGN = Object.freeze({
  motor: 'm250', pack: 'v36', chemistry: 'nmc', capacity: 'ah6', controller: 'c36', wiring: 'awg16',
});

export const ASSIST_LEVELS = Object.freeze([
  Object.freeze({ id: 'off', label: 'Off', fraction: 0 }),
  Object.freeze({ id: 'eco', label: 'Eco', fraction: 0.35 }),
  Object.freeze({ id: 'tour', label: 'Tour', fraction: 0.65 }),
  Object.freeze({ id: 'boost', label: 'Boost', fraction: 1 }),
]);

/** The proving route, in order. Ambient warms through the morning. */
export const ROUTE = Object.freeze([
  Object.freeze({ id: 'seg1', name: 'Garage to the first patch', km: 8, grade: 0, ambientC: 33 }),
  Object.freeze({ id: 'seg2', name: 'Climb to the rest point', km: 4, grade: 0.08, ambientC: 37 }),
  Object.freeze({ id: 'seg3', name: 'Second patch, long flat', km: 9, grade: 0.01, ambientC: 40 }),
  Object.freeze({ id: 'seg4', name: 'Return, uphill leg', km: 5, grade: 0.07, ambientC: 43 }),
]);

export const DEFAULT_PLAN = Object.freeze(['tour', 'tour', 'tour', 'tour']);

function byId(list, id) {
  return list.find((o) => o.id === id) || null;
}

/** A valid built-pack record ({series, parallel, chemistry}) or null. */
function cleanBuilt(b) {
  if (!b || typeof b !== 'object') return null;
  const chem = byId(CHEMISTRIES, b.chemistry);
  const series = Number(b.series);
  const parallel = Number(b.parallel);
  if (!chem || !Number.isInteger(series) || !Number.isInteger(parallel)) return null;
  if (series < 1 || series > 30 || parallel < 1 || parallel > 12) return null;
  return { series, parallel, chemistry: chem.id };
}

/** Resolve a design (ids) to the option records; unknown ids fall back to the default. */
export function resolveDesign(design) {
  const d = { ...DEFAULT_DESIGN, ...(design || {}) };
  const built = d.pack === BUILT_PACK_ID ? cleanBuilt(d.built) : null;
  if (built) {
    const chem = byId(CHEMISTRIES, built.chemistry);
    return {
      motor: byId(MOTORS, d.motor) || byId(MOTORS, DEFAULT_DESIGN.motor),
      pack: { ...byId(PACK_VOLTAGES, BUILT_PACK_ID), series: { [chem.id]: built.series } },
      chemistry: chem,
      capacity: { id: 'built', label: `${built.parallel}P`, ah: built.parallel * chem.cellAh },
      controller: byId(CONTROLLERS, d.controller) || byId(CONTROLLERS, DEFAULT_DESIGN.controller),
      wiring: byId(WIRINGS, d.wiring) || byId(WIRINGS, DEFAULT_DESIGN.wiring),
      built,
    };
  }
  return {
    motor: byId(MOTORS, d.motor) || byId(MOTORS, DEFAULT_DESIGN.motor),
    pack: (d.pack !== BUILT_PACK_ID && byId(PACK_VOLTAGES, d.pack)) || byId(PACK_VOLTAGES, DEFAULT_DESIGN.pack),
    chemistry: byId(CHEMISTRIES, d.chemistry) || byId(CHEMISTRIES, DEFAULT_DESIGN.chemistry),
    capacity: byId(CAPACITIES, d.capacity) || byId(CAPACITIES, DEFAULT_DESIGN.capacity),
    controller: byId(CONTROLLERS, d.controller) || byId(CONTROLLERS, DEFAULT_DESIGN.controller),
    wiring: byId(WIRINGS, d.wiring) || byId(WIRINGS, DEFAULT_DESIGN.wiring),
  };
}

/** Normalise to ids only (what is saved). */
export function normalizeDesign(design) {
  const r = resolveDesign(design);
  const out = {
    motor: r.motor.id, pack: r.pack.id, chemistry: r.chemistry.id,
    capacity: r.capacity.id, controller: r.controller.id, wiring: r.wiring.id,
  };
  if (r.built) out.built = { ...r.built };
  return out;
}

export function designKey(design) {
  const d = normalizeDesign(design);
  const base = `${d.motor}|${d.pack}|${d.chemistry}|${d.capacity}|${d.controller}|${d.wiring}`;
  return d.built ? `${base}|${d.built.series}S${d.built.parallel}P${d.built.chemistry}` : base;
}

export function normalizePlan(plan) {
  const ids = new Set(ASSIST_LEVELS.map((a) => a.id));
  return ROUTE.map((_, i) => (ids.has(plan?.[i]) ? plan[i] : DEFAULT_PLAN[i]));
}

// ── Datasheet (static) ───────────────────────────────────────────────────────

let _bikeKg = null;
function baseBikeKg() {
  if (_bikeKg == null) {
    const sim = simulateBike(installFullBike(createBikeGraph()));
    _bikeKg = Math.round((sim.metrics.bikeWeight || 15) * 10) / 10;
  }
  return _bikeKg;
}

/**
 * What is printed on the parts: pack voltage and energy, masses, the
 * current limits, the quoted range. These are NOT measurements.
 */
export function specSheet(design) {
  const r = resolveDesign(design);
  const series = r.pack.series[r.chemistry.id];
  const parallel = r.built ? r.built.parallel : parallelFor(r.capacity.ah, r.chemistry);
  const nominalV = series * r.chemistry.cellV;
  const fullV = series * r.chemistry.fullCellV;
  const ah = parallel * r.chemistry.cellAh;
  const wh = nominalV * ah;
  const cells = series * parallel;
  const packKg = cells * r.chemistry.cellKg + 0.7; // cells + BMS, casing, strips
  const addedKg = r.motor.weightKg + packKg + r.controller.weightKg + r.wiring.weightKg + 0.15;
  const bikeKg = baseBikeKg() + addedKg;
  const packRohm = (series * r.chemistry.cellRohm) / parallel;
  // The maker's quoted range: level road, 20 km/h, motor alone (no pedalling), 20 C, new pack.
  const quotedMass = RIDER_KG + bikeKg;
  const quotedMotorW = Math.max(0, resistancePower(quotedMass, 0, 20 / 3.6) / DRIVE_EFF);
  const quotedWhPerKm = Math.max(1, (quotedMotorW / r.motor.efficiency) / 20);
  const ratedRangeKm = Math.round((wh * 0.9) / quotedWhPerKm);

  const errors = [];
  const warnings = [];

  // The existing battery rules (cell count, BMS, casing, overvoltage).
  let batteryGraph = createBatteryGraph(series, parallel, {
    voltage: r.chemistry.cellV, capacity: Math.round(r.chemistry.cellAh * 1000),
  });
  batteryGraph = installInfrastructure(installAllCells(batteryGraph));
  const batterySim = validateBattery(batteryGraph);
  for (const e of batterySim.errors) errors.push({ code: e.code, text: e.message });

  if (fullV > r.controller.maxInputV) {
    errors.push({
      code: 'controller_overvoltage',
      text: `Pack reads ${fullV.toFixed(1)} V full; the controller takes at most ${r.controller.maxInputV} V.`,
    });
  }
  if (nominalV > r.motor.ratedV * 1.25) {
    errors.push({
      code: 'motor_overvoltage',
      text: `The ${r.motor.ratedV} V motor is being fed ${nominalV.toFixed(1)} V.`,
    });
  } else if (nominalV < r.motor.ratedV * 0.85) {
    warnings.push({
      code: 'motor_undervoltage',
      text: `The pack (${nominalV.toFixed(1)} V) is below the motor's ${r.motor.ratedV} V rating.`,
    });
  }
  if (addedKg > FRAME_ADDED_MASS_LIMIT) {
    errors.push({
      code: 'frame_overload',
      text: `Parts add ${addedKg.toFixed(1)} kg; the kid frame is marked for ${FRAME_ADDED_MASS_LIMIT} kg.`,
    });
  }

  return {
    series, parallel, cells,
    nominalV: round1(nominalV), fullV: round1(fullV),
    ah: round1(ah), wh: Math.round(wh),
    packKg: round1(packKg), addedKg: round1(addedKg), bikeKg: round1(bikeKg),
    packRohm: Math.round(packRohm * 1000) / 1000,
    motorPowerW: r.motor.powerW,
    controllerLimitA: r.controller.maxCurrentA,
    wireAmpacityA: r.wiring.ampacityA,
    // The pack's BMS limit: each parallel cell adds its own rating (same rule as the workshop).
    packMaxA: parallel * r.chemistry.cellMaxA,
    chargeHours: round1((ah / 4) * 1.15), // the bench charger delivers 4 A
    ratedRangeKm,
    errors, warnings,
  };
}

function round1(x) { return Math.round(x * 10) / 10; }
function round2(x) { return Math.round(x * 100) / 100; }

// ── Can the child's own pack finish the route? ───────────────────────────────

/**
 * No passing ride on a 44.4 V pack draws less than this. The simulator sets
 * the figure; tests/ebike-bench.test.mjs searches every plan to hold it.
 */
export const PROVING_MIN_WH = 250;

/**
 * Why "My pack" cannot pass the Proving Run, in the child's words, or null
 * when it is not chosen or holds enough energy.
 */
export function provingRunShortfall(design) {
  if (!resolveDesign(design).built) return null;
  const { wh } = specSheet(design);
  const usable = Math.floor(wh * (1 - RESERVE_REQUIRED));
  if (usable >= PROVING_MIN_WH) return null;
  return `My pack cannot pass the Proving Run: a ride takes over ${PROVING_MIN_WH} Wh, but ${wh} Wh `
    + `less the ${Math.round(RESERVE_REQUIRED * 100)}% reserve is ${usable}. Pick a bigger pack.`;
}

// ── Bench test (static, 22 C, bike on the stand) ─────────────────────────────

const BENCH_AMBIENT_C = 22;
const BENCH_BURST_S = 30;

/**
 * Run the bench test. Returns meter readings and the faults that stop the
 * bike being ridden. The stand cannot load the wheel, so heat problems
 * that need a climb in the sun do not show here.
 */
export function runBenchTest(design) {
  const r = resolveDesign(design);
  const spec = specSheet(design);
  const readings = [];
  const faults = [...spec.errors];

  const openV = spec.nominalV * (r.chemistry.id === 'nmc' ? 1.05 : 1.02);
  // A burst against the stalled wheel at the controller's current limit.
  const demandA = Math.min(r.controller.maxCurrentA, r.motor.maxCurrentA * 1.3);
  const burstA = Math.min(demandA, spec.packMaxA); // the BMS holds the pack to its rating
  const sagV = burstA * spec.packRohm;
  const wireRun = r.wiring.ohmPerM * WIRE_RUN_M;
  const wireDropV = burstA * wireRun;
  const wireRise = Math.pow(burstA / r.wiring.ampacityA, 2) * WIRE_RISE_AT_AMPACITY_K * (1 - Math.exp(-BENCH_BURST_S / 120));
  const ctrlLossW = burstA * burstA * r.controller.ronOhm + 0.01 * burstA * openV;
  const ctrlC = BENCH_AMBIENT_C + ctrlLossW * r.controller.rthKW * (1 - Math.exp(-BENCH_BURST_S / 240));
  const spinRpm = Math.round(((openV - sagV) / r.motor.ratedV) * 330);

  readings.push({ id: 'open_v', label: 'Pack, open circuit', value: round1(openV), unit: 'V' });
  readings.push({ id: 'burst_a', label: `Burst current (${BENCH_BURST_S} s)`, value: round1(burstA), unit: 'A' });
  readings.push({ id: 'sag_v', label: 'Pack sag under burst', value: round2(sagV), unit: 'V' });
  readings.push({ id: 'wire_drop', label: 'Drop along the wiring', value: round2(wireDropV), unit: 'V' });
  readings.push({ id: 'wire_c', label: 'Wiring temperature', value: Math.round(BENCH_AMBIENT_C + wireRise), unit: '°C' });
  readings.push({ id: 'ctrl_c', label: 'Controller temperature', value: Math.round(ctrlC), unit: '°C' });
  readings.push({ id: 'spin_rpm', label: 'Wheel spin, free', value: spinRpm, unit: 'rpm' });
  readings.push({ id: 'charge_h', label: 'Charge time, bench charger', value: spec.chargeHours, unit: 'h' });
  readings.push({ id: 'mass', label: 'Parts added to the frame', value: spec.addedKg, unit: 'kg' });

  const wireHot = BENCH_AMBIENT_C + wireRise > LIMITS.wireC;
  if (wireHot) {
    faults.push({ code: 'wire_overheat_bench', text: `The wiring reached ${Math.round(BENCH_AMBIENT_C + wireRise)} °C in the burst.` });
  }

  return {
    designKey: designKey(design),
    readings,
    faults,
    warnings: demandA > spec.packMaxA
      ? [...spec.warnings, { code: 'pack_current_limit', text: `The pack's BMS held the burst to ${spec.packMaxA} A.` }]
      : spec.warnings,
    passed: faults.length === 0,
  };
}

// ── Proving ride ─────────────────────────────────────────────────────────────

function resistancePower(massKg, grade, v) {
  const theta = Math.atan(grade);
  const force = massKg * G * (Math.sin(theta) + CRR * Math.cos(theta));
  return force * v + 0.5 * AIR * CDA * v * v * v;
}

function solveSpeed(powerWheelW, massKg, grade, vCap) {
  let lo = 0.3;
  let hi = vCap;
  if (resistancePower(massKg, grade, hi) <= powerWheelW) return hi;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (resistancePower(massKg, grade, mid) > powerWheelW) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Ride the route with an assist plan. Deterministic.
 *
 * @param {object} design
 * @param {string[]} plan assist id per segment (see ASSIST_LEVELS)
 */
export function simulateTrial(design, plan) {
  const r = resolveDesign(design);
  const spec = specSheet(design);
  const assistPlan = normalizePlan(plan);
  const totalMass = RIDER_KG + spec.bikeKg;
  const wireRun = r.wiring.ohmPerM * WIRE_RUN_M;
  const packAh = spec.ah;
  const vFactor = Math.min(1, spec.nominalV / r.motor.ratedV);
  const vCap = (r.motor.maxSpeedKmh * Math.min(1, vFactor)) / 3.6;
  const ctrlMax = LIMITS.controllerC;

  let soc = 1;
  let timeS = 0;
  let wh = 0;
  const segments = [];
  const trace = [];
  const events = [];
  let ended = null;
  let cutback = { controller: false, motor: false, pack: false, wire: false };
  let tc = ROUTE[0].ambientC;
  let tm = ROUTE[0].ambientC;
  let tp = ROUTE[0].ambientC;
  let tw = ROUTE[0].ambientC;
  let nextSample = 0;

  for (let si = 0; si < ROUTE.length && !ended; si += 1) {
    const seg = ROUTE[si];
    const assist = byId(ASSIST_LEVELS, assistPlan[si]);
    const amb = seg.ambientC;
    const meters = seg.km * 1000;
    let done = 0;
    let segTime = 0;
    let segWh = 0;
    const peak = { tc: tc, tm: tm, tp: tp, tw: tw, i: 0 };
    let segEvents = 0;

    while (done < meters) {
      // Thermal cut-backs with hysteresis: assist stops until the part cools.
      const wasCut = cutback.controller || cutback.motor || cutback.pack || cutback.wire;
      cutback = {
        controller: tc > ctrlMax ? true : (cutback.controller && tc > ctrlMax - 12),
        motor: tm > LIMITS.motorC ? true : (cutback.motor && tm > LIMITS.motorC - 15),
        pack: tp > r.chemistry.tempLimitC ? true : (cutback.pack && tp > r.chemistry.tempLimitC - 8),
        wire: tw > LIMITS.wireC ? true : (cutback.wire && tw > LIMITS.wireC - 15),
      };
      const isCut = cutback.controller || cutback.motor || cutback.pack || cutback.wire;
      if (isCut && !wasCut) {
        const which = Object.keys(cutback).find((k) => cutback[k]);
        events.push({ t: Math.round(timeS), segment: si, code: `${which}_overtemp`, text: `${which} passed its limit; assist cut back` });
        segEvents += 1;
      }

      // Open-circuit voltage by chemistry and charge.
      const vocPerCell = r.chemistry.id === 'nmc'
        ? r.chemistry.cellV * (0.9 + 0.2 * soc)
        : r.chemistry.cellV * (0.97 + 0.06 * soc);
      const voc = spec.series * vocPerCell;

      // Power command.
      const wantMotorMech = isCut ? 0 : assist.fraction * r.motor.powerW * Math.min(1, vFactor * vFactor + 0.1);
      const powerWheel = DRIVE_EFF * (RIDER_W + wantMotorMech);
      let v = solveSpeed(powerWheel, totalMass, seg.grade, Math.max(vCap, 1.5));
      // Above the assist cut-off the motor adds only what it takes to hold the speed.
      let motorMech = wantMotorMech;
      if (v >= vCap - 1e-6 && wantMotorMech > 0) {
        const need = resistancePower(totalMass, seg.grade, vCap) / DRIVE_EFF - RIDER_W;
        motorMech = Math.max(0, Math.min(wantMotorMech, need));
        v = vCap;
      }
      if (wantMotorMech === 0 && v > 8) v = 8;

      // Electrical side: motor, controller, wiring, pack.
      const motorEl = motorMech > 0 ? motorMech / r.motor.efficiency + r.motor.ironLossW : 0;
      let pIn = motorEl / 0.95;
      const ilimit = Math.min(r.controller.maxCurrentA, spec.packMaxA);
      let current = 0;
      let sagV = 0;
      if (pIn > 0) {
        const vLoad0 = voc * (1 - r.chemistry.vSag);
        current = pIn / vLoad0;
        if (current > ilimit) {
          current = ilimit;
          pIn = current * vLoad0;
          motorMech = Math.max(0, (pIn * 0.95 - r.motor.ironLossW) * r.motor.efficiency);
          const wheel2 = DRIVE_EFF * (RIDER_W + motorMech);
          v = Math.min(vCap, solveSpeed(wheel2, totalMass, seg.grade, vCap));
        }
        // Include the wiring and pack resistance in the draw.
        for (let k = 0; k < 3; k += 1) {
          const pWire = current * current * wireRun;
          const pPack = pIn + pWire;
          const disc = voc * voc - 4 * spec.packRohm * pPack;
          if (disc < 0) { current = voc / (2 * spec.packRohm); break; }
          current = (voc - Math.sqrt(disc)) / (2 * spec.packRohm);
        }
        current = Math.min(current, spec.packMaxA); // wiring losses cannot push past the BMS
        sagV = current * spec.packRohm;
      }

      const pPackLossW = current * current * spec.packRohm;
      const pCtrlLossW = current * current * r.controller.ronOhm + 0.01 * current * voc;
      const pMotorLossW = motorEl > 0 ? Math.max(0, motorEl - motorMech) : 0;
      const pBatteryW = current * voc;

      const dt = Math.min(STEP_S, (meters - done) / Math.max(v, 0.1));
      done += v * dt;
      timeS += dt;
      segTime += dt;
      const dWh = (pBatteryW * dt) / 3600;
      wh += dWh;
      segWh += dWh;
      soc -= (current * dt) / (packAh * 3600);

      // Temperatures: first-order lag toward ambient + loss x thermal resistance.
      tc += (amb + pCtrlLossW * r.controller.rthKW - tc) * (1 - Math.exp(-dt / 240));
      tm += (amb + pMotorLossW * 0.5 - tm) * (1 - Math.exp(-dt / 600));
      tp += (amb + pPackLossW * PACK_RTH_KW - tp) * (1 - Math.exp(-dt / 900));
      const wireRise = Math.pow(current / r.wiring.ampacityA, 2) * WIRE_RISE_AT_AMPACITY_K;
      tw += (amb + wireRise - tw) * (1 - Math.exp(-dt / 120));

      peak.tc = Math.max(peak.tc, tc);
      peak.tm = Math.max(peak.tm, tm);
      peak.tp = Math.max(peak.tp, tp);
      peak.tw = Math.max(peak.tw, tw);
      peak.i = Math.max(peak.i, current);

      if (timeS >= nextSample) {
        trace.push({
          t: Math.round(timeS), segment: si, km: round2(cumulativeKm(si, done)),
          soc: round2(Math.max(0, soc)), tc: Math.round(tc), tm: Math.round(tm), tp: Math.round(tp),
          tw: Math.round(tw), a: round1(current), kmh: round1(v * 3.6), sagV: round1(sagV),
          assistOn: !isCut && assist.fraction > 0,
        });
        nextSample += SAMPLE_EVERY_S;
      }

      if (soc <= CUTOFF_SOC) {
        ended = { code: 'flat_battery', segment: si, km: round2(cumulativeKm(si, done)) };
        events.push({ t: Math.round(timeS), segment: si, code: 'flat_battery', text: 'BMS opened the pack; the motor and lights went dead' });
        break;
      }
      if (timeS > TIME_LIMIT_S * 1.5) {
        ended = { code: 'too_slow', segment: si, km: round2(cumulativeKm(si, done)) };
        break;
      }
    }

    segments.push({
      id: seg.id, name: seg.name, km: seg.km, grade: seg.grade, ambientC: amb,
      assist: assist.id,
      timeS: Math.round(segTime),
      avgKmh: round1(((done / 1000) / Math.max(segTime, 1)) * 3600),
      energyWh: round1(segWh),
      socEnd: round2(Math.max(0, soc)),
      peakControllerC: Math.round(peak.tc),
      peakMotorC: Math.round(peak.tm),
      peakPackC: Math.round(peak.tp),
      peakWireC: Math.round(peak.tw),
      peakA: round1(peak.i),
      events: segEvents,
      completed: done >= meters - 1e-6,
    });
  }

  const finished = !ended && segments.length === ROUTE.length && segments.every((s) => s.completed);
  const reserve = Math.max(0, soc);
  const peaks = {
    controllerC: Math.max(...segments.map((s) => s.peakControllerC)),
    motorC: Math.max(...segments.map((s) => s.peakMotorC)),
    packC: Math.max(...segments.map((s) => s.peakPackC)),
    wireC: Math.max(...segments.map((s) => s.peakWireC)),
    amps: Math.max(...segments.map((s) => s.peakA)),
  };

  const faults = [];
  if (ended?.code === 'flat_battery') faults.push({ code: 'flat_battery', text: 'The pack ran flat before the route ended.' });
  if (!ended && timeS > TIME_LIMIT_S) faults.push({ code: 'too_slow', text: 'The route took longer than the morning allows.' });
  if (events.some((e) => e.code.endsWith('_overtemp'))) faults.push({ code: 'thermal_cutback', text: 'A part passed its temperature limit; assist cut back.' });
  if (finished && reserve < RESERVE_REQUIRED) faults.push({ code: 'low_reserve', text: `Only ${Math.round(reserve * 100)}% charge left; the route needs ${Math.round(RESERVE_REQUIRED * 100)}% in reserve.` });
  if (peaks.controllerC > LIMITS.controllerC) faults.push({ code: 'controller_over_limit', text: `The controller reached ${peaks.controllerC} °C (limit ${LIMITS.controllerC} °C).` });

  // The segment where the controller ran closest to its limit (ties: earliest).
  let limitingSegment = 0;
  segments.forEach((s, i) => { if (s.peakControllerC > segments[limitingSegment].peakControllerC) limitingSegment = i; });

  return {
    designKey: designKey(design),
    plan: assistPlan,
    segments,
    trace,
    events,
    ended,
    finished,
    reserve: round2(reserve),
    totalWh: round1(wh),
    totalTimeS: Math.round(timeS),
    peaks,
    faults,
    limitingSegment,
    passed: finished && faults.length === 0,
  };
}

function cumulativeKm(segmentIndex, doneMeters) {
  let km = 0;
  for (let i = 0; i < segmentIndex; i += 1) km += ROUTE[i].km;
  return km + doneMeters / 1000;
}

// ── Save-state helpers ───────────────────────────────────────────────────────

export function defaultEbikeState() {
  return {
    design: { ...DEFAULT_DESIGN },
    plan: [...DEFAULT_PLAN],
    bench: null,    // { designKey, passed, at }
    trial: null,    // { designKey, plan, passed, reserve, peakControllerC, at }
    proven: false,
    provenAt: null,
  };
}

/** The e-bike slice of a save, with defaults for any missing key. Never throws. */
export function getEbikeState(gameState) {
  const base = defaultEbikeState();
  const s = gameState?.ebike;
  if (!s || typeof s !== 'object') return base;
  let design = normalizeDesign(s.design);
  // "My pack" is the pack in the workshop today, not a copy from the day it was picked.
  const bike = design.built && cleanBuilt(gameState.batteryPack?.bike);
  if (bike) design = { ...design, built: bike };
  return {
    design,
    plan: normalizePlan(s.plan),
    bench: s.bench && typeof s.bench === 'object' ? s.bench : null,
    trial: s.trial && typeof s.trial === 'object' ? s.trial : null,
    proven: s.proven === true,
    provenAt: s.provenAt ?? null,
  };
}

export function withEbikeState(gameState, patch, now = Date.now()) {
  const cur = getEbikeState(gameState);
  void now;
  return { ...gameState, ebike: { ...cur, ...patch } };
}

export function setDesignChoice(gameState, slotId, optionId) {
  const cur = getEbikeState(gameState);
  let base = { ...cur.design, [slotId]: optionId };
  if (slotId === 'pack' && optionId === BUILT_PACK_ID) {
    // Only a pack that was really built and tested in the battery workshop can be chosen.
    const bike = cleanBuilt(gameState?.batteryPack?.bike);
    if (!bike) return gameState;
    base = { ...base, built: bike };
  } else if ((slotId === 'chemistry' || slotId === 'capacity') && cur.design.pack === BUILT_PACK_ID) {
    // The built pack decides its own cells and capacity; picking either goes back to a standard pack.
    const v = (cur.design.built?.series || 0) * 3.7;
    base = { ...base, pack: v >= 42 ? 'v48' : 'v36', built: undefined };
  }
  const design = normalizeDesign(base);
  // Changing the design invalidates the bench and trial records for the old one.
  const changed = designKey(design) !== designKey(cur.design);
  return withEbikeState(gameState, { design, ...(changed ? { bench: null, trial: null } : {}) });
}

export function setAssistChoice(gameState, segmentIndex, assistId) {
  const cur = getEbikeState(gameState);
  const plan = [...cur.plan];
  plan[segmentIndex] = assistId;
  const nextPlan = normalizePlan(plan);
  // A ride belongs to the plan it was ridden with: a different plan has not been ridden.
  const changed = nextPlan.some((p, k) => p !== cur.plan[k]);
  return withEbikeState(gameState, { plan: nextPlan, ...(changed ? { trial: null } : {}) });
}

export function recordBench(gameState, now = Date.now()) {
  const cur = getEbikeState(gameState);
  const bench = runBenchTest(cur.design);
  return {
    state: withEbikeState(gameState, { bench: { designKey: bench.designKey, passed: bench.passed, at: now } }),
    bench,
  };
}

/**
 * Run the proving ride. A ride on a design that has not passed the bench
 * test is refused: the stand test comes first.
 */
/**
 * The bench test counts only if one was run for this exact design AND the rules
 * pass it today. The saved `passed` flag is never believed: it is re-derived.
 */
function benchPassedFor(cur) {
  if (!cur.bench || cur.bench.designKey !== designKey(cur.design)) return false;
  return runBenchTest(cur.design).passed;
}

/** A ride was recorded for exactly the current design and the current plan. */
export function savedTrialMatches(cur) {
  const t = cur.trial;
  if (!t || t.designKey !== designKey(cur.design)) return false;
  if (!Array.isArray(t.plan) || t.plan.length !== cur.plan.length) return false;
  return t.plan.every((p, k) => p === cur.plan[k]);
}

export function recordTrial(gameState, now = Date.now()) {
  const cur = getEbikeState(gameState);
  if (!benchPassedFor(cur)) {
    return { ok: false, reason: 'bench_first', state: gameState, trial: null };
  }
  const trial = simulateTrial(cur.design, cur.plan);
  return {
    ok: true,
    reason: null,
    trial,
    state: withEbikeState(gameState, {
      trial: {
        designKey: trial.designKey, plan: trial.plan, passed: trial.passed,
        reserve: trial.reserve, peakControllerC: trial.peaks.controllerC, at: now,
      },
    }),
  };
}

/**
 * True when the design on the bench is the one that was proven. After the run
 * is logged the player may keep changing parts; a changed design is not proven.
 */
export function showsProvenBuild(gameState) {
  const cur = getEbikeState(gameState);
  return cur.proven && gameState?.builds?.[EBIKE_BUILD_ID]?.designKey === designKey(cur.design);
}

/**
 * Log the proving run: the player marks the segment where the controller
 * ran closest to its limit. Completion needs, all re-derived here and never
 * taken on trust from the caller:
 *   1. the bench test, re-run here, passes on this exact design,
 *   2. a ride was recorded for this exact design and plan, and the rules pass it,
 *   3. the marked segment is the one the telemetry shows.
 * On success: state.builds.ebike is written, the milestone engine runs
 * (completing ms_ebike_proving_run) and the proof is recorded.
 */
export function completeProvingRun(gameState, markedSegment, now = Date.now()) {
  const cur = getEbikeState(gameState);
  const key = designKey(cur.design);
  // "My pack" counts only while the battery workshop holds it: a copy saved
  // with the design is not a pack that was built.
  if (cur.design.pack === BUILT_PACK_ID && !cleanBuilt(gameState?.batteryPack?.bike)) {
    return { ok: false, reason: 'pack_not_built', state: gameState, newlyCompleted: [] };
  }
  if (!benchPassedFor(cur)) {
    return { ok: false, reason: 'bench_first', state: gameState, newlyCompleted: [] };
  }
  // The ride must have been ridden: a saved trial for exactly this design AND plan.
  if (!savedTrialMatches(cur)) {
    return { ok: false, reason: 'ride_first', state: gameState, newlyCompleted: [] };
  }
  const trial = simulateTrial(cur.design, cur.plan);
  if (!trial.passed) {
    return { ok: false, reason: 'trial_not_passed', state: gameState, newlyCompleted: [], trial };
  }
  // Any segment that shows the hottest reading counts: two that read the same are both right.
  if (!Number.isInteger(markedSegment) || trial.segments[markedSegment]?.peakControllerC !== trial.peaks.controllerC) {
    return { ok: false, reason: 'wrong_segment', state: gameState, newlyCompleted: [], trial };
  }
  if (cur.proven) {
    return { ok: true, reason: 'already_proven', state: gameState, newlyCompleted: [], trial };
  }

  let next = withEbikeState(gameState, {
    trial: {
      designKey: key, plan: trial.plan, passed: true,
      reserve: trial.reserve, peakControllerC: trial.peaks.controllerC, at: now,
    },
    proven: true,
    provenAt: now,
  });
  next = {
    ...next,
    builds: {
      ...(next.builds || {}),
      [EBIKE_BUILD_ID]: {
        design: cur.design, designKey: key, proofKey: EBIKE_PROOF_BUILD_KEY,
        reserve: trial.reserve, peakControllerC: trial.peaks.controllerC,
        totalWh: trial.totalWh, completedAt: now,
      },
      [EBIKE_PROOF_BUILD_KEY]: { designKey: key, at: now },
    },
  };
  const { state: withMilestones, newlyCompleted } = runMilestonePasses(next);
  return { ok: true, reason: null, state: withMilestones, newlyCompleted, trial };
}

/**
 * Run the milestone engine to a fixed point (the same cascade the game
 * runs after a quest). Completed milestones are never revoked.
 */
export function runMilestonePasses(state) {
  let current = state;
  const all = [];
  for (let pass = 0; pass < 10; pass += 1) {
    const { milestoneState, newlyCompleted, rewards } = checkMilestones(current);
    if (newlyCompleted.length === 0) break;
    all.push(...newlyCompleted);
    current = applyRewards(current, rewards);
    current = { ...current, milestones: milestoneState };
  }
  return { state: current, newlyCompleted: all };
}
