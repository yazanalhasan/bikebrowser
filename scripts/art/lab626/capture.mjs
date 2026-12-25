import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir='docs/lab626-evidence/';
const browser=await chromium.launch({args:['--disable-gpu','--disable-webgl','--mute-audio']});
const url=pathToFileURL(dir+'index.html').href;
const failures=[];
async function ready(p) {
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
}
try {
  for(const [device,width,height] of [['desktop',1280,720],['tablet',1024,768],['phone',390,844]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:device!=='desktop'});
    p.on('requestfailed',r=>failures.push(r.url()));
    await p.goto(url);
    for(let i=0;i<8;i++){
      const b=p.locator('button').nth(i);
      if(device==='desktop') await b.click(); else await b.tap();
      await ready(p);
      assert.ok(await p.evaluate(()=>{
        const box=document.getElementById('display').getBoundingClientRect();
        const room=document.getElementById('room').getBoundingClientRect();
        return box.left>=room.left && box.right<=room.right && box.top>=room.top && box.bottom<=room.bottom &&
          document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('button')].every(b=>
            b.getBoundingClientRect().bottom<=innerHeight && b.offsetHeight>=44);
      }));
      assert.equal(await b.getAttribute('aria-pressed'),'true');
      if(i<2) await p.screenshot({path:dir+device+'_'+i+'.png'});
    }
    await p.close();
  }
  const p=await browser.newPage({viewport:{width:1500,height:800}});
  await p.goto(url);
  await p.evaluate(()=>{
    const art=document.createElement('div');
    art.style='display:flex;flex-wrap:wrap;background:#bccda0;gap:12px;align-items:end;padding:16px';
    for(const key of ['props/workbench','props/lab_life_needs','props/lab_alpine','props/lab_folding',
      'props/lab_cell','props/lab_membrane','props/lab_reef','props/lab_thin_air','props/lab_capstone_link',
      'props/lab_desk','props/lab_plant','props/lab_bottle','props/lab_watering_can','props/lab_lamp',
      'props/lab_dial','ui/lab_locked']){
      const im=new Image();
      im.src='../../public/assets/game/act1/'+key+'.png';
      im.style.zoom='3';
      art.append(im);
    }
    document.body.replaceChildren(art);
  });
  await ready(p);
  await p.screenshot({path:dir+'comparison_3x.png',fullPage:true});
  assert.deepEqual(failures,[]);
  console.log('24 studio views passed, including phone and tablet taps.');
} finally { await browser.close(); }
