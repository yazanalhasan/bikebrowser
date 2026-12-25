// Scratch in-scene composite for card #192 (the engine has not wired these keys yet, so this is NOT the live game):
// the Altiplano ground tile with the new species and field kit at 1x, then each beside an Act 1 original at 3x.
//   node scripts/art/capture_andes_eco_evidence.mjs docs/act2-eco-altiplano-evidence
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright');
const R = 'file:///' + path.join(ROOT, 'public').replace(/\\/g, '/');
const E = (k) => `${R}/game/ecology-andes/${k}.png`;
const A1 = (p) => `${R}/assets/game/act1/${p}.png`;
const out = path.resolve(process.argv[2]);
const species = ['andes_vicuna', 'andes_llama', 'andes_viscacha', 'andes_flamingo', 'andes_quenua'];
const kit = ['andes_field_recorder', 'andes_soil_sensor'];
const vps = [['desktop', 1280, 720, false, 2], ['tablet', 1024, 768, false, 2], ['phone', 390, 844, true, 1]];
const b = await chromium.launch();
for (const [name, w, h, touch, s] of vps) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('requestfailed', (r) => errs.push('fail ' + r.url()));
  const row = (srcs, z) => `<div class=row>${srcs.map((u) => `<img src="${u}" style="zoom:${z}">`).join('')}</div>`;
  const z3 = name === 'phone' ? 2 : 3;
  const html = `<html><head><meta name=viewport content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#c9a574 url(${R}/game/altiplano/altiplano_ground.png);font:12px sans-serif;color:#2a1a14"><style>img{image-rendering:pixelated;margin:6px;align-self:flex-end}.row{display:flex;flex-wrap:wrap;align-items:flex-end;padding:4px}h3{margin:6px 8px 0;background:#fff8;display:inline-block}</style>
  <h3>Species + field kit at game scale (x${s})</h3>${row([...species, ...kit].map(E), s)}
  <h3>3x beside Act 1 originals (javelina, jackrabbit, saguaro)</h3>${row([A1('animals/javelina'), E('andes_vicuna'), A1('animals/jackrabbit'), E('andes_viscacha'), A1('plants/saguaro'), E('andes_quenua')], z3)}
  <h3>Kit and flamingo beside Act 1 props (clipboard, beaker, heron)</h3>${row([A1('props/clipboard'), E('andes_field_recorder'), A1('props/beaker'), E('andes_soil_sensor'), A1('animals/heron'), E('andes_flamingo')], z3)}
  <h3>Existing Altiplano slice art next to the new species (quinoa, ichu)</h3>${row([`${R}/game/altiplano/altiplano_quinoa.png`, E('andes_llama'), `${R}/game/altiplano/altiplano_ichu.png`, E('andes_vicuna')], z3)}
  </body></html>`;
  const f = path.join(out, `scene_${name}.html`);
  fs.writeFileSync(f, html);
  await page.goto('file:///' + f.replace(/\\/g, '/'));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `eco_${name}_${w}x${h}.png`), fullPage: true });
  console.log(name, 'errors', errs.length, errs.slice(0, 3));
  await ctx.close();
}
await b.close();
