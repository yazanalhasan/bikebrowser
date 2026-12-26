/** Shared save fixtures for the Andes quest tests. */
import { PHRASES } from '../../src/renderer/game/data/altiplano.js';
import {
  learnPhrase, sayPhrase, markRecordsRead, runRide,
} from '../../src/renderer/game/systems/altiplanoQuest.js';
import { rideAltiplano, bandForReserve } from '../../src/renderer/game/systems/altiplanoRoute.js';

const GOOD = { motor: 'm500', pack: 'v48', chemistry: 'nmc', capacity: 'ah12', controller: 'c48', wiring: 'awg12' };
const PLAN = ['eco', 'eco', 'off', 'eco'];

/** Act 1 done and the e-bike proven, the cooperative's records read. */
export function readyState() {
  let s = {
    completedQuests: ['flat_tire_repair', 'chain_repair', 'bridge_collapse', 'food_chain_tracker', 'medicine_balance'],
    act1: { complete: true, systemsUpgrade: 'regional_travel', stampedAt: '2026-12-24T00:00:00.000Z' },
    ebike: { design: GOOD, proven: true },
    reputation: 80, zuzubucks: 40, inventory: [], journal: [],
    materialLog: [{ id: 'steel' }], observations: ['bridge_built'],
  };
  for (const p of PHRASES) s = learnPhrase(s, p.id).state;
  s = sayPhrase(s, 'gate_arrive', 'es_buenos_dias').state;
  s = sayPhrase(s, 'weigh_pass', 'es_con_permiso').state;
  s = sayPhrase(s, 'records_ask', 'es_por_favor').state;
  s = markRecordsRead(s, 'nmc').state;
  return markRecordsRead(s, 'lfp').state;
}

/** ...and the ride to the ponds recorded. */
export function riddenState() {
  const reserve = rideAltiplano(GOOD, PLAN, false).reserve;
  return runRide(readyState(), { plan: PLAN, useSleeve: false, prediction: bandForReserve(reserve) }, 1).state;
}
