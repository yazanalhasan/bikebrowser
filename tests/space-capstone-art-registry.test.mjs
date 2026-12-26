import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {GENE_MODULES} from '../src/renderer/game/data/geneModules.js';
import {ART,ACT1_ART} from '../src/game/assets/act1ArtRegistry.js';
import {ASSET_MANIFEST} from '../src/game/assets/assetManifest.js';
import {hasArt,addArt} from '../src/game/assets/act1Art.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const rows=JSON.parse(read('docs/modules-382.provenance.json'));
const manifest=JSON.parse(read('docs/act1-art-manifest.json')).entries;
const ties={andes:'6d28d9',turkish:'dc2626',persian:'1e40af',arabian:'d4a017',swahili:'059669',chinese:'b91c1c'};
const sizes={seal_badge:[32,32],generation_strip:[176,12],population_alive:[6,6],population_lost:[6,6],
  containment_diagram:[176,96],generation_marker:[10,10],diversity_meter:[88,12]};
test('CAP-A2 registration, fallback, safe areas and hard edges',()=>{
  assert.equal(rows.length,15);
  assert.equal(new Set(rows.map(r=>r.sha256)).size,15);
  for(const r of rows){
    const key=ART[r.slot];
    assert.equal(key,'capstone.modules.'+r.slot);
    const a=ACT1_ART[key];
    assert.deepEqual(manifest.filter(m=>m.slot===r.slot),[r]);
    assert.deepEqual(ASSET_MANIFEST.images.filter(i=>i.key===key),[{key,path:'/'+a.path}]);
    const bytes=read('public/'+a.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);
    const {width,height,data}=PNG.sync.read(bytes);
    assert.deepEqual([width,height],sizes[r.slot]??[24,24]);
    assert.deepEqual([a.width,a.height,a.scale,a.anchor,a.cropsSides],[width,height,2,'icon',false]);
    const [x,y,w,h]=a.safe;
    for(let i=0;i<width*height;i++) if(data[4*i+3]){
      assert.equal(data[4*i+3],255);
      assert.ok(i%width>=x && i%width<x+w && Math.floor(i/width)>=y && Math.floor(i/width)<y+h,r.slot);
    }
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
test('eight current module IDs have different silhouettes independent of region frames',()=>{
  const shapes=new Set();
  for(const {id,regionId} of GENE_MODULES){
    const {data}=PNG.sync.read(read('public/'+ACT1_ART[ART['module_'+id]].path));
    const pixel=(x,y)=>data.subarray(4*(y*24+x),4*(y*24+x)+3).toString('hex');
    assert.equal(pixel(2,10),ties[regionId]);
    let shape='';
    for(let y=5;y<19;y++)for(let x=5;x<19;x++)shape+=pixel(x,y)==='222332'?'0':'1';
    shapes.add(shape);
  }
  assert.equal(shapes.size,8);
});
