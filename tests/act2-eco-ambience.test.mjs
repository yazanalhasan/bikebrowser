// Act 2 ecology ambience (card #195): both formats on disk and credited,
// level matched to the existing ambient files, nothing that jumps out, and a
// loop point that cannot be heard as a click or a dip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ACT2_ECO_AMBIENCE } from '../src/renderer/game/audio/act2EcoAudio.js';
import { ASSET_MAP } from '../src/renderer/game/audio/audioManifest.js';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const file = (a, ext) => at(`public${a.path}${ext}`);
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const skip = hasFfmpeg ? false : 'ffmpeg is not installed';

const ffmpeg = (args, opts) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { maxBuffer: 1 << 26, ...opts });

function samples(path) {
  const b = ffmpeg(['-i', path, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-']).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

test('two loops, listed once each, clashing with no existing key', () => {
  assert.deepEqual(ACT2_ECO_AMBIENCE.map((a) => a.key), ['altiplano_ambience', 'two_patches_ambience']);
  for (const a of ACT2_ECO_AMBIENCE) {
    assert.equal(ASSET_MAP[a.key] ?? a, a, `${a.key} is taken`);
    assert.equal(a.loop, true);
    assert.equal(a.bus, 'ambient');
  }
});

test('every loop has both formats on disk (no 404s) and a credit row', () => {
  const credits = readFileSync(at('public/game/audio/AUDIO_CREDITS.md'), 'utf8');
  for (const a of ACT2_ECO_AMBIENCE) {
    for (const ext of a.formats) {
      assert.ok(existsSync(file(a, ext)) && statSync(file(a, ext)).size > 10_000, `${a.key}${ext}`);
      assert.ok(credits.includes(`| \`${a.path.replace('/game/audio/', '')}${ext}\` |`), `${a.key}${ext} is credited`);
    }
  }
});

test('level matches the existing ambient files and nothing startles', { skip }, () => {
  for (const a of ACT2_ECO_AMBIENCE) {
    for (const ext of a.formats) {
      const err = ffmpeg(['-i', file(a, ext), '-af', 'ebur128=peak=true:framelog=info', '-f', 'null', '-'],
        { encoding: 'utf8' }).stderr;
      const all = (re) => [...err.matchAll(re)].map((m) => Number(m[1]));
      const lufs = all(/I:\s+(-?[\d.]+) LUFS/g).at(-1);
      const loudest = Math.max(...all(/ M:\s*(-?[\d.]+)/g));
      assert.ok(Math.abs(lufs + 16) <= 1, `${a.key}${ext} is ${lufs} LUFS`);
      assert.ok(loudest - lufs <= 4, `${a.key}${ext}: a 400 ms stretch is ${loudest} LUFS`);
      assert.ok(all(/Peak:\s+(-?[\d.]+) dBFS/g).at(-1) <= -3, `${a.key}${ext} peak`);
      // Played quietly, in the same range as the three existing ambient loops.
      const played = lufs + 20 * Math.log10(a.volume);
      assert.ok(played >= -31 && played <= -26, `${a.key}${ext} plays at ${played.toFixed(1)} LUFS`);
    }
  }
});

test('the .ogg loop point has no click, no gap and no fade', { skip }, () => {
  for (const a of ACT2_ECO_AMBIENCE) {
    const x = samples(file(a, '.ogg'));
    assert.equal(x.length, 32 * 44100, `${a.key} length`);
    const steps = Float32Array.from({ length: x.length - 1 }, (_, i) => Math.abs(x[i + 1] - x[i])).sort();
    const wrap = Math.abs(x[0] - x[x.length - 1]);
    assert.ok(wrap <= steps[Math.floor(steps.length * 0.99)], `${a.key} jumps ${wrap} at the loop point`);
    const rms = (from, n) => Math.sqrt(x.subarray(from, from + n).reduce((s, v) => s + v * v, 0) / n);
    const n = 4410; // 100 ms
    const db = 20 * Math.log10(rms(0, n) / rms(x.length - n, n));
    assert.ok(Math.abs(db) <= 4, `${a.key}: the two sides of the loop point differ by ${db.toFixed(1)} dB`);
  }
});
