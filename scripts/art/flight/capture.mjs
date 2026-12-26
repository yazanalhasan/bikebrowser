import assert from 'node:assert/strict';
import {ACT1_ART} from '../../../src/game/assets/act1ArtRegistry.js';

export async function run({page,shot,viewport}) {
  if(viewport==='desktop') await page.setViewportSize({width:1280,height:720});
  const records=Object.values(ACT1_ART).filter(r=>r.key.startsWith('chinese.'));
  assert.equal(records.length,28);
  await page.evaluate(records=>{
    const paths={};
    for(const r of records){
      if(!window.__phaserGame.textures.exists(r.key)) throw Error(r.key);
      paths[r.slot]='/'+r.path;
    }
    const root=document.createElement('div');
    document.body.append(root);
    root.style='position:fixed;inset:0;z-index:99999;background:#123441;color:#fff6d8;display:grid;place-content:center;justify-items:center;gap:4px;font:bold 20px sans-serif';
    root.id='flight501';
    root.append('Highland plane · Art preview');
    const frame=document.createElement('div');
    frame.style='position:relative;overflow:hidden;width:min(960px,96vw);height:540px';
    const scale=innerWidth<960?1:2;
    if(scale===1) frame.style.height='270px';
    root.append(frame);
    function sprite(parent,id,x,y){
      const img=new Image();
      img.src=paths[id]; img.alt=id;
      img.style='image-rendering:pixelated;max-width:none';
      if(parent===frame) img.style.cssText+=';position:absolute;left:calc(50% + '+x*scale+'px);top:'+y*scale+'px;transform:translateX(-50%) scale('+scale+');transform-origin:center top';
      parent.append(img);
      return img;
    }
    const sky=sprite(frame,'chinese_valley_day',0,0);
    ['manyuan_village','rice_terraces','tea_mountains'].forEach((id,i)=>sprite(frame,id,(i-1)*(scale===1?118:145),30));
    const plane=sprite(frame,'highland_plane',0,121);
    const guides=document.createElement('div');
    guides.style='display:flex;gap:32px';root.append(guides);
    for(const id of ['village','tea','guide']) sprite(guides,'chinese_marker_'+id);
    const controls=document.createElement('div');
    controls.style='display:flex;gap:8px';root.append(controls);
    let mask=0;
    const names=['monsoon_radar','bamboo_frame_repair','cargo_bay','short_runway_gear'];
    [...names,'Dusk'].forEach((id,i)=>{
      const b=document.createElement('button');
      controls.append(b);
      b.style='width:60px;height:60px;border:3px solid #cba569;border-radius:8px;background:#fff1ce;font:bold 16px sans-serif;color:#123441;padding:0';
      if(i===4)b.textContent=id;else sprite(b,id);
      b.onclick=()=>{
        const active=b.getAttribute('aria-pressed')!=='true';
        b.setAttribute('aria-pressed',String(active));
        b.style.background=active?'#87dfce':'#fff1ce';
        if(i===4) sky.src=paths['chinese_valley_'+(active?'dusk':'day')];
        else {
          mask^=1<<i;
          const single=names[Math.log2(mask)];
          plane.src=paths[mask===0?'highland_plane':'highland_plane_'+(single??(mask===15?'full':String(mask).padStart(2,'0')))];
        }
      };
    });
  },records);
  for(let i=0;i<=5;i++){
    if(i){
      const b=page.locator('#flight501 button').nth(i-1);
      if(viewport==='phone') await b.tap(); else await b.click();
    }
    await page.evaluate(()=>Promise.all([...document.querySelectorAll('#flight501 img')].map(img=>img.decode())));
    assert.ok(await page.locator("#flight501 button").evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.width>=44 && r.height>=44 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth;})));
    if(!i||i===5) await shot(i?'flight-full':'flight-base');
  }
}
