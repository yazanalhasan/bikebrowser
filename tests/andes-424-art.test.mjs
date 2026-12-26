import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {ART, ACT1_ART} from '../src/game/assets/act1ArtRegistry.js';
import {ASSET_MANIFEST} from '../src/game/assets/assetManifest.js';

const read = file => readFileSync(new URL('../'+file, import.meta.url));
const rows = JSON.parse(read('docs/andes-424.provenance.json'));
const image = name => PNG.sync.read(read('public/game/andes/andes_'+name+'.png'));
const alpha = (im,x,y) => im.data[4*(y*im.width+x)+3];

test('Andes pieces each resolve once through the image loader', () => {
  assert.equal(new Set(rows.map(row=>row.sha256)).size,13);
  for (const r of rows) {
    const key = ART[r.slot];
    assert.equal(key,'andes.'+r.slot);
    const a = ACT1_ART[key];
    assert.deepEqual(ASSET_MANIFEST.images.filter(i=>i.key===key),[{key,path:'/'+a.path}]);
    assert.equal('public/'+a.path,r.target_repo_path);
    assert.equal(r.status,'reference');
    assert.equal(a.anchor, r.slot.startsWith('andes_rack_') ? 'ground':'icon');
    assert.equal(createHash('sha256').update(read(r.target_repo_path)).digest('hex'),r.sha256);
    const im = PNG.sync.read(read(r.target_repo_path));
    assert.deepEqual([im.width,im.height],r.size);
    assert.deepEqual([...new Set(im.data.filter((_,i)=>i%4===3))].sort(),[0,255]);
  }
});

test('ten separate dot positions fit and the sign face stays blank', () => {
  const tray=image('count_tray'), dot=image('count_dot'), sign=image('count_sign');
  const used=new Set();
  for (let i=0;i<10;i++) {
    for (let x=0;x<dot.width;x++) for (let y=0;y<dot.height;y++) {
      const u=16+28*(i%5)+x, v=13+28*Math.floor(i/5)+y;
      const n=u+v*tray.width;
      assert.equal(alpha(tray,u,v),255);
      assert.ok(!used.has(n));
      used.add(n);
    }
  }
  const colors=new Set();
  for(let y=6;y<=38;y++) for(let x=7;x<=56;x++) colors.add(sign.data.readUInt32BE(4*(x+y*sign.width)));
  assert.equal(colors.size,1);
});

test('rack stays aligned at both lower mounting points through all states', () => {
  for(const state of ['cracked','fraying','lashed','repaired']) {
    const im=image('rack_'+state);
    assert.deepEqual([im.width,im.height],[96,64]);
    for(const x of [26,57]) assert.equal(alpha(im,x,63),255);
  }
});
