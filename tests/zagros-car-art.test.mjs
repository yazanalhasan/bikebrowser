import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { ART, ACT1_ART } from '../src/game/assets/act1ArtRegistry.js';
import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';
import { DESERT_CAR_FRAMES as frames, DESERT_CAR_ICONS as icons,
  DESERT_CAR_UPGRADES as bits, DESERT_CAR_ROADS as roads, TEMPERATURE_GAUGES as gauges }
  from '../src/renderer/game/data/zagrosCarArt.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const rows = JSON.parse(read('docs/zagros-car.provenance.json'));
const manifest = JSON.parse(read('docs/act1-art-manifest.json')).entries;
const gates = JSON.parse(read('docs/zagros-car.gates.json'));
const slots = [...frames, ...Object.values(icons), ...roads, ...Object.values(gauges)];

test('Every car, part, dial and road is registered once and matches its source', () => {
  assert.equal(rows.length, 28);
  assert.equal(new Set(slots).size, 28);
  for (const slot of slots) {
    const path = 'game/zagros/' + slot + '.png';
    const entries = manifest.filter(r => r.slot === slot);
    const row = rows.find(r => r.slot === slot);
    assert.deepEqual(entries, [row]);
    assert.equal(row.status, 'reference');
    assert.equal(row.origin, 'authored');
    assert.equal(row.target_repo_path, 'public/' + path);
    assert.equal(createHash('sha256').update(read(row.target_repo_path)).digest('hex'), row.sha256);
    assert.equal(ART[slot], 'zagros.' + slot);
    const record = ACT1_ART[ART[slot]];
    assert.deepEqual([record.width,record.height], row.size);
    assert.equal(record.anchor, row.anchor_hint);
    assert.ok(ASSET_MANIFEST.images.some(i => i.key === ART[slot] && i.path === '/' + path));
    if (!roads.includes(slot)) {
      assert.ok(Object.values(gates[slot + '.png']).every(n => n === 0),slot);
    }
  }
});

test('All 16 equipment combinations keep a common wheel baseline and clear border', () => {
  assert.equal(frames[0], 'desert_car');
  assert.equal(frames[15], 'desert_car_full');
  for (const [key, bit] of Object.entries(bits)) {
    assert.equal(frames[bit], 'desert_car_' + key);
    assert.equal(icons[key], 'desert_' + key);
  }
  const hashes = new Set();
  for (const [mask, key] of frames.entries()) {
    const row = rows.find(r => r.slot === key);
    assert.equal(row.provenance.mask, mask);
    const {data, width, height} = PNG.sync.read(read(row.target_repo_path));
    assert.deepEqual([width,height],[160,112]);
    hashes.add(createHash('sha256').update(data).digest('hex'));
    let bottom = 0, rear = 0, front = 0;
    for (let i=0;i<width*height;i++) {
      const a = data[4*i+3];
      if (!a) continue;
      assert.equal(a,255);
      const x=i%width, y=Math.floor(i/width);
      assert.ok(x>0 && x<width-1 && y>0 && y<height-1, key);
      bottom=Math.max(bottom,y);
      if (x>=29 && x<=51) rear=Math.max(rear,y);
      if (x>=97 && x<=119) front=Math.max(front,y);
    }
    assert.equal(bottom,106,key);
    assert.equal(Math.max(rear,front),bottom,key+' must stand on its tyres');
    assert.ok(Math.abs(front-rear)<=2,key+' contacts: rear '+rear+', front '+front);
  }
  assert.equal(hashes.size,16);
});

test('Roads are opaque 16:9 scenes and gauge positions are distinct', () => {
  for (const key of roads) {
    const {width,height,data} = PNG.sync.read(read('public/game/zagros/'+key+'.png'));
    assert.deepEqual([width,height],[1920,1080]);
    for (let i=3;i<data.length;i+=4) if (data[i] !== 255) assert.fail(key);
  }
  const faces = rows.filter(r => Object.values(gauges).includes(r.slot));
  assert.equal(new Set(faces.map(r => r.sha256)).size,4);
  for (const r of faces) assert.deepEqual(r.size,[128,80]);
});
