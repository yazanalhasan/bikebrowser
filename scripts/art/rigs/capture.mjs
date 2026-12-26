import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const dir='docs/repair-rig-evidence/';
// Partial raster made a button corner differ by a few shades when images loaded late
// on a busy machine, so the same page gave different PNGs (board 629).
const browser=await chromium.launch({args:['--mute-audio','--disable-webgl','--disable-gpu','--disable-partial-raster']});
const failed=[];
try {
  for(const [label,width,height] of [['desktop',1280,720],['tablet',1024,768],['phone',390,844]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1100});
    page.on('requestfailed',r=>failed.push(r.url()));
    page.on('pageerror',e=>failed.push(e.message));
    await page.goto(pathToFileURL(dir+'index.html').href);
    for(let i=0;i<8;i++) {
      const [id]=await page.selectOption('select',{index:i});
      const btn=page.locator('button').nth(id==='bicycle'?1:i%3);
      if(width<1100) await btn.tap(); else await btn.click();
      // decode() can resolve before the preview's onload has sized each part.
      await page.waitForFunction(()=>[...document.querySelectorAll('#models img, aside img')]
        .filter(im=>im.style.width).length===4);
      await page.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())));
      assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth &&
        [...document.querySelectorAll('button,select')].every(e=>e.offsetHeight>=44) &&
        [...document.images].every(e=>e.getBoundingClientRect().bottom<=innerHeight)));
      await page.screenshot({path:dir+id+'_'+label+'.png'});
    }
    if(width===1280){
      await page.setViewportSize({width:1200,height:900});
      await page.evaluate(()=>{
        const sheet=document.createElement('div');
        sheet.style='display:grid;grid-template-columns:repeat(4,1fr);align-items:end;justify-items:center;gap:15px;padding:20px;background:#dac499';
        for(const row of sets){
          for(const part of ['toolbox',...row.slice(2)]){
            const pic=new Image();
            pic.src=part==='toolbox'?'../../public/assets/game/act1/props/toolbox.png':url('rig_'+part);
            pic.style.zoom='3';
            sheet.append(pic);
          }
        }
        document.body.replaceChildren(sheet);
      });
      await page.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())));
      await page.locator('body>div').screenshot({path:dir+'act1_3x.png'});
    }
    await page.close();
  }
  assert.deepEqual(failed,[]);
  console.log('24 workshop captures and a 3x comparison, no load failures');
} finally { await browser.close(); }
