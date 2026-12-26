import assert from 'node:assert/strict';
import {stage, worlds} from './bench.mjs';
import {ART, ACT1_ART} from '../../../src/game/assets/act1ArtRegistry.js';

export async function run({page,shot,viewport,log}) {
  if (viewport==='desktop') await page.setViewportSize({width:1280,height:720});
  const records=worlds.flatMap(id=>['card','backdrop'].map(kind=>ACT1_ART[ART[id+'_'+kind]]));
  const loaded=await page.evaluate(recs=>recs.every(r=>window.__phaserGame.textures.exists(r.key)),records);
  assert.ok(loaded,'Missing world texture');
  await stage(page,Object.fromEntries(records.map(r=>[r.slot,'/'+r.path])));
  for (const [i,world] of worlds.entries()) {
    const button=page.locator('#preview381 button').nth(i);
    if(viewport==='phone') await button.tap(); else await button.click();
    const check=await page.evaluate(async ()=>{
      const root=document.querySelector('#preview381');
      const hero=root.querySelector('figure img');
      await hero.decode();
      const rect=el=>el.getBoundingClientRect();
      const frame=rect(root.querySelector('figure'));
      const buttons=[...root.querySelectorAll('button')];
      const pairs=buttons.map(rect);
      const cards=[...root.querySelectorAll('button img')];
      return {
        src:hero.getAttribute('src'),
        height:frame.height,width:frame.width,
        offset:frame.x-rect(hero).x,
        scaled:[hero,...cards].every(im=>rect(im).width===im.naturalWidth*2 && rect(im).height===im.naturalHeight*2),
        fits:pairs.every((r,i)=>r.top>=frame.bottom && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth &&
          pairs.every((q,j)=>i===j || r.right<=q.left || q.right<=r.left || r.bottom<=q.top || q.bottom<=r.top)),
        row:pairs.filter(r=>r.top===pairs[0].top).length
      };
    });
    log(JSON.stringify(check));
    assert.equal(check.src,'/'+ACT1_ART[ART[world+'_backdrop']].path);
    assert.equal(check.height,240);
    assert.equal(check.width,viewport==='phone'?368:768);
    assert.equal(check.offset,viewport==='phone'?200:0);
    assert.equal(check.row,viewport==='phone'?2:4);
    assert.ok(check.fits && check.scaled);
    await shot(world);
  }
}
