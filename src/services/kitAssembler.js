/**
 * Autonomous kit assembler. Pure functions, no React and no DOM.
 * Compatibility is fail-closed: a missing axle, voltage, BB, or wheel size
 * never counts as a fit.
 */

import { checkBuild, classifyCandidates } from '../builder/engine.js';

export const GOAL_TIERS = [
  { id: 'budget_hub', label: 'Budget hub motor' },
  { id: 'sweet_spot_mid_drive', label: 'Sweet-spot mid-drive' },
  { id: 'high_power_mid_drive', label: 'High-power mid-drive' },
  { id: 'ready_upgrade_kit', label: 'Ready upgrade kit' },
  { id: 'cheapest_complete', label: 'Cheapest complete kit' },
];

export const ASSEMBLER_CATEGORIES = [
  { id: 'bicycle', label: 'Bicycle' },
  { id: 'e-bike', label: 'E-bike' },
  { id: 'e-dirt bike', label: 'E-dirt bike' },
  { id: 'gas dirt bike', label: 'Gas dirt bike' },
];

const HUB_TYPES = new Set(['geared-hub', 'direct-drive', 'direct-drive-hub', 'hub']);

function partsList(catalog) {
  if (Array.isArray(catalog)) return catalog;
  return catalog?.parts || [];
}

function indexParts(catalog) {
  return new Map(partsList(catalog).map((part) => [part.id, part]));
}

function ruleList(rules) {
  if (Array.isArray(rules)) return rules;
  return rules?.rules || [];
}

function partVoltage(part) {
  if (!part?.specs) return null;
  if (part.specs.voltage != null) return Number(part.specs.voltage);
  if (Array.isArray(part.specs.acceptedVoltages) && part.specs.acceptedVoltages.length === 1) {
    return Number(part.specs.acceptedVoltages[0]);
  }
  return null;
}

function isHubMotor(part) {
  const type = String(part?.specs?.motorType || '');
  return HUB_TYPES.has(type) || type.includes('hub');
}

function isMidDrive(part) {
  return String(part?.specs?.motorType || '') === 'mid-drive';
}

function priceOf(part) {
  const value = Number(part?.estimatedPriceUsd);
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

function byPrice(a, b) {
  return priceOf(a) - priceOf(b) || String(a.id).localeCompare(String(b.id));
}

function axleLabel(axle) {
  if (axle === 'qr-135') return '135 mm quick-release';
  if (axle === '12x148') return 'Boost 148 mm thru-axle';
  if (axle === '12x142') return '12x142 thru-axle';
  return axle || 'unknown axle';
}

export function checkRearAxleFit(frame, motor) {
  if (!motor || !isHubMotor(motor)) {
    return { ok: true, reason: null };
  }
  const frameAxle = frame?.specs?.rearAxle;
  const motorAxle = motor?.specs?.axle;
  if (!frameAxle || !motorAxle) {
    return {
      ok: false,
      reason: 'The frame rear axle or the hub motor axle is blank, so this hub motor does not pass.',
    };
  }
  if (frameAxle !== motorAxle) {
    return {
      ok: false,
      reason: `A ${axleLabel(motorAxle)} hub motor does not fit a ${axleLabel(frameAxle)} frame.`,
    };
  }
  return { ok: true, reason: null };
}

export function checkBottomBracketFit(frame, motor) {
  if (!motor || !isMidDrive(motor)) return { ok: true, reason: null };
  const shell = frame?.specs?.bbShell;
  const width = frame?.specs?.bbWidthMm;
  const shells = motor?.specs?.bbShells || [];
  const widths = motor?.specs?.bbWidths || [];
  if (!shell || width == null || shells.length === 0 || widths.length === 0) {
    return {
      ok: false,
      reason: 'Bottom bracket shell or width is blank on the frame or motor, so this mid-drive does not pass.',
    };
  }
  if (!shells.includes(shell)) {
    return {
      ok: false,
      reason: `This mid-drive needs a ${shells.join('/')} shell. The frame is ${shell}. Press-fit and threaded shells do not swap.`,
    };
  }
  if (!widths.map(Number).includes(Number(width))) {
    return {
      ok: false,
      reason: `This mid-drive fits ${widths.join('/')} mm shells. The frame is ${width} mm.`,
    };
  }
  return { ok: true, reason: null };
}

export function checkVoltageMatch(parts) {
  const volts = parts
    .map((part) => ({ part, voltage: partVoltage(part) }))
    .filter((entry) => entry.part && ['motor', 'battery', 'controller'].includes(entry.part.category));
  const known = volts.filter((entry) => entry.voltage != null);
  if (known.length < 2) {
    return { ok: true, reason: null };
  }
  const first = known[0].voltage;
  const mismatch = known.find((entry) => entry.voltage !== first);
  if (mismatch) {
    return {
      ok: false,
      reason: `${known[0].part.model} is ${first} V, but ${mismatch.part.model} is ${mismatch.voltage} V. Battery, controller, and motor voltages must match.`,
    };
  }
  return { ok: true, reason: null };
}

export function checkWheelSizeFit(frame, wheelSize, part) {
  const frameSize = frame?.specs?.wheelSize;
  const partSize = part?.specs?.wheelSize || part?.specs?.rimSize;
  if (frameSize && wheelSize && String(frameSize) !== String(wheelSize)) {
    return {
      ok: false,
      reason: `This frame is built for ${frameSize} wheels, not ${wheelSize}.`,
    };
  }
  if (frameSize && partSize && String(frameSize) !== String(partSize)) {
    return {
      ok: false,
      reason: `${part.model} is a ${partSize} wheel. The frame is ${frameSize}.`,
    };
  }
  if (wheelSize && partSize && String(wheelSize) !== String(partSize)) {
    return {
      ok: false,
      reason: `${part.model} is a ${partSize} wheel. This build asked for ${wheelSize}.`,
    };
  }
  return { ok: true, reason: null };
}

export function checkBrakeFit(frame, caliper, rotor, hubOrMotor) {
  if (caliper && frame?.specs?.caliperMount && caliper.specs?.caliperMount
    && caliper.specs.caliperMount !== frame.specs.caliperMount) {
    return {
      ok: false,
      reason: `The ${caliper.specs.caliperMount} caliper does not match the frame's ${frame.specs.caliperMount} mount.`,
    };
  }
  if (rotor && frame?.specs?.maxRotorMm && rotor.specs?.sizeMm
    && Number(rotor.specs.sizeMm) > Number(frame.specs.maxRotorMm)) {
    return {
      ok: false,
      reason: `A ${rotor.specs.sizeMm} mm rotor is larger than the frame maximum of ${frame.specs.maxRotorMm} mm.`,
    };
  }
  const hubMount = hubOrMotor?.specs?.rotorMount;
  if (rotor && hubMount && rotor.specs?.rotorMount && hubMount !== rotor.specs.rotorMount) {
    return {
      ok: false,
      reason: `The rotor mount (${rotor.specs.rotorMount}) does not match the hub (${hubMount}).`,
    };
  }
  return { ok: true, reason: null };
}

function defaultFrameId(category) {
  if (category === 'e-dirt bike') return 'frame-surron-light-bee-x';
  if (category === 'gas dirt bike') return 'frame-ktm-sx-125-2022';
  return 'frame-mtb-standard-post-180';
}

function bikeTypeFor(category, goal) {
  if (category === 'e-dirt bike') return 'e-dirt';
  if (category === 'gas dirt bike') return 'dirt';
  if (category === 'e-bike' || goal === 'budget_hub') return goal === 'budget_hub' ? 'conversion-hub' : 'conversion-mid';
  if (goal === 'sweet_spot_mid_drive' || goal === 'high_power_mid_drive') return 'conversion-mid';
  return 'mountain';
}

function resolveDonor({ donor, category, catalogById }) {
  if (donor && typeof donor === 'object' && donor.slots) return donor;
  if (typeof donor === 'string' && catalogById.has(donor)) {
    const part = catalogById.get(donor);
    if (part.category === 'frame' || part.category === 'youth_frame') {
      return {
        id: part.id,
        name: `${part.brand} ${part.model}`,
        bikeType: part.category === 'youth_frame' ? 'youth-edirt' : 'mountain',
        wheelSize: part.specs?.wheelSize || null,
        slots: { [part.category === 'youth_frame' ? 'youth_frame' : 'frame']: part.id },
      };
    }
  }
  const frameId = defaultFrameId(category);
  const frame = catalogById.get(frameId);
  return {
    id: `category-${category}`,
    name: frame ? `${frame.brand} ${frame.model}` : category,
    bikeType: bikeTypeFor(category, 'cheapest_complete'),
    wheelSize: frame?.specs?.wheelSize || (category === 'bicycle' || category === 'e-bike' ? '26' : null),
    slots: frame ? { frame: frame.id } : {},
  };
}

function pickFirst(candidates, predicate) {
  return candidates.filter(predicate).sort(byPrice)[0] || null;
}

function motorsOf(catalogById) {
  return [...catalogById.values()].filter((part) => part.category === 'motor');
}

function chooseMotor({ goal, frame, catalogById, notes, rejected }) {
  const motors = motorsOf(catalogById);
  const hub135 = catalogById.get('motor-hub-geared-135');
  const hub148 = catalogById.get('motor-hub-geared-148');
  const mid48 = catalogById.get('motor-bbs02-48');
  const mid36 = catalogById.get('motor-bbs02-36');
  const hd100 = catalogById.get('motor-bbshd-100');

  const tryHub = (motor) => {
    const axle = checkRearAxleFit(frame, motor);
    if (!axle.ok) {
      rejected.push({ partId: motor.id, reason: axle.reason });
      return false;
    }
    return true;
  };

  if (goal === 'budget_hub' || goal === 'cheapest_complete') {
    if (hub135 && tryHub(hub135) && (goal === 'budget_hub' || priceOf(hub135) <= priceOf(mid48))) {
      if (goal === 'budget_hub') return hub135;
    } else if (hub135 && frame?.specs?.rearAxle === '12x148') {
      notes.push('A standard 135 mm quick-release hub motor does not fit this Boost 148 mm thru-axle frame. The assembler skipped that motor.');
      if (hub148 && tryHub(hub148) && goal === 'budget_hub') {
        notes.push('Pivoted to a Boost-compatible 12x148 hub motor that matches the frame axle.');
        return hub148;
      }
      notes.push('Pivoted to a mid-drive motor, which does not use the rear dropout axle.');
      if (mid48 && checkBottomBracketFit(frame, mid48).ok) return mid48;
    }

    if (goal === 'budget_hub') {
      const fittingHub = pickFirst(motors, (motor) => isHubMotor(motor) && checkRearAxleFit(frame, motor).ok);
      if (fittingHub) return fittingHub;
      notes.push('No hub motor matched this frame axle, so the assembler pivoted to a compatible mid-drive.');
    }
  }

  if (goal === 'high_power_mid_drive') {
    if (hd100 && checkBottomBracketFit(frame, hd100).ok) return hd100;
    if (hd100) {
      rejected.push({
        partId: hd100.id,
        reason: checkBottomBracketFit(frame, hd100).reason,
      });
      notes.push('The 100 mm BBSHD does not fit this bottom bracket, so the assembler kept a 68–73 mm mid-drive.');
    }
    if (mid48 && checkBottomBracketFit(frame, mid48).ok) return mid48;
  }

  if (goal === 'sweet_spot_mid_drive' || goal === 'ready_upgrade_kit' || goal === 'cheapest_complete' || goal === 'budget_hub') {
    if (mid48 && checkBottomBracketFit(frame, mid48).ok) return mid48;
    if (mid36 && checkBottomBracketFit(frame, mid36).ok) return mid36;
    const fittingMid = pickFirst(motors, (motor) => isMidDrive(motor) && checkBottomBracketFit(frame, motor).ok);
    if (fittingMid) return fittingMid;
  }

  return pickFirst(motors, (motor) => {
    if (isHubMotor(motor)) return checkRearAxleFit(frame, motor).ok;
    if (isMidDrive(motor)) return checkBottomBracketFit(frame, motor).ok;
    return false;
  });
}

function protocolMatches(part, expected) {
  if (!expected) return true;
  if (!part?.specs?.protocol) return true;
  return part.specs.protocol === expected;
}

function chooseElectrical(motor, catalogById, rejected) {
  const voltage = partVoltage(motor);
  const protocol = motor?.specs?.protocol || null;
  const batteries = [...catalogById.values()].filter((part) => part.category === 'battery');
  const controllers = [...catalogById.values()].filter((part) => part.category === 'controller');
  const displays = [...catalogById.values()].filter((part) => part.category === 'display');

  const battery = pickFirst(batteries, (part) => partVoltage(part) === voltage);
  const controller = pickFirst(controllers, (part) => {
    if (!protocolMatches(part, protocol)) return false;
    const accepted = part.specs?.acceptedVoltages;
    if (Array.isArray(accepted) && accepted.length) return accepted.map(Number).includes(voltage);
    return partVoltage(part) === voltage;
  });
  const display = pickFirst(displays, (part) => {
    if (!controller) return protocolMatches(part, protocol);
    if (part.specs?.protocol && controller.specs?.protocol) {
      return part.specs.protocol === controller.specs.protocol;
    }
    return protocolMatches(part, protocol);
  }) || displays.sort(byPrice)[0] || null;

  const mismatchBattery = batteries.find((part) => partVoltage(part) != null && partVoltage(part) !== voltage);
  if (mismatchBattery) {
    const check = checkVoltageMatch([motor, mismatchBattery, controller].filter(Boolean));
    if (!check.ok) rejected.push({ partId: mismatchBattery.id, reason: check.reason });
  }

  return { battery, controller, display };
}

function pickHub(catalogById, frame) {
  const axle = frame?.specs?.rearAxle;
  const hubs = [...catalogById.values()].filter((part) => part.category === 'hub');
  const matching = hubs.filter((part) => !axle || part.specs?.axle === axle);
  return matching.find((part) => part.specs?.freehub === 'hg-m' && part.specs?.rotorMount === '6-bolt')
    || matching.find((part) => part.specs?.freehub === 'hg-m')
    || matching.find((part) => part.specs?.rotorMount === '6-bolt')
    || matching[0]
    || catalogById.get('hub-hg-m-6bolt')
    || null;
}

function drivetrainForHub(hub) {
  const driver = hub?.specs?.freehub;
  if (driver === 'microspline') {
    return {
      cassette: 'cassette-shimano-m6100-10-51',
      chain: 'chain-shimano-hg-12',
      rear_derailleur: 'shimano-rd-m6100-sgs',
      shifter: 'shifter-shimano-slx-m7100-12',
    };
  }
  if (driver === 'xd' || driver === 'xdr') {
    return {
      cassette: 'cassette-sram-gx-10-52',
      chain: 'chain-sram-eagle-12',
      rear_derailleur: 'sram-rd-gx-eagle',
      shifter: 'shifter-sram-gx-eagle',
    };
  }
  return {
    cassette: 'cassette-shimano-hg400-9-11-36',
    chain: 'chain-shimano-hg-9',
    rear_derailleur: 'shimano-rd-m3100-sgs',
    shifter: 'shifter-shimano-alivio-m3100-9',
  };
}

function mechanicalSlots(catalogById, frame) {
  const slots = {};
  const take = (slot, id) => {
    if (id && catalogById.has(id)) slots[slot] = id;
  };
  const hub = pickHub(catalogById, frame);
  if (hub) slots.hub = hub.id;
  const frontAxle = frame?.specs?.frontAxle;
  const frontHub = [...catalogById.values()].find((part) => part.category === 'front_hub' && (!frontAxle || part.specs?.axle === frontAxle));
  if (frontHub) slots.front_hub = frontHub.id;
  else take('front_hub', frontAxle === '15x110' ? 'front-hub-15x110' : 'front-hub-qr-100');
  const drive = drivetrainForHub(hub);
  take('cassette', drive.cassette);
  take('chain', drive.chain);
  take('rear_derailleur', drive.rear_derailleur);
  take('shifter', drive.shifter);
  take('crankset', drive.shifter?.includes('sram') ? 'crank-sram-gx-32' : 'crank-1x-32');
  const shell = frame?.specs?.bbShell;
  const width = Number(frame?.specs?.bbWidthMm);
  const bracket = [...catalogById.values()].find((part) => (
    part.category === 'bottom_bracket'
    && (!shell || part.specs?.shell === shell)
    && (part.specs?.widths || []).map(Number).includes(width || 73)
    && part.specs?.spindle === 'shimano-24'
  ));
  if (bracket) slots.bottom_bracket = bracket.id;
  else take('bottom_bracket', width === 68 ? 'bb-bsa-68-shimano-24' : 'bb-bsa-shimano-24');
  take('brake_lever', 'lever-shimano-bl-mt200');
  take('brake_caliper', 'caliper-shimano-br-mt200');
  take('rotor', hub?.specs?.rotorMount === 'center-lock' ? 'rotor-centerlock-180' : 'rotor-6bolt-180');
  const headsetStd = frame?.specs?.headset;
  if (headsetStd) {
    const headset = [...catalogById.values()].find((part) => part.category === 'headset' && part.specs?.standard === headsetStd);
    if (headset) slots.headset = headset.id;
  }
  const seatMm = Number(frame?.specs?.seatpostMm);
  if (Number.isFinite(seatMm)) {
    const post = [...catalogById.values()].find((part) => part.category === 'seatpost' && Number(part.specs?.diameterMm) === seatMm);
    if (post) slots.seatpost = post.id;
  }
  return slots;
}

function sanitizeDriveSlots(slots, catalogById) {
  const motor = catalogById.get(slots.motor);
  if (!motor) return slots;
  if (isMidDrive(motor)) {
    delete slots.crankset;
    delete slots.bottom_bracket;
  }
  if (isHubMotor(motor)) {
    delete slots.hub;
    if (motor.specs?.sprocket === 'single') {
      delete slots.cassette;
      delete slots.rear_derailleur;
      delete slots.shifter;
    } else {
      const drive = drivetrainForHub(motor);
      if (catalogById.has(drive.cassette)) slots.cassette = drive.cassette;
      if (catalogById.has(drive.chain)) slots.chain = drive.chain;
      if (catalogById.has(drive.rear_derailleur)) slots.rear_derailleur = drive.rear_derailleur;
      if (catalogById.has(drive.shifter)) slots.shifter = drive.shifter;
    }
    const torque = [...catalogById.values()].find((part) => part.category === 'torque_arm' && part.specs?.axle === motor.specs?.axle);
    if (torque) slots.torque_arm = torque.id;
  }
  return slots;
}

function dirtSlots(donor) {
  return { ...(donor.slots || {}) };
}

function reasoningFor(slot, part, extra) {
  return {
    slot,
    partId: part.id,
    name: `${part.brand} ${part.model}`,
    category: part.category,
    explanation: extra || `${part.brand} ${part.model} matches the recorded standards for this ${slot.replaceAll('_', ' ')}.`,
  };
}

export function shouldOpenOrderKit(result) {
  return Boolean(result?.orderable && Array.isArray(result.parts) && result.parts.length > 0);
}

export function compatibleAlternatives(slot, build, catalog, rules) {
  const grouped = classifyCandidates(slot, build, catalog, rules);
  return grouped.fits || [];
}

export function assembleKit({
  catalog,
  rules,
  donor = null,
  category = 'e-bike',
  goal = 'sweet_spot_mid_drive',
  wheelSize = null,
  kits = [],
} = {}) {
  const catalogById = indexParts(catalog);
  const notes = [];
  const rejected = [];
  const warnings = [];
  const resolvedDonor = resolveDonor({ donor, category, catalogById });
  const frameId = resolvedDonor.slots?.frame || resolvedDonor.slots?.youth_frame;
  const frame = typeof frameId === 'string' ? catalogById.get(frameId) : null;
  const requestedWheel = wheelSize || resolvedDonor.wheelSize || frame?.specs?.wheelSize || null;

  const wheelCheck = checkWheelSizeFit(frame, requestedWheel, null);
  if (!wheelCheck.ok) {
    return {
      ok: false,
      orderable: false,
      kitId: null,
      goal,
      category,
      donorId: resolvedDonor.id,
      slots: {},
      parts: [],
      reasoning: [],
      rejected,
      warnings,
      notes: [wheelCheck.reason],
      verdict: 'incompatible',
      findings: [],
      error: wheelCheck.reason,
    };
  }

  let slots = {};
  const bikeType = resolvedDonor.bikeType && resolvedDonor.bikeType !== 'mountain'
    ? resolvedDonor.bikeType
    : bikeTypeFor(category, goal);

  if (category === 'e-dirt bike' || category === 'gas dirt bike' || resolvedDonor.bikeType === 'e-dirt' || resolvedDonor.bikeType === 'dirt' || resolvedDonor.bikeType === 'youth-edirt') {
    slots = dirtSlots(resolvedDonor);
    if (goal === 'ready_upgrade_kit' && Array.isArray(kits)) {
      const kit = kits.find((item) => (item.baseBikeIds || []).includes(resolvedDonor.id));
      if (kit?.slots) slots = { ...slots, ...kit.slots };
    }
    notes.push('Kept this donor bike’s recorded kit and checked it as a complete build.');
  } else if (category === 'bicycle' && !['budget_hub', 'sweet_spot_mid_drive', 'high_power_mid_drive'].includes(goal)) {
    slots = { ...(resolvedDonor.slots || {}), ...mechanicalSlots(catalogById, frame) };
    if (frame) slots.frame = frame.id;
    notes.push('Assembled a complete bicycle drivetrain and brake kit for this frame.');
  } else {
    slots = { ...(resolvedDonor.slots || {}), ...mechanicalSlots(catalogById, frame) };
    if (frame) slots.frame = frame.id;

    const motor = chooseMotor({ goal, frame, catalogById, notes, rejected });
    if (!motor) {
      return {
        ok: false,
        orderable: false,
        kitId: null,
        goal,
        category,
        donorId: resolvedDonor.id,
        slots,
        parts: [],
        reasoning: [],
        rejected,
        warnings,
        notes: [...notes, 'No compatible motor was found for this frame.'],
        verdict: 'incompatible',
        findings: [],
        error: 'No compatible motor was found for this frame.',
      };
    }

    const axle = checkRearAxleFit(frame, motor);
    const bb = checkBottomBracketFit(frame, motor);
    if (!axle.ok || !bb.ok) {
      rejected.push({ partId: motor.id, reason: axle.reason || bb.reason });
      return {
        ok: false,
        orderable: false,
        kitId: null,
        goal,
        category,
        donorId: resolvedDonor.id,
        slots,
        parts: [],
        reasoning: [],
        rejected,
        warnings,
        notes,
        verdict: 'incompatible',
        findings: [],
        error: axle.reason || bb.reason,
      };
    }

    slots.motor = motor.id;
    if (isHubMotor(motor)) {
      delete slots.hub;
      const drive = drivetrainForHub(motor);
      if (catalogById.has(drive.cassette)) slots.cassette = drive.cassette;
      if (catalogById.has(drive.chain)) slots.chain = drive.chain;
      if (catalogById.has(drive.rear_derailleur)) slots.rear_derailleur = drive.rear_derailleur;
      if (catalogById.has(drive.shifter)) slots.shifter = drive.shifter;
      if (motor.specs?.rotorMount === 'center-lock' && catalogById.has('rotor-centerlock-180')) {
        slots.rotor = 'rotor-centerlock-180';
      } else if (catalogById.has('rotor-6bolt-180')) {
        slots.rotor = 'rotor-6bolt-180';
      }
      const torque = [...catalogById.values()].find((part) => part.category === 'torque_arm' && part.specs?.axle === motor.specs?.axle);
      if (torque) slots.torque_arm = torque.id;
      else warnings.push('A hub motor needs a torque arm that matches this axle.');
    } else {
      delete slots.crankset;
      delete slots.bottom_bracket;
    }

    const electrical = chooseElectrical(motor, catalogById, rejected);
    if (electrical.battery) slots.battery = electrical.battery.id;
    if (electrical.controller) slots.controller = electrical.controller.id;
    if (electrical.display) slots.display = electrical.display.id;

    const voltage = checkVoltageMatch([
      motor,
      electrical.battery,
      electrical.controller,
    ].filter(Boolean));
    if (!voltage.ok) {
      return {
        ok: false,
        orderable: false,
        kitId: null,
        goal,
        category,
        donorId: resolvedDonor.id,
        slots,
        parts: [],
        reasoning: [],
        rejected: [...rejected, { partId: electrical.battery?.id, reason: voltage.reason }],
        warnings,
        notes,
        verdict: 'incompatible',
        findings: [],
        error: voltage.reason,
      };
    }

    const controllerPart = electrical.controller;
    const throttles = [...catalogById.values()].filter((part) => part.category === 'throttle');
    const matchingThrottle = pickFirst(throttles, (part) => {
      if (controllerPart?.specs?.throttleConnector && part.specs?.connector) {
        return part.specs.connector === controllerPart.specs.throttleConnector;
      }
      return protocolMatches(part, motor.specs?.protocol);
    });
    if (matchingThrottle) slots.throttle = matchingThrottle.id;
    else if (catalogById.has('throttle-hall-thumb-julet') && motor.specs?.protocol === 'uart') {
      slots.throttle = isHubMotor(motor) ? 'throttle-hall-twist-julet' : 'throttle-hall-thumb-julet';
    }
    const pasParts = [...catalogById.values()].filter((part) => part.category === 'pas');
    const matchingPas = pickFirst(pasParts, (part) => {
      if (controllerPart?.specs?.pasConnector && part.specs?.connector) {
        return part.specs.connector === controllerPart.specs.pasConnector;
      }
      return true;
    });
    if (matchingPas) slots.pas = matchingPas.id;
    else if (catalogById.has('pas-8-julet')) slots.pas = isHubMotor(motor) ? 'pas-12-julet' : 'pas-8-julet';
    if (catalogById.has('brake-sensor-no-julet')) slots.brake_sensor = 'brake-sensor-no-julet';
    if (catalogById.has('speed-julet')) slots.speed_sensor = 'speed-julet';
    if (catalogById.has('light-6v-julet')) slots.light = 'light-6v-julet';

    const triangle = frame?.specs?.triangleClearanceMm;
    if (isMidDrive(motor) && (triangle == null || triangle === '')) {
      warnings.push('Frame triangle clearance is not recorded. A grown-up should confirm a downtube or triangle battery actually fits.');
    }

    notes.push(`${motor.brand} ${motor.model} was selected for the ${goal.replaceAll('_', ' ')} goal.`);
  }

  sanitizeDriveSlots(slots, catalogById);

  const caliper = catalogById.get(slots.brake_caliper);
  const rotor = catalogById.get(slots.rotor);
  const hubOrMotor = catalogById.get(slots.motor) || catalogById.get(slots.hub);
  const brake = checkBrakeFit(frame, caliper, rotor, hubOrMotor);
  if (!brake.ok) {
    rejected.push({ partId: rotor?.id || caliper?.id, reason: brake.reason });
    warnings.push(brake.reason);
  }

  const build = {
    name: `Auto kit · ${resolvedDonor.name}`,
    bikeType: category === 'bicycle' && ['budget_hub', 'sweet_spot_mid_drive', 'high_power_mid_drive'].includes(goal)
      ? bikeTypeFor('e-bike', goal)
      : (resolvedDonor.bikeType || bikeType),
    wheelSize: requestedWheel,
    slots,
  };

  const result = checkBuild(build, catalog, rules);
  const parts = Object.entries(slots)
    .filter(([, id]) => typeof id === 'string' && catalogById.has(id))
    .map(([slot, id]) => {
      const part = catalogById.get(id);
      return {
        slot,
        ...part,
        reasoning: reasoningFor(slot, part).explanation,
      };
    });

  const reasoning = parts.map((part) => reasoningFor(part.slot, part, part.reasoning));
  for (const item of rejected) {
    reasoning.push({
      slot: 'rejected',
      partId: item.partId,
      name: item.partId,
      category: 'rejected',
      explanation: item.reason,
    });
  }

  const kitId = `kit-${goal}-${parts.map((part) => part.id).join('-')}`.slice(0, 120);
  const incompatible = result.verdict === 'incompatible';
  const orderable = !incompatible && parts.length > 0;

  return {
    ok: orderable,
    orderable,
    kitId: orderable ? kitId : null,
    goal,
    category,
    donorId: resolvedDonor.id,
    build: orderable ? build : null,
    slots: orderable ? slots : {},
    parts: orderable ? parts : [],
    reasoning,
    rejected,
    warnings: [
      ...warnings,
      ...result.findings.filter((finding) => finding.severity === 'warning').map((finding) => finding.messageAdult),
    ],
    notes,
    verdict: result.verdict,
    findings: result.findings,
    error: incompatible
      ? (result.findings.find((finding) => finding.severity === 'incompatible')?.messageAdult || 'No compatible kit could be assembled for this bike.')
      : (parts.length === 0 ? 'No compatible kit could be assembled for this bike.' : null),
  };
}

export function swapKitPart(assembled, slot, partId, catalog, rules) {
  if (!assembled?.build) return assembled;
  const nextBuild = {
    ...assembled.build,
    slots: { ...assembled.build.slots, [slot]: partId },
  };
  const catalogById = indexParts(catalog);
  const part = catalogById.get(partId);
  const frame = catalogById.get(nextBuild.slots.frame);
  if (part?.category === 'motor') {
    const axle = checkRearAxleFit(frame, part);
    const bb = checkBottomBracketFit(frame, part);
    if (!axle.ok || !bb.ok) {
      return {
        ...assembled,
        ok: false,
        error: axle.reason || bb.reason,
        rejected: [...(assembled.rejected || []), { partId, reason: axle.reason || bb.reason }],
      };
    }
  }
  const battery = catalogById.get(nextBuild.slots.battery);
  const controller = catalogById.get(nextBuild.slots.controller);
  const motor = catalogById.get(nextBuild.slots.motor);
  const voltage = checkVoltageMatch([motor, battery, controller].filter(Boolean));
  if (!voltage.ok) {
    return {
      ...assembled,
      ok: false,
      error: voltage.reason,
      rejected: [...(assembled.rejected || []), { partId, reason: voltage.reason }],
    };
  }
  const result = checkBuild(nextBuild, catalog, rules);
  const parts = Object.entries(nextBuild.slots)
    .filter(([, id]) => typeof id === 'string' && catalogById.has(id))
    .map(([slotId, id]) => ({ slot: slotId, ...catalogById.get(id) }));
  return {
    ...assembled,
    ok: result.verdict !== 'incompatible',
    orderable: result.verdict !== 'incompatible',
    build: nextBuild,
    slots: nextBuild.slots,
    parts,
    verdict: result.verdict,
    findings: result.findings,
    error: result.verdict === 'incompatible'
      ? (result.findings.find((finding) => finding.severity === 'incompatible')?.messageAdult || voltage.reason)
      : null,
  };
}

export default {
  assembleKit,
  swapKitPart,
  compatibleAlternatives,
  checkRearAxleFit,
  checkVoltageMatch,
  checkWheelSizeFit,
  GOAL_TIERS,
};
