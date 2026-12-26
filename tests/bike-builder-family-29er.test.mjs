import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkBuild } from '../src/builder/engine.js';
import { validateUpgradeKit } from '../src/builder/kits.js';
import { isAllowedSourceUrl } from '../src/builder/present.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));

const catalog = readJson('data/builder/parts.json');
const rules = readJson('data/builder/rules.json');
const kitsFile = readJson('data/builder/kits.json');
const partsById = new Map(catalog.parts.map((part) => [part.id, part]));

const bikeFiles = [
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
const mx650 = readJson('data/builder/bikes/razor-mx650.json');
const ridge = bikesById.get('ozark-trail-ridge-29');
const ridgePro = bikesById.get('ozark-trail-ridge-pro');
const zilla = bikesById.get('gravity-zilla-29');
const fsx = bikesById.get('gravity-fsx-29');
const twitter = bikesById.get('twitter-mt390');

function findings(result, ruleId, severity) {
  return result.findings.filter((finding) => finding.ruleId === ruleId && (!severity || finding.severity === severity));
}

function isIsoCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

test('family garage bikes and 29er donors are catalogued with provenance', () => {
  assert.equal(bikesById.get('eskute-mini-nova').name, 'Eskute Mini Nova');
  assert.equal(bikesById.get('rawrr-mantis').name, 'Rawrr Mantis');
  assert.equal(ridge.estimatedPriceUsd, 398);
  assert.equal(ridgePro.estimatedPriceUsd, 598);
  assert.equal(twitter.estimatedPriceUsd, 309);
  assert.equal(zilla.estimatedPriceUsd, 149);
  assert.equal(fsx.estimatedPriceUsd, 200);
  for (const bike of bikes) {
    assert.equal(bike.priceStatus, 'seed_estimate');
    assert.equal(bike.checkedAt, '2026-12-26');
    assert.equal(isIsoCalendarDate(bike.checkedAt), true, bike.id);
    assert.match(bike.sourceRef, /^https:\/\//, bike.id);
    assert.equal(isAllowedSourceUrl(bike.sourceRef), true, bike.sourceRef);
    const result = checkBuild(bike, catalog, rules);
    assert.notEqual(result.verdict, 'incompatible', `${bike.id} is incompatible with itself`);
  }
});

test('new conversion parts and kits carry checkedAt and source URLs', () => {
  const ids = [
    'motor-hub-29-qr-135',
    'motor-bbs02-48',
    'motor-bbshd-48',
    'battery-hailong-48',
    'battery-hailong-52',
    'torque-arm-grin-v6',
    'caliper-shimano-br-mt200',
    'frame-ozark-ridge-29',
    'frame-ozark-ridge-pro-29',
    'frame-twitter-mt390',
    'frame-gravity-zilla-29',
    'frame-gravity-fsx-29',
    'frame-rockhopper-sport-29',
    'motor-ec4p-lite-72',
  ];
  for (const id of ids) {
    const part = partsById.get(id);
    assert.ok(part, id);
    assert.equal(isIsoCalendarDate(part.checkedAt), true, id);
    assert.match(part.sourceUrl, /^https:\/\//, id);
    assert.equal(isAllowedSourceUrl(part.sourceUrl), true, part.sourceUrl);
  }
  for (const kitId of [
    'kit-mx650-electro-motor-brakes',
    'kit-29er-mid-drive-bbs02',
    'kit-29er-mid-drive-bbshd',
    'kit-29er-hub-135-qr',
  ]) {
    const kit = kitsFile.kits.find((item) => item.id === kitId);
    assert.ok(kit, kitId);
    assert.equal(kit.checkedAt, '2026-12-26');
    assert.ok(kit.sources.length > 0, kitId);
    for (const url of kit.sources) {
      assert.equal(isAllowedSourceUrl(url), true, url);
    }
  }
});

test('Electro and Co motor and brakes kit is listed for the Razor MX650 and is not incompatible', () => {
  const kit = kitsFile.kits.find((item) => item.id === 'kit-mx650-electro-motor-brakes');
  assert.deepEqual(kit.baseBikeIds, ['razor-mx650']);
  assert.match(kit.name, /Electro & Co Motor & Brakes/);
  const result = validateUpgradeKit(kit, mx650, partsById, rules);
  assert.notEqual(result.status, 'incompatible', (result.blockers || []).join('; '));
});

test('a 135 mm QR hub kit is incompatible on Ridge Pro Boost and passes axle match on Ridge 29', () => {
  const hubOnRidge = checkBuild({
    ...ridge,
    bikeType: 'conversion-hub',
    slots: {
      ...ridge.slots,
      motor: 'motor-hub-29-qr-135',
      torque_arm: 'torque-arm-grin-v6',
      battery: 'battery-hailong-48',
      controller: 'controller-48-uart-xt60',
    },
  }, catalog, rules);
  assert.equal(findings(hubOnRidge, 'hub-135-qr-on-boost', 'incompatible').length, 0);
  assert.equal(findings(hubOnRidge, 'rear-axle-match', 'incompatible').length, 0);

  const hubOnBoost = checkBuild({
    ...ridgePro,
    bikeType: 'conversion-hub',
    slots: {
      ...ridgePro.slots,
      motor: 'motor-hub-29-qr-135',
      torque_arm: 'torque-arm-grin-v6',
      battery: 'battery-hailong-48',
      controller: 'controller-48-uart-xt60',
    },
  }, catalog, rules);
  assert.equal(findings(hubOnBoost, 'hub-135-qr-on-boost', 'incompatible').length, 1);
  assert.equal(hubOnBoost.verdict, 'incompatible');
  assert.match(findings(hubOnBoost, 'hub-135-qr-on-boost')[0].messageAdult, /148 mm Boost/);
});

test('BBS02B and BBSHD mid-drives pass BSA width on both 135 mm QR and Boost 29er frames', () => {
  for (const bike of [ridge, ridgePro]) {
    for (const motor of ['motor-bbs02-48', 'motor-bbshd-48']) {
      const result = checkBuild({
        ...bike,
        bikeType: 'conversion-mid',
        slots: {
          ...bike.slots,
          motor,
          battery: 'battery-hailong-48',
          controller: 'controller-48-uart-xt60',
        },
      }, catalog, rules);
      assert.equal(findings(result, 'mid-drive-bb-shell', 'incompatible').length, 0, `${bike.id} ${motor} shell`);
      assert.equal(findings(result, 'mid-drive-bb-width', 'incompatible').length, 0, `${bike.id} ${motor} width`);
      assert.equal(findings(result, 'hub-135-qr-on-boost', 'incompatible').length, 0, `${bike.id} ${motor} boost hub rule`);
    }
  }
});

test('a downtube Hailong battery warns on Gravity FSX 29 and does not warn on Ridge 29', () => {
  const onFsx = checkBuild({
    ...fsx,
    slots: { ...fsx.slots, battery: 'battery-hailong-48' },
  }, catalog, rules);
  const warning = findings(onFsx, 'fsx29-hailong-triangle', 'warning');
  assert.equal(warning.length, 1);
  assert.match(warning[0].messageAdult, /front triangle/i);
  assert.match(warning[0].fix, /frame-bag|rear-rack|compact pack/i);

  const onRidge = checkBuild({
    ...ridge,
    slots: { ...ridge.slots, battery: 'battery-hailong-48' },
  }, catalog, rules);
  assert.equal(findings(onRidge, 'fsx29-hailong-triangle').length, 0);
});

test('Gravity Zilla 29er flags tires wider than 1.75 in and accepts a 1.75 in tire', () => {
  const stock = checkBuild(zilla, catalog, rules);
  assert.equal(findings(stock, 'zilla-tire-clearance', 'incompatible').length, 0);

  const wide = checkBuild({
    ...zilla,
    slots: { ...zilla.slots, tire: 'tire-29-235' },
  }, catalog, rules);
  const flagged = findings(wide, 'zilla-tire-clearance', 'incompatible');
  assert.equal(flagged.length, 1);
  assert.match(flagged[0].messageAdult, /1\.75/);
  assert.equal(wide.verdict, 'incompatible');
});

test('bare 29er framesets warn that donor components are still needed', () => {
  for (const bike of [twitter, zilla, fsx]) {
    const result = checkBuild(bike, catalog, rules);
    const warning = findings(result, 'bare-frameset-components', 'warning');
    assert.equal(warning.length, 1, bike.id);
    assert.match(warning[0].messageAdult, /wheels, drivetrain, cockpit, and brakes/i);
  }
  const complete = checkBuild(ridge, catalog, rules);
  assert.equal(findings(complete, 'bare-frameset-components').length, 0);
});

test('29er conversion kits are not incompatible with their listed donor bikes', () => {
  const kitIds = ['kit-29er-mid-drive-bbs02', 'kit-29er-mid-drive-bbshd', 'kit-29er-hub-135-qr'];
  for (const kitId of kitIds) {
    const kit = kitsFile.kits.find((item) => item.id === kitId);
    for (const bikeId of kit.baseBikeIds) {
      const bike = bikesById.get(bikeId);
      assert.ok(bike, `${kitId} ${bikeId}`);
      const result = validateUpgradeKit(kit, bike, partsById, rules);
      assert.notEqual(result.status, 'incompatible', `${kitId} on ${bikeId}: ${(result.blockers || []).join('; ')}`);
    }
  }
  const hubKit = kitsFile.kits.find((item) => item.id === 'kit-29er-hub-135-qr');
  assert.equal(hubKit.baseBikeIds.includes('ozark-trail-ridge-pro'), false);
});
