/**
 * bb-capture --script driver (card #431): the ten canid sprites in the running game beside Act 1 dog_brown and
 * bighorn_sheep. No scene draws the canids yet, so the driver places the game's own loaded textures on a grass
 * panel inside the live scene. This is a staged comparison, not wired-in art.
 *
 *   node C:/dev/bikebrowser-handoff/tools/bb-capture/bb-capture.mjs --worktree . --out <scratch> \
 *     --scenes StreetBlockScene --script scripts/art/capture_canids.mjs --port 5811
 *
 * The "desktop" viewport is resized to 1280x720. Shots: 1x (every sprite together) and 3x pages, each page led
 * by both Act 1 originals. Throws if a texture is not loaded or a sprite does not fit on screen.
 */
const NAMES = ['dog_sled', 'dog_wool', 'dog_mastiff', 'dog_swahili', 'fox_silver'];
const REFS = ['act1.animals.dog_brown', 'act1.animals.bighorn_sheep'];

async function stage({ page }, scene, zoom, pageIndex) {
  return page.evaluate(([sceneKey, scale, index, names, refs]) => {
    const game = window.__phaserGame;
    const sc = game.scene.getScene(sceneKey);
    for (const s of game.scene.getScenes(true)) s.scene.pause();
    let view = game.scene.getScene('__canidsEvidence');
    if (view) game.scene.remove('__canidsEvidence');
    const W = game.scale.width;
    const H = game.scale.height;
    const canvas = game.canvas.getBoundingClientRect();
    // screen px per game px: keep sprites at the size a wired-in sprite would have (one game px per art px)
    const keys = [...refs, ...names.flatMap((n) => [`husbandry.${n}_idle`, `husbandry.${n}_action`])];
    for (const k of keys) if (!sc.textures.exists(k)) throw new Error(`texture not loaded: ${k}`);
    const size = (k) => { const f = sc.textures.get(k).get(); return { w: f.width * scale, h: f.height * scale }; };
    const name = (k) => k.replace('husbandry.', '').replace('act1.animals.', 'ACT1 ').replace('_action', ' act').replace('_idle', '');
    const cell = (k) => Math.max(size(k).w, name(k).length * 5.5); // room for the 9px label
    // the DOM HUD would cover sprites, so only the game canvas stays visible for these shots
    if (!document.getElementById('canids-evidence-css')) {
      const style = document.createElement('style');
      style.id = 'canids-evidence-css';
      style.textContent = 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }';
      document.head.appendChild(style);
    }
    // lay out rows: the two originals first, then idle/action pairs
    const pad = 8;
    const width = (g) => g.reduce((sum, k) => sum + cell(k) + pad, 0);
    const groups = [refs, ...names.map((n) => [`husbandry.${n}_idle`, `husbandry.${n}_action`])]
      .flatMap((g) => (width(g) + pad > W ? g.map((k) => [k]) : [g])); // stack a pair too wide for a phone
    const pages = [[]];
    let row = []; let rowW = pad; let used = 24;
    const rowHeight = (r) => Math.max(...r.map((k) => size(k).h)) + 22;
    const flush = () => {
      if (!row.length) return;
      const hh = rowHeight(row);
      if (used + hh > H && pages[pages.length - 1].length) {
        pages.push([]);
        used = 24;
        if (row[0] !== refs[0]) { // every page is led by the originals
          pages[pages.length - 1].push(refs.slice());
          used += rowHeight(refs);
        }
      }
      pages[pages.length - 1].push(row);
      used += hh; row = []; rowW = pad;
    };
    for (const g of groups) {
      const gw = width(g);
      if (rowW + gw > W) flush();
      row.push(...g); rowW += gw;
      if (g === refs && W < gw * 2) flush();
    }
    flush();
    const evidence = {
      key: '__canidsEvidence',
      create() {
        this.add.rectangle(0, 0, W, H, 0x8faa6a).setOrigin(0);
        if (this.textures.exists('act1.grounds.dogpark_grass')) this.add.tileSprite(0, 0, W, H, 'act1.grounds.dogpark_grass').setOrigin(0);
        this.add.text(pad, 4, `${scale}x  staged in ${sceneKey}; page ${index + 1}/${pages.length}`,
          { fontSize: '12px', color: '#000000', backgroundColor: '#ffffff' });
        let y = 24;
        for (const r of pages[index]) {
          const h = rowHeight(r);
          let x = pad;
          for (const k of r) {
            const s = size(k);
            const cw = cell(k);
            if (x + cw > W || y + h > H) throw new Error(`does not fit: ${k}`);
            const img = this.add.image(x + cw / 2, y + h - 14, k).setOrigin(0.5, 1).setScale(scale);
            if (k === refs[0]) img.setFlipX(true); // dog_brown faces right; the canids face left
            this.add.text(x, y + h - 13, name(k), { fontSize: '9px', color: '#000000', backgroundColor: '#ffffff' });
            x += cw + pad;
          }
          y += h;
        }
      },
    };
    game.scene.add('__canidsEvidence', evidence, true);
    return { pages: pages.length, game: [W, H], css: [canvas.width, canvas.height] };
  }, [scene, zoom, pageIndex, NAMES, REFS]);
}

export async function run(ctx) {
  const { page, shot, log, viewport, scene } = ctx;
  if (viewport === 'desktop') {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(800);
  }
  for (const zoom of [1, 3]) {
    let info = await stage(ctx, scene, zoom, 0);
    for (let i = 0; i < info.pages; i += 1) {
      if (i) info = await stage(ctx, scene, zoom, i);
      await page.waitForTimeout(600);
      await shot(`canids-${zoom}x-p${i + 1}`);
      log(`${zoom}x page ${i + 1}/${info.pages} game=${info.game} css=${info.css.map(Math.round)}`);
    }
  }
}
