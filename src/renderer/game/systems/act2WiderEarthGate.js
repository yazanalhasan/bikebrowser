/**
 * Wider Earth transition gate — Act 2 progress plumbing (Act 2 Wave 1, E1).
 *
 * Hangs off wider_earth_gate, the Act 1 ending node (region wider_earth,
 * unlockReq act1Complete). The gate is open only when the Act 1 world map
 * itself would unlock wider_earth_gate AND Act 1 evaluates complete, so it
 * can never open earlier than Act 1 completion.
 *
 * Primitive declarations (arc.md section 8.1):
 * - Consults: Act 1 completion (act1Progress.evaluateAct1 via
 *   worldMapData.isLocationUnlocked) and state.act2.visitedPins.
 *   No biome or terrain is read.
 * - Updates: returns a new state with state.act2.visitedPins extended;
 *   never mutates its input. Nothing is persisted by this module.
 * - Scales Act 1 -> Act 3: the same gate shape (milestone check + per-pin
 *   visit requirements) can guard later act transitions.
 *
 * No scene imports (arc.md section 4). Pure functions, safe to call from
 * any scene once a later card wires the map.
 */

import { WORLD_LOCATIONS, isLocationUnlocked } from '../data/worldMapData.js';
import { ACT2_REGIONS, ACT2_PINS, ACT2_ENTRY_GATE_ID } from '../data/act2WorldMapData.js';
import { evaluateAct1 } from './act1Progress.js';

export const WIDER_EARTH_GATE_ID = ACT2_ENTRY_GATE_ID;

const LOCKED_REASON = 'Finish Act 1 to open the road beyond the desert.';

function visitedPins(state) {
  const list = state?.act2?.visitedPins;
  return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
}

/**
 * Is the Wider Earth gate open? Requires the Act 1 map node to be unlocked
 * and Act 1 to evaluate complete (defense in depth: a stale act1 stamp or a
 * loosened node rule alone cannot open it).
 */
export function isWiderEarthGateOpen(state) {
  if (!state || typeof state !== 'object') return false;
  const node = WORLD_LOCATIONS[WIDER_EARTH_GATE_ID];
  if (!node) return false;
  if (!isLocationUnlocked(WIDER_EARTH_GATE_ID, state)) return false;
  if (!evaluateAct1(state).complete) return false;
  return true;
}

/** Transition description for UI or later wiring. */
export function getWiderEarthTransition(state) {
  const open = isWiderEarthGateOpen(state);
  return {
    gateId: WIDER_EARTH_GATE_ID,
    from: WIDER_EARTH_GATE_ID,
    toAct: 2,
    canTransition: open,
    status: open ? 'open' : 'locked',
    reason: open ? null : LOCKED_REASON,
  };
}

/** Is an Act 2 region unlocked? Only after the Wider Earth gate opens. */
export function isAct2RegionUnlocked(regionId, state) {
  const region = ACT2_REGIONS[regionId];
  if (!region) return false;
  if (!isWiderEarthGateOpen(state)) return false;
  return true;
}

function meetsPinRequirement(pin, state) {
  const req = pin.unlockReq;
  if (!req) return true;
  const visited = visitedPins(state);
  if (req.pinsVisitedAny && !req.pinsVisitedAny.some((id) => visited.includes(id))) return false;
  if (req.pinsVisitedAll && !req.pinsVisitedAll.every((id) => visited.includes(id))) return false;
  return true;
}

/** Is an Act 2 pin unlocked? Gate open, region unlocked, own requirement met. */
export function isAct2PinUnlocked(pinId, state) {
  const pin = ACT2_PINS[pinId];
  if (!pin) return false;
  if (!isWiderEarthGateOpen(state)) return false;
  if (!isAct2RegionUnlocked(pin.region, state)) return false;
  return meetsPinRequirement(pin, state);
}

/** Act 2 regions and pins with unlock status, for later map wiring. */
export function getAct2MapView(state) {
  const gateOpen = isWiderEarthGateOpen(state);
  return {
    gateOpen,
    transition: getWiderEarthTransition(state),
    regions: Object.values(ACT2_REGIONS).map((r) => ({
      ...r,
      unlocked: isAct2RegionUnlocked(r.id, state),
    })),
    pins: Object.values(ACT2_PINS).map((p) => ({
      ...p,
      unlocked: isAct2PinUnlocked(p.id, state),
      visited: visitedPins(state).includes(p.id),
    })),
  };
}

/** Act 2 progress summary. */
export function getAct2Progress(state) {
  const visited = visitedPins(state).filter((id) => ACT2_PINS[id]);
  const unique = [...new Set(visited)];
  const totalPins = Object.keys(ACT2_PINS).length;
  return {
    gateOpen: isWiderEarthGateOpen(state),
    visited: unique.length,
    totalPins,
    complete: totalPins > 0 && unique.length === totalPins,
  };
}

/**
 * Record a visit to an Act 2 pin. Returns { state, recorded }.
 * Records only when the pin exists and is unlocked; never mutates input.
 */
export function recordAct2PinVisit(state, pinId) {
  const base = state && typeof state === 'object' ? state : {};
  if (!ACT2_PINS[pinId] || !isAct2PinUnlocked(pinId, base)) {
    return { state: base, recorded: false };
  }
  const visited = visitedPins(base);
  if (visited.includes(pinId)) return { state: base, recorded: true };
  return {
    state: {
      ...base,
      act2: { ...(base.act2 || {}), visitedPins: [...visited, pinId] },
    },
    recorded: true,
  };
}
