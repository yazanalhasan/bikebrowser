// bb-capture driver. Stage loaded Phaser textures without changing any quest or save.
export async function run({page, scene, viewport, shot}) {
  if (viewport === 'desktop') {
    await page.setViewportSize({width:1280,height:720});
    await page.waitForTimeout(800);
  }
  await page.addStyleTag({content:'body * {visibility:hidden!important} canvas {visibility:visible!important}'});
  for (const zoom of [1,3]) {
    let pages = 1;
    for (let index=0; index<pages; index++) {
      pages = await page.evaluate(({zoom,index,scene}) => {
        const game = window.__phaserGame;
        const W = game.scale.width, H = game.scale.height;
        const key = '__andesComparison';
        const sc = game.scene.getScene(scene);
        for (const s of game.scene.getScenes(true)) s.scene.pause();
        if (game.scene.getScene(key)) game.scene.remove(key);
        const items = ['old_crate','toolbox','count_tray','count_sign','rack_cracked','rack_fraying',
          'rack_lashed','rack_repaired','grass_fibre','grass_rope','bundle','wool','yarn','copper'];
        const texture = name => ['old_crate','toolbox'].includes(name) ? 'act1.props.'+name : 'andes.andes_'+name;
        for (const name of [...items,'count_dot']) {
          if (!sc.textures.exists(texture(name))) throw Error('Missing '+name);
        }
        const groups = [[]];
        let x=12, y=44, row=0;
        for (const name of items) {
          const frame=sc.textures.get(texture(name)).get();
          const scale=Math.min(zoom, Math.floor((W-24)/frame.width));
          const w=Math.max(100,frame.width*scale+12), h=frame.height*scale+40;
          if (x+w>W-8) { x=12; y+=row+10; row=0; }
          if (y+h>H-8) { groups.push([]); x=12; y=44; row=0; }
          if (scale<1 || x+w>W || y+h>H) throw Error('Overflow '+name);
          groups.at(-1).push({x,y,w,h,name,scale});
          x+=w+10;
          row=Math.max(row,h);
        }
        game.scene.add(key,{key,create() {
          this.cameras.main.setBackgroundColor('#173e40');
          const text=(x,y,value,size,color)=>this.add.text(x,y,value,{fontSize:size+'px',fontFamily:'Arial',color});
          text(12,10,'Andes   /   '+zoom+'× comparison   ·   '+(index+1)+' of '+groups.length,18,'#ffe4a2');
          for (const {x,y,w,h,name,scale} of groups[index]) {
            this.add.rectangle(x,y,w,h,0xf4e8c4).setOrigin(0);
            const ox=x+(w-this.textures.get(texture(name)).get().width*scale)/2;
            const show=(id,u,v)=>this.add.image(u,v,texture(id)).setOrigin(0).setScale(scale);
            show(name,ox,y+6);
            if (name==='count_tray') {
              for (let i=0;i<8;i++) show('count_dot',ox+(16+i%5*28)*scale,y+6+(13+28*Math.floor(i/5))*scale);
            }
            const label=(name==='old_crate'?'Act 1 crate':name==='toolbox'?'Act 1 tools':
              name==='count_tray'?'Tray with 8 dots · '+scale+'×':name.replace(/^(rack|count)_/,'').replaceAll('_',' '));
            text(x+w/2,y+h-17,label,14,'#312117').setOrigin(.5);
          }
        }},true);
        return groups.length;
      },{zoom,index,scene});
      await page.waitForTimeout(450);
      await shot('andes-'+zoom+'x-'+(index+1));
    }
  }
}
