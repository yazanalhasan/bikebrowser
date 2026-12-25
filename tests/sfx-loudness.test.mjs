// Every effect file sits in one loudness window (scripts/audio/loudness_targets.json).
// Needs ffmpeg, ffprobe and python on the path; says so and skips if they are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/audio/measure_loudness.py', import.meta.url));
const has = (cmd) => spawnSync(cmd, [cmd === 'python' ? '--version' : '-version']).status === 0;
const missing = ['python', 'ffmpeg', 'ffprobe'].filter((c) => !has(c));

test('every sfx file is inside its loudness window and under the peak limit', {
  skip: missing.length ? `not installed: ${missing.join(', ')}` : false,
}, () => {
  const r = spawnSync('python', [script, '--check'], { encoding: 'utf8' });
  const out = r.stdout.split('\n').filter((l) => / OUT\r?$|files,/.test(l)).join('\n');
  assert.equal(r.status, 0, `${out}\n${r.stderr}`);
});
