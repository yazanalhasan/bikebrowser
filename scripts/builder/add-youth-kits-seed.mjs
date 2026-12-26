#!/usr/bin/env node
/**
 * Append Youth E-Dirt teaching records, upgrade kits, and seed-inventory
 * metadata. OEM measurements that are not confirmed stay null / draft.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const writeJson = (rel, data) => writeFileSync(join(root, rel), `${JSON.stringify(data, null, 2)}\n`);

const CHECKED = '2026-12-26';
const RAZOR = 'https://www.razor.com/';
const EANDC = 'https://www.electroandcompany.com/';

function seed(price, buckets = []) {
  return {
    estimatedPriceUsd: price,
    priceStatus: 'seed_estimate',
    seedBuckets: buckets,
  };
}

function part(fields) {
  return {
    years: null,
    reviewStatus: 'draft',
    checkedAt: CHECKED,
    quote: fields.quote || null,
    modelCode: fields.modelCode || null,
    confidenceTier: fields.confidenceTier || 'draft',
    ...seed(fields.estimatedPriceUsd ?? 40, fields.seedBuckets || []),
    ...fields,
  };
}

const youthParts = [
  part({
    id: 'youth-frame-razor-mx650',
    category: 'youth_frame',
    brand: 'Razor',
    model: 'MX650 teaching frame',
    estimatedPriceUsd: 280,
    seedBuckets: ['most_popular', 'most_available'],
    specs: {
      platform: 'razor-mx650',
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
      chainPitch: '25',
      batteryTrayMm: null,
      trayModificationNotes: 'Battery tray millimetres and tab layout are not confirmed from an OEM sheet. A grown-up measures the tray before any pack upgrade. If a larger pack hits the tabs, the workshop note is: bend battery tray tabs.',
      sharedPlatform: ['razor-mx500', 'razor-sx500', 'razor-rsf650'],
    },
    sourceUrl: RAZOR,
    sourceRef: 'Razor MX650 product family page. Tray millimetres, tab layout, and shaft diameter are unverified and stay blank.',
  }),
  part({
    id: 'youth-frame-razor-mx650-blank-tray',
    category: 'youth_frame',
    brand: 'Razor',
    model: 'MX650 frame with blank tray fields',
    estimatedPriceUsd: 280,
    specs: {
      platform: 'razor-mx650',
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
      chainPitch: '25',
      batteryTrayMm: null,
      trayModificationNotes: null,
      sharedPlatform: ['razor-mx500', 'razor-sx500', 'razor-rsf650'],
    },
    sourceUrl: RAZOR,
    sourceRef: 'Blank tray notes exist so a missing measurement cannot pass.',
  }),
  part({
    id: 'motor-razor-my1020-36',
    category: 'motor',
    brand: 'Razor',
    model: 'MY1020 36 V teaching motor',
    estimatedPriceUsd: 90,
    seedBuckets: ['most_available', 'cheapest'],
    specs: {
      motorType: 'youth-e-dirt',
      voltage: 36,
      powerW: 650,
      protocol: 'brushed',
      position: 'bottom',
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'MY1020 is the teaching name for the stock MX650 motor family. Shaft diameter is unverified and stays blank. Power is a seed teaching value, not an OEM measurement.',
    quote: 'Shaft diameter unverified',
  }),
  part({
    id: 'motor-kr5v-brushless-48',
    category: 'motor',
    brand: 'Electro & Co',
    model: 'KR5V brushless teaching motor, 15 mm shaft',
    estimatedPriceUsd: 320,
    seedBuckets: ['most_popular'],
    specs: {
      motorType: 'youth-e-dirt',
      voltage: 48,
      powerW: 3500,
      protocol: 'fardriver',
      position: 'bottom',
      motorFamily: 'KR5V',
      shaftDiameterMm: 15,
    },
    sourceUrl: EANDC,
    sourceRef: 'Community upgrade kits list a KR5V 15 mm shaft. Voltage and power stay draft until a maker sheet is confirmed.',
  }),
  part({
    id: 'motor-my1020-blank-shaft',
    category: 'motor',
    brand: 'Teaching',
    model: 'MY1020 motor with blank shaft',
    estimatedPriceUsd: 90,
    specs: {
      motorType: 'youth-e-dirt',
      voltage: 36,
      powerW: 650,
      protocol: 'brushed',
      position: 'bottom',
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Blank shaft diameter must fail closed.',
  }),
  part({
    id: 'battery-razor-mx650-36',
    category: 'battery',
    brand: 'Razor',
    model: 'MX650 36 V teaching pack',
    estimatedPriceUsd: 110,
    seedBuckets: ['cheapest', 'most_available'],
    specs: { voltage: 36, maxCurrent: null, connector: 'razor-36' },
    sourceUrl: RAZOR,
    sourceRef: '36 V is the teaching pack voltage for MX650. Current and plug stay draft.',
  }),
  part({
    id: 'battery-youth-48-xt90',
    category: 'battery',
    brand: 'Teaching',
    model: '48 V youth upgrade pack, XT90',
    estimatedPriceUsd: 240,
    seedBuckets: ['most_popular'],
    specs: { voltage: 48, maxCurrent: 50, connector: 'xt90', lengthMm: null, widthMm: null, heightMm: null },
    sourceUrl: EANDC,
    sourceRef: 'Pack dimensions are unverified. Tray fit cannot pass until a grown-up measures.',
  }),
  part({
    id: 'controller-razor-mx650-36',
    category: 'controller',
    brand: 'Razor',
    model: 'MX650 36 V teaching controller',
    estimatedPriceUsd: 70,
    seedBuckets: ['most_available'],
    specs: {
      acceptedVoltages: [36],
      maxCurrent: null,
      powerW: 650,
      batteryConnector: 'razor-36',
      protocol: 'brushed',
      throttleSignal: 'hall',
      throttleConnector: 'razor-3',
      throttleProtocol: 'analog',
      displayConnector: null,
      pasKind: null,
      pasMagnets: [],
      pasConnector: null,
      brakeSwitch: 'normally-open',
      brakeConnector: 'razor-2',
      speedSensor: null,
      speedConnector: null,
      lightVoltage: null,
      lightConnector: null,
      controllerFamily: 'razor-stock',
      motorConnector: 'razor-brushed',
      pinCount: 2,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Stock MX650 controller family is a teaching draft. Pinout is unverified.',
  }),
  part({
    id: 'controller-fardriver-48-6pin',
    category: 'controller',
    brand: 'FarDriver',
    model: '48 V teaching controller, 6-pin motor plug',
    estimatedPriceUsd: 180,
    seedBuckets: ['most_popular'],
    specs: {
      acceptedVoltages: [48],
      maxCurrent: 60,
      powerW: 3500,
      batteryConnector: 'xt90',
      protocol: 'fardriver',
      throttleSignal: 'hall',
      throttleConnector: 'eandc-3',
      throttleProtocol: 'analog',
      displayConnector: null,
      pasKind: null,
      pasMagnets: [],
      pasConnector: null,
      brakeSwitch: 'normally-open',
      brakeConnector: 'eandc-2',
      speedSensor: null,
      speedConnector: null,
      lightVoltage: null,
      lightConnector: null,
      controllerFamily: 'FarDriver',
      motorConnector: 'eandc-6pin',
      pinCount: 6,
    },
    sourceUrl: EANDC,
    sourceRef: 'FarDriver / Electro & Co 6-pin motor connector is a community teaching value. Confirm the harness on the real kit.',
  }),
  part({
    id: 'throttle-razor-mx650',
    category: 'throttle',
    brand: 'Razor',
    model: 'MX650 twist throttle',
    estimatedPriceUsd: 25,
    seedBuckets: ['cheapest'],
    specs: { signal: 'hall', connector: 'razor-3', protocol: 'analog', style: 'twist' },
    sourceUrl: RAZOR,
    sourceRef: 'Stock throttle plug is a teaching draft.',
  }),
  part({
    id: 'throttle-eandc-hall',
    category: 'throttle',
    brand: 'Electro & Co',
    model: 'Hall throttle for FarDriver kits',
    estimatedPriceUsd: 35,
    specs: { signal: 'hall', connector: 'eandc-3', protocol: 'analog', style: 'twist' },
    sourceUrl: EANDC,
    sourceRef: 'Upgrade throttle plug is a teaching draft.',
  }),
  part({
    id: 'harness-razor-stock',
    category: 'harness',
    brand: 'Razor',
    model: 'MX650 stock harness',
    estimatedPriceUsd: 30,
    specs: {
      controllerFamily: 'razor-stock',
      motorConnector: 'razor-brushed',
      throttleConnector: 'razor-3',
      pinCount: 2,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Stock harness pinout is unverified.',
  }),
  part({
    id: 'harness-eandc-6pin',
    category: 'harness',
    brand: 'Electro & Co',
    model: '6-pin motor harness for FarDriver',
    estimatedPriceUsd: 45,
    seedBuckets: ['most_popular'],
    specs: {
      controllerFamily: 'FarDriver',
      motorConnector: 'eandc-6pin',
      throttleConnector: 'eandc-3',
      pinCount: 6,
    },
    sourceUrl: EANDC,
    sourceRef: '6-pin motor connector teaching record. Confirm the plug on the real controller.',
  }),
  part({
    id: 'mount-detfab-mx-adjustable',
    category: 'motor_mount',
    brand: 'DETFAB',
    model: 'Adjustable mount for MX500/MX650/SX500/RSF650',
    estimatedPriceUsd: 85,
    seedBuckets: ['most_popular', 'most_available'],
    kitSlot: 'motor_mount',
    specs: {
      platform: 'razor-mx-shared',
      motorFamily: 'KR5V',
      heatSinkNotes: 'Community kits warn that the KR5V heat sink can hit the MX650 frame. The workshop note is: trim heat sink only after a grown-up checks clearance.',
    },
    sourceUrl: EANDC,
    sourceRef: 'DETFAB adjustable mount is listed for MX500, MX650, SX500, and RSF650. Heat-sink clearance is a community note, not an OEM measurement.',
  }),
  part({
    id: 'mount-my1020-stock',
    category: 'motor_mount',
    brand: 'Razor',
    model: 'MX650 stock MY1020 mount',
    estimatedPriceUsd: 20,
    specs: {
      platform: 'razor-mx650',
      motorFamily: 'MY1020',
      heatSinkNotes: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Stock mount. Heat-sink notes blank.',
  }),
  part({
    id: 'chain-youth-25',
    category: 'chain',
    brand: 'Teaching',
    model: '#25 youth chain',
    estimatedPriceUsd: 18,
    seedBuckets: ['cheapest', 'most_available'],
    specs: { speeds: null, chainType: 'standard', pitch: '25' },
    sourceUrl: RAZOR,
    sourceRef: 'MX650 teaching chain pitch #25. Confirm on the bike.',
  }),
  part({
    id: 'chain-youth-35',
    category: 'chain',
    brand: 'Teaching',
    model: '#35 youth upgrade chain',
    estimatedPriceUsd: 22,
    seedBuckets: ['most_popular'],
    specs: { speeds: null, chainType: 'standard', pitch: '35' },
    sourceUrl: EANDC,
    sourceRef: '#35 is a common community upgrade pitch. Confirm on the bike.',
  }),
  part({
    id: 'chain-youth-t8f',
    category: 'chain',
    brand: 'Teaching',
    model: 'T8F youth chain',
    estimatedPriceUsd: 20,
    specs: { speeds: null, chainType: 'standard', pitch: 'T8F' },
    sourceUrl: EANDC,
    sourceRef: 'T8F teaching pitch.',
  }),
  part({
    id: 'chain-youth-420',
    category: 'chain',
    brand: 'Teaching',
    model: '420 youth chain',
    estimatedPriceUsd: 24,
    specs: { speeds: null, chainType: 'standard', pitch: '420' },
    sourceUrl: EANDC,
    sourceRef: '420 teaching pitch for youth e-dirt.',
  }),
  part({
    id: 'sprocket-my1020-25',
    category: 'sprocket',
    brand: 'Razor',
    model: 'MY1020 #25 countershaft sprocket',
    estimatedPriceUsd: 16,
    seedBuckets: ['cheapest'],
    specs: {
      position: 'countershaft',
      pitch: '25',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 9,
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Stock MY1020 sprocket. Shaft diameter unverified.',
  }),
  part({
    id: 'sprocket-my1020-35',
    category: 'sprocket',
    brand: 'Teaching',
    model: 'MY1020 #35 countershaft sprocket',
    estimatedPriceUsd: 24,
    seedBuckets: ['most_available'],
    specs: {
      position: 'countershaft',
      pitch: '35',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 11,
      motorFamily: 'MY1020',
      shaftDiameterMm: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Teaching #35 sprocket for the MY1020 family. Shaft diameter unverified, so fit stays cannot_verify.',
  }),
  part({
    id: 'sprocket-kr5v-35-15mm',
    category: 'sprocket',
    brand: 'Electro & Co',
    model: '#35 KR5V 15mm sprocket',
    estimatedPriceUsd: 28,
    seedBuckets: ['most_popular'],
    specs: {
      position: 'countershaft',
      pitch: '35',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 11,
      motorFamily: 'KR5V',
      shaftDiameterMm: 15,
    },
    sourceUrl: EANDC,
    sourceRef: 'Community kits list a #35 KR5V sprocket for a 15 mm shaft. It does not belong on a MY1020 motor.',
  }),
  part({
    id: 'sprocket-youth-rear-25',
    category: 'sprocket',
    brand: 'Razor',
    model: 'MX650 #25 rear sprocket',
    estimatedPriceUsd: 22,
    specs: {
      position: 'rear',
      pitch: '25',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 65,
      motorFamily: null,
      shaftDiameterMm: null,
    },
    sourceUrl: RAZOR,
    sourceRef: 'Rear sprocket bolt pattern unverified.',
  }),
  part({
    id: 'sprocket-youth-rear-35',
    category: 'sprocket',
    brand: 'Teaching',
    model: '#35 rear sprocket',
    estimatedPriceUsd: 26,
    specs: {
      position: 'rear',
      pitch: '35',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 70,
      motorFamily: null,
      shaftDiameterMm: null,
    },
    sourceUrl: EANDC,
    sourceRef: '#35 rear sprocket teaching record. Bolt pattern unverified.',
  }),
  part({
    id: 'sprocket-kr5v-blank-shaft',
    category: 'sprocket',
    brand: 'Teaching',
    model: 'KR5V sprocket with blank shaft',
    estimatedPriceUsd: 28,
    specs: {
      position: 'countershaft',
      pitch: '35',
      boltPattern: null,
      spline: null,
      chainlineMm: null,
      teeth: 11,
      motorFamily: 'KR5V',
      shaftDiameterMm: null,
    },
    sourceUrl: EANDC,
    sourceRef: 'Blank shaft diameter must fail closed.',
  }),
];

function rule(fields) {
  return {
    version: 1,
    provenance: 'practitioner_rule',
    sourceUrl: EANDC,
    ...fields,
  };
}

const youthRules = [
  rule({
    id: 'youth-sprocket-motor-family',
    slots: ['countershaft_sprocket', 'motor'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.countershaft_sprocket.specs.motorFamily', right: 'slot.motor.specs.motorFamily' },
    },
    messageAdult: 'This countershaft sprocket is made for a different motor family. A #35 KR5V 15 mm sprocket does not fit a MY1020 motor.',
    messageKid: 'This small sprocket belongs on a different motor. It will not slide onto this motor shaft.',
    fix: 'Use a sprocket made for this motor family, or change the motor and sprocket together.',
    sourceRef: 'Motor family must match the countershaft sprocket. KR5V and MY1020 are different families.',
  }),
  rule({
    id: 'youth-sprocket-shaft',
    slots: ['countershaft_sprocket', 'motor'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.countershaft_sprocket.specs.shaftDiameterMm', right: 'slot.motor.specs.shaftDiameterMm' },
    },
    messageAdult: 'The sprocket shaft hole and the motor shaft diameter do not match. A blank diameter does not pass.',
    messageKid: 'The hole in the sprocket is not the same size as the motor shaft.',
    messageAdultByStatus: {
      cannot_verify: 'The sprocket or the motor is missing a shaft diameter, so this pair does not pass.',
      incompatible: 'The sprocket shaft hole and the motor shaft diameter do not match.',
    },
    messageKidByStatus: {
      cannot_verify: 'We do not know the shaft size yet, so we will not say the sprocket fits.',
      incompatible: 'The hole in the sprocket is not the same size as the motor shaft.',
    },
    fix: 'Match the sprocket bore to the motor shaft. A 15 mm KR5V sprocket needs a 15 mm shaft.',
    sourceRef: 'Shaft diameter must match. Missing diameter is cannot_verify.',
  }),
  rule({
    id: 'youth-chain-pitch-front',
    slots: ['chain', 'countershaft_sprocket'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.chain.specs.pitch', right: 'slot.countershaft_sprocket.specs.pitch' },
    },
    messageAdult: 'The chain pitch and the front sprocket pitch do not match. #25, #35, T8F, and 420 are different chains.',
    messageKid: 'This chain is the wrong size for the small sprocket.',
    fix: 'Use a chain and sprockets with the same pitch.',
    sourceRef: 'Chain pitch must match the countershaft sprocket.',
  }),
  rule({
    id: 'youth-chain-pitch-rear',
    slots: ['chain', 'rear_sprocket'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.chain.specs.pitch', right: 'slot.rear_sprocket.specs.pitch' },
    },
    messageAdult: 'The chain pitch and the rear sprocket pitch do not match.',
    messageKid: 'This chain is the wrong size for the big sprocket.',
    fix: 'Use a chain and rear sprocket with the same pitch.',
    sourceRef: 'Chain pitch must match the rear sprocket.',
  }),
  rule({
    id: 'youth-mount-motor-family',
    slots: ['motor_mount', 'motor'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.motor_mount.specs.motorFamily', right: 'slot.motor.specs.motorFamily' },
    },
    messageAdult: 'This motor mount is made for a different motor family.',
    messageKid: 'This motor plate does not match this motor.',
    fix: 'Use a mount listed for this motor family. DETFAB-style adjustable mounts still need a heat-sink check.',
    sourceRef: 'Mount motor family must match the motor.',
  }),
  rule({
    id: 'youth-mount-heatsink',
    slots: ['motor_mount'],
    severity: 'warning',
    predicate: { op: 'exists', path: 'slot.motor_mount.specs.heatSinkNotes' },
    messageAdult: 'This mount lists a heat-sink clearance note. A grown-up checks the real bike. The workshop note is: trim heat sink only if the maker or a measured check says it hits.',
    messageKid: 'A grown-up has to look at the motor’s metal fins before this plate goes on.',
    fix: 'Trim heat sink only after a grown-up confirms the fins hit the frame.',
    sourceRef: 'Heat-sink clearance is a community workshop warning, not an OEM millimetre.',
  }),
  rule({
    id: 'youth-harness-controller',
    slots: ['harness', 'controller'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.harness.specs.controllerFamily', right: 'slot.controller.specs.controllerFamily' },
    },
    messageAdult: 'The harness controller family does not match the controller. A FarDriver 6-pin harness is not the stock Razor harness.',
    messageKid: 'These plugs are from two different kits, so they will not click together.',
    fix: 'Use the harness that matches the controller family and pin count.',
    sourceRef: 'Harness controller family must match.',
  }),
  rule({
    id: 'youth-harness-pinout',
    slots: ['harness', 'controller'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.harness.specs.motorConnector', right: 'slot.controller.specs.motorConnector' },
    },
    messageAdult: 'The motor plug on the harness does not match the controller. Electro & Co 6-pin is not the stock Razor plug.',
    messageKid: 'The motor plug on this harness is the wrong shape for this controller.',
    fix: 'Match the 6-pin or stock plug. Do not force a different pinout.',
    sourceRef: 'Motor connector pinout must match.',
  }),
  rule({
    id: 'youth-throttle-plug',
    slots: ['throttle', 'controller'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'eq', left: 'slot.throttle.specs.connector', right: 'slot.controller.specs.throttleConnector' },
    },
    messageAdult: 'The throttle plug does not match the controller.',
    messageKid: 'This throttle plug does not fit this controller.',
    fix: 'Use a throttle with the same plug as the controller.',
    sourceRef: 'Throttle connector must match.',
  }),
  rule({
    id: 'youth-battery-tray-unknown',
    slots: ['battery', 'youth_frame'],
    severity: 'cannot_verify',
    predicate: {
      op: 'or',
      args: [
        { op: 'not', arg: { op: 'exists', path: 'slot.youth_frame.specs.batteryTrayMm' } },
        { op: 'not', arg: { op: 'exists', path: 'slot.battery.specs.lengthMm' } },
      ],
    },
    messageAdult: 'Battery tray millimetres or pack size are missing, so tray fit does not pass. If a later measure shows the tabs in the way, the workshop note is: bend battery tray tabs.',
    messageKid: 'We do not know the battery tray size yet. A grown-up measures it. We will not say the battery fits.',
    fix: 'Measure the tray and the pack. Bend battery tray tabs only if a grown-up confirms the tabs are in the way.',
    sourceUrl: RAZOR,
    sourceRef: 'OEM tray millimetres are unverified. Missing size is cannot_verify.',
  }),
  rule({
    id: 'youth-voltage-battery-controller',
    slots: ['battery', 'controller'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'in', left: 'slot.battery.specs.voltage', right: 'slot.controller.specs.acceptedVoltages' },
    },
    messageAdult: 'The battery voltage is not on the controller list. A 36 V MX650 pack does not feed a 48 V controller unless that controller lists 36 V.',
    messageKid: 'This battery and this controller use different voltages.',
    fix: 'Match 36 V with 36 V, or upgrade the battery, controller, and motor together to 48 V.',
    sourceUrl: RAZOR,
    sourceRef: 'Youth e-dirt voltage match. Teaching voltages stay draft.',
  }),
  rule({
    id: 'youth-voltage-motor-controller',
    slots: ['motor', 'controller'],
    severity: 'incompatible',
    predicate: {
      op: 'not',
      arg: { op: 'in', left: 'slot.motor.specs.voltage', right: 'slot.controller.specs.acceptedVoltages' },
    },
    messageAdult: 'The motor voltage is not on the controller list.',
    messageKid: 'This motor and this controller use different voltages.',
    fix: 'Keep the motor and controller on the same voltage.',
    sourceUrl: RAZOR,
    sourceRef: 'Youth motor voltage must be on the controller list.',
  }),
];

const mx650 = {
  id: 'razor-mx650',
  name: 'Razor MX650',
  bikeType: 'youth-edirt',
  wheelSize: null,
  platform: 'razor-mx650',
  sharedPlatform: ['razor-mx500', 'razor-sx500', 'razor-rsf650'],
  yearNotes: 'Model year and revision are not confirmed. Treat this as a teaching base bike.',
  note: 'Draft Razor MX650. Tray millimetres, shaft diameter, and harness pinout stay unverified. Shared-platform notes mention MX500, SX500, and RSF650. A grown-up confirms the real bike before any upgrade.',
  ...seed(499, ['cheapest', 'most_available', 'most_popular']),
  slots: {
    youth_frame: 'youth-frame-razor-mx650',
    motor: 'motor-razor-my1020-36',
    battery: 'battery-razor-mx650-36',
    controller: 'controller-razor-mx650-36',
    throttle: 'throttle-razor-mx650',
    harness: 'harness-razor-stock',
    motor_mount: 'mount-my1020-stock',
    chain: 'chain-youth-25',
    countershaft_sprocket: 'sprocket-my1020-25',
    rear_sprocket: 'sprocket-youth-rear-25',
  },
};

const kits = {
  version: 1,
  notes: 'Upgrade kits are teaching records. Seed prices are estimates, not live shop prices. Draft parts cannot become Verified Compatible.',
  kits: [
    {
      id: 'kit-mx650-brushless-power',
      name: 'MX650 Brushless Power Upgrade Kit',
      category: 'power',
      baseBikeIds: ['razor-mx650'],
      yearNotes: 'Confirm MX650 revision before ordering. Shared platform notes mention MX500 / SX500 / RSF650.',
      goal: 'Move a Razor MX650 from the stock 36 V brushed system to a 48 V KR5V brushless kit.',
      parts: [
        'motor-kr5v-brushless-48',
        'battery-youth-48-xt90',
        'controller-fardriver-48-6pin',
        'throttle-eandc-hall',
        'harness-eandc-6pin',
      ],
      requiredAdapters: ['mount-detfab-mx-adjustable'],
      modificationsRequired: [
        'Bend battery tray tabs only if a grown-up measures a tab collision.',
        'Trim heat sink only if a grown-up confirms the KR5V fins hit the frame.',
      ],
      toolsRequired: ['Metric hex keys', 'Multimeter', 'Torque wrench'],
      safetyNotes: [
        'A parent or grown-up does the wiring.',
        'Disconnect the pack before touching motor or controller plugs.',
        'This kit is a draft. Do not treat it as an OEM procedure.',
      ],
      confidenceTier: 'draft',
      sources: [RAZOR, EANDC],
      checkedAt: CHECKED,
      ...seed(890, ['most_popular']),
      slots: {
        motor: 'motor-kr5v-brushless-48',
        battery: 'battery-youth-48-xt90',
        controller: 'controller-fardriver-48-6pin',
        throttle: 'throttle-eandc-hall',
        harness: 'harness-eandc-6pin',
        motor_mount: 'mount-detfab-mx-adjustable',
        countershaft_sprocket: 'sprocket-kr5v-35-15mm',
        chain: 'chain-youth-35',
        rear_sprocket: 'sprocket-youth-rear-35',
      },
    },
    {
      id: 'kit-mx650-35-chain',
      name: 'MX650 #35 Chain & Sprocket Upgrade Kit',
      category: 'drivetrain',
      baseBikeIds: ['razor-mx650'],
      yearNotes: 'Stock MX650 teaching pitch is #25. Confirm the real chain before buying.',
      goal: 'Move the MX650 from a #25 chain to a #35 chain and matching sprockets.',
      parts: ['chain-youth-35', 'sprocket-my1020-35', 'sprocket-youth-rear-35'],
      requiredAdapters: [],
      modificationsRequired: ['Confirm the motor shaft before fitting a #35 sprocket. A #35 KR5V 15 mm sprocket does not fit the stock MY1020 motor.'],
      toolsRequired: ['Chain breaker', 'Metric sockets'],
      safetyNotes: ['A #35 KR5V 15 mm sprocket is incompatible with the stock MY1020 motor.'],
      confidenceTier: 'draft',
      sources: [EANDC],
      checkedAt: CHECKED,
      ...seed(76, ['cheapest', 'most_available']),
      slots: {
        chain: 'chain-youth-35',
        countershaft_sprocket: 'sprocket-my1020-35',
        rear_sprocket: 'sprocket-youth-rear-35',
      },
    },
    {
      id: 'kit-bicycle-1x',
      name: 'Bicycle 1x Drivetrain Upgrade Kit',
      category: 'drivetrain',
      baseBikeIds: ['zuzu-bike'],
      yearNotes: 'Zuzu’s rear derailleur model is still unknown.',
      goal: 'Fit a 1x 9-speed mountain drivetrain with a hanger extender.',
      parts: [
        'hub-hg-m-6bolt',
        'cassette-vg-sports-9-11-42',
        'chain-shimano-hg-9',
        'shimano-rd-m3100-sgs',
        'shifter-shimano-alivio-m3100-9',
        'crank-1x-32',
        'extender-vg-sports',
      ],
      requiredAdapters: ['extender-vg-sports'],
      modificationsRequired: ['Set the B-screw after the hanger extender is installed.'],
      toolsRequired: ['Chain whip', 'Lockring tool', 'Hex keys'],
      safetyNotes: ['A grown-up checks the rear derailleur model stamped on the cage.'],
      confidenceTier: 'draft',
      sources: ['https://productinfo.shimano.com/en/compatibility/C-731'],
      checkedAt: CHECKED,
      ...seed(165, ['most_popular']),
      slots: {
        hub: 'hub-hg-m-6bolt',
        cassette: 'cassette-vg-sports-9-11-42',
        chain: 'chain-shimano-hg-9',
        rear_derailleur: 'shimano-rd-m3100-sgs',
        shifter: 'shifter-shimano-alivio-m3100-9',
        crankset: 'crank-1x-32',
        hanger_extender: 'extender-vg-sports',
      },
    },
    {
      id: 'kit-ebike-48-mid-drive',
      name: '48V Mid-Drive Conversion Kit',
      category: 'conversion',
      baseBikeIds: ['mid-drive-48'],
      yearNotes: 'Bottom-bracket shell and width must be confirmed on the donor bike.',
      goal: 'Convert a bicycle with a 48 V BBS02-style mid-drive teaching kit.',
      parts: [],
      requiredAdapters: [],
      modificationsRequired: ['Remove the original crank and bottom bracket before the mid-drive goes in.'],
      toolsRequired: ['Crank puller', 'Bottom-bracket tool'],
      safetyNotes: ['Match 48 V battery, motor, and controller. A missing voltage does not pass.'],
      confidenceTier: 'draft',
      sources: ['https://www.bafang-e.com/'],
      checkedAt: CHECKED,
      ...seed(720, ['most_available']),
      slots: {},
    },
    {
      id: 'kit-surron-power-brake',
      name: 'Sur-Ron Light Bee Power/Brake Kit',
      category: 'power-brake',
      baseBikeIds: ['e-dirt-light-bee'],
      yearNotes: 'Light Bee numbers are still drafts.',
      goal: 'Keep the Light Bee teaching power and brake parts together as one kit.',
      parts: [],
      requiredAdapters: [],
      modificationsRequired: ['Confirm rotor size and brake fluid on the real bike.'],
      toolsRequired: ['Hex keys', 'Bleed kit if the brakes are opened'],
      safetyNotes: ['Mineral oil and DOT fluid do not mix.'],
      confidenceTier: 'draft',
      sources: ['https://www.sur-ron.com/'],
      checkedAt: CHECKED,
      ...seed(540, ['most_popular']),
      slots: {},
    },
    {
      id: 'kit-ktm-sx-125',
      name: 'KTM SX 125 Teaching Kit',
      category: 'engine',
      baseBikeIds: ['dirt-ktm-sx-125'],
      yearNotes: '2022 SX 125 teaching kit. Year-sensitive parts stay draft.',
      goal: 'Keep the 2022 SX 125 engine, intake, exhaust, and 32:1 premix together.',
      parts: [],
      requiredAdapters: [],
      modificationsRequired: ['A 2-stroke needs premix. Do not run straight gasoline.'],
      toolsRequired: ['Plug socket', 'Measuring cup for premix'],
      safetyNotes: ['Premix ratio is a draft. Confirm the current KTM sheet.'],
      confidenceTier: 'draft',
      sources: ['https://www.ktm.com/'],
      checkedAt: CHECKED,
      ...seed(310, ['most_available']),
      slots: {},
    },
  ],
};

function fillKitFromBike(kit, bike) {
  if (kit.parts.length > 0) return kit;
  const ids = Object.values(bike.slots).filter((value) => typeof value === 'string');
  return { ...kit, parts: ids, slots: { ...bike.slots } };
}

const catalog = readJson('data/builder/parts.json');
const existingIds = new Set(catalog.parts.map((item) => item.id));
for (const item of youthParts) {
  if (!existingIds.has(item.id)) catalog.parts.push(item);
}

const CATEGORY_PRICE = {
  rear_derailleur: 55,
  cassette: 40,
  shifter: 25,
  frame: 350,
  controller: 80,
  motor: 220,
  chain: 18,
  hub: 45,
  battery: 160,
};

for (const item of catalog.parts) {
  if (item.estimatedPriceUsd == null) item.estimatedPriceUsd = CATEGORY_PRICE[item.category] || 35;
  if (!item.priceStatus) item.priceStatus = 'seed_estimate';
  if (!Array.isArray(item.seedBuckets)) item.seedBuckets = [];
}

const cheapestIds = new Set(
  [...catalog.parts].sort((a, b) => a.estimatedPriceUsd - b.estimatedPriceUsd).slice(0, 5).map((item) => item.id),
);
const availableIds = ['chain-shimano-hg-9', 'hub-hg-m-6bolt', 'cassette-vg-sports-9-11-42', 'battery-36-xt60', 'controller-36-uart-xt60'];
const popularIds = ['shimano-rd-m3100-sgs', 'motor-bbs02-48', 'motor-surron-lbx', 'frame-surron-light-bee-x', 'chain-pitch-420'];
for (const item of catalog.parts) {
  const buckets = new Set(item.seedBuckets || []);
  if (cheapestIds.has(item.id)) buckets.add('cheapest');
  if (availableIds.includes(item.id)) buckets.add('most_available');
  if (popularIds.includes(item.id)) buckets.add('most_popular');
  item.seedBuckets = [...buckets];
}
writeJson('data/builder/parts.json', catalog);

const rulesFile = readJson('data/builder/rules.json');
const ruleIds = new Set(rulesFile.rules.map((item) => item.id));
for (const item of youthRules) {
  if (!ruleIds.has(item.id)) rulesFile.rules.push(item);
}
writeJson('data/builder/rules.json', rulesFile);
writeJson('data/builder/youth-rules.json', youthRules);

const bikeFiles = [
  'data/builder/bikes/zuzu-bike.json',
  'data/builder/bikes/mid-drive-48.json',
  'data/builder/bikes/hub-motor-48.json',
  'data/builder/bikes/e-dirt-light-bee.json',
  'data/builder/bikes/dirt-ktm-sx-125.json',
];
const bikePrices = {
  'zuzu-bike': [180, ['cheapest', 'most_popular']],
  'mid-drive-48': [900, ['most_available']],
  'hub-motor-48': [640, ['most_available']],
  'e-dirt-light-bee': [4200, ['most_popular']],
  'dirt-ktm-sx-125': [7800, ['most_popular']],
};
const bikesById = {};
for (const rel of bikeFiles) {
  const bike = readJson(rel);
  const [price, buckets] = bikePrices[bike.id] || [500, []];
  Object.assign(bike, seed(price, buckets));
  writeJson(rel, bike);
  bikesById[bike.id] = bike;
}
writeJson('data/builder/bikes/razor-mx650.json', mx650);
bikesById[mx650.id] = mx650;

const mid = bikesById['mid-drive-48'];
const light = bikesById['e-dirt-light-bee'];
const ktm = bikesById['dirt-ktm-sx-125'];
kits.kits = kits.kits.map((kit) => {
  if (kit.id === 'kit-ebike-48-mid-drive') return fillKitFromBike(kit, mid);
  if (kit.id === 'kit-surron-power-brake') return fillKitFromBike(kit, light);
  if (kit.id === 'kit-ktm-sx-125') return fillKitFromBike(kit, ktm);
  return kit;
});
writeJson('data/builder/kits.json', kits);

console.log(`youth parts: ${youthParts.length}`);
console.log(`catalog parts: ${catalog.parts.length}`);
console.log(`rules: ${rulesFile.rules.length}`);
console.log(`kits: ${kits.kits.length}`);
