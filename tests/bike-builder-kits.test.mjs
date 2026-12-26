import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkBuild } from '../src/builder/engine.js';
import { validateUpgradeKit } from '../src/builder/kits.js';
import { selectRuleInputs } from '../src/compatibility/pairing.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));

const catalog = readJson('data/builder/parts.json');
const rules = readJson('data/builder/rules.json');
const youthRules = readJson('data/builder/youth-rules.json');
const kitsFile = readJson('data/builder/kits.json');
const mx650 = readJson('data/builder/bikes/razor-mx650.json');
const midDrive = readJson('data/builder/bikes/mid-drive-48.json');
const partsById = new Map(catalog.parts.map((part) => [part.id, part]));

function findings(result, ruleId, severity) {
  return result.findings.filter((finding) => finding.ruleId === ruleId && (!severity || finding.severity === severity));
}

test('pairing keeps the voltage rule on the battery, not the motor', () => {
  const items = [
    { category: 'motor', specs: { voltage: 48, power: 750 } },
    { category: 'controller', specs: { voltage: 36, power: 500, maxCurrent: 15 } },
    { category: 'battery', specs: { voltage: 36, maxCurrent: 20 } },
  ];
  const voltage = selectRuleInputs('battery-controller', items);
  const motor = selectRuleInputs('motor-controller', items);
  assert.equal(voltage.a.category, 'battery');
  assert.equal(motor.a.category, 'motor');
});

test('compatibility engine fails closed on missing voltage instead of passing', () => {
  const rulesSource = readFileSync(join(root, 'src/compatibility/rules.ts'), 'utf8');
  const engineSource = readFileSync(join(root, 'src/compatibility/engine.ts'), 'utf8');
  assert.match(engineSource, /selectRuleInputs/);
  assert.match(rulesSource, /Missing data does not pass/);
  assert.doesNotMatch(rulesSource, /if \(!battery\?\.specs\?\.voltage \|\| !controller\?\.specs\?\.voltage\) return null/);
});

test('every youth rule is checked in with the same text in rules.json', () => {
  const byId = new Map(rules.rules.map((rule) => [rule.id, rule]));
  for (const rule of youthRules) {
    assert.deepEqual(byId.get(rule.id), rule, rule.id);
  }
});

test('Razor MX650 is a youth-edirt base bike with shared-platform links', () => {
  assert.equal(mx650.bikeType, 'youth-edirt');
  assert.deepEqual(mx650.sharedPlatform, ['razor-mx500', 'razor-sx500', 'razor-rsf650']);
  assert.equal(mx650.priceStatus, 'seed_estimate');
  const frame = partsById.get(mx650.slots.youth_frame);
  assert.equal(frame.specs.batteryTrayMm, null);
  assert.match(frame.specs.trayModificationNotes, /bend battery tray tabs/);
});

test('a #35 KR5V 15mm sprocket is incompatible on the stock MY1020 motor', () => {
  const result = checkBuild(
    { ...mx650, slots: { ...mx650.slots, countershaft_sprocket: 'sprocket-kr5v-35-15mm' } },
    catalog,
    rules,
  );
  assert.equal(findings(result, 'youth-sprocket-motor-family', 'incompatible').length, 1);
  assert.equal(result.verdict, 'incompatible');
});

test('a blank shaft diameter fails closed instead of passing', () => {
  const result = checkBuild(
    {
      ...mx650,
      slots: {
        ...mx650.slots,
        motor: 'motor-kr5v-brushless-48',
        countershaft_sprocket: 'sprocket-kr5v-blank-shaft',
        motor_mount: 'mount-detfab-mx-adjustable',
      },
    },
    catalog,
    rules,
  );
  assert.equal(findings(result, 'youth-sprocket-shaft', 'cannot_verify').length, 1);
  assert.notEqual(result.verdict, 'compatible');
});

test('36 V MX650 battery does not match a 48 V controller', () => {
  const result = checkBuild(
    { ...mx650, slots: { ...mx650.slots, controller: 'controller-fardriver-48-6pin' } },
    catalog,
    rules,
  );
  assert.ok(findings(result, 'youth-voltage-battery-controller', 'incompatible').length >= 1
    || findings(result, 'battery-controller-voltage', 'incompatible').length >= 1);
});

test('validateUpgradeKit needs verification for draft MX650 kits', () => {
  const kit = kitsFile.kits.find((item) => item.id === 'kit-mx650-brushless-power');
  const result = validateUpgradeKit(kit, mx650, partsById, rules);
  assert.equal(result.status, 'needs_verification');
  assert.equal(result.label, 'Needs Verification');
  assert.ok(result.reasons.length > 0);
});

test('validateUpgradeKit rejects an incompatible KR5V sprocket kit on MY1020', () => {
  const kit = {
    ...kitsFile.kits.find((item) => item.id === 'kit-mx650-35-chain'),
    parts: ['chain-youth-35', 'sprocket-kr5v-35-15mm', 'sprocket-youth-rear-35'],
    slots: {
      chain: 'chain-youth-35',
      countershaft_sprocket: 'sprocket-kr5v-35-15mm',
      rear_sprocket: 'sprocket-youth-rear-35',
    },
  };
  const result = validateUpgradeKit(kit, mx650, partsById, rules);
  assert.equal(result.status, 'incompatible');
  assert.equal(result.label, 'Incompatible');
  assert.ok(result.blockers.some((item) => /KR5V|motor family|sprocket/i.test(item)));
});

test('validateUpgradeKit can pass when every part is approved and rules pass', () => {
  const approvedParts = [
    { id: 'hub-ok', category: 'hub', brand: 'T', model: 'Hub', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'cassette-ok', category: 'cassette', brand: 'T', model: 'Cassette', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'chain-ok', category: 'chain', brand: 'T', model: 'Chain', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'rd-ok', category: 'rear_derailleur', brand: 'T', model: 'RD', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'shifter-ok', category: 'shifter', brand: 'T', model: 'Shifter', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'crank-ok', category: 'crankset', brand: 'T', model: 'Crank', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
    { id: 'frame-ok', category: 'frame', brand: 'T', model: 'Frame', reviewStatus: 'approved', specs: {}, sourceUrl: 'https://example.com', sourceRef: 't', checkedAt: '2026-12-26' },
  ];
  const bike = {
    id: 'approved-bike',
    name: 'Approved teaching bike',
    bikeType: 'mountain',
    slots: {
      hub: 'hub-ok',
      cassette: 'cassette-ok',
      chain: 'chain-ok',
      rear_derailleur: 'rd-ok',
      shifter: 'shifter-ok',
      crankset: 'crank-ok',
      frame: 'frame-ok',
    },
  };
  const kit = {
    id: 'kit-approved',
    name: 'Approved kit',
    baseBikeIds: ['approved-bike'],
    parts: Object.values(bike.slots),
    requiredAdapters: [],
    slots: bike.slots,
    confidenceTier: 'verified_oem',
  };
  const result = validateUpgradeKit(kit, bike, approvedParts, []);
  assert.equal(result.status, 'verified_compatible');
  assert.equal(result.label, 'Verified Compatible');
});

test('stock MX650 current ratings stay blank so the bike does not fail against itself', () => {
  assert.equal(partsById.get('battery-razor-mx650-36').specs.maxCurrent, null);
  assert.equal(partsById.get('controller-razor-mx650-36').specs.maxCurrent, null);
  const result = checkBuild(mx650, catalog, rules);
  assert.equal(findings(result, 'battery-current-covers-controller', 'incompatible').length, 0);
  assert.notEqual(result.verdict, 'incompatible');
});

test('every base bike and starter kit is not incompatible with its listed base bike', () => {
  const bikeFiles = [
    'data/builder/bikes/zuzu-bike.json',
    'data/builder/bikes/mid-drive-48.json',
    'data/builder/bikes/hub-motor-48.json',
    'data/builder/bikes/e-dirt-light-bee.json',
    'data/builder/bikes/dirt-ktm-sx-125.json',
    'data/builder/bikes/razor-mx650.json',
    'data/builder/bikes/eskute-mini-nova.json',
    'data/builder/bikes/rawrr-mantis.json',
    'data/builder/bikes/ozark-trail-ridge-29.json',
    'data/builder/bikes/specialized-rockhopper-sport-29.json',
    'data/builder/bikes/twitter-mt390.json',
    'data/builder/bikes/gravity-zilla-29.json',
    'data/builder/bikes/gravity-fsx-29.json',
    'data/builder/bikes/ozark-trail-ridge-pro.json',
  ];
  const bikes = bikeFiles.map((rel) => readJson(rel));
  const bikesById = new Map(bikes.map((bike) => [bike.id, bike]));

  for (const bike of bikes) {
    const result = checkBuild(bike, catalog, rules);
    assert.notEqual(result.verdict, 'incompatible', `${bike.id} is incompatible with itself`);
  }

  for (const kit of kitsFile.kits) {
    assert.ok(Array.isArray(kit.baseBikeIds) && kit.baseBikeIds.length > 0, kit.id);
    for (const bikeId of kit.baseBikeIds) {
      const bike = bikesById.get(bikeId);
      assert.ok(bike, `${kit.id} lists unknown base bike ${bikeId}`);
      const result = validateUpgradeKit(kit, bike, partsById, rules);
      assert.notEqual(result.status, 'incompatible', `${kit.id} is incompatible with ${bikeId}: ${(result.blockers || []).join('; ')}`);
    }
  }
});

function isIsoCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

test('every approved or verified_oem record has a sourceRef and checkedAt', () => {
  assert.equal(isIsoCalendarDate('2026-13-45'), false);
  assert.equal(isIsoCalendarDate('2026-02-29'), false);
  assert.equal(isIsoCalendarDate('2026-12-26'), true);
  for (const part of catalog.parts) {
    if (part.reviewStatus === 'approved' || part.confidenceTier === 'verified_oem') {
      assert.equal(typeof part.sourceRef, 'string', part.id);
      assert.match(part.sourceRef, /\S/, part.id);
      assert.equal(isIsoCalendarDate(part.checkedAt), true, `${part.id} checkedAt ${part.checkedAt}`);
    }
  }
  for (const kit of kitsFile.kits) {
    if (kit.confidenceTier === 'verified_oem' || kit.confidenceTier === 'parametric_match') {
      assert.ok(Array.isArray(kit.sources) && kit.sources.length > 0, kit.id);
      assert.equal(isIsoCalendarDate(kit.checkedAt), true, `${kit.id} checkedAt ${kit.checkedAt}`);
      assert.equal(kit.checkedAt, '2026-12-26', kit.id);
    }
  }
});

test('known incompatible swaps still fail closed', () => {
  const voltage = checkBuild(
    { ...mx650, slots: { ...mx650.slots, controller: 'controller-fardriver-48-6pin' } },
    catalog,
    rules,
  );
  assert.ok(findings(voltage, 'youth-voltage-battery-controller', 'incompatible').length >= 1
    || findings(voltage, 'battery-controller-voltage', 'incompatible').length >= 1);

  const freehub = checkBuild({
    bikeType: 'mountain',
    wheelSize: '26',
    slots: {
      hub: 'hub-hg-m-6bolt',
      cassette: 'cassette-shimano-m6100-10-51',
      chain: 'chain-shimano-hg-12',
      rear_derailleur: 'shimano-rd-m6100-sgs',
      shifter: 'shifter-shimano-slx-m7100-12',
      crankset: 'crank-1x-32',
      hanger_extender: 'extender-vg-sports',
      frame: 'frame-mtb-standard-post-180',
    },
  }, catalog, rules);
  assert.equal(findings(freehub, 'cassette-freehub-driver', 'incompatible').length, 1);

  const pull = checkBuild({
    bikeType: 'mountain',
    wheelSize: '26',
    slots: {
      hub: 'hub-xd-6bolt',
      cassette: 'cassette-sram-gx-10-52',
      chain: 'chain-sram-eagle-12',
      rear_derailleur: 'sram-rd-gx-eagle',
      shifter: 'shifter-shimano-slx-m7100-12',
      crankset: 'crank-sram-gx-32',
      frame: 'frame-mtb-standard-post-180',
    },
  }, catalog, rules);
  assert.equal(findings(pull, 'actuation-family', 'incompatible').length, 1);
});

test('starter kits cover all five tiers and seed prices stay estimates', () => {
  assert.ok(kitsFile.kits.length >= 6);
  const ids = kitsFile.kits.map((kit) => kit.id);
  assert.ok(ids.includes('kit-mx650-brushless-power'));
  assert.ok(ids.includes('kit-mx650-35-chain'));
  assert.ok(ids.includes('kit-bicycle-1x'));
  assert.ok(ids.includes('kit-ebike-48-mid-drive'));
  assert.ok(ids.includes('kit-surron-power-brake'));
  assert.ok(ids.includes('kit-ktm-sx-125'));
  assert.ok(ids.includes('kit-mx650-electro-motor-brakes'));
  assert.ok(ids.includes('kit-29er-mid-drive-bbs02'));
  assert.ok(ids.includes('kit-29er-hub-135-qr'));
  for (const kit of kitsFile.kits) {
    assert.equal(kit.priceStatus, 'seed_estimate');
    assert.ok(Array.isArray(kit.seedBuckets));
  }
});
