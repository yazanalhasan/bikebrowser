// Act 2 Wave 1 (AU1, Work Board Card #69): the standalone Act 2 audio manifest
// draft names only real, non-empty .ogg + .mp3 files in the new Act 2 audio
// folder, follows the manifest schema, stays unwired, and every file is credited.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACT2_AUDIO_MANIFEST_DRAFT,
  ACT2_STINGERS,
  ACT2_AMBIENT,
  ACT2_SFX_MAP,
  ACT2_ALL_ASSETS,
  ACT2_ASSET_MAP,
} from '../src/renderer/game/audio/act2AudioManifest.draft.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const act2Dir = join(root, 'public', 'game', 'act2', 'audio');
const read = (p) => readFileSync(join(root, p), 'utf8');

const CATEGORIES = ['music', 'ambient', 'sfx_bike', 'sfx_ui', 'sfx_world', 'stinger'];
const BUSES = ['music', 'sfx', 'ambient'];
const MOODS = ['garage', 'ride', 'discovery', 'quest', 'reward', 'ambient', 'ui', 'mechanic', 'world'];

function looksLikeAudio(path) {
  const head = readFileSync(path).subarray(0, 12);
  if (path.endsWith('.ogg')) return head.subarray(0, 4).toString('latin1') === 'OggS';
  if (path.endsWith('.mp3')) {
    return head.subarray(0, 3).toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  }
  return false;
}

function filesOnDisk() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ogg|mp3|m4a|wav)$/i.test(name)) out.push(relative(act2Dir, p).replace(/\\/g, '/'));
    }
  };
  walk(act2Dir);
  return out.sort();
}

test('the Act 2 manifest draft is marked as an unwired Act 2 draft', () => {
  assert.equal(ACT2_AUDIO_MANIFEST_DRAFT.act, 2);
  assert.equal(ACT2_AUDIO_MANIFEST_DRAFT.status, 'draft');
  assert.equal(ACT2_AUDIO_MANIFEST_DRAFT.wired, false);
  assert.equal(ACT2_AUDIO_MANIFEST_DRAFT.cultureNeutral, true);
  assert.equal(ACT2_AUDIO_MANIFEST_DRAFT.card, 69);
});

test('the draft covers the transition stinger, the global map ambience and map UI sounds', () => {
  assert.ok(ACT2_STINGERS.some((a) => a.key === 'act2_transition_stinger'));
  assert.ok(ACT2_AMBIENT.some((a) => a.key === 'act2_global_map_ambience' && a.loop === true));
  assert.ok(ACT2_SFX_MAP.length >= 6, ACT2_SFX_MAP.length + ' map sounds');
  assert.equal(ACT2_ALL_ASSETS.length, ACT2_STINGERS.length + ACT2_AMBIENT.length + ACT2_SFX_MAP.length);
  assert.equal(new Set(ACT2_ALL_ASSETS.map((a) => a.key)).size, ACT2_ALL_ASSETS.length, 'no key twice');
  assert.equal(Object.keys(ACT2_ASSET_MAP).length, ACT2_ALL_ASSETS.length);
});

test('every Act 2 draft entry follows the audio manifest schema', () => {
  for (const a of ACT2_ALL_ASSETS) {
    assert.match(a.key, /^act2_[a-z0-9_]+$/, a.key + ': key');
    assert.equal(typeof a.path, 'string');
    assert.ok(a.path.startsWith('/game/act2/audio/'), a.key + ': path under the new Act 2 folder');
    assert.doesNotMatch(a.path, /\.(ogg|mp3)$/, a.key + ': path without extension');
    assert.deepEqual(a.formats, ['.ogg', '.mp3'], a.key + ': ships both formats');
    assert.ok(CATEGORIES.includes(a.category), a.key + ': category ' + a.category);
    assert.equal(typeof a.loop, 'boolean', a.key + ': loop');
    assert.ok(a.volume > 0 && a.volume <= 1, a.key + ': volume');
    assert.ok(BUSES.includes(a.bus), a.key + ': bus');
    assert.equal(a.style, 'modern', a.key + ': region-neutral style');
    assert.ok(MOODS.includes(a.mood), a.key + ': mood');
    assert.equal(a.act, 2, a.key + ': act');
    assert.equal(a.cultureNeutral, true, a.key + ': cultureNeutral');
    assert.ok(a.description && a.description.length > 10, a.key + ': description');
    assert.equal(ACT2_ASSET_MAP[a.key], a);
  }
  for (const a of ACT2_STINGERS) assert.equal(a.category, 'stinger');
  for (const a of ACT2_AMBIENT) assert.equal(a.category, 'ambient');
});

test('every Act 2 draft entry has a non-empty .ogg and .mp3 file: no 404s', () => {
  for (const a of ACT2_ALL_ASSETS) {
    for (const ext of ['.ogg', '.mp3']) {
      const p = join(root, 'public', a.path.replace(/^\//, '') + ext);
      assert.ok(existsSync(p), a.key + ': missing ' + a.path + ext);
      assert.ok(statSync(p).size > 1000, a.key + ': ' + a.path + ext + ' is empty or tiny');
      assert.ok(looksLikeAudio(p), a.key + ': ' + a.path + ext + ' is not a real ' + ext + ' file');
    }
  }
});

test('every file in the Act 2 audio folder is in the draft, and every file is credited CC0', () => {
  const named = ACT2_ALL_ASSETS.flatMap((a) => ['.ogg', '.mp3'].map((e) => a.path.replace('/game/act2/audio/', '') + e)).sort();
  assert.deepEqual(filesOnDisk(), named);
  const prov = read('public/game/act2/audio/ACT2_AU1_AUDIO_PROVENANCE.md');
  assert.match(prov, /CC0 1\.0/);
  for (const f of named) {
    const base = f.replace(/\.(ogg|mp3)$/, '');
    assert.ok(prov.includes('\`' + base + '.ogg\`'), f + ' credited');
  }
});

test('the Act 2 draft is not wired into Act 1 audio or scenes', () => {
  const manifest = read('src/renderer/game/audio/audioManifest.js');
  assert.doesNotMatch(manifest, /act2AudioManifest|act2_/);
  const walk = (dir, acc = []) => {
    for (const name of readdirSync(join(root, dir))) {
      const rel = dir + '/' + name;
      if (statSync(join(root, rel)).isDirectory()) walk(rel, acc);
      else if (/\.(js|jsx|ts|tsx)$/.test(name) && rel !== 'src/renderer/game/audio/act2AudioManifest.draft.js') acc.push(rel);
    }
    return acc;
  };
  for (const f of walk('src')) {
    assert.doesNotMatch(read(f), /act2AudioManifest\.draft/, f + ' imports the draft');
  }
});

test('Wave 1 culture gate: the Act 2 draft has no cultural or voice content', () => {
  const text = read('src/renderer/game/audio/act2AudioManifest.draft.js').toLowerCase().replace(/arabic-inspired/g, '');
  for (const word of ['oud', 'qanun', 'nay', 'tarab', 'maqam', 'arabic', 'voice', 'speech', 'tts', 'pakistan', 'malay']) {
    assert.ok(!new RegExp('\\b' + word + '\\b').test(text), 'draft mentions ' + word);
  }
});
