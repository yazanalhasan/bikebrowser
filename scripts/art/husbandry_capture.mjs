// In-game evidence for a husbandry sprite group: a bb-capture driver that stands the preloaded `husbandry.*` textures
// in a running scene at world scale 1, after two Act 1 originals. Changes nothing in the repo.
//   HUS_GROUP=equids node <bb-capture>/bb-capture.mjs --worktree . --out <scratch> --scenes DogParkScene --script scripts/art/husbandry_capture.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');

export async function run({ page, shot, log, viewport, scene }) {
  const group = process.env.HUS_GROUP;
  if (!group) throw new Error('set HUS_GROUP');
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', `husbandry-${group}-art.provenance.json`), 'utf8'));
  if (viewport === 'desktop') { await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(1500); }
  const keys = ['act1.animals.dog_brown', 'act1.animals.dog_poodle', ...rows.map((r) => `husbandry.${r.key}`)];
  const missing = await page.evaluate(([sceneKey, list]) => {
    const s = window.__phaserGame.scene.getScene(sceneKey);
    const absent = list.filter((k) => !s.textures.exists(k));
    if (absent.length) return absent;
    const v = s.cameras.main.worldView;
    const pad = 10;
    // start below the HUD, which covers the top of the view
    let x = v.x + pad; let base = v.y + v.height * 0.2; let row = [];
    const flush = () => {
      const h = Math.max(...row.map((i) => i.height));
      row.forEach((i) => i.setY(base + h));
      base += h + pad; x = v.x + pad; row = [];
    };
    for (const k of list) {
      const img = s.add.image(0, 0, k).setOrigin(0, 1).setDepth(100000);
      if (row.length && x + img.width + pad > v.x + v.width) flush();
      img.setX(x); x += img.width + pad; row.push(img);
    }
    flush();
    return [];
  }, [scene, keys]);
  if (missing.length) throw new Error(`textures not preloaded: ${missing.join(', ')}`);
  await page.waitForTimeout(500);
  log(`placed ${keys.length} textures`);
  await shot('husbandry');
}
