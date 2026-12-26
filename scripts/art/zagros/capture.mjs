import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { DESERT_CAR_FRAMES as frames } from '../../../src/renderer/game/data/zagrosCarArt.js';

const dir='docs/zagros-car-evidence/';
const url=pathToFileURL(dir+'index.html').href;
const browser=await chromium.launch({args:['--mute-audio','--disable-gpu','--disable-webgl']});
const failures=[];
async function ready(page){
  await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())));
}
try {
  for(const [label,width,height] of [['desktop',1280,720],['tablet',1024,768],['phone',390,844]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:label!=='desktop'});
    p.on('console',m=>{if (m.type()==='error') failures.push(m.text());});
    p.on('requestfailed',r=>failures.push(r.url()));
    p.on('pageerror',e=>failures.push(e.message));
    await p.goto(url);
    for(let i=0;i<16;i++){
      const mask=i^(i>>1);
      if(i){
        const diff=mask^((i-1)^((i-1)>>1));
        const button=p.locator('button').nth(Math.log2(diff));
        if(label==='desktop') await button.click(); else await button.tap();
      }
      await ready(p);
      assert.ok((await p.locator('#car').getAttribute('src')).endsWith('/'+frames[mask]+'.png'));
    }
    for(const [terrain,temp,mask] of [['salt_desert','optimal',0],['steep_road','hot',3],
      ['gravel_road','optimal',12],['mountain_pass','cold',15]]){
      await p.selectOption('#terrain',terrain);
      await p.selectOption('#temp',temp);
      for(let j=0;j<4;j++){
        const b=p.locator('button').nth(j);
        if((await b.getAttribute('aria-pressed'))!==String(!!(mask&(1<<j)))) await b.click();
      }
      await ready(p);
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth &&
        [...document.querySelectorAll('button,select')].every(e=>e.offsetHeight>=44 && e.getBoundingClientRect().bottom<=innerHeight)));
      const tilt=await p.locator('#car').evaluate(car=>{
        const m=new DOMMatrix(getComputedStyle(car).transform);
        return Math.atan2(m.b,m.a);
      });
      // Match the tangent of the steep road at x=240 on the 480px drawing grid.
      const slope=terrain==='steep_road' ? -.257+5/88*Math.cos(240/88) : 0;
      assert.ok(Math.abs(tilt-Math.atan(slope))<Math.PI/180,terrain+' wheel alignment');
      await p.screenshot({path:dir+label+'_'+terrain+'.png'});
    }
    await p.close();
  }
  const p=await browser.newPage({viewport:{width:1024,height:780}});
  await p.goto(url);
  await p.evaluate(names=>{
    const grid=document.createElement('div');
    grid.style='display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:12px;text-align:center;background:#ebd4ab;color:#3b2821';
    for(const [i,name] of names.entries()){
      const item=document.createElement('div');
      const pic=document.createElement('img');
      pic.src='../../public/game/zagros/'+name+'.png';
      pic.style='width:240px;margin:auto';
      item.append(pic,String(i).padStart(2,'0'));
      grid.appendChild(item);
    }
    document.body.replaceChildren(grid);
  },frames);
  await ready(p);
  await p.locator('body>div').screenshot({path:dir+'combinations.png'});
  await p.evaluate(()=>{
    const row=document.createElement('div');
    row.style='display:flex;align-items:end;justify-content:center;background:#baca97;padding:22px;gap:18px';
    for(const path of ['assets/game/act1/props/zuzu_bike','game/zagros/desert_car','game/zagros/desert_car_full']){
      const i=document.createElement('img');
      i.src='../../public/'+path+'.png';
      i.style='zoom:3';
      row.appendChild(i);
    }
    document.body.replaceChildren(row);
  });
  await p.setViewportSize({width:1600,height:600});
  await ready(p);
  await p.locator('body>div').screenshot({path:dir+'act1_3x.png'});
  assert.deepEqual(failures,[]);
  console.log('48 frame checks and 12 road previews passed');
} finally {
  await browser.close();
}
