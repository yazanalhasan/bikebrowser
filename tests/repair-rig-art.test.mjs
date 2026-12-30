import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ART, ACT1_ART, rigArtLoads } from '../src/game/assets/act1ArtRegistry.js';
import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';

const rooms = {
  bicycle: 'flat_tire brakes true_wheel',
  ebike: 'battery_swap cargo_rack brake_cable',
  motorcycle: 'air_filter chain_tension bleed_brakes',
  car: 'coolant brake_pads ev_conversion',
  dhow: 'caulk sail hull_patch',
  motorboat: 'outboard propeller fuel_service',
  airplane: 'tire_brake wing_patch oil_change',
  spaceship: 'heat_tile propellant_line life_support',
};
const read = path => readFileSync(new URL('../' + path, import.meta.url));
const entries = JSON.parse(read('docs/repair-rig-art.provenance.json'));
test('eight repair workshops each have three unique, registered station illustrations', () => {
  const slots = Object.entries(rooms).flatMap(([room, ids]) =>
    ['workshop_' + room, ...ids.split(' ').map(id => 'rig_' + id)]);
  assert.deepEqual(entries.map(e => e.slot).sort(), slots.sort());
  assert.equal(new Set(entries.map(e => e.sha256)).size, 32);
  for (const e of entries) {
    const key = ART[e.slot];
    assert.equal(key, 'rigs.' + e.slot);
    const art = ACT1_ART[key];
    const shop = e.slot.startsWith('workshop_');
    assert.equal(art.anchor, shop ? 'backdrop' : 'ground');
    assert.equal('public/' + art.path, e.target_repo_path);
    const bytes = read(e.target_repo_path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), e.sha256);
    const size = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    assert.deepEqual(size, [art.width, art.height]);
    if (shop) assert.deepEqual(size, [1920, 1080]);
    else assert.equal(bytes[25], 6, e.slot + ' requires RGBA');
  }
});

test('rig art is not loaded at boot; each workshop asks for its own four images', () => {
  assert.deepEqual(ASSET_MANIFEST.images.filter(im => im.key.startsWith('rigs.')), []);
  for (const [room, ids] of Object.entries(rooms)) {
    const slots = ['workshop_' + room, ...ids.split(' ').map(id => 'rig_' + id)];
    assert.deepEqual(rigArtLoads(room, ids.split(' ')),
      slots.map(slot => ({key: 'rigs.' + slot, path: '/game/rigs/' + slot + '.png'})));
  }
});
