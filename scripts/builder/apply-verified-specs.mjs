#!/usr/bin/env node
/**
 * Apply verified OEM / manufacturer / vendor specs checked 2026-12-26.
 * Unverified measurements stay null. Seed prices stay estimates.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const writeJson = (rel, data) => writeFileSync(join(root, rel), `${JSON.stringify(data, null, 2)}\n`);

const CHECKED = '2026-12-26';
const catalog = readJson('data/builder/parts.json');
const byId = new Map(catalog.parts.map((part) => [part.id, part]));

function part(id) {
  const item = byId.get(id);
  if (!item) throw new Error(`missing part ${id}`);
  return item;
}

function promote(id, fields) {
  const item = part(id);
  const nextSpecs = fields.specs ? { ...item.specs, ...fields.specs } : item.specs;
  const { specs, ...rest } = fields;
  Object.assign(item, rest);
  item.specs = nextSpecs;
  item.checkedAt = CHECKED;
  return item;
}

const RAZOR = 'https://razor.com/product/mx650-dirt-rocket/';
const RAZOR_MANUAL = 'https://assets.razor.com/m/43b867e9a7ce1195/original/MX500-SX500-MX650-Manual.pdf';
const RAZOR_CHAIN = 'https://monsterscooterparts.com/products/ramxch';
const SURRON = 'https://www.surron.com/lightbee/x';
const SURRON_ROTOR = 'https://shop.sur-ron.com/products/sur-ron-light-bee-front-disc-brake-disc-retrofit-aftermarket-%CF%86203mm-thickness-2mm-mounting-diameter%CF%8644-custom-pattern';
const KTM = 'https://www.ktm.com/language-masters/en/mx-mediainformation/MY22%20KTM%20SX%20Range%20-%20Tech%20Data.pdf';
const KTM_MANUAL = 'https://www.ktmshop.se/bike-manuals/22_3214411_en_OM.pdf';
const NGK = 'https://www.ngk-sparkplugs.jp/ngk/sparkplugs/search/number_list/vx.html';
const BAFANG_MANUAL = 'https://www.bafang-e.com/';
const BAFANG_HUB = 'https://www.bafang-e.com/en/oem-area/components/component/motor/rm-g020250350500ddc';
const SHIMANO_CS = 'https://productinfo.shimano.com/en/product/CS-HG400-9';
const SHIMANO_CHART = 'https://productinfo.shimano.com/pdfs/product/archive/2025-2026_Compatibility_v037_en.pdf';
const SHIMANO_RD = 'https://bike.shimano.com/en-EU/product/component/alivio-m3100/RD-M3100-SGS.html';
const SHIMANO_C731 = 'https://productinfo.shimano.com/en/compatibility/C-731';
const EV_KR5V = 'https://www.electricvelocitypnw.com/products/35-kr5v-chain-sprocket-set';
const DETFAB = 'https://detfab.com/product/adjustable-motor-mount-v2-razor-sx500-mx650-rsf/';
const EANDC = 'https://electroandcompany.com/products/e-c-ultimate-razor-mx-kit';
const PARK_BB = 'https://www.parktool.com/en-us/blog/repair-help/bottom-bracket-standards';
const PARK_AXLE = 'https://www.parktool.com/en-us/blog/repair-help/wheel-removal-and-installation';

// --- Razor MX650 stock ---
promote('youth-frame-razor-mx650', {
  model: 'MX650 steel frame',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'Steel frame, 16 in front / 14 in rear pneumatic tires',
  sourceUrl: RAZOR,
  sourceRef: 'Razor MX650 product page: steel frame, 16 in front and 14 in rear pneumatic tires. Tray millimetres and motor shaft diameter are not published and stay blank.',
  specs: {
    platform: 'razor-mx650',
    motorFamily: 'MY1020',
    shaftDiameterMm: null,
    chainPitch: '25',
    batteryTrayMm: null,
    trayModificationNotes: 'Battery tray millimetres and tab layout are not on the Razor MX650 product page or owner manual. A grown-up measures the tray before any pack upgrade. If a larger pack hits the tabs, the workshop note is: bend battery tray tabs.',
    sharedPlatform: ['razor-mx500', 'razor-sx500', 'razor-rsf650'],
  },
});

promote('motor-razor-my1020-36', {
  model: 'MX650 36 V 650 W chain-driven motor',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'MX650 Motor (36V/650W)',
  sourceUrl: RAZOR_MANUAL,
  sourceRef: 'Razor SX500/MX500/MX650 owner manual parts list: MX650 Motor (36V/650W). Product page: variable speed, high-torque, chain-driven. Shaft diameter is not published and stays blank.',
  specs: {
    motorType: 'youth-e-dirt',
    voltage: 36,
    powerW: 650,
    protocol: 'brushed',
    position: 'bottom',
    motorFamily: 'MY1020',
    shaftDiameterMm: null,
  },
});

promote('battery-razor-mx650-36', {
  model: 'MX650 36 V sealed lead-acid pack, three 12 V 12 Ah',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Battery (3- 12V/12Ah)',
  sourceUrl: RAZOR_MANUAL,
  sourceRef: 'Razor owner manual: Battery (3-12V/12Ah) with fuses. Product page: 36V (three 12V) sealed lead acid. Peak current is not published and stays blank.',
  specs: { voltage: 36, maxCurrent: null, connector: 'razor-36' },
});

promote('controller-razor-mx650-36', {
  model: 'MX650 36 V control module',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'Control Module',
  sourceUrl: RAZOR_MANUAL,
  sourceRef: 'Razor owner manual lists a Control Module. Peak current and harness pinout are not published and stay blank so the stock bike does not fail against itself.',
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
});

promote('throttle-razor-mx650', {
  model: 'MX650 twist-grip throttle',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Twist-grip throttle',
  sourceUrl: RAZOR,
  sourceRef: 'Razor MX650 product page: twist-grip throttle. Plug pinout is not published; the catalog connector stays a teaching label matched to the stock controller.',
  specs: { signal: 'hall', connector: 'razor-3', protocol: 'analog', style: 'twist' },
});

promote('harness-razor-stock', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: RAZOR_MANUAL,
  sourceRef: 'Stock MX650 harness pinout is not published in the Razor owner manual. Teaching labels stay matched to the stock controller so the bike does not fail against itself.',
});

promote('mount-my1020-stock', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: RAZOR_MANUAL,
  sourceRef: 'Stock MX650 motor mount. Razor lists the 36V/650W motor; mount geometry millimetres are not published.',
});

promote('chain-youth-25', {
  brand: 'Razor',
  model: '#25 MX650 replacement chain, Razor W15128190012',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '#25 chain, Razor W15128190012',
  sourceUrl: RAZOR_CHAIN,
  sourceRef: 'Vendor listing for Razor part W15128190012: 132-link #25 chain for MX500, MX650, SX500, and RSF650. Razor product page confirms a chain-driven motor.',
  specs: { speeds: null, chainType: 'standard', pitch: '25' },
});

promote('sprocket-my1020-25', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: RAZOR_CHAIN,
  sourceRef: 'Stock countershaft sprocket uses the #25 chain. Tooth count and shaft diameter are not on the Razor product page and stay unpromoted. Shaft diameter stays blank.',
  specs: { pitch: '25', shaftDiameterMm: null, teeth: null },
});

promote('sprocket-youth-rear-25', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: RAZOR_CHAIN,
  sourceRef: 'Rear sprocket uses the #25 chain. Bolt pattern and tooth count are not published by Razor and stay blank.',
  specs: { pitch: '25', boltPattern: null, teeth: null },
});

// --- Aftermarket MX650 ---
promote('motor-kr5v-brushless-48', {
  brand: 'Kunray',
  model: 'KR5V brushless motor, updated 15 mm shaft',
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  quote: 'KR5V motors with updated 15mm shaft',
  sourceUrl: EV_KR5V,
  sourceRef: 'Electric Velocity #35 KR5V chain and sprocket set: fits KR5V motors with updated 15 mm shaft; does not fit MY1020. Teaching kit voltage stays 48 V. Peak power on this teaching record is not taken from that sprocket page.',
  specs: {
    motorType: 'youth-e-dirt',
    voltage: 48,
    powerW: null,
    protocol: 'fardriver',
    position: 'bottom',
    motorFamily: 'KR5V',
    shaftDiameterMm: 15,
  },
});

promote('sprocket-kr5v-35-15mm', {
  brand: 'Electric Velocity',
  model: '#35 KR5V 15 mm countershaft sprocket',
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  quote: 'Fits KR5V motors with updated 15mm shaft. Does not fit MY1020.',
  sourceUrl: EV_KR5V,
  sourceRef: 'Electric Velocity: #35 KR5V chain and sprocket set fits KR5V motors with updated 15 mm shaft and does not fit MY1020. Kit includes 10-13 tooth sprockets.',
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
});

promote('chain-youth-35', {
  brand: 'Electric Velocity',
  model: '#35 youth upgrade chain',
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  quote: '#35 chain',
  sourceUrl: EV_KR5V,
  sourceRef: 'Electric Velocity #35 KR5V chain and sprocket set includes 1 meter of #35 chain for MX500/650, SX500, and RSF650.',
  specs: { speeds: null, chainType: 'standard', pitch: '35' },
});

promote('sprocket-youth-rear-35', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EV_KR5V,
  sourceRef: '#35 rear sprocket for the KR5V upgrade pitch. Bolt pattern is not published on the vendor page and stays blank.',
  specs: { pitch: '35', boltPattern: null },
});

promote('sprocket-my1020-35', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EV_KR5V,
  sourceRef: 'A #35 sprocket for the stock MY1020 family. Electric Velocity states the 15 mm KR5V #35 sprocket does not fit MY1020. MY1020 shaft diameter stays blank, so fit stays cannot_verify.',
  specs: { pitch: '35', motorFamily: 'MY1020', shaftDiameterMm: null },
});

promote('mount-detfab-mx-adjustable', {
  brand: 'DETFAB',
  model: 'Rev 2 adjustable motor mount, SX500/MX650/MX500/RSF',
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  quote: 'KR5V (SX/RSF ONLY)',
  sourceUrl: DETFAB,
  sourceRef: 'DETFAB Rev 2 adjustable motor mount is listed for Razor SX500, MX650/MX500, and RSF. The same page says KR5V motors do not fit the MX style arm, and MX/RSF bikes may need heat-sink trimming.',
  specs: {
    platform: 'razor-mx-shared',
    motorFamily: 'KR5V',
    heatSinkNotes: 'DETFAB: MX/RSF bikes may require heat-sink trimming. KR5V motors do not fit the MX style arm. The workshop note is: trim heat sink only after a grown-up checks clearance.',
  },
});

promote('controller-fardriver-48-6pin', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EANDC,
  sourceRef: 'FarDriver / Electro & Co controller current, pinout, and 48 V rating stay draft. Electro & Co Ultimate kit is listed as 72 V or 76 V with an EC4P motor, which is not this 48 V teaching record.',
  specs: { maxCurrent: null, powerW: null },
});

promote('battery-youth-48-xt90', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EANDC,
  sourceRef: '48 V teaching pack. Electro & Co Ultimate kit batteries are listed as 72 V. Pack dimensions stay blank so tray fit cannot pass.',
  specs: { maxCurrent: null, lengthMm: null, widthMm: null, heightMm: null },
});

promote('throttle-eandc-hall', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EANDC,
  sourceRef: 'Electro & Co Ultimate kit lists an EMX lite throttle. Plug pinout is not published and stays a teaching label.',
});

promote('harness-eandc-6pin', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: EANDC,
  sourceRef: 'Electro & Co kit lists a wire harness and hall harness. Pin count is not published on the product page and stays a teaching label.',
});

// --- Sur-Ron Light Bee X ---
promote('frame-surron-light-bee-x', {
  model: 'Light Bee X forged aluminum frame',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'Forged aluminium alloy; Front 70/100-19; Rear 3.00-18',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: forged aluminium alloy frame, front 70/100-19 and rear 3.00-18 tires. Axle diameters, hub widths, bay size, rotor maxima, and chainline are not on that page and stay blank.',
  specs: {
    frontRimIn: 19,
    rearRimIn: 18,
    frontAxleDiameterMm: null,
    frontHubWidthMm: null,
    rearAxleDiameterMm: null,
    rearHubWidthMm: null,
    maxTireWidthMm: null,
    chainlineMm: null,
    bayLengthMm: null,
    bayWidthMm: null,
    bayHeightMm: null,
    maxFrontRotorMm: 203,
    maxRearRotorMm: 203,
    frontCaliperMount: null,
    rearCaliperMount: null,
    maxForkTravelMm: null,
    tripleOffsetMm: null,
    shockEyeMm: null,
    shockStrokeMm: null,
    shockMount: null,
    footpegMount: null,
    maxPowerW: 8000,
  },
});

promote('wheel-surron-front-19', {
  brand: 'Sur-Ron',
  model: 'Light Bee X front wheel, 19 in',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Front 70/100-19',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: front tire 70/100-19, so the front rim is 19 in. Axle diameter, hub width, and rim width are not published and stay blank.',
  specs: { position: 'front', axleDiameterMm: null, hubWidthMm: null, rimDiameterIn: 19, rimWidthMm: null, sprocketBoltPattern: null, rotorMount: null },
});

promote('wheel-surron-rear-18', {
  brand: 'Sur-Ron',
  model: 'Light Bee X rear wheel, 18 in',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Rear 3.00-18',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: rear tire 3.00-18, so the rear rim is 18 in. Axle diameter, hub width, rim width, and sprocket bolt pattern are not published and stay blank.',
  specs: { position: 'rear', axleDiameterMm: null, hubWidthMm: null, rimDiameterIn: 18, rimWidthMm: null, sprocketBoltPattern: null, rotorMount: null },
});

promote('tire-surron-front', {
  brand: 'Sur-Ron',
  model: '70/100-19 front tire',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Front 70/100-19 Off-Road',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: Front 70/100-19 Off-Road. Rim-width window is not published and stays blank.',
  specs: { rimDiameterIn: 19, widthMm: 70, rimWidthMinMm: null, rimWidthMaxMm: null },
});

promote('tire-surron-rear', {
  brand: 'Sur-Ron',
  model: '3.00-18 rear tire',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Rear 3.00-18 Off-Road',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: Rear 3.00-18 Off-Road. Width 3.00 in is 76.2 mm. Rim-width window is not published and stays blank.',
  specs: { rimDiameterIn: 18, widthMm: 76.2, rimWidthMinMm: null, rimWidthMaxMm: null },
});

promote('motor-surron-lbx', {
  model: 'Light Bee X PMSM motor, 8000 W maximum',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'PMSM+FOC Sinewave Controller; Maximum Power(Motor) 8000W',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: PMSM motor, FOC sinewave controller, maximum motor power 8000 W. Battery type on the same page is 60 V. Peak current, phase plug, and hall plug are not published and stay blank.',
  specs: {
    motorType: 'e-dirt',
    voltage: 60,
    powerW: 8000,
    protocol: 'surron',
    position: 'bottom',
    peakCurrent: null,
    continuousCurrent: null,
    phaseConnector: null,
    hallConnector: null,
    firmwareLock: null,
    firmwareFamily: null,
    primaryDrive: 'belt',
    countershaftSpline: null,
  },
});

promote('controller-surron-lbx', {
  model: 'Light Bee X FOC sinewave controller',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'PMSM+FOC Sinewave Controller',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: FOC sinewave controller and 60 V battery. Controller current, plugs, and firmware family are not published and stay blank.',
  specs: {
    acceptedVoltages: [60],
    maxCurrent: null,
    peakCurrent: null,
    powerW: 8000,
    batteryConnector: null,
    protocol: 'surron',
    throttleSignal: null,
    throttleConnector: null,
    throttleProtocol: null,
    displayConnector: null,
    pasKind: null,
    pasMagnets: [],
    pasConnector: null,
    brakeSwitch: null,
    brakeConnector: null,
    speedSensor: null,
    speedConnector: null,
    lightVoltage: null,
    lightConnector: null,
    phaseConnector: null,
    hallConnector: null,
    firmwareLock: null,
    firmwareFamily: null,
  },
});

promote('battery-surron-60', {
  model: 'Light Bee X 60 V 40 Ah 21700 pack',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '60V/40Ah 21700 Lithium-ion removable battery pack',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: 60V/40Ah 21700 lithium-ion removable battery pack. BMS current, connector, and pack millimetres are not published and stay blank.',
  specs: {
    voltage: 60,
    maxCurrent: null,
    connector: null,
    lengthMm: null,
    widthMm: null,
    heightMm: null,
    chemistry: 'NMC',
    chargeConnector: null,
  },
});

promote('charger-surron-60', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X page lists a 60 V pack and a 2 hour 20-80% charge time. Charger plug and chemistry pairing stay draft.',
  specs: { voltage: 60, connector: null, chemistry: null },
});

promote('rotor-surron-front-203', {
  brand: 'Sur-Ron',
  model: 'Light Bee 203 mm front brake disc',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Φ203mm front&rear brake discs',
  sourceUrl: SURRON_ROTOR,
  sourceRef: 'Sur-Ron official parts shop: Φ203 mm front and rear brake discs for the Light Bee series, 2 mm thickness.',
  specs: { sizeMm: 203, mount: null },
});

promote('rotor-surron-rear-203', {
  brand: 'Sur-Ron',
  model: 'Light Bee 203 mm rear brake disc',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Φ203mm front&rear brake discs',
  sourceUrl: SURRON_ROTOR,
  sourceRef: 'Sur-Ron official parts shop: Φ203 mm front and rear brake discs for the Light Bee series, 2 mm thickness.',
  specs: { sizeMm: 203, mount: null },
});

promote('fork-surron', {
  model: 'Light Bee X inverted fork, 7.8 in travel',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Inverted coil spring hydraulic front fork/ 7.8in',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: inverted coil spring hydraulic front fork, 7.8 in travel (198 mm). Steerer, offset, and axle diameter are not published and stay blank.',
  specs: { travelMm: 198, steerer: null, offsetMm: null, axleDiameterMm: null },
});

promote('shock-surron', {
  model: 'Light Bee X rear shock, 3.3 in shock travel',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: '3.3/8.3in',
  sourceUrl: SURRON,
  sourceRef: 'Surron Light Bee X page: rear shock/wheel travel 3.3/8.3 in. Eye-to-eye length, mount, and rider window are not published and stay blank.',
  specs: { eyeToEyeMm: null, strokeMm: null, mount: null, minRiderKg: null, maxRiderKg: null },
});

promote('chain-pitch-420', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X official spec page checked 2026-12-26 does not publish secondary chain pitch. 420 stays draft until a Sur-Ron sheet names it.',
});

promote('sprocket-surron-cs', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Countershaft sprocket pitch, spline, chainline, and tooth count are not on the Light Bee X spec page and stay draft.',
  specs: { spline: null, chainlineMm: null, teeth: null },
});

promote('sprocket-surron-rear', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Rear sprocket pitch, bolt pattern, chainline, and tooth count are not on the Light Bee X spec page and stay draft.',
  specs: { boltPattern: null, chainlineMm: null, teeth: null },
});

promote('primary-surron-belt', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: 'https://surron.com/products/primary-transmission-chain-42-links',
  sourceRef: 'Surron Canada lists a Light Bee primary transmission chain as a replacement for the primary belt. Confirm the primary drive on the real bike.',
});

promote('caliper-surron-front', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish caliper mount or brake fluid. Those fields stay blank.',
  specs: { caliperMount: null, fluid: null },
});

promote('caliper-surron-rear', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish caliper mount or brake fluid. Those fields stay blank.',
  specs: { caliperMount: null, fluid: null },
});

promote('stem-surron-fat', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish bar-clamp diameter. Clamp stays blank.',
  specs: { steerer: null, barClampMm: null },
});

promote('bar-fat-28-6', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish handlebar clamp diameter. Clamp stays blank.',
  specs: { clampMm: null },
});

promote('peg-surron', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish footpeg mount. Mount stays blank.',
  specs: { mount: null },
});

promote('throttle-surron', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X page lists a two-stage adjustable throttle curve. Signal and plug are not published and stay blank.',
  specs: { signal: null, connector: null, protocol: null, style: null },
});

promote('display-surron', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish display protocol or plug. Those fields stay blank.',
  specs: { protocol: null, connector: null },
});

promote('brake-sensor-surron', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish brake-switch type or plug. Those fields stay blank.',
  specs: { switchType: null, connector: null, style: null },
});

promote('dcdc-surron-12', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page lists a 60 V pack. DC-DC output voltage is not published and stays blank.',
  specs: { inputVoltage: 60, outputVoltage: null },
});

promote('light-surron-12', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: SURRON,
  sourceRef: 'Light Bee X spec page does not publish light voltage or plug. Those fields stay blank.',
  specs: { voltage: null, connector: null },
});

// --- 2022 KTM 125 SX ---
promote('frame-ktm-sx-125-2022', {
  model: '2022 125 SX frame',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Central double-cradle-type 25CrMo4 steel; 1.60 x 21; 2.15 x 19',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX central double-cradle 25CrMo4 steel frame, 21 in front and 19 in rear rims, 260/220 mm brakes, 22 mm triple-clamp offset, 310 mm front travel. Axle diameters and hub widths are not on that sheet and stay blank.',
  specs: {
    frontRimIn: 21,
    rearRimIn: 19,
    frontAxleDiameterMm: null,
    frontHubWidthMm: null,
    rearAxleDiameterMm: null,
    rearHubWidthMm: null,
    maxTireWidthMm: null,
    chainlineMm: null,
    maxFrontRotorMm: 260,
    maxRearRotorMm: 220,
    frontCaliperMount: null,
    rearCaliperMount: null,
    maxForkTravelMm: 310,
    tripleOffsetMm: 22,
    shockEyeMm: null,
    shockStrokeMm: null,
    shockMount: null,
    footpegMount: null,
    modelYear: 2022,
    engineFamily: 'ktm-sx-125',
    displacementCc: 124.8,
    airbox: 'ktm-sx-125-airbox',
  },
});

promote('engine-ktm-sx-125-2022', {
  model: '2022 125 SX engine, 124.8 cc',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '124.8 cc; Mixture oil lubrication 1:40; NGK BR9 ECMVX',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 124.8 cc 2-stroke, Mikuni TX 38 carburetor, 1:40 premix, 13:51 final drive. Owner manual 3214411en: NGK BR9 ECMVX. NGK VX list: BR9ECMVX is 14 mm thread and 19.0 mm reach. Countershaft spline is not published and stays blank.',
  specs: {
    family: 'ktm-sx-125',
    displacementCc: 124.8,
    stroke: '2',
    induction: 'carb',
    premixRatio: '40:1',
    oilSpec: null,
    plugThread: 'M14x1.25',
    plugReach: 19,
    plugHeat: 'BR9',
    countershaftSpline: null,
    yearMin: 2022,
    yearMax: 2022,
    yearSensitive: true,
  },
});

promote('intake-ktm-sx-carb', {
  model: '2022 125 SX Mikuni TX 38 carburetor',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Mikuni TX 38',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX fuel system Mikuni TX 38.',
  specs: { engineFamily: 'ktm-sx-125', induction: 'carb', yearMin: 2022, yearMax: 2022, yearSensitive: true },
});

promote('exhaust-ktm-sx-2019', {
  model: '2022 125 SX aluminum muffler',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'Muffler Aluminum',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data lists an aluminum muffler on the 125 SX. The 2019-2022 year range is not on that sheet; years stay limited to the verified 2022 model.',
  specs: { engineFamily: 'ktm-sx-125', yearMin: 2022, yearMax: 2022, yearSensitive: true },
});

promote('plastics-ktm-sx-2019', {
  model: '2022 125 SX plastics',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: KTM,
  sourceRef: '2022 125 SX teaching plastics. The MY22 sheet does not publish a plastics year range, so years stay limited to 2022.',
  specs: { engineFamily: 'ktm-sx-125', yearMin: 2022, yearMax: 2022, yearSensitive: true },
});

promote('filter-ktm-sx', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: KTM_MANUAL,
  sourceRef: '2022 125 SX owner manual lists an air filter. Airbox code is a catalog label, not a published millimetre.',
});

promote('plug-br8', {
  brand: 'NGK',
  model: 'BR9ECMVX',
  modelCode: 'BR9ECMVX',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'NGK BR9 ECMVX',
  sourceUrl: KTM_MANUAL,
  sourceRef: '2022 125 SX owner manual: spark plug NGK BR9 ECMVX, electrode gap 0.60 mm. NGK VX list: BR9ECMVX, φ14.0 mm thread, 19.0 mm reach.',
  specs: { thread: 'M14x1.25', reach: 19, heatRange: 'BR9' },
});

promote('fuel-premix-40', {
  brand: 'KTM',
  model: 'Premix 40:1',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '2-stroke engine oil (1:40)',
  sourceUrl: KTM_MANUAL,
  sourceRef: '2022 125 SX owner manual and MY22 technical data: super unleaded mixed with 2-stroke oil at 1:40.',
  specs: { kind: 'premix', premixRatio: '40:1', oilSpec: null },
});

promote('fuel-premix-32', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: KTM,
  sourceRef: '32:1 is not the 2022 KTM 125 SX premix. The MY22 sheet lists 1:40.',
});

promote('wheel-ktm-sx-front-21', {
  model: '2022 SX front wheel, 1.60 x 21',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '1.60 x 21',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: front rim 1.60 x 21 in. 1.60 in is 40.6 mm. Axle diameter and hub width are not on that sheet and stay blank.',
  specs: { position: 'front', axleDiameterMm: null, hubWidthMm: null, rimDiameterIn: 21, rimWidthMm: 40.6, sprocketBoltPattern: null, rotorMount: null },
});

promote('wheel-ktm-sx-rear-19', {
  model: '2022 SX rear wheel, 2.15 x 19',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '2.15 x 19',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: rear rim 2.15 x 19 in. 2.15 in is 54.6 mm. Axle diameter, hub width, and sprocket bolt pattern are not on that sheet and stay blank.',
  specs: { position: 'rear', axleDiameterMm: null, hubWidthMm: null, rimDiameterIn: 19, rimWidthMm: 54.6, sprocketBoltPattern: null, rotorMount: null },
});

promote('tire-ktm-sx-front', {
  model: '80/100-21 front tire',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '80/100-21',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX front tire 80/100-21. Rim-width window is not published and stays blank.',
  specs: { rimDiameterIn: 21, widthMm: 80, rimWidthMinMm: null, rimWidthMaxMm: null },
});

promote('tire-ktm-sx-rear', {
  model: '100/90-19 rear tire',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '100/90-19',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX rear tire 100/90-19. Rim-width window is not published and stays blank.',
  specs: { rimDiameterIn: 19, widthMm: 100, rimWidthMinMm: null, rimWidthMaxMm: null },
});

promote('chain-pitch-520', {
  brand: 'KTM',
  model: '5/8 x 1/4 in chain',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: '5/8 x 1/4"',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: chain 5/8 x 1/4 in, the 520 series.',
  specs: { speeds: null, chainType: 'standard', pitch: 520 },
});

promote('sprocket-ktm-cs', {
  model: '2022 125 SX countershaft sprocket 13T',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'FINAL DRIVE 13:51',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX final drive 13:51, chain 5/8 x 1/4 in. Spline and chainline are not published and stay blank.',
  specs: { position: 'countershaft', pitch: 520, boltPattern: null, spline: null, chainlineMm: null, teeth: 13 },
});

promote('sprocket-ktm-rear', {
  model: '2022 125 SX rear sprocket 51T',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'FINAL DRIVE 13:51',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX final drive 13:51. Rear sprockets available 48, 50, 52. Bolt pattern and chainline are not published and stay blank.',
  specs: { position: 'rear', pitch: 520, boltPattern: null, spline: null, chainlineMm: null, teeth: 51 },
});

promote('rotor-ktm-front-220', {
  model: '260 mm front rotor',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Disc brake 260/220 mm',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX front/rear brakes 260/220 mm. Owner manual lists front brake disc diameter 260 mm. Rotor mount is not published and stays blank.',
  specs: { sizeMm: 260, mount: null },
});

promote('rotor-ktm-rear-200', {
  model: '220 mm rear rotor',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Disc brake 260/220 mm',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: 125 SX front/rear brakes 260/220 mm. Owner manual lists rear brake disc diameter 220 mm. Rotor mount is not published and stays blank.',
  specs: { sizeMm: 220, mount: null },
});

promote('caliper-ktm-front', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Brake fluid DOT 4 / DOT 5.1',
  sourceUrl: KTM_MANUAL,
  sourceRef: '2022 125 SX owner manual: disc brakes and brake fluid DOT 4 / DOT 5.1. Caliper mount is not published and stays blank.',
  specs: { caliperMount: null, fluid: 'dot' },
});

promote('caliper-ktm-rear', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Brake fluid DOT 4 / DOT 5.1',
  sourceUrl: KTM_MANUAL,
  sourceRef: '2022 125 SX owner manual: disc brakes and brake fluid DOT 4 / DOT 5.1. Caliper mount is not published and stays blank.',
  specs: { caliperMount: null, fluid: 'dot' },
});

promote('fork-ktm-sx', {
  model: 'WP XACT 5448 fork, 310 mm travel',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'XACT 48 WP-USD fork, Ø 48 mm; 310 mm; offset 22 mm',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: WP XACT 48 mm USD fork, 310 mm front travel, 22 mm triple-clamp offset. Axle diameter is not published and stays blank.',
  specs: { travelMm: 310, steerer: null, offsetMm: 22, axleDiameterMm: null },
});

promote('shock-ktm-sx', {
  model: 'WP XACT 5750 shock, 300 mm rear travel',
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  quote: 'WP XACT 5750; rear travel 300 mm',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: WP XACT monoshock, 300 mm rear travel. Eye-to-eye, stroke, mount, and rider window are not published and stay blank.',
  specs: { eyeToEyeMm: null, strokeMm: null, mount: null, minRiderKg: null, maxRiderKg: null },
});

promote('stem-ktm-22', {
  model: 'Neken 28/22 mm handlebar clamp',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'Neken, Aluminum Ø 28/22 mm',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 SX technical data: Neken aluminum handlebar Ø 28/22 mm. The clamp diameter is 28 mm.',
  specs: { steerer: null, barClampMm: 28 },
});

promote('bar-22-2', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: KTM,
  sourceRef: '22.2 mm is the outer end of a 28/22 mm bar, not the clamp. Kept as a mismatch fixture.',
});

promote('peg-ktm', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: KTM,
  sourceRef: 'KTM MY22 sheet does not publish footpeg mount. Mount stays blank.',
  specs: { mount: null },
});

// Add a verified 28 mm KTM bar if missing
if (!byId.has('bar-ktm-28')) {
  const bar = {
    years: null,
    reviewStatus: 'approved',
    checkedAt: CHECKED,
    quote: 'Neken, Aluminum Ø 28/22 mm',
    modelCode: null,
    confidenceTier: 'verified_oem',
    estimatedPriceUsd: 35,
    priceStatus: 'seed_estimate',
    seedBuckets: [],
    id: 'bar-ktm-28',
    category: 'handlebar',
    brand: 'Neken',
    model: '28/22 mm aluminum handlebar',
    sourceUrl: KTM,
    specs: { clampMm: 28 },
    sourceRef: 'KTM MY22 SX technical data: Neken aluminum handlebar Ø 28/22 mm. Clamp diameter 28 mm.',
  };
  catalog.parts.push(bar);
  byId.set(bar.id, bar);
}

// --- Bafang / hub / bicycle standards ---
promote('motor-bbs02-48', {
  model: 'BBS02B 48 V 750 W mid-drive, MM G340.750.C',
  modelCode: 'MM G340.750.C',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'controller has a maximum current of 25A; bottom bracket 68-73mm',
  sourceUrl: BAFANG_MANUAL,
  sourceRef: 'Bafang BBS Series Drive System user manual BF-UM-S-M615-1-EN-PRINT: M615 / MM G340.750.C, bottom bracket 68-73 mm, controller maximum current 25 A, battery BMS greater than 25 A. Controller code chart lists BBS02B 48V 750W.',
  specs: {
    bbShells: ['bsa'],
    bbWidths: [68, 73],
    position: 'bottom',
    motorType: 'mid-drive',
    voltage: 48,
    powerW: 750,
    protocol: 'uart',
  },
});

promote('motor-bbs02-36', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: BAFANG_MANUAL,
  sourceRef: 'Bafang BBS manual controller chart: BBS02B 36V 500W is a different controller code from the 48 V 750 W motor. Same BSA 68/73 mm shell family.',
  specs: { voltage: 36, powerW: 500, bbShells: ['bsa'], bbWidths: [68, 73] },
});

promote('controller-48-uart-xt60', {
  model: '48 V controller, 25 A teaching stand-in for BBS02B',
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  quote: 'maximum current of 25A',
  sourceUrl: BAFANG_MANUAL,
  sourceRef: 'Bafang BBS manual: the 48 V 750 W motor controller has a maximum current of 25 A. UART, XT60, and Julet plugs on this teaching controller are catalog labels, not named in that manual.',
  specs: { acceptedVoltages: [48], maxCurrent: 25, powerW: 750 },
});

promote('battery-48-xt60', {
  reviewStatus: 'draft',
  confidenceTier: 'draft',
  sourceUrl: BAFANG_MANUAL,
  sourceRef: 'Bafang BBS manual: battery voltage must match the motor, and BMS current must be greater than 25 A. This teaching pack is not a named OEM battery. Current and connector stay draft.',
  specs: { voltage: 48, maxCurrent: null },
});

promote('motor-hub-geared-135', {
  brand: 'Bafang',
  model: 'H400B RM G020.500 rear hub, 48 V 500 W',
  modelCode: 'RM G020.500.D/DC',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'OLD 138mm; 48 V; 500 W',
  sourceUrl: BAFANG_HUB,
  sourceRef: 'Bafang H400B RM G020.250/350/500.D/DC page: rear motor, 48 V option, 500 W, disc brake, OLD 138 mm. Catalog axle stays qr-135 as the teaching dropout class for a 135 mm frame. Confirm OLD on the real motor.',
  specs: {
    voltage: 48,
    powerW: 500,
    axle: 'qr-135',
    motorType: 'geared-hub',
    position: 'rear',
    freehub: 'hg-m',
    rotorMount: '6-bolt',
  },
});

promote('torque-arm-qr-135', {
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  sourceUrl: PARK_AXLE,
  sourceRef: 'Park Tool wheel removal notes: quick-release rear wheels use a 135 mm-class dropout. A torque arm has to name the same axle as the hub motor.',
});

promote('bb-bsa-shimano-24', {
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  sourceUrl: PARK_BB,
  sourceRef: 'Park Tool bottom-bracket standards: BSA threaded shells are commonly 68 mm or 73 mm, with a 24 mm Shimano spindle on many MTB cranks.',
  specs: { shell: 'bsa', spindle: 'shimano-24', widths: [68, 73] },
});

promote('cassette-shimano-hg400-9-11-36', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  quote: 'CS-HG400-9 11-36T; HG spline M',
  sourceUrl: SHIMANO_CS,
  sourceRef: 'Shimano product page CS-HG400-9: 9 rear speeds, HG 9-speed chain, 11-36T combination, HG spline M.',
});

promote('cassette-shimano-hg400-9-11-34', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CS,
  sourceRef: 'Shimano product page CS-HG400-9 lists the 11-34T combination and HG spline M.',
});

promote('cassette-shimano-hg400-9-11-32', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CS,
  sourceRef: 'Shimano product page CS-HG400-9 lists the 11-32T combination and HG spline M.',
});

promote('shimano-rd-m3100-sgs', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  checkedAt: CHECKED,
  sourceUrl: SHIMANO_RD,
  sourceRef: 'Shimano RD-M3100-SGS product page: total capacity 45T, max low sprocket 36T. Compatibility chart C-437 lists RD-M3100-SGS with 9-speed shifters and CS-HG400-9.',
});

promote('shifter-shimano-alivio-m3100-9', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CHART,
  sourceRef: 'Shimano 2025-2026 compatibility chart C-437 lists SL-M3100-R with RD-M3100-SGS and CS-HG400-9.',
});

promote('shifter-shimano-altus-m370-9', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CHART,
  sourceRef: 'Shimano 2025-2026 compatibility chart C-437 lists SL-M370-R in the 9-speed MTB shifter group.',
});

promote('chain-shimano-hg-9', {
  model: 'CN-HG53 9-speed chain',
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CHART,
  sourceRef: 'Shimano 2025-2026 compatibility chart C-437 lists CN-HG53 as a 9-speed chain for the RD-M3100 / CS-HG400-9 group.',
  specs: { speeds: 9, chainType: 'standard' },
});

promote('lever-shimano-bl-mt200', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CHART,
  sourceRef: 'Shimano 2025-2026 compatibility chart pairs BL-MT200 with BR-MT200. The same chart notes Shimano mineral oil for these hydraulic brakes.',
  specs: { brakeType: 'hydraulic-disc', fluid: 'mineral' },
});

promote('caliper-shimano-br-mt200', {
  reviewStatus: 'approved',
  confidenceTier: 'verified_oem',
  sourceUrl: SHIMANO_CHART,
  sourceRef: 'Shimano 2025-2026 compatibility chart: BR-MT200 is hydraulic, paired with BL-MT200. Mount is listed as Standard in the caliper table.',
  specs: { brakeType: 'hydraulic-disc', fluid: 'mineral', caliperMount: 'post-mount' },
});

promote('hub-hg-m-6bolt', {
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  sourceUrl: SHIMANO_C731,
  sourceRef: 'Shimano C-731: HG spline M is the 10/9/8/7 and MTB 11-speed body, outer length 34.9 mm. This teaching hub uses that freehub standard.',
});

promote('front-hub-qr-100', {
  reviewStatus: 'approved',
  confidenceTier: 'parametric_match',
  sourceUrl: PARK_AXLE,
  sourceRef: 'Park Tool wheel notes: a common front quick-release hub is 100 mm. This teaching hub uses that standard.',
});

writeJson('data/builder/parts.json', catalog);

// --- bikes ---
const mx650 = readJson('data/builder/bikes/razor-mx650.json');
mx650.yearNotes = 'Razor MX650 product page and owner manual checked 2026-12-26. Tray millimetres and shaft diameter stay unverified.';
mx650.note = 'Razor MX650. Official sheet: 36 V three 12 V SLA, 650 W chain-driven motor, 16 in front / 14 in rear tires, dual disc brakes, twist-grip throttle. Tray size, shaft diameter, and controller peak current stay blank. A grown-up confirms the real bike before any upgrade.';
mx650.sourceRef = 'https://razor.com/product/mx650-dirt-rocket/';
mx650.checkedAt = CHECKED;
mx650.confidenceTier = 'verified_oem';
writeJson('data/builder/bikes/razor-mx650.json', mx650);

const lightBee = readJson('data/builder/bikes/e-dirt-light-bee.json');
lightBee.name = 'Sur-Ron Light Bee X';
lightBee.yearNotes = 'Pinned to the current Surron Light Bee X spec page checked 2026-12-26.';
lightBee.note = 'Sur-Ron Light Bee X. Official page: 60 V 40 Ah pack, 8000 W maximum motor power, 70/100-19 front and 3.00-18 rear tires, 7.8 in fork travel. Unpublished fitment numbers stay blank.';
lightBee.sourceRef = SURRON;
lightBee.checkedAt = CHECKED;
lightBee.confidenceTier = 'verified_oem';
writeJson('data/builder/bikes/e-dirt-light-bee.json', lightBee);

const ktm = readJson('data/builder/bikes/dirt-ktm-sx-125.json');
ktm.name = '2022 KTM 125 SX';
ktm.yearNotes = '2022 KTM 125 SX. MY22 technical data and owner manual checked 2026-12-26.';
ktm.note = '2022 KTM 125 SX. Official sheet: 124.8 cc 2-stroke, 1:40 premix, 520 chain, 13/51 gearing, 21/19 wheels, 260/220 mm brakes, WP XACT 48 mm fork, Neken 28/22 mm bars, NGK BR9ECMVX.';
ktm.sourceRef = KTM;
ktm.checkedAt = CHECKED;
ktm.confidenceTier = 'verified_oem';
ktm.slots.handlebar = 'bar-ktm-28';
ktm.slots.fuel = 'fuel-premix-40';
writeJson('data/builder/bikes/dirt-ktm-sx-125.json', ktm);

const mid = readJson('data/builder/bikes/mid-drive-48.json');
mid.note = 'Teaching kit. Bafang BBS02B 48 V 750 W mid-drive, BSA 68/73 mm, 25 A controller maximum. The motor replaces the crank. Unpublished teaching-kit plugs stay draft.';
mid.sourceRef = BAFANG_MANUAL;
mid.checkedAt = CHECKED;
mid.confidenceTier = 'parametric_match';
writeJson('data/builder/bikes/mid-drive-48.json', mid);

const hub = readJson('data/builder/bikes/hub-motor-48.json');
hub.note = 'Teaching kit. Bafang H400B RM G020.500 48 V 500 W geared rear hub, official OLD 138 mm, on a teaching QR 135 frame. Torque arm included.';
hub.sourceRef = BAFANG_HUB;
hub.checkedAt = CHECKED;
hub.confidenceTier = 'parametric_match';
writeJson('data/builder/bikes/hub-motor-48.json', hub);

const zuzu = readJson('data/builder/bikes/zuzu-bike.json');
zuzu.note = 'The rear derailleur model was not recorded. A grown-up needs to read the number stamped on it. The kit name and ASIN identify the cassette, chain, and hanger extender. Shimano 9-speed HG spline M notes are cited. There is no shop link and no price.';
zuzu.sourceRef = SHIMANO_C731;
zuzu.checkedAt = CHECKED;
zuzu.confidenceTier = 'draft';
writeJson('data/builder/bikes/zuzu-bike.json', zuzu);

// --- kits ---
const kitsFile = readJson('data/builder/kits.json');
const kits = Object.fromEntries(kitsFile.kits.map((kit) => [kit.id, kit]));

Object.assign(kits['kit-mx650-brushless-power'], {
  yearNotes: 'Confirm MX650 revision before ordering. DETFAB says the KR5V motor does not fit the MX style arm on its Rev 2 adjustable mount.',
  goal: 'Teaching path from the stock 36 V MX650 toward a KR5V 15 mm shaft and #35 chain. This is not the Electro & Co 72 V EC4P kit.',
  confidenceTier: 'draft',
  sources: [RAZOR, EV_KR5V, DETFAB, EANDC],
  checkedAt: CHECKED,
  safetyNotes: [
    'A parent or grown-up does the wiring.',
    'Disconnect the pack before touching motor or controller plugs.',
    'DETFAB lists KR5V as SX/RSF only on the Rev 2 adjustable mount. Do not treat this kit as an OEM procedure.',
  ],
});

Object.assign(kits['kit-mx650-35-chain'], {
  yearNotes: 'Stock MX650 chain is #25, Razor part W15128190012. A #35 KR5V 15 mm sprocket does not fit MY1020.',
  confidenceTier: 'parametric_match',
  sources: [RAZOR_CHAIN, EV_KR5V],
  checkedAt: CHECKED,
});

Object.assign(kits['kit-bicycle-1x'], {
  yearNotes: 'Zuzu’s rear derailleur model is still unknown.',
  confidenceTier: 'draft',
  sources: [SHIMANO_CHART, SHIMANO_RD, SHIMANO_C731],
  checkedAt: CHECKED,
});

Object.assign(kits['kit-ebike-48-mid-drive'], {
  yearNotes: 'Bottom-bracket shell and width must be confirmed on the donor bike. Bafang lists 68-73 mm.',
  goal: 'Convert a bicycle with a Bafang BBS02B 48 V 750 W mid-drive.',
  confidenceTier: 'parametric_match',
  sources: [BAFANG_MANUAL, SHIMANO_CHART, SHIMANO_RD],
  checkedAt: CHECKED,
});

Object.assign(kits['kit-surron-power-brake'], {
  yearNotes: 'Pinned to the current Light Bee X spec page. Unpublished fitment numbers stay blank.',
  goal: 'Keep the Light Bee X power and brake parts together as one kit.',
  confidenceTier: 'draft',
  sources: [SURRON, SURRON_ROTOR],
  checkedAt: CHECKED,
});

Object.assign(kits['kit-ktm-sx-125'], {
  yearNotes: '2022 KTM 125 SX. Premix is 1:40. Spark plug is NGK BR9ECMVX.',
  goal: 'Keep the 2022 125 SX engine, intake, exhaust, and 40:1 premix together.',
  parts: kits['kit-ktm-sx-125'].parts.map((id) => {
    if (id === 'fuel-premix-32') return 'fuel-premix-40';
    if (id === 'bar-22-2') return 'bar-ktm-28';
    return id;
  }),
  safetyNotes: [
    'A 2-stroke needs premix. Do not run straight gasoline.',
    '2022 KTM 125 SX premix is 1:40. Confirm the current KTM sheet before mixing.',
  ],
  confidenceTier: 'parametric_match',
  sources: [KTM, KTM_MANUAL, NGK],
  checkedAt: CHECKED,
  slots: {
    ...kits['kit-ktm-sx-125'].slots,
    fuel: 'fuel-premix-40',
    handlebar: 'bar-ktm-28',
  },
});

writeJson('data/builder/kits.json', kitsFile);
console.log('updated', catalog.parts.length, 'parts');
