// Act 2 sound cues (card #45): every cue resolves to a shipped file, the
// workshops are actually wired to them, and a hidden tab cannot unmute a
// paused game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ASSET_MAP, SCENE_AMBIENT, SCENE_MUSIC } from '../src/renderer/game/audio/audioManifest.js';
import AudioManager from '../src/renderer/game/audio/AudioManager.js';
import { ACT2_CUES, cue, newFault } from '../src/renderer/game/systems/act2Cues.js';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

function recorder() {
  const log = [];
  const audio = { playSfx: (k) => log.push(['sfx', k]), playStinger: (k) => log.push(['stinger', k]) };
  return { log, scene: { registry: { get: () => audio } } };
}

test('every Act 2 cue is a manifest key with an .ogg and an .mp3 on disk', () => {
  for (const key of Object.values(ACT2_CUES)) {
    assert.ok(ASSET_MAP[key], `${key} is a key`);
    for (const ext of ['.ogg', '.mp3']) {
      assert.ok(existsSync(fileURLToPath(new URL(`public${ASSET_MAP[key].path}${ext}`, root))), `${key}${ext}`);
    }
  }
});

test('the Altiplano has its own music and ambient bed', () => {
  assert.equal(SCENE_MUSIC.AltiplanoScene, 'altiplano_loop');
  assert.equal(SCENE_AMBIENT.AltiplanoScene, 'desert_wind');
});

test('cue plays effects and stingers, and is silent without an audio manager', () => {
  const r = recorder();
  cue(r.scene, 'leadClip');
  cue(r.scene, 'proven');
  cue(r.scene, 'nothing');
  assert.deepEqual(r.log, [['sfx', 'battery_lead_clip'], ['stinger', 'reward_stinger']]);
  cue({ registry: { get: () => null } }, 'tap');
  cue(undefined, 'tap');
});

test('a wiring fault warns once when it appears, not on every redraw', () => {
  const r = recorder();
  let seen = newFault(r.scene, undefined, { issues: [{ code: 'loose' }] });
  assert.equal(r.log.length, 0, 'an unattached lead is not a fault');
  seen = newFault(r.scene, seen, { issues: [{ code: 'reversed', ids: ['c2'] }] });
  seen = newFault(r.scene, seen, { issues: [{ code: 'reversed', ids: ['c2'] }] });
  assert.equal(r.log.length, 1);
  seen = newFault(r.scene, seen, { issues: [] });
  newFault(r.scene, seen, { issues: [{ code: 'parallel_mismatch' }] });
  assert.equal(r.log.length, 2);
});

test('both workshop scenes call every cue they need', () => {
  const bench = read('src/renderer/game/scenes/EbikeBenchScene.js');
  const pack = read('src/renderer/game/scenes/BatteryPackScene.js');
  for (const name of ['open', 'close', 'tap', 'partFit', 'motorSpin', 'fail']) assert.match(bench, new RegExp(`cue\\([^;]*'${name}'`), `bench: ${name}`);
  assert.match(bench, /cue\(this, r\.ok \? 'proven' : 'fail'\)/);
  for (const name of ['open', 'close', 'tap', 'partFit', 'leadClip', 'fail']) assert.match(pack, new RegExp(`cue\\([^;]*'${name}'`), `battery: ${name}`);
  assert.match(pack, /newFault\(this, this\._faults, this\._analysis\)/);
});

test('coming back to the tab does not restart sound the game has suspended (pause menu)', () => {
  const calls = [];
  const mgr = new AudioManager();
  mgr.ctx = { state: 'running', suspend() { this.state = 'suspended'; calls.push('suspend'); }, resume() { this.state = 'running'; calls.push('resume'); } };
  const doc = globalThis.document;
  try {
    globalThis.document = { hidden: true };
    mgr._onVisibility();
    mgr.suspend(); // GameContainer pauses the game when the tab hides
    globalThis.document = { hidden: false };
    mgr._onVisibility();
    assert.equal(mgr.ctx.state, 'suspended', 'still paused, still quiet');
    mgr.resume(); // the child closes the pause menu
    assert.equal(mgr.ctx.state, 'running');
    // Not paused by the game: a hidden tab is quiet and comes back on its own.
    globalThis.document = { hidden: true };
    mgr._onVisibility();
    assert.equal(mgr.ctx.state, 'suspended');
    globalThis.document = { hidden: false };
    mgr._onVisibility();
    assert.equal(mgr.ctx.state, 'running');
  } finally {
    globalThis.document = doc;
  }
});
