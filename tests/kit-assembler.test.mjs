import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkBuild } from '../src/builder/engine.js';
import {
  assembleKit,
  checkRearAxleFit,
  checkVoltageMatch,
  checkWheelSizeFit,
} from '../src/services/kitAssembler.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const catalog = readJson('data/builder/parts.json');
const rules = readJson('data/builder/rules.json');
const kits = readJson('data/builder/kits.json').kits;
const partsById = new Map(catalog.parts.map((part) => [part.id, part]));
const hubKit = readJson('data/builder/bikes/hub-motor-48.json');
const midKit = readJson('data/builder/bikes/mid-drive-48.json');
const boostFrame = partsById.get('frame-mtb-udh-post-203');
const qrFrame = partsById.get('frame-mtb-standard-post-180');

test('auto-assembly covers every goal tier', () => {
  for (const goal of ['budget_hub', 'sweet_spot_mid_drive', 'high_power_mid_drive', 'ready_upgrade_kit', 'cheapest_complete']) {
    const result = assembleKit({
      catalog,
      rules,
      donor: goal === 'budget_hub' ? hubKit : midKit,
      category: 'e-bike',
      goal,
      kits,
    });
    assert.ok(result.parts.length >= 6, `${goal} assembled too few parts`);
    assert.ok(result.slots.motor, `${goal} missing motor`);
    assert.ok(result.slots.battery, `${goal} missing battery`);
    assert.ok(result.slots.controller, `${goal} missing controller`);
    assert.notEqual(result.verdict, undefined);
  }
});

test('bicycle and dirt categories assemble a complete kit', () => {
  const bike = assembleKit({ catalog, rules, category: 'bicycle', goal: 'cheapest_complete', kits });
  assert.ok(bike.slots.frame);
  assert.ok(bike.slots.cassette);
  assert.ok(bike.slots.brake_caliper);

  const edirt = assembleKit({
    catalog,
    rules,
    donor: readJson('data/builder/bikes/e-dirt-light-bee.json'),
    category: 'e-dirt bike',
    goal: 'ready_upgrade_kit',
    kits,
  });
  assert.ok(edirt.slots.motor);
  assert.ok(edirt.slots.battery);

  const gas = assembleKit({
    catalog,
    rules,
    donor: readJson('data/builder/bikes/dirt-ktm-sx-125.json'),
    category: 'gas dirt bike',
    goal: 'ready_upgrade_kit',
    kits,
  });
  assert.ok(gas.slots.engine);
});

test('Boost 148 mm frame rejects a 135 mm QR hub motor and pivots', () => {
  const hub135 = partsById.get('motor-hub-geared-135');
  const fit = checkRearAxleFit(boostFrame, hub135);
  assert.equal(fit.ok, false);
  assert.match(fit.reason, /135 mm quick-release/);
  assert.match(fit.reason, /Boost 148/);

  const result = assembleKit({
    catalog,
    rules,
    donor: boostFrame.id,
    category: 'e-bike',
    goal: 'budget_hub',
    kits,
  });
  assert.notEqual(result.slots.motor, 'motor-hub-geared-135');
  assert.ok(
    result.slots.motor === 'motor-hub-geared-148' || String(partsById.get(result.slots.motor)?.specs?.motorType) === 'mid-drive',
    `expected Boost hub or mid-drive pivot, got ${result.slots.motor}`,
  );
  assert.ok(result.rejected.some((item) => item.partId === 'motor-hub-geared-135'));
  assert.ok(result.notes.some((note) => /Boost 148|mid-drive|135 mm/i.test(note)));
});

test('QR 135 frame still accepts the matching hub motor for the budget tier', () => {
  const fit = checkRearAxleFit(qrFrame, partsById.get('motor-hub-geared-135'));
  assert.equal(fit.ok, true);
  const result = assembleKit({
    catalog,
    rules,
    donor: qrFrame.id,
    category: 'e-bike',
    goal: 'budget_hub',
    kits,
  });
  assert.equal(result.slots.motor, 'motor-hub-geared-135');
});

test('voltage mismatch is rejected', () => {
  const motor = partsById.get('motor-bbs02-48');
  const battery = partsById.get('battery-36-xt60');
  const controller = partsById.get('controller-48-uart-xt60');
  const check = checkVoltageMatch([motor, battery, controller]);
  assert.equal(check.ok, false);
  assert.match(check.reason, /36 V/);
  assert.match(check.reason, /48 V/);
});

test('bicycle ready and cheapest kits do not re-add crank or hub onto conversion donors', () => {
  for (const goal of ['ready_upgrade_kit', 'cheapest_complete']) {
    const mid = assembleKit({ catalog, rules, donor: midKit, category: 'bicycle', goal, kits });
    assert.notEqual(mid.verdict, 'incompatible', `${goal} mid-drive: ${mid.error}`);
    assert.equal(mid.slots.motor, 'motor-bbs02-48');
    assert.equal(mid.slots.crankset, undefined);
    assert.equal(mid.orderable, true);

    const hub = assembleKit({ catalog, rules, donor: hubKit, category: 'bicycle', goal, kits });
    assert.notEqual(hub.verdict, 'incompatible', `${goal} hub: ${hub.error}`);
    assert.equal(hub.slots.motor, 'motor-hub-geared-135');
    assert.equal(hub.slots.hub, undefined);
    assert.equal(hub.orderable, true);
  }
});

test('family 29er donors get matching seatpost and headset', () => {
  const fsx = assembleKit({
    catalog,
    rules,
    donor: readJson('data/builder/bikes/gravity-fsx-29.json'),
    category: 'bicycle',
    goal: 'cheapest_complete',
    kits,
  });
  assert.equal(fsx.slots.seatpost, 'seatpost-27-2');
  assert.notEqual(fsx.verdict, 'incompatible', fsx.error);

  const zilla = assembleKit({
    catalog,
    rules,
    donor: readJson('data/builder/bikes/gravity-zilla-29.json'),
    category: 'e-bike',
    goal: 'budget_hub',
    kits,
  });
  assert.equal(zilla.slots.seatpost, 'seatpost-27-2');
  assert.notEqual(zilla.verdict, 'incompatible', zilla.error);

  const rockhopper = assembleKit({
    catalog,
    rules,
    donor: readJson('data/builder/bikes/specialized-rockhopper-sport-29.json'),
    category: 'bicycle',
    goal: 'ready_upgrade_kit',
    kits,
  });
  assert.equal(rockhopper.slots.headset, 'headset-integrated-is42');
  assert.notEqual(rockhopper.verdict, 'incompatible', rockhopper.error);
});

test('Eskute Mini Nova keeps its recorded single-sprocket kit and stays orderable', () => {
  const eskute = readJson('data/builder/bikes/eskute-mini-nova.json');
  const recorded = checkBuild(eskute, catalog, rules);
  assert.notEqual(recorded.verdict, 'incompatible');
  for (const category of ['bicycle', 'e-bike', 'e-dirt bike', 'gas dirt bike']) {
    for (const goal of ['budget_hub', 'sweet_spot_mid_drive', 'high_power_mid_drive', 'ready_upgrade_kit', 'cheapest_complete']) {
      const result = assembleKit({ catalog, rules, donor: eskute, category, goal, kits });
      assert.equal(result.orderable, true, `${category} ${goal}: ${result.error}`);
      assert.notEqual(result.verdict, 'incompatible', `${category} ${goal}: ${result.error}`);
      assert.equal(result.slots.motor, 'motor-eskute-nova-mini-48');
      assert.equal(result.slots.chain, 'chain-eskute-nova-mini');
      assert.equal(result.slots.cassette, undefined);
      assert.equal(result.slots.rear_derailleur, undefined);
      assert.equal(result.slots.shifter, undefined);
      assert.ok(result.notes.some((note) => /recorded kit/i.test(note)));
    }
  }
});

test('Zuzu bike motor conversions stay blocked when no compatible motor exists', () => {
  const zuzu = readJson('data/builder/bikes/zuzu-bike.json');
  const result = assembleKit({ catalog, rules, donor: zuzu, category: 'e-bike', goal: 'budget_hub', kits });
  assert.equal(result.orderable, false);
  assert.match(result.error, /No compatible motor was found for this frame/);
});

test('every orderable auto-assembled kit is not incompatible across donors and modes', () => {
  const donors = readdirSync(join(root, 'data/builder/bikes'))
    .filter((name) => name.endsWith('.json'))
    .map((name) => readJson(`data/builder/bikes/${name}`));
  const categories = ['bicycle', 'e-bike', 'e-dirt bike', 'gas dirt bike'];
  const goals = ['budget_hub', 'sweet_spot_mid_drive', 'high_power_mid_drive', 'ready_upgrade_kit', 'cheapest_complete'];
  for (const category of categories) {
    for (const goal of goals) {
      for (const donor of [null, ...donors]) {
        const result = assembleKit({ catalog, rules, donor, category, goal, kits });
        if (result.orderable) {
          assert.notEqual(result.verdict, 'incompatible', `${category} ${goal} ${donor?.id || 'none'}: ${result.error}`);
          assert.ok(result.parts.length > 0);
        } else {
          assert.equal(result.orderable, false);
          assert.ok(result.error || result.notes?.length);
        }
      }
    }
  }
});

test('wheel-size mismatch is rejected', () => {
  const frame = { specs: { wheelSize: '29' } };
  const check = checkWheelSizeFit(frame, '26', { model: '26 in wheel', specs: { wheelSize: '26' } });
  assert.equal(check.ok, false);
  assert.match(check.reason, /29/);

  const result = assembleKit({
    catalog: {
      parts: catalog.parts.map((part) => (
        part.id === 'frame-mtb-standard-post-180'
          ? { ...part, specs: { ...part.specs, wheelSize: '29' } }
          : part
      )),
    },
    rules,
    donor: {
      id: 'wheel-mismatch',
      name: 'Wheel mismatch donor',
      bikeType: 'mountain',
      wheelSize: '26',
      slots: { frame: 'frame-mtb-standard-post-180' },
    },
    category: 'bicycle',
    goal: 'cheapest_complete',
    wheelSize: '26',
    kits,
  });
  assert.equal(result.ok, false);
  assert.match(result.error, /29/);
});
