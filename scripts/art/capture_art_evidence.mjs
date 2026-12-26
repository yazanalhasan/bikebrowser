// Scratch in-scene composite for the art cards (the engine has not wired these keys yet, so this is NOT the live game):
//   node scripts/art/capture_art_evidence.mjs <zones|upgrades|animals> <picks.json> <out dir>
// zones:    each zone backdrop at game scale on the Altiplano ground, then 3x beside the Altiplano backdrop and an Act 1 backdrop.
// upgrades: the icons (available / installed / locked) at 1x and 3x on the garage dark, beside the Build 2 e-bike icons and part.
// animals:  every sprite at game scale on the Altiplano ground, then 3x beside Act 1 animals (javelina, dog, bighorn sheep).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright');
const [mode, picksPath, outArg] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(path.resolve(ROOT, picksPath), 'utf8'));
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
// Keep committed evidence pages portable across worktrees.  The page is loaded
// from `out`, so paths relative to that directory resolve without baking in a
// contributor's absolute checkout path.
const R = path.relative(out, path.join(ROOT, 'public')).replace(/\\/g, '/');
const S = (f) => `${R}/${cfg.dir.replace('public/', '')}/${f}`;
const A1 = (p) => `${R}/assets/game/act1/${p}.png`;
const ALT = (p) => `${R}/game/altiplano/${p}.png`;
const items = cfg.items;
const vps = [['desktop', 1280, 720, false], ['tablet', 1024, 768, false], ['phone', 390, 844, true]];
const b = await chromium.launch();
for (const [name, w, h, touch] of vps) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('requestfailed', (r) => errs.push('fail ' + r.url()));
  const img = (u, z) => `<img src="${u}" style="zoom:${z}">`;
  const row = (srcs, z) => `<div class=row>${srcs.map((u) => img(u, z)).join('')}</div>`;
  const small = name === 'phone';
  let body = '';
  let bg = `#c9a574 url(${ALT('altiplano_ground')})`;
  if (mode === 'zones') {
    const z = small ? 1 : Math.max(1, Math.floor((w - 24) / 336));
    body = `<h3>Zone backdrops on the Altiplano ground (x${z})</h3>` + items.map((i) => `<div class=row>${img(S(i.file), z)}</div>`).join('') +
      `<h3>3x beside the Altiplano backdrop and Act 1 backdrops (zoom ${small ? 1 : 2})</h3>` +
      row([ALT('altiplano_backdrop'), A1('backdrop/drywash_sky'), A1('grounds/worldmap_sky_day')], small ? 0.35 : 0.6) +
      row(items.map((i) => S(i.file)), small ? 0.9 : 1);
  } else if (mode === 'upgrades') {
    bg = '#2a2f3a';
    const keys = items.map((i) => S(i.file));
    const z3 = small ? 2 : 3;
    body = `<h3 style="color:#fff">Upgrade icons at game size (x1) and x${z3}</h3>${row(keys, 1)}${row(keys, z3)}` +
      `<h3 style="color:#fff">3x beside Build 2 e-bike icons and a part</h3>` +
      row([`${R}/game/ebike/icon_battery_full.png`, S(items.find((i) => i.key.includes('altitude_battery') && !i.state)?.file ?? items[0].file), `${R}/game/ebike/icon_range.png`,
        S(items.find((i) => i.key.includes('suspension') && !i.state)?.file ?? items[0].file), `${R}/game/ebike/icon_motor_temp.png`, `${R}/game/ebike/ebike_battery_pack.png`], z3);
  } else {
    const s = small ? 1 : 2;
    const z3 = small ? 2 : 3;
    const idle = items.filter((i) => i.key.endsWith('_idle')).map((i) => S(i.file));
    const act = items.filter((i) => i.key.endsWith('_act')).map((i) => S(i.file));
    const a1 = [A1('animals/javelina'), A1('animals/dog_brown'), A1('animals/bighorn_sheep')];
    body = `<h3>Idle frames at game scale (x${s})</h3>${row(idle, s)}<h3>Action frames (x${s})</h3>${row(act, s)}` +
      `<h3>${z3}x beside Act 1 animals (javelina, dog, bighorn sheep)</h3>${row([...a1, ...items.map((i) => S(i.file))], z3)}` +
      `<h3>3x all idle frames</h3>${row(idle, z3)}`;
  }
  const html = `<html><head><meta name=viewport content="width=device-width,initial-scale=1"></head><body style="margin:0;background:${bg};font:12px sans-serif;color:#2a1a14"><style>img{image-rendering:pixelated;margin:6px;align-self:flex-end}.row{display:flex;flex-wrap:wrap;align-items:flex-end;padding:4px}h3{margin:6px 8px 0;background:#fff8;display:inline-block}</style>${body}</body></html>`;
  const f = path.join(out, `scene_${name}.html`);
  fs.writeFileSync(f, html);
  await page.goto('file:///' + f.replace(/\\/g, '/'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `${mode}_${name}_${w}x${h}.png`), fullPage: true });
  console.log(name, 'errors', errs.length, errs.slice(0, 3));
  await ctx.close();
}
await b.close();
