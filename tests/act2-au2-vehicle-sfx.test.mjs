// Act 2 Wave 1 (AU2, Work Board Card #70, re-scoped Dec 24 2026 per arc.md v1.5):
// generalized Vehicle Planner & Workbench SFX.
//
// Checks that every AU2 cue ships as a non-empty, decodable .ogg and .mp3 in the
// new Act 2 audio folder public/game/act2/audio/vehicle/, that the standalone AU2
// manifest draft, the provenance notes (MD + JSON with SHA-256) and the build
// report all list exactly the same files, that no spacecraft-only AU2 file
// remains, and that the levels stay kid-friendly: true peak re-measured on the
// shipped files with ffmpeg at or below -1.3 dBTP, about -16 LUFS, short one-shots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const act2Dir = join(root, 'public', 'game', 'act2', 'audio');
const vehDir = join(act2Dir, 'vehicle');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

const KEYS = ['vehicle_select', 'vehicle_attach', 'vehicle_test', 'vehicle_pass', 'vehicle_retry'];
const ACTIONS = ['select', 'attach', 'test', 'pass', 'retry'];
const EXTS = ['.ogg', '.mp3'];
const PEAK_CEILING_DBTP = -1.3;

function looksLikeAudio(path) {
  const head = readFileSync(path).subarray(0, 12);
  if (path.endsWith('.ogg')) return head.subarray(0, 4).toString('latin1') === 'OggS';
  return head.subarray(0, 3).toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
}

function walk(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push(p.slice(base.length + 1).replace(/\\/g, '/'));
  }
  return out.sort();
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' });
  assert.equal(r.status, 0, `ffmpeg ${args.join(' ')} failed: ${(r.stderr || '').slice(-600)}`);
  return r.stderr;
}

function probe(path) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=sample_rate,channels,codec_name:format=duration', '-of', 'json', path], { encoding: 'utf8' });
  assert.equal(r.status, 0, `ffprobe failed on ${path}`);
  const j = JSON.parse(r.stdout);
  return { ...j.streams[0], duration: Number(j.format.duration) };
}

function truePeak(path) {
  const err = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const m = [...err.matchAll(/Peak:\s+(-?[\d.]+|-inf)\s+dBFS/g)];
  assert.ok(m.length, `no true-peak reading for ${path}`);
  return Number(m[m.length - 1][1]);
}

function loudness(path, dur) {
  const loops = dur < 3.0 ? Math.max(0, Math.ceil(3.2 / Math.max(dur, 0.01)) - 1) : 0;
  const err = ffmpeg(['-stream_loop', String(loops), '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']);
  return Number(JSON.parse(err.match(/\{[^{}]*"input_i"[^{}]*\}/s)[0]).input_i);
}

test('AU2: the five Vehicle Planner & Workbench cues exist as non-empty, real, decodable .ogg and .mp3 (44.1 kHz mono)', () => {
  for (const key of KEYS) {
    for (const ext of EXTS) {
      const p = join(vehDir, key + ext);
      assert.ok(existsSync(p), `${key}${ext} exists`);
      assert.ok(statSync(p).size > 1000, `${key}${ext} is non-empty (${statSync(p).size} bytes)`);
      assert.ok(looksLikeAudio(p), `${key}${ext} is real audio`);
      const info = probe(p);
      assert.equal(Number(info.sample_rate), 44100, `${key}${ext} is 44.1 kHz`);
      assert.equal(Number(info.channels), 1, `${key}${ext} is mono`);
      assert.equal(info.codec_name, ext === '.ogg' ? 'vorbis' : 'mp3', `${key}${ext} codec`);
      ffmpeg(['-v', 'error', '-i', p, '-f', 'null', '-']);
    }
  }
});

test('AU2: the standalone manifest draft lists exactly the five vehicle cues with both formats', () => {
  const m = json('public/game/act2/audio/au2_vehicle_sfx_manifest.json');
  assert.equal(m.card, 70);
  assert.deepEqual(m.vehicle_ladder, ['bike', 'e-bike', 'motorcycle', 'car', 'boat', 'plane', 'spacecraft']);
  assert.deepEqual(m.cues.map((c) => c.key).sort(), [...KEYS].sort());
  assert.deepEqual(m.cues.map((c) => c.action).sort(), [...ACTIONS].sort());
  for (const c of m.cues) {
    assert.equal(c.path, `/game/act2/audio/vehicle/${c.key}`);
    assert.deepEqual(c.formats, EXTS);
    assert.equal(c.loop, false);
    for (const ext of c.formats) {
      const p = join(root, 'public', c.path.replace(/^\//, '') + ext);
      assert.ok(existsSync(p) && statSync(p).size > 1000, `${c.key}${ext} from manifest`);
    }
  }
});

test('AU2: every AU2 audio file has provenance (source + CC0 licence + matching SHA-256) and nothing extra is undocumented', () => {
  const prov = json('public/game/act2/audio/AU2_VEHICLE_SFX_PROVENANCE.json');
  assert.equal(prov.licence, 'CC0 1.0 (made for this game)');
  assert.match(prov.third_party_samples, /^none/);
  const expected = KEYS.flatMap((k) => EXTS.map((e) => `vehicle/${k}${e}`)).sort();
  assert.deepEqual(prov.files.map((f) => f.file).sort(), expected);
  for (const f of prov.files) {
    const p = join(act2Dir, f.file);
    assert.ok(existsSync(p), `${f.file} from provenance exists`);
    assert.equal(sha256(p), f.sha256, `${f.file} SHA-256 matches provenance`);
    assert.equal(statSync(p).size, f.bytes, `${f.file} byte size matches provenance`);
  }
  const onDisk = walk(act2Dir).filter((f) => /\.(ogg|mp3|wav|m4a)$/i.test(f) && f.startsWith('vehicle/'));
  assert.deepEqual(onDisk, expected, 'audio files in vehicle/ match the provenance list');

  const md = read('public/game/act2/audio/AU2_VEHICLE_SFX_PROVENANCE.md');
  const mdRows = md.split('\n').filter((l) => /^\| `vehicle\//.test(l)).map((l) => l.split('|').map((s) => s.trim()));
  assert.deepEqual(mdRows.map((r) => r[1].replace(/`/g, '')).sort(), expected);
  for (const r of mdRows) {
    assert.match(r[2], /^original, made with Python, NumPy and SciPy/);
    assert.equal(r[3], 'CC0 1.0 (made for this game)');
    assert.equal(r[4], '`scripts/audio/build_act2_au2_vehicle_sfx.py`');
    const f = r[1].replace(/`/g, '');
    assert.equal(r[5].replace(/`/g, ''), sha256(join(act2Dir, f)), `${f} SHA-256 in provenance MD`);
  }
});

test('AU2: shipped files are short, level-matched (~-16 LUFS) and peak-safe (<= -1.3 dBTP), re-measured with ffmpeg', () => {
  const report = json('scripts/audio/act2_au2_vehicle_sfx_report.json');
  assert.deepEqual(report.map((r) => r.key).sort(), [...KEYS].sort());
  for (const r of report) {
    for (const ext of EXTS) {
      const p = join(vehDir, r.key + ext);
      const info = probe(p);
      const tp = truePeak(p);
      const lufs = loudness(p, info.duration);
      assert.ok(tp <= PEAK_CEILING_DBTP, `${r.key}${ext} true peak ${tp} dBTP exceeds ${PEAK_CEILING_DBTP}`);
      assert.ok(Math.abs(lufs + 16) <= 1.0, `${r.key}${ext} is ${lufs} LUFS`);
      assert.ok(info.duration > 0.1 && info.duration < 2.0, `${r.key}${ext} is ${info.duration}s`);
    }
    assert.ok(r.true_peak_dbtp <= PEAK_CEILING_DBTP && r.mp3_true_peak_dbtp <= PEAK_CEILING_DBTP, `${r.key} report peaks`);
    assert.equal(r.ogg_bytes, statSync(join(vehDir, r.key + '.ogg')).size, `${r.key}.ogg size matches report`);
    assert.equal(r.mp3_bytes, statSync(join(vehDir, r.key + '.mp3')).size, `${r.key}.mp3 size matches report`);
  }
});

test('AU2: re-scope - no spacecraft-only AU2 file remains in the tree', () => {
  const all = walk(act2Dir);
  assert.equal(all.some((f) => /spacecraft/i.test(f)), false, `spacecraft files in act2 audio: ${all.filter((f) => /spacecraft/i.test(f))}`);
  assert.equal(existsSync(join(act2Dir, 'spacecraft')), false, 'spacecraft/ folder removed');
  for (const f of ['scripts/audio/build_act2_au2_spacecraft_sfx.py', 'scripts/audio/act2_au2_spacecraft_sfx_report.json', 'tests/act2-au2-spacecraft-sfx.test.mjs']) {
    assert.equal(existsSync(join(root, f)), false, `${f} removed`);
  }
});

test('AU2: Wave 1 boundaries - audioManifest.js does not reference the AU2 cues and no AU2 audio sits under public/game/audio', () => {
  const manifest = read('src/renderer/game/audio/audioManifest.js');
  for (const key of KEYS) assert.equal(manifest.includes(key), false, `${key} not added to audioManifest.js`);
  const legacy = walk(join(root, 'public', 'game', 'audio'));
  for (const key of KEYS) assert.equal(legacy.some((f) => f.includes(key)), false, `${key} not under public/game/audio`);
});
