import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {ACT1_ART,ART} from '../src/game/assets/act1ArtRegistry.js';
import {ASSET_MANIFEST} from '../src/game/assets/assetManifest.js';
import {hasArt,addArt} from '../src/game/assets/act1Art.js';
const read = name=>readFileSync(new URL('../'+name,import.meta.url));
const rows = JSON.parse(read('docs/worlds-381.provenance.json'));
const studies = JSON.parse(read('scripts/art/worlds/studies.json'));
const entries = JSON.parse(read('docs/act1-art-manifest.json')).entries;

test('four card and panorama pairs have verified hashes and safe crops',()=>{
  assert.equal(new Set(rows.map(r=>r.sha256)).size,8);
  for(const world of ['ember_basin','saltglass','tidewarm','glass_moon']){
    for(const kind of ['card','backdrop']){
      const wide=kind==='backdrop';
      const slot=world+'_'+kind;
      const key=ART[slot];
      assert.equal(key,'capstone.worlds.'+slot);
      const r=ACT1_ART[key];
      const row=rows.find(e=>e.slot===slot);
      assert.deepEqual(entries.filter(e=>e.slot===slot),[row]);
      assert.ok(studies[slot].prompts.length);
      assert.equal(row.status,'reference');
      assert.equal(r.anchor,wide?'backdrop':'icon');
      assert.deepEqual(r.safe,wide?[100,0,184,120]:[4,4,72,48]);
      assert.deepEqual(r.focal,wide?[192,72]:[40,34]);
      assert.equal(r.cropsSides,wide);
      assert.equal(r.scale,2);
      assert.equal('public/'+r.path,row.target_repo_path);
      const bytes=read(row.target_repo_path);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);
      const png=PNG.sync.read(bytes);
      assert.deepEqual([png.width,png.height],wide?[384,120]:[80,56]);
      assert.deepEqual([r.width,r.height],row.size);
      for (let i=0;i<png.width*png.height;i++){
        const x=i%png.width,y=Math.floor(i/png.width);
        assert.equal(png.data[i*4+3],255);
        if(x===0 || y===0 || x===png.width-1 || y===png.height-1)
          assert.equal(png.data.readUInt32BE(i*4),0x2a1a14ff);
      }
      assert.deepEqual(ASSET_MANIFEST.images.filter(t=>t.key===key),[{key,path:'/'+r.path}]);
    }
  }
});

test('a missing texture leaves the caller free to use its fallback',()=>{
  for(const {slot} of rows){
    const key=ART[slot];
    const scene={textures:{exists:()=>false}};
    assert.equal(hasArt(scene,key),false);
    assert.equal(addArt(scene,key,0,0),null);
    const item={setOrigin(){},setDepth(){},setScale(s){this.scale=s;}};
    scene.textures.exists=k=>k===key;
    scene.add={image:()=>item};
    assert.equal(addArt(scene,key,0,0,{scale:2}),item);
    assert.equal(item.scale,2);
  }
});
