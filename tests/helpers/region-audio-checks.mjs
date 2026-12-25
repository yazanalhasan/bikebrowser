// Checks for the Act 2 region audio cards (#470, #478, #486, #494, #502). Same checks as
// audio-card-checks.mjs in the #272 / #345-#352 PRs, but safe for clips longer than about 2.7 s
// (that file spreads every sample into Math.max and overflows the stack). Merge the two later.
// Nothing here plays a sound; it reads the shipped files with ffmpeg.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ASSET_MAP } from '../../src/renderer/game/audio/audioManifest.js';

const at = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url));
const file = (a, ext) => at(`public${a.path}${ext}`);
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const skip = hasFfmpeg ? false : 'ffmpeg is not installed';
const ffmpeg = (args, opts) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { maxBuffer: 1 << 27, ...opts });

function samples(path) {
  const b = ffmpeg(['-i', path, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-']).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

function levels(path, seconds) {
  const repeat = Math.max(0, Math.ceil(3.2 / seconds) - 1);
  const err = ffmpeg(['-stream_loop', String(repeat), '-i', path, '-af', 'ebur128=peak=true:framelog=info', '-f', 'null', '-'],
    { encoding: 'utf8' }).stderr;
  const all = (re) => [...err.matchAll(re)].map((m) => Number(m[1]));
  const peakErr = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  return {
    lufs: all(/I:\s+(-?[\d.]+) LUFS/g).at(-1),
    loudest: Math.max(...all(/ M:\s*(-?[\d.]+)/g)),
    peak: [...peakErr.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].map((m) => Number(m[1])).at(-1),
  };
}

const rms = (x, from, n) => Math.sqrt(x.subarray(from, from + n).reduce((s, v) => s + v * v, 0) / n);

/**
 * opts: { card, list, keys, loop, lufs, tolerance, peakMax, playedRange: [lo, hi],
 *         maxSeconds (one-shots), loopSeconds (loops), maxSwing (loudest 400 ms minus integrated) }
 */
export function checkAudioCard(opts) {
  const { card, list, keys, loop, lufs, tolerance = 1, peakMax = -1, playedRange, maxSeconds = 2, loopSeconds = 32, maxSwing } = opts;
  const swing = maxSwing ?? (loop ? 4 : 12);

  test(`${card}: the keys are listed once each and clash with nothing`, () => {
    assert.deepEqual(list.map((a) => a.key), keys);
    for (const a of list) {
      assert.equal(ASSET_MAP[a.key] ?? a, a, `${a.key} is taken`);
      assert.equal(a.loop, loop, `${a.key} loop flag`);
      assert.deepEqual(a.formats, ['.ogg', '.mp3'], `${a.key} formats`);
      assert.ok(a.description && a.description.length > 12, `${a.key} description`);
    }
  });

  test(`${card}: every file has both formats on disk (no 404s) and a credit row`, () => {
    const credits = readFileSync(at('public/game/audio/AUDIO_CREDITS.md'), 'utf8');
    for (const a of list) {
      for (const ext of a.formats) {
        assert.ok(existsSync(file(a, ext)) && statSync(file(a, ext)).size > 2_000, `${a.key}${ext}`);
        assert.ok(credits.includes(`| \`${a.path.replace('/game/audio/', '')}${ext}\` |`), `${a.key}${ext} is credited`);
      }
    }
  });

  test(`${card}: measured level, true peak and play-back loudness`, { skip }, () => {
    for (const a of list) {
      for (const ext of a.formats) {
        const x = samples(file(a, ext));
        const m = levels(file(a, ext), x.length / 44100);
        assert.ok(Math.abs(m.lufs - lufs) <= tolerance, `${a.key}${ext} is ${m.lufs} LUFS, wanted ${lufs} +-${tolerance}`);
        assert.ok(m.peak <= peakMax, `${a.key}${ext} true peak ${m.peak} dBTP`);
        assert.ok(m.loudest - m.lufs <= swing, `${a.key}${ext}: a 400 ms stretch is ${m.loudest} LUFS`);
        const played = m.lufs + 20 * Math.log10(a.volume);
        assert.ok(played >= playedRange[0] && played <= playedRange[1], `${a.key}${ext} plays at ${played.toFixed(1)} LUFS`);
      }
    }
  });

  if (loop) {
    test(`${card}: the .ogg loop point has no click, no gap and no fade`, { skip }, () => {
      for (const a of list) {
        const x = samples(file(a, '.ogg'));
        assert.equal(x.length, loopSeconds * 44100, `${a.key} length`);
        const steps = Float32Array.from({ length: x.length - 1 }, (_, i) => Math.abs(x[i + 1] - x[i])).sort();
        const wrap = Math.abs(x[0] - x[x.length - 1]);
        assert.ok(wrap <= steps[Math.floor(steps.length * 0.99)], `${a.key} jumps ${wrap} at the loop point`);
        const n = 4410; // 100 ms
        const db = 20 * Math.log10(rms(x, 0, n) / rms(x, x.length - n, n));
        assert.ok(Math.abs(db) <= 4, `${a.key}: the two sides of the loop point differ by ${db.toFixed(1)} dB`);
      }
    });
  } else {
    test(`${card}: short, soft at the start and silent at the end`, { skip }, () => {
      for (const a of list) {
        const x = samples(file(a, '.ogg'));
        const seconds = x.length / 44100;
        assert.ok(seconds >= 0.15 && seconds < maxSeconds, `${a.key} is ${seconds.toFixed(2)} s`);
        const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        assert.ok(Math.abs(x[0]) < 0.06 * peak + 1e-4, `${a.key} starts at ${x[0]} (a click)`);
        assert.ok(rms(x, 0, 220) < 0.35 * peak, `${a.key} starts with a bang (first 5 ms)`);
        assert.ok(rms(x, x.length - 441, 441) < 0.02 * peak + 1e-4, `${a.key} does not end in silence`);
      }
    });
  }
}
