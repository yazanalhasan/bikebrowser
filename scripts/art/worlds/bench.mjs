// Art evidence only. The real bench and its inputs are a separate assignment.
export const worlds = ['ember_basin','saltglass','tidewarm','glass_moon'];
export async function stage(page,urls) {
  await page.evaluate(async ({worlds,urls})=>{
    const labels=['Ember Basin','Saltglass','Tidewarm','Glass Moon'];
    const root=document.createElement('div');
    root.id='preview381';
    root.innerHTML=`<style>
    #preview381{position:fixed;inset:0;z-index:2147483647;background:#0c1727;color:#fff4d7;
      font: bold 18px/1.3 Arial,sans-serif;display:grid;place-items:center;overflow:auto}
    #preview381 *{box-sizing:border-box;letter-spacing:normal}
    #preview381 main{width:min(768px,calc(100vw - 22px));display:grid;gap:16px}
    #preview381 header{display:flex;align-items:center;justify-content:space-between}
    #preview381 header strong{font-size:24px}
    #preview381 header span{color:#96e2cd;font-size:16px}
    #preview381 figure{margin:0;height:240px;overflow:hidden;position:relative}
    #preview381 img{display:block;image-rendering:pixelated;max-width:none}
    #preview381 figure img{position:absolute;left:50%;transform:translateX(-50%);width:768px;height:240px}
    #preview381 section{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
    #preview381 button{font:inherit;background:#223750;color:inherit;display:grid;place-items:center;
      gap:9px;padding:7px 0 10px;border:2px solid #435b73;border-radius:10px;cursor:pointer}
    #preview381 button[aria-pressed=true]{border-color:#f9c861;background:#37404d;color:#ffd17a}
    #preview381 button img{width:160px;height:112px}
    @media(max-width:780px){#preview381 section{grid-template-columns:repeat(2,1fr)}}
    </style><main><header><strong>Choose a world</strong><span></span></header>
    <figure><img alt=""></figure><section></section></main>`;
    document.body.append(root);
    const hero=root.querySelector('figure img');
    for(let i=0;i<4;i++){
      const b=document.createElement('button');
      const image=document.createElement('img');
      image.src=urls[worlds[i]+'_card'];
      image.alt='';
      b.append(image,labels[i]);
      root.querySelector('section').append(b);
      b.onclick=()=>{
        for(const other of root.querySelectorAll('button')) other.setAttribute('aria-pressed',String(other===b));
        hero.src=urls[worlds[i]+'_backdrop'];
        root.querySelector('header span').textContent=labels[i];
      };
    }
    root.querySelector('button').click();
    await Promise.all([...root.querySelectorAll('img')].map(im=>im.decode()));
  },{worlds,urls});
}
