// Every sound the manifest names has a real file, and every file is credited.
//
// Before the sound pass 38 of 51 keys had no file: the browser asked for
// .ogg, .mp3 and .wav, got three 404s, and played a thin beep. This test
// covers effects, ambient, stingers and music, so a key cannot be added
// without its files again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ALL_ASSETS, ASSET_MAP, SCENE_MUSIC, SCENE_MUSIC_ALT, SCENE_AMBIENT } from '../src/renderer/game/audio/audioManifest.js';
import { getDefaultAudioSettings } from '../src/renderer/game/audio/audioSettings.js';
import { formatsFor } from '../src/renderer/game/audio/AudioManager.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const audioDir = join(root, 'public', 'game', 'audio');
const read = (p) => readFileSync(join(root, p), 'utf8');
const fileFor = (asset, ext) => join(root, 'public', asset.path.replace(/^\//, '') + ext);

/** The keys that have no file on purpose: the built-in synthesizer plays them. */
const PROCEDURAL = ['desert_discovery', 'garage_theme', 'neighborhood_day', 'quest_active'];

/** Is this the start of a real audio file of that type? */
function looksLikeAudio(path) {
  const head = readFileSync(path).subarray(0, 12);
  if (path.endsWith('.ogg')) return head.subarray(0, 4).toString('latin1') === 'OggS';
  if (path.endsWith('.mp3')) {
    return head.subarray(0, 3).toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  }
  return false;
}

function audioFilesOnDisk() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ogg|mp3|m4a|wav)$/i.test(name)) out.push(relative(audioDir, p).replace(/\\/g, '/'));
    }
  };
  walk(audioDir);
  return out.sort();
}

test('the manifest covers every kind of sound (the scan is not empty)', () => {
  const kinds = new Set(ALL_ASSETS.map((a) => a.category));
  for (const k of ['music', 'stinger', 'ambient', 'sfx_bike', 'sfx_ui', 'sfx_world']) assert.ok(kinds.has(k), k);
  assert.ok(ALL_ASSETS.length >= 55, `${ALL_ASSETS.length} keys`);
  assert.equal(new Set(ALL_ASSETS.map((a) => a.key)).size, ALL_ASSETS.length, 'no key twice');
});

test('every manifest path has a non-empty audio file: no 404s', () => {
  const missing = [];
  for (const asset of ALL_ASSETS) {
    if (asset.procedural) continue;
    const present = ['.ogg', '.mp3'].filter((ext) => existsSync(fileFor(asset, ext)));
    if (present.length === 0) { missing.push(`${asset.key}: no file at ${asset.path}.ogg or .mp3`); continue; }
    for (const ext of present) {
      const p = fileFor(asset, ext);
      if (statSync(p).size === 0) missing.push(`${asset.key}: ${asset.path}${ext} is 0 bytes`);
      else if (!looksLikeAudio(p)) missing.push(`${asset.key}: ${asset.path}${ext} is not audio`);
    }
  }
  assert.deepEqual(missing, []);
});

test('the first format the loader asks for is always there, so no request fails', () => {
  const wouldFail = [];
  for (const asset of ALL_ASSETS) {
    if (asset.procedural) continue;
    const order = Array.isArray(asset.formats) && asset.formats.length ? asset.formats : ['.ogg', '.mp3'];
    if (!existsSync(fileFor(asset, order[0]))) wouldFail.push(`${asset.key}: asks for ${order[0]} first`);
    for (const ext of asset.formats || []) {
      assert.ok(existsSync(fileFor(asset, ext)), `${asset.key} declares ${ext}`);
    }
  }
  assert.deepEqual(wouldFail, []);
});

test('every format the loader may fall back to is on disk (an .ogg-only track must say so)', () => {
  // The loader stops at the first format that decodes, so a browser that cannot
  // decode .ogg goes on to ask for .mp3. Both must exist unless the entry says
  // it ships in one format only.
  const missing = ALL_ASSETS.flatMap((asset) => formatsFor(asset)
    .filter((ext) => !existsSync(fileFor(asset, ext)))
    .map((ext) => `${asset.key}: ${asset.path}${ext}`));
  assert.deepEqual(missing, []);
});

test('effects, ambient loops and stingers ship as .ogg with an .mp3 fallback', () => {
  const short = [];
  for (const asset of ALL_ASSETS) {
    if (asset.procedural || asset.category === 'music') continue;
    // The two stingers from before the sound pass are .ogg only and are
    // not touched by it (no music or stinger changes).
    if (['reward_tarabi_stinger', 'upgrade_unlock_hybrid'].includes(asset.key)) continue;
    for (const ext of ['.ogg', '.mp3']) {
      if (!existsSync(fileFor(asset, ext))) short.push(`${asset.key}${ext}`);
    }
  }
  assert.deepEqual(short, []);
});

test('the only keys without a file are the four the synthesizer plays, and no scene is pointed at them', () => {
  assert.deepEqual(ALL_ASSETS.filter((a) => a.procedural).map((a) => a.key).sort(), PROCEDURAL);
  for (const key of PROCEDURAL) assert.equal(ASSET_MAP[key].category, 'music');
  for (const map of [SCENE_MUSIC, SCENE_MUSIC_ALT, SCENE_AMBIENT]) {
    for (const [scene, key] of Object.entries(map)) {
      assert.ok(ASSET_MAP[key], `${scene} -> ${key} is not a key`);
      assert.equal(Boolean(ASSET_MAP[key].procedural), false, `${scene} plays ${key}, which has no file`);
    }
  }
  // The loader does not go looking for a file it knows is not there.
  const mgr = read('src/renderer/game/audio/AudioManager.js');
  assert.match(mgr, /const exts = formatsFor\(asset\);/);
  assert.match(mgr, /for \(const ext of formatsFor\(asset\)\)/);
  assert.match(mgr, /if \(!asset \|\| asset\.procedural\) return \[\];/);
  assert.match(mgr, /AUDIO_EXTENSIONS = Object\.freeze\(\['\.ogg', '\.mp3'\]\)/);
  // The procedural beep stays as the fallback for a file that fails to load.
  assert.match(mgr, /generateProceduralSound\(this\.ctx, key\)/);
});

test('the five approved effects are keys, have files, and are played somewhere', () => {
  const sources = {
    bike_bell: 'src/renderer/game/scenes/ZuzuGarageScene.js',
    splash: 'src/renderer/game/scenes/CommunityPoolScene.js',
    lab_bubbling: 'src/renderer/game/scenes/LabRigBase.js',
    dialog_blip: 'src/renderer/game/GameContainer.jsx',
    footstep: 'src/renderer/game/entities/Player.js',
  };
  for (const [key, file] of Object.entries(sources)) {
    assert.ok(ASSET_MAP[key], `${key} is a manifest key`);
    assert.ok(existsSync(fileFor(ASSET_MAP[key], '.ogg')), `${key}.ogg`);
    assert.match(read(file), new RegExp(`playSfx\\?\\.\\('${key}'`), `${key} is played in ${file}`);
  }
  assert.match(read('src/renderer/game/scenes/LakeEdgeScene.js'), /playSfx\?\.\('splash'\)/);
  // The blip marks a line; it must not cover the words.
  assert.ok(ASSET_MAP.dialog_blip.volume <= 0.2, 'dialog_blip is quiet');
});

test('every audio file is in AUDIO_CREDITS.md, and nothing is credited that is not there', () => {
  const credits = read('public/game/audio/AUDIO_CREDITS.md');
  const rows = [...credits.matchAll(/^\| `([^`]+\.(?:ogg|mp3|m4a|wav))` \| (.+?) \| (.+?) \| (.+?) \|$/gm)]
    .map((m) => ({ file: m[1], source: m[2], licence: m[3], url: m[4] }));
  const listed = rows.map((r) => r.file).sort();
  assert.deepEqual(listed, audioFilesOnDisk());
  for (const r of rows) {
    assert.ok(r.source.length > 10, `${r.file} has a source`);
    assert.ok(r.licence.length > 2, `${r.file} has a licence`);
    assert.ok(r.url.length > 2, `${r.file} has a URL or a script`);
  }
  // Sources allowed by the brief: CC0 packs, originals made with free tools, the owner's Suno tracks.
  for (const r of rows) {
    assert.match(r.source, /^(Kenney, |original, made with |"[^"]+", artist `yazanalhasan`, made with Suno|an empty placeholder)/, r.file);
    assert.doesNotMatch(r.source, /freesound|stable audio|elevenlabs|budiob/i, r.file);
  }
  const suno = rows.filter((r) => /made with Suno/.test(r.source));
  assert.equal(suno.length, 8);
  for (const r of suno) {
    assert.match(r.source, /paid Suno plan/);
    assert.match(r.source, /29 Nov 2026/);
    assert.match(r.url, /^https:\/\/suno\.com\/song\/[0-9a-f-]{36}$/);
  }
  for (const r of rows.filter((x) => /^Kenney/.test(x.source))) {
    assert.equal(r.licence, 'CC0 1.0');
    assert.match(r.url, /^https:\/\/kenney\.nl\/assets\//);
  }
});

test('one-shot effects are short and small; the build report says they are under the peak limit', () => {
  const report = JSON.parse(read('scripts/audio/act1_sfx_report.json'));
  assert.ok(report.length >= 38);
  for (const r of report) {
    assert.ok(r.true_peak_dbtp <= -1.0, `${r.file} peaks at ${r.true_peak_dbtp} dBTP`);
    const looped = ALL_ASSETS.find((a) => a.path === `/game/audio/${r.file}`)?.loop;
    if (r.kind === 'sfx' && !looped) assert.ok(r.seconds < 2.0, `${r.file} is ${r.seconds}s`);
    if (r.kind === 'sfx') assert.ok(r.lufs <= -13.0, `${r.file} is louder than the target: ${r.lufs}`);
    else assert.ok(Math.abs(r.lufs + 16) <= 1.0, `${r.file} is ${r.lufs} LUFS, not about -16`);
    assert.ok(r.ogg_bytes < 120_000 && r.mp3_bytes < 260_000, `${r.file} is small`);
  }
});

test('no music was changed: the same files, the same scene mapping', () => {
  const music = audioFilesOnDisk().filter((f) => f.startsWith('music/'));
  // Act 2 added one original loop (altiplano_loop); the older files are unchanged.
  assert.deepEqual(music, [
    'music/altiplano_loop.mp3', 'music/altiplano_loop.ogg',
    'music/desert_discovery.ogg', 'music/garage_warm_oud.ogg', 'music/neighborhood_hybrid_ride.ogg',
    'music/pixel_pedal_parade.mp3', 'music/pixel_pedal_parade_v2.mp3', 'music/pixel_pedal_parade_v3.mp3',
    'music/pixel_pedal_parade_v4.mp3', 'music/pyramid_sandwalk.mp3', 'music/qanun_jar_lid.mp3',
    'music/quest_focus_hybrid.ogg', 'music/warm_hands_quiet_gears.mp3', 'music/workshop_tarab.mp3',
  ]);
  assert.equal(statSync(join(audioDir, 'music/desert_discovery.ogg')).size, 0, 'still the empty placeholder');
  assert.equal(SCENE_MUSIC.ZuzuGarageScene, 'pixel_pedal_parade_v4');
  assert.equal(SCENE_MUSIC.DryWashScene, 'pyramid_sandwalk');
  assert.equal(Object.values(SCENE_MUSIC).includes('desert_discovery'), false);
});

test('the approved defaults, and a muted iPhone stays quiet', () => {
  const d = getDefaultAudioSettings();
  assert.equal(d.masterMute, false);
  assert.equal(d.musicVolume, 0.65);
  assert.equal(d.sfxVolume, 0.8);
  assert.equal(d.ambientVolume, 0.45);
  assert.ok(d.musicVolume < d.sfxVolume, 'music quieter than effects');
  assert.match(read('src/renderer/game/audio/audioSettings.js'), /STORAGE_KEY = 'bikebrowser_audio_settings'/);
  // Effects go through Web Audio, which iOS lets ignore the silent switch
  // unless the page asks for the 'ambient' audio session.
  const mgr = read('src/renderer/game/audio/AudioManager.js');
  const at = mgr.indexOf("navigator.audioSession.type = 'ambient'");
  assert.ok(at > 0 && at < mgr.indexOf('this.ctx = new (window.AudioContext'), 'set before the context is made');
});

test('the five Bridge Quest effects are keys with both files, credited, and played by DryWashScene', () => {
  const scene = read('src/renderer/game/scenes/DryWashScene.js');
  const report = JSON.parse(read('scripts/audio/bridge_quest_sfx_report.json'));
  const keys = ['bridge_plank_thud', 'bridge_wood_creak', 'bridge_bike_roll', 'bridge_comic_collapse', 'bridge_hold_chime'];
  assert.deepEqual(report.map((r) => r.file.split('/').pop()).sort(), [...keys].sort());
  for (const key of keys) {
    const asset = ASSET_MAP[key];
    assert.ok(asset, `${key} is a manifest key`);
    assert.deepEqual(asset.formats, ['.ogg', '.mp3'], `${key} ships .ogg and .mp3`);
    assert.equal(asset.loop, false, `${key} is a one-shot`);
    for (const ext of ['.ogg', '.mp3']) {
      const f = fileFor(asset, ext);
      assert.ok(existsSync(f) && statSync(f).size > 1000, `${key}${ext} exists`);
      assert.ok(looksLikeAudio(f), `${key}${ext} is audio`);
    }
    // Played either directly or through the scene's safe helper.
    // Directly, or queued as a ride cue: cue(ms, 'key').
    assert.ok(scene.includes(`_playBridgeSfx(scene, '${key}')`) || scene.includes(`cue(`) && scene.includes(`'${key}')`), `${key} is played in DryWashScene`);
  }
  for (const r of report) {
    assert.ok(r.true_peak_dbtp <= -1.3, `${r.file} peaks at ${r.true_peak_dbtp} dBTP`);
    assert.ok(r.seconds < 2.0, `${r.file} is ${r.seconds}s`);
    assert.ok(r.lufs <= -13.0, `${r.file} is ${r.lufs} LUFS`);
  }
  // Every cue goes through the helper, which never throws when audio is missing.
  assert.match(scene, /_playBridgeSfx\(scene, key\) \{[\s\S]{0,40}try \{/);
});
