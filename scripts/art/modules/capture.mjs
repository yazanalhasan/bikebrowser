import assert from 'node:assert/strict';
import {GENE_MODULES} from '../../../src/renderer/game/data/geneModules.js';
import {ACT1_ART} from '../../../src/game/assets/act1ArtRegistry.js';

export async function run({page,viewport,shot}){
  if(viewport==='desktop') await page.setViewportSize({width:1280,height:720});
  const records=Object.values(ACT1_ART).filter(r=>r.key.startsWith('capstone.modules.'));
  assert.equal(records.length,15);
  await page.evaluate(async ({records,modules})=>{
    const paths={};
    for(const r of records){
      if(!window.__phaserGame.textures.exists(r.key)) throw Error(r.key);
      paths[r.slot]='/'+r.path;
    }
    const make=(parent,tag,css='',text='')=>{
      const el=document.createElement(tag);
      el.style.cssText=css;
      el.textContent=text;
      parent.append(el);
      return el;
    };
    const root=make(document.body,'section','position:fixed;inset:0;z-index:99999;background:#162633;color:#ffefc7;display:grid;place-content:center;justify-items:center;gap:10px;font:bold 18px sans-serif');
    root.id='module382';
    const row=(gap=8)=>make(root,'div','display:flex;align-items:center;justify-content:center;gap:'+gap+'px');
    function image(parent,id,scale=2){
      const img=make(parent,'img','image-rendering:pixelated;display:block');
      img.alt=id;img.src=paths[id]||'/assets/game/act1/ui/'+id+'.png';
      img.onload=()=>{img.width=img.naturalWidth*scale;img.height=img.naturalHeight*scale;};
      return img;
    }
    const refs=row();
    refs.append('Act 1');
    for(const id of ['star','badge_check','badge_question'])image(refs,id);
    make(root,'div','','Module art preview');
    const controls=make(root,'div','display:grid;grid-template-columns:repeat(4,80px);gap:8px');
    const name=make(root,'div','font-size:18px;color:#97e7de','Pick a module');
    for(const m of modules){
      const b=make(controls,'button','display:grid;place-items:center;box-sizing:border-box;width:80px;height:58px;border-radius:8px;border:2px solid #70828b;background:#253e51;padding:0');
      b.setAttribute('aria-label',m.name);
      image(b,'module_'+m.id);
      b.onclick=()=>{
        for(const other of controls.children){
          other.style.borderColor=other===b?'#ffcb5b':'#70828b';
          other.setAttribute('aria-pressed',String(other===b));
        }
        name.textContent=m.name;
      };
    }
    const progress=row(0);
    progress.style.position='relative';
    image(progress,'generation_strip');
    image(progress,'generation_marker').style.cssText+=';position:absolute;top:-8px;left:134px';
    const meter=row(4);
    for(let i=0;i<10;i++) image(meter,i<7?'population_alive':'population_lost');
    image(meter,'diversity_meter');
    image(root,'containment_diagram');
    const labels=row(12);
    labels.append('First layer');
    image(labels,'seal_badge');
    labels.append('Two layers');
    await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode()));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  },{records,modules:GENE_MODULES.map(({id,name})=>({id,name}))});
  const root=page.locator('#module382');
  await shot('modules-base');
  for(const m of GENE_MODULES){
    const btn=root.getByRole('button',{name:m.name,exact:true});
    if(viewport==='phone')await btn.tap();else await btn.click();
    assert.equal(await btn.getAttribute('aria-pressed'),'true');
    assert.ok((await root.innerText()).includes(m.name));
  }
  assert.ok(await root.evaluate(el=>[...el.querySelectorAll('img,button')].every(i=>{
    const r=i.getBoundingClientRect();
    return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
      (i.tagName==='BUTTON'?r.width>=48 && r.height>=48:r.width===i.naturalWidth*2);
  })));
  await shot('modules-selected');
}
