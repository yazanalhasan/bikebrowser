// Act 2 Wave 1 (AU2, Work Board Card #70): spacecraft planner & materials lab SFX.
//
// Checks that every AU2 cue ships as a non-empty .ogg and .mp3 in the new Act 2
// audio folder, that the standalone AU2 manifest draft, the provenance notes and
// the build report all list exactly the same files, and that the levels stay
// kid-friendly (true peak at or below -1.3 dBTP, about -16 LUFS, short one-shots).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const act2Dir = join(root, 'public', 'game', 'act2', 'audio');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const KEYS = ['spacecraft_select', 'spacecraft_attach', 'spacecraft_test', 'spacecraft_pass', 'spacecraft_retry'];
const ACTIONS = ['select', 'attach', 'test', 'pass', 'retry'];
const EXTS = ['.ogg', '.mp3'];

function looksLikeAudio(path) {
  const head = readFileSync(path).subarray(0, 12);
  if (path.endsWith('.ogg')) return head.subarray(0, 4).toString('latin1') === 'OggS';
  return head.subarray(0, 3).toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
}

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push(p.slice(base.length + 1).replace(/\\/g, '/'));
  }
  return out.sort();
}

test('AU2: the five spacecraft planner / lab cues exist as non-empty .ogg and .mp3', () => {
  for (const key of KEYS) {
    for (const ext of EXTS) {
      const p = join(act2Dir, 'spacecraft', key + ext);
      assert.ok(existsSync(p), `${key}${ext} exists`);
      assert.ok(statSync(p).size > 1000, `${key}${ext} is non-empty (${statSync(p).size} bytes)`);
      assert.ok(looksLikeAudio(p), `${key}${ext} is real audio`);
    }
  }
});

test('AU2: the standalone manifest draft lists exactly the five cues with both formats', () => {
  const m = json('public/game/act2/audio/au2_spacecraft_sfx_manifest.json');
  assert.equal(m.card, 70);
  assert.deepEqual(m.cues.map((c) => c.key).sort(), [...KEYS].sort());
  assert.deepEqual(m.cues.map((c) => c.action).sort(), [...ACTIONS].sort());
  for (const c of m.cues) {
    assert.equal(c.path, `/game/act2/audio/spacecraft/${c.key}`);
    assert.deepEqual(c.formats, EXTS);
    assert.equal(c.loop, false);
    for (const ext of c.formats) {
      const p = join(root, 'public', c.path.replace(/^\//, '') + ext);
      assert.ok(existsSync(p) && statSync(p).size > 1000, `${c.key}${ext} from manifest`);
    }
  }
});

test('AU2: every AU2 audio file has provenance (source + CC0 licence) and nothing extra is undocumented', () => {
  const prov = json('public/game/act2/audio/AU2_SPACECRAFT_SFX_PROVENANCE.json');
  assert.equal(prov.licence, 'CC0 1.0 (made for this game)');
  assert.match(prov.third_party_samples, /^none/);
  const expected = KEYS.flatMap((k) => EXTS.map((e) => `spacecraft/${k}${e}`)).sort();
  assert.deepEqual(prov.files.map((f) => f.file).sort(), expected);
  const onDisk = walk(act2Dir).filter((f) => /\.(ogg|mp3|wav|m4a)$/i.test(f) && f.startsWith('spacecraft/'));
  assert.deepEqual(onDisk, expected, 'audio files in spacecraft/ match the provenance list');

  const md = read('public/game/act2/audio/AU2_SPACECRAFT_SFX_PROVENANCE.md');
  const mdRows = md.split('\n').filter((l) => /^\| `spacecraft\//.test(l)).map((l) => l.split('|').map((s) => s.trim()));
  assert.deepEqual(mdRows.map((r) => r[1].replace(/`/g, '')).sort(), expected);
  for (const r of mdRows) {
    assert.match(r[2], /^original, made with Python, NumPy and SciPy/);
    assert.equal(r[3], 'CC0 1.0 (made for this game)');
    assert.equal(r[4], '`scripts/audio/build_act2_au2_spacecraft_sfx.py`');
  }
});

test('AU2: the build report shows short, level-matched, peak-safe one-shots', () => {
  const report = json('scripts/audio/act2_au2_spacecraft_sfx_report.json');
  assert.deepEqual(report.map((r) => r.key).sort(), [...KEYS].sort());
  for (const r of report) {
    assert.ok(r.true_peak_dbtp <= -1.3, `${r.key}.ogg peaks at ${r.true_peak_dbtp} dBTP`);
    assert.ok(r.mp3_true_peak_dbtp <= -1.3, `${r.key}.mp3 peaks at ${r.mp3_true_peak_dbtp} dBTP`);
    assert.ok(Math.abs(r.lufs + 16) <= 1.0, `${r.key}.ogg is ${r.lufs} LUFS`);
    assert.ok(Math.abs(r.mp3_lufs + 16) <= 1.0, `${r.key}.mp3 is ${r.mp3_lufs} LUFS`);
    assert.ok(r.seconds > 0.1 && r.seconds < 2.0, `${r.key} is ${r.seconds}s`);
    assert.equal(r.ogg_bytes, statSync(join(act2Dir, 'spacecraft', r.key + '.ogg')).size, `${r.key}.ogg size matches report`);
    assert.equal(r.mp3_bytes, statSync(join(act2Dir, 'spacecraft', r.key + '.mp3')).size, `${r.key}.mp3 size matches report`);
  }
});

test('AU2: Wave 1 boundaries - audioManifest.js does not reference the AU2 cues and no AU2 audio sits under public/game/audio', () => {
  const manifest = read('src/renderer/game/audio/audioManifest.js');
  for (const key of KEYS) assert.equal(manifest.includes(key), false, `${key} not added to audioManifest.js`);
  const legacy = walk(join(root, 'public', 'game', 'audio'));
  for (const key of KEYS) assert.equal(legacy.some((f) => f.includes(key)), false, `${key} not under public/game/audio`);
});
