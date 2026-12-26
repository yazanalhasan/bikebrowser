import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {ART,ACT1_ART} from '../src/game/assets/act1ArtRegistry.js';
import {ASSET_MANIFEST} from '../src/game/assets/assetManifest.js';

test('trail art has unique preload keys, dimensions, provenance and hard edges',()=>{
  const records=JSON.parse(readFileSync('docs/turkish-469.provenance.json','utf8'));
  assert.equal(records.length,29);
  const hashes=new Set();
  for(const r of records){
    const key='turkish.'+r.slot;
    assert.equal(ART[r.slot],key);
    const a=ACT1_ART[key];
    assert.deepEqual(ASSET_MANIFEST.images.filter(i=>i.key===key),[{key,path:'/'+a.path}]);
    assert.equal('public/'+a.path,r.target_repo_path);
    const bytes=readFileSync(r.target_repo_path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);
    hashes.add(r.sha256);
    const {width,height,data}=PNG.sync.read(bytes);
    assert.deepEqual([width,height],[a.width,a.height]);
    assert.equal(a.anchor,r.anchor_hint);
    const backdrop=r.slot.startsWith('turkish_valley_');
    if(backdrop) assert.deepEqual([width,height],[480,270]);
    for(let i=3;i<data.length;i+=4){
      if(data[i]!==255 && (backdrop || data[i]!==0)) assert.fail(r.slot+' alpha');
    }
  }
  assert.equal(hashes.size,29);
});

test('all four trail upgrades stack without moving or clipping the motorcycle',()=>{
  const names={0:'',1:'_fuel_tank',2:'_knobby_tires',4:'_windshield',8:'_tool_roll',15:'_full'};
  const frames=Array.from({length:16},(_,m)=>{
    const a=ACT1_ART[ART['trail_motorcycle'+(names[m]??'_'+String(m).padStart(2,'0'))]];
    assert.deepEqual([a.width,a.height,a.anchor],[160,144,'ground']);
    const {data}=PNG.sync.read(readFileSync('public/'+a.path));
    for(let i=0;i<160*144;i++){
      if(i<160||i>=160*143||i%160===0||i%160===159) assert.equal(data[i*4+3],0);
    }
    return data;
  });
  for(let m=0;m<16;m++) for(const bit of [1,2,4,8]){
    const diff=frames[m].reduce((n,b,i)=>n+Number(b!==frames[m^bit][i]),0);
    assert.ok(diff>100 && diff<frames[m].length/2,'mask '+m+', bit '+bit);
  }
});
