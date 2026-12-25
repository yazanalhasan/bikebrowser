// Run from the repository root. Original generation scripts were lost.
// Use the committed source icons to make repeated exports deterministic.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { PNG } = require('pngjs');
const source = '41b78bba93864c9b8917b495e6170baa27136358';
const file = 'docs/act2-vehicles-art-provenance.json';
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const wheels = { bike: [60, 142, 26, 38], 'e-bike': [60, 146, 26, 37], motorcycle: [60, 148, 26, 34] };
for (const entry of data.entries) {
  if (!Object.hasOwn(wheels, entry.tier)) continue;
  const path = entry.target_repo_path;
  const icon = PNG.sync.read(execFileSync('git', ['show', source + ':' + path]));
  const [cx, cy, rx, ry] = wheels[entry.tier];
  const pixels = icon.data;
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
      const i = (y * icon.width + x) * 4;
      const [r, g, b] = pixels.subarray(i, i + 3);
      // Keep coloured frame tubing and the dark metal. Fade the white matte.
      const white = Math.min(r, g, b);
      if (white < 154 || Math.max(r, g, b) - white > 24) continue;
      pixels[i + 3] = Math.round(pixels[i + 3] * Math.max(0, (243 - white) / 89));
    }
  }
  const bytes = PNG.sync.write(icon);
  fs.writeFileSync(path, bytes);
  entry.bytes = bytes.length;
  entry.sha256 = createHash('sha256').update(bytes).digest('hex');
  entry.sha256_16 = entry.sha256.slice(0, 16);
  entry.provenance.cleanup = { source, script: 'scripts/art/clean_vehicle_spokes.cjs', purpose: 'Remove white matte between rear spokes' };
}
fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
