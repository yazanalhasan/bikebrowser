/**
 * Standalone preview composites (not a game scene): all four frames at 1x, then at 3x beside the Act 1 dog, at the
 * three review viewports. Run from anywhere: node scripts/art/poses_sheep_goats/preview.mjs
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const root = new URL('../../../', import.meta.url);
const uri = (p) => `data:image/png;base64,${readFileSync(new URL(p, root)).toString('base64')}`;
const frames = ['goat_idle', 'goat_act', 'sheep_idle', 'sheep_act'].map((n) => `public/game/husbandry/sheep-goats/hus_${n}.png`);
const row = (title, paths, scale) => `<h3>${title}</h3><div>${paths.map((p) => `<img src="${uri(p)}" data-scale="${scale}">`).join('')}</div>`;
const html = `<style>
body{margin:0;background:url(${uri('public/game/altiplano/altiplano_ground.png')});font:700 13px sans-serif;color:#2a1a14}
h3{font-size:13px;display:inline-block;background:#fff4d8;margin:6px 8px;padding:2px 4px}
div{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;padding:0 8px}img{image-rendering:pixelated}
</style>${row('Standalone · idle + action / 1×', frames, 1)}${row('Act 1 animal and pose comparison / 3×', ['public/assets/game/act1/animals/dog_brown.png', 'public/assets/game/act1/animals/bighorn_sheep.png', ...frames], 3)}`;

const browser = await chromium.launch();
for (const [name, width, height] of [['desktop', 1280, 720], ['tablet', 1024, 768], ['phone', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(async () => {
    for (const img of document.images) {
      await img.decode();
      img.width = img.naturalWidth * img.dataset.scale;
    }
  });
  await page.screenshot({ path: new URL(`docs/husbandry-sheep-goats-evidence/animals_${name}_${width}x${height}.png`, root).pathname.replace(/^\/(\w:)/, '$1') });
  await page.close();
}
await browser.close();
