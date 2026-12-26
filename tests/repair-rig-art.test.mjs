import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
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

// A pixel of a backdrop in the 480x270 grid shops.py draws on.
async function backdrop(room) {
  const { data, info } = await sharp(new URL(`../public/game/rigs/workshop_${room}.png`, import.meta.url)
    .pathname.replace(/^\/(\w:)/, '$1')).raw().toBuffer({ resolveWithObject: true });
  return (x, y) => {
    const at = (y * 4 * info.width + x * 4) * info.channels;
    return '#' + data.subarray(at, at + 3).toString('hex');
  };
}

// The repaint once turned these shades into lettered signboards with no light.
test('hangar lamps are the authored plain shade with a lit glow', async () => {
  const px = await backdrop('airplane');
  for (const x of [80, 240, 400]) {
    for (let u = -18; u <= 18; u++) {
      for (let y = 12; y <= 18; y++) assert.equal(px(x + u, y), '#d78440', `shade ${x + u},${y}`);
    }
    for (let u = -23; u <= 22; u++) assert.equal(px(x + u, 22), '#ffd77c', `glow ${x + u},22`);
  }
});

// Repainted grey with turrets and a barrel, the parked cars read as armour.
test('salt-flat window shows the authored teal cars under an empty sky', async () => {
  const px = await backdrop('car');
  for (const x of [236, 398]) assert.equal(px(x, 74), '#3f8c9c', `car body ${x}`);
  assert.equal(px(86, 74), '#3f8c9c', 'car body 86');
  // Only sky, sun and far hills above the roofs: no turret, no gun.
  const scenery = ['#e9956b', '#ffe8a1', '#6f9a8c', '#55806f'];
  for (let y = 40; y <= 61; y++) {
    for (let x = 62; x <= 417; x++) assert.ok(scenery.includes(px(x, y)), `sky ${x},${y} ${px(x, y)}`);
  }
});

test('asking for a rig picture that does not exist fails loudly', () => {
  assert.throws(() => rigArtLoads('bicycle', ['flat_tyre']), /rig_flat_tyre/);
  assert.throws(() => rigArtLoads('tram', []), /workshop_tram/);
});
