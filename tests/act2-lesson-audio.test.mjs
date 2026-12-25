// Act 2 lesson instrument cues (card #194): every cue has both files, is
// credited, sits at one level, never clips, and plays gently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ACT2_LESSON_SFX } from '../src/renderer/game/audio/act2LessonAudio.js';
import { ASSET_MAP } from '../src/renderer/game/audio/audioManifest.js';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const file = (a, ext) => at(`public${a.path}${ext}`);
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

function measure(path, seconds) {
  const run = (pre, filter) => spawnSync('ffmpeg',
    ['-hide_banner', '-nostats', ...pre, '-i', path, '-af', filter, '-f', 'null', '-'],
    { encoding: 'utf8' }).stderr;
  const last = (text, re) => Number([...text.matchAll(re)].at(-1)?.[1]);
  return {
    lufs: last(run(['-stream_loop', String(Math.ceil(3.2 / seconds) - 1)], 'ebur128'), /I:\s+(-?[\d.]+) LUFS/g),
    peak: last(run([], 'ebur128=peak=true'), /Peak:\s+(-?[\d.]+) dBFS/g),
  };
}

test('the six lesson cues are listed once each and clash with no existing key', () => {
  assert.deepEqual(ACT2_LESSON_SFX.map((a) => a.key), ['lesson_connect', 'lesson_meter_rise',
    'lesson_heat_strain', 'lesson_assay_develop', 'lesson_balance_level', 'lesson_retry']);
  for (const a of ACT2_LESSON_SFX) {
    assert.equal(ASSET_MAP[a.key] ?? a, a, `${a.key} is taken`);
    assert.equal(a.loop, false, `${a.key} is a one-shot`);
    assert.equal(a.bus, 'sfx');
  }
});

test('every cue has both formats on disk (no 404s) and a credit row', () => {
  const credits = readFileSync(at('public/game/audio/AUDIO_CREDITS.md'), 'utf8');
  for (const a of ACT2_LESSON_SFX) {
    for (const ext of a.formats) {
      assert.ok(existsSync(file(a, ext)) && statSync(file(a, ext)).size > 1000, `${a.key}${ext}`);
      assert.ok(credits.includes(`| \`${a.path.replace('/game/audio/', '')}${ext}\` |`), `${a.key}${ext} is credited`);
    }
  }
});

test('the files are at about -20 LUFS, under -1 dBTP, short, and play gently', {
  skip: hasFfmpeg ? false : 'ffmpeg is not installed',
}, () => {
  const report = JSON.parse(readFileSync(at('scripts/audio/act2_lesson_sfx_report.json'), 'utf8'));
  for (const a of ACT2_LESSON_SFX) {
    const row = report.find((r) => `/game/audio/${r.file}` === a.path);
    assert.ok(row, `${a.key} is in the report`);
    assert.ok(row.seconds <= 1.25, `${a.key} is ${row.seconds}s`);
    for (const ext of a.formats) {
      const { lufs, peak } = measure(file(a, ext), row.seconds);
      assert.ok(Math.abs(lufs + 20) <= 1, `${a.key}${ext} is ${lufs} LUFS`);
      assert.ok(peak <= -1, `${a.key}${ext} peaks at ${peak} dBTP`);
      // Loudness as heard: file level plus the manifest volume. The existing
      // effects run from about -38 to -19; a lesson cue stays in -30 to -24.
      const played = lufs + 20 * Math.log10(a.volume);
      assert.ok(played >= -30 && played <= -24, `${a.key}${ext} plays at ${played.toFixed(1)} LUFS`);
    }
  }
});
