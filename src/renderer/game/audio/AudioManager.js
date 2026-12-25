/**
 * AudioManager — centralized game audio controller.
 *
 * Uses the Web Audio API directly (not Phaser sound) so it works
 * regardless of Phaser lifecycle and can be controlled from React.
 *
 * Features:
 *   • Volume buses: master, music, sfx, ambient
 *   • Mute toggles per bus
 *   • Music crossfade (smooth scene transitions)
 *   • Ducking (lower music during stingers)
 *   • SFX cooldown (prevent spam)
 *   • Random pitch/volume variation for repeated sounds
 *   • Mobile-safe: no audio until first user gesture
 *   • Visibility-aware: suspend on hidden, resume on visible
 *   • Clean shutdown when leaving /play
 */

import { ALL_ASSETS, ASSET_MAP, SCENE_MUSIC, SCENE_MUSIC_ALT, SCENE_AMBIENT } from './audioManifest.js';
import { loadAudioSettings, saveAudioSettings } from './audioSettings.js';
import { generateProceduralSound } from './proceduralAudio.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const CROSSFADE_MS = 1200;       // music crossfade duration
const DUCK_AMOUNT = 0.35;        // music volume multiplier during ducking
const DUCK_RESTORE_MS = 800;     // time to restore music after duck
const SFX_COOLDOWN_MS = 80;      // min ms between repeated SFX of same key
const PITCH_VARIATION = 0.06;    // ±6% for repeated mechanic sounds
const VOL_VARIATION = 0.08;      // ±8% variation
/**
 * The formats tried, in order. Every file ships as .ogg with an .mp3
 * beside it (Safari), and tests/audio-files-present.test.mjs fails if
 * either is missing, so nothing is requested that is not there.
 */
export const AUDIO_EXTENSIONS = Object.freeze(['.ogg', '.mp3']);

/**
 * The extensions to ask for, for one manifest entry: none for a
 * procedural key (there is no file), the entry's own list when it ships
 * in one format only, otherwise both.
 */
export function formatsFor(asset) {
  if (!asset || asset.procedural) return [];
  return Array.isArray(asset.formats) && asset.formats.length ? asset.formats : AUDIO_EXTENSIONS;
}

// ---------------------------------------------------------------------------
// AudioManager class
// ---------------------------------------------------------------------------
export default class AudioManager {
  constructor() {
    /** @type {AudioContext|null} */
    this.ctx = null;

    // Bus gain nodes
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;

    // Loaded audio buffers: key → AudioBuffer
    this._buffers = new Map();
    // Currently loading keys (avoid duplicate fetches)
    this._loading = new Set();

    // Active sources
    // For music/ambient we prefer streaming via HTMLAudioElement (avoids
    // bulk decodeAudioData which has crashed Chromium on some Windows/AMD
    // setups with large MP3s). Handle shape: { kind: 'stream', el, src } or
    // { kind: 'buffer', source } (procedural fallback when no file exists).
    this._currentMusic = null;
    this._currentMusicKey = null;
    this._currentMusicGainNode = null;

    this._currentAmbient = null;
    this._currentAmbientKey = null;
    this._currentAmbientGainNode = null;

    // SFX cooldown tracking: key → last play timestamp
    this._sfxLastPlayed = new Map();

    // Settings
    this.settings = loadAudioSettings();

    // State
    this._unlocked = false;
    this._suspended = false;
    this._ducking = false;
    this._duckTimer = null;

    // Bind visibility handler
    this._onVisibility = this._onVisibility.bind(this);
  }

  // =========================================================================
  // Lifecycle
  // =========================================================================

  /**
   * Initialize the audio context. Call this on the first user gesture.
   * Returns true if newly initialized, false if already unlocked.
   */
  unlock() {
    if (this._unlocked && this.ctx) return false;

    // A muted iPhone stays quiet. By default iOS lets Web Audio (every
    // effect here) play with the ring/silent switch off while streamed
    // music obeys it, so a child with the phone on silent got clicks and
    // dings but no music. 'ambient' is the audio session a game should
    // ask for: all of it follows the switch, and it mixes with other
    // audio. Safari 16.4+; older browsers have no such property.
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'ambient';
      }
    } catch { /* not supported: nothing to do */ }

    this.ctx = new (window.AudioContext || window.webkitAudioContext)();

    // Build gain node chain: source → bus → master → destination
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.connect(this.masterGain);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.connect(this.masterGain);

    this._applySettings();
    this._unlocked = true;

    document.addEventListener('visibilitychange', this._onVisibility);

    return true;
  }

  /** Whether the audio context has been unlocked by a user gesture. */
  get isUnlocked() {
    return this._unlocked;
  }

  /**
   * Suspend all audio (when leaving /play or tab hidden).
   */
  suspend() {
    if (!this.ctx) return;
    this._suspended = true;
    this.ctx.suspend();
  }

  /**
   * Resume audio (returning to /play or tab visible).
   */
  resume() {
    if (!this.ctx) return;
    this._suspended = false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Stop all currently playing audio (music, ambient, SFX).
   * Does not close the context — use destroy() for full shutdown.
   */
  stopAll() {
    this.stopMusic(200);
    this.stopAmbient(200);
    // No active SFX tracking needed — one-shots auto-stop.
  }

  /**
   * Full shutdown — stop everything, close context.
   */
  destroy() {
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.stopMusic();
    this.stopAmbient();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this._unlocked = false;
    this._buffers.clear();
    this._loading.clear();
    clearTimeout(this._duckTimer);
  }

  // =========================================================================
  // Asset Loading
  // =========================================================================

  /**
   * Preload a single audio asset by key.
   * @param {string} key
   * @returns {Promise<AudioBuffer|null>}
   */
  async load(key) {
    if (this._buffers.has(key)) return this._buffers.get(key);
    if (this._loading.has(key)) return null; // already in flight

    const asset = ASSET_MAP[key];
    if (!asset) {
      console.warn(`[AudioManager] Unknown asset key: ${key}`);
      return null;
    }

    this._loading.add(key);
    try {
      // A procedural key has no file; asking for one would only 404.
      const exts = formatsFor(asset);
      for (const ext of exts) {
        try {
          const resp = await fetch(asset.path + ext);
          if (!resp.ok) continue;
          // A missing file can come back as the app's HTML page with a
          // 200. That is not audio; do not hand it to the decoder.
          const ctype = (resp.headers?.get?.('content-type') || '').toLowerCase();
          if (ctype && !ctype.startsWith('audio/') && !ctype.startsWith('application/ogg')
            && !ctype.startsWith('application/octet-stream')) continue;
          const arrayBuf = await resp.arrayBuffer();
          if (arrayBuf.byteLength === 0) continue;
          const audioBuf = await this.ctx.decodeAudioData(arrayBuf);
          this._buffers.set(key, audioBuf);
          this._loading.delete(key);
          return audioBuf;
        } catch {
          // decode failed for this format, try next
          continue;
        }
      }
      // File missing or empty — try procedural fallback
      const procBuf = await generateProceduralSound(this.ctx, key);
      if (procBuf) {
        this._buffers.set(key, procBuf);
        this._loading.delete(key);
        return procBuf;
      }
      this._loading.delete(key);
      return null;
    } catch {
      // Decode failed — try procedural fallback
      try {
        const procBuf = await generateProceduralSound(this.ctx, key);
        if (procBuf) {
          this._buffers.set(key, procBuf);
          this._loading.delete(key);
          return procBuf;
        }
      } catch { /* ignore */ }
      this._loading.delete(key);
      return null;
    }
  }

  /**
   * Preload multiple assets by key.
   * @param {string[]} keys
   */
  async preloadKeys(keys) {
    if (!this.ctx) return;
    await Promise.all(keys.map((k) => this.load(k)));
  }

  /**
   * Preload assets for a specific scene.
   * @param {string} sceneKey — e.g. 'ZuzuGarageScene'
   */
  async preloadForScene(sceneKey) {
    const keys = [];
    // Scene music & ambient (primary + alternate)
    if (SCENE_MUSIC[sceneKey]) keys.push(SCENE_MUSIC[sceneKey]);
    if (SCENE_MUSIC_ALT[sceneKey]) keys.push(SCENE_MUSIC_ALT[sceneKey]);
    if (SCENE_AMBIENT[sceneKey]) keys.push(SCENE_AMBIENT[sceneKey]);
    // Always preload common UI sfx + stingers
    keys.push('ui_tap', 'ui_panel_open', 'ui_panel_close', 'ui_notebook_open',
      'ui_quest_accept', 'ui_quest_complete', 'ui_error', 'ui_success',
      'interaction_ping', 'item_pickup', 'reward_stinger',
      'reward_tarabi_stinger', 'upgrade_unlock_hybrid',
      'dialog_blip', 'footstep');
    await this.preloadKeys(keys);
  }

  // =========================================================================
  // Music
  // =========================================================================

  /**
   * Play a music track. Crossfades from any currently playing track.
   * Uses HTMLAudioElement streaming for real files (stable), falls back to
   * a procedural AudioBuffer when no file exists.
   * @param {string} key
   */
  async playMusic(key) {
    if (!this.ctx || this._suspended) return;
    if (this._currentMusicKey === key) return;

    const asset = ASSET_MAP[key];
    const targetVol = asset?.volume ?? 0.5;
    const loop = asset?.loop ?? true;

    const handle = await this._playStreamOrBuffer(key, this.musicGain, targetVol, loop);
    if (!handle) return;

    if (this._currentMusic) {
      this._fadeOutHandle(this._currentMusic, this._currentMusicGainNode, CROSSFADE_MS);
    }
    this._currentMusic = handle;
    this._currentMusicKey = key;
    this._currentMusicGainNode = handle.gainNode;
  }

  /** Stop current music with a quick fade. */
  stopMusic(fadeMs = 400) {
    if (this._currentMusic && this._currentMusicGainNode) {
      this._fadeOutHandle(this._currentMusic, this._currentMusicGainNode, fadeMs);
    }
    this._currentMusic = null;
    this._currentMusicKey = null;
    this._currentMusicGainNode = null;
  }

  // =========================================================================
  // Ambient
  // =========================================================================

  /**
   * Play an ambient track. Crossfades from any currently playing ambient.
   * @param {string} key
   */
  async playAmbient(key) {
    if (!this.ctx || this._suspended) return;
    if (this._currentAmbientKey === key) return;

    const asset = ASSET_MAP[key];
    const targetVol = asset?.volume ?? 0.3;
    const loop = asset?.loop ?? true;

    const handle = await this._playStreamOrBuffer(key, this.ambientGain, targetVol, loop);
    if (!handle) return;

    if (this._currentAmbient) {
      this._fadeOutHandle(this._currentAmbient, this._currentAmbientGainNode, CROSSFADE_MS);
    }
    this._currentAmbient = handle;
    this._currentAmbientKey = key;
    this._currentAmbientGainNode = handle.gainNode;
  }

  stopAmbient(fadeMs = 400) {
    if (this._currentAmbient && this._currentAmbientGainNode) {
      this._fadeOutHandle(this._currentAmbient, this._currentAmbientGainNode, fadeMs);
    }
    this._currentAmbient = null;
    this._currentAmbientKey = null;
    this._currentAmbientGainNode = null;
  }

  // =========================================================================
  // SFX
  // =========================================================================

  /**
   * Play a one-shot sound effect.
   * @param {string} key
   * @param {{ vary?: boolean }} opts — vary: add pitch/vol variation
   */
  async playSfx(key, opts = {}) {
    if (!this.ctx || this._suspended) return;

    // Cooldown check
    const now = performance.now();
    const last = this._sfxLastPlayed.get(key) || 0;
    if (now - last < SFX_COOLDOWN_MS) return;
    this._sfxLastPlayed.set(key, now);

    const buffer = this._buffers.get(key) || await this.load(key);
    if (!buffer) return;

    const asset = ASSET_MAP[key];
    let vol = asset?.volume ?? 0.4;
    let rate = 1.0;

    // Random variation for mechanic sounds
    if (opts.vary) {
      vol *= 1 + (Math.random() * 2 - 1) * VOL_VARIATION;
      rate = 1 + (Math.random() * 2 - 1) * PITCH_VARIATION;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = vol;

    source.connect(gainNode);
    gainNode.connect(this.sfxGain);
    source.start(0);

    // Auto-cleanup
    source.onended = () => {
      source.disconnect();
      gainNode.disconnect();
    };
  }

  // =========================================================================
  // Stingers (with duck)
  // =========================================================================

  /**
   * Play a stinger cue and momentarily duck the music.
   * @param {string} key
   */
  async playStinger(key) {
    if (!this.ctx || this._suspended) return;

    // Duck music
    this._duckMusic();

    // Play the stinger as SFX
    await this.playSfx(key);
  }

  _duckMusic() {
    if (!this._currentMusicGainNode || this._ducking) return;
    this._ducking = true;

    const g = this._currentMusicGainNode.gain;
    const current = g.value;
    g.setValueAtTime(current, this.ctx.currentTime);
    g.linearRampToValueAtTime(current * DUCK_AMOUNT, this.ctx.currentTime + 0.15);

    clearTimeout(this._duckTimer);
    this._duckTimer = setTimeout(() => {
      if (this._currentMusicGainNode) {
        const gn = this._currentMusicGainNode.gain;
        gn.linearRampToValueAtTime(current, this.ctx.currentTime + DUCK_RESTORE_MS / 1000);
      }
      this._ducking = false;
    }, 600);
  }

  // =========================================================================
  // Settings / Volume
  // =========================================================================

  /**
   * Update a setting and apply immediately.
   * @param {string} prop — setting key from audioSettings defaults
   * @param {*} value
   */
  setSetting(prop, value) {
    this.settings[prop] = value;
    this._applySettings();
    saveAudioSettings(this.settings);
  }

  /** Apply all current settings to gain nodes. */
  _applySettings() {
    if (!this.masterGain) return;
    const s = this.settings;
    const masterVol = s.masterMute ? 0 : s.masterVolume;
    this.masterGain.gain.setTargetAtTime(masterVol, this.ctx.currentTime, 0.05);
    this.musicGain.gain.setTargetAtTime(s.musicMute ? 0 : s.musicVolume, this.ctx.currentTime, 0.05);
    this.sfxGain.gain.setTargetAtTime(s.sfxMute ? 0 : s.sfxVolume, this.ctx.currentTime, 0.05);
    this.ambientGain.gain.setTargetAtTime(s.ambientMute ? 0 : s.ambientVolume, this.ctx.currentTime, 0.05);
  }

  // =========================================================================
  // Scene helpers
  // =========================================================================

  /**
   * Convenience: crossfade to the correct music + ambient for a scene.
   * @param {string} sceneKey
   */
  async transitionToScene(sceneKey) {
    const musicKey = SCENE_MUSIC[sceneKey];
    const ambientKey = SCENE_AMBIENT[sceneKey];
    if (musicKey) await this.playMusic(musicKey);
    if (ambientKey) await this.playAmbient(ambientKey);
  }

  /**
   * Like transitionToScene, but uses the Arabic-inspired / hybrid alternate
   * music track for the scene (if one exists). Falls back to primary.
   * @param {string} sceneKey
   */
  async transitionToSceneAlt(sceneKey) {
    const musicKey = SCENE_MUSIC_ALT[sceneKey] || SCENE_MUSIC[sceneKey];
    const ambientKey = SCENE_AMBIENT[sceneKey];
    if (musicKey) await this.playMusic(musicKey);
    if (ambientKey) await this.playAmbient(ambientKey);
  }

  // =========================================================================
  // Internal helpers
  // =========================================================================

  /**
   * Build a playback handle for music/ambient. Tries HTMLAudioElement
   * streaming first (stable for large MP3s), falls back to a procedural
   * AudioBuffer when the asset has no file on disk.
   * @returns {Promise<{kind:'stream'|'buffer', gainNode:GainNode, el?:HTMLAudioElement, src?:MediaElementAudioSourceNode, source?:AudioBufferSourceNode} | null>}
   */
  async _playStreamOrBuffer(key, busGain, targetVol, loop) {
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(targetVol, this.ctx.currentTime + CROSSFADE_MS / 1000);
    gainNode.connect(busGain);

    const fileUrl = await this._findAssetUrl(key);
    if (fileUrl) {
      try {
        const el = new Audio();
        el.loop = loop;
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.src = fileUrl;
        const src = this.ctx.createMediaElementSource(el);
        src.connect(gainNode);
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => { /* autoplay blocked or element detached */ });
        }
        return { kind: 'stream', gainNode, el, src };
      } catch (e) {
        console.warn('[AudioManager] stream playback failed for', key, e);
        gainNode.disconnect();
        return null;
      }
    }

    // No real file — try procedural buffer
    const buffer = this._buffers.get(key) || await this.load(key);
    if (!buffer) { try { gainNode.disconnect(); } catch { void 0; } return null; }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gainNode);
    source.start(0);
    return { kind: 'buffer', gainNode, source };
  }

  /**
   * HEAD-check each extension and return the first URL that exists on disk.
   * Avoids fetching the whole file just to test existence.
   */
  async _findAssetUrl(key) {
    const asset = ASSET_MAP[key];
    if (!asset) return null;
    for (const ext of formatsFor(asset)) {
      try {
        const resp = await fetch(asset.path + ext, { method: 'HEAD' });
        if (!resp.ok) continue;
        // Reject SPA fallbacks (missing files served as text/html by Vite).
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        if (!ctype.startsWith('audio/')) continue;
        const len = resp.headers.get('content-length');
        if (len === '0') continue;
        return asset.path + ext;
      } catch { /* try next */ }
    }
    return null;
  }

  /** Fade out and tear down a music/ambient handle. */
  _fadeOutHandle(handle, gainNode, ms) {
    if (!handle || !gainNode || !this.ctx) return;
    try {
      const g = gainNode.gain;
      g.setValueAtTime(g.value, this.ctx.currentTime);
      g.linearRampToValueAtTime(0, this.ctx.currentTime + ms / 1000);
    } catch { /* ok */ }
    setTimeout(() => {
      try {
        if (handle.kind === 'stream') {
          try { handle.el.pause(); } catch { void 0; }
          try { handle.el.src = ''; } catch { void 0; }
          try { handle.src.disconnect(); } catch { void 0; }
        } else if (handle.kind === 'buffer') {
          try { handle.source.stop(); } catch { void 0; }
          try { handle.source.disconnect(); } catch { void 0; }
        }
        gainNode.disconnect();
      } catch { /* ok */ }
    }, ms + 50);
  }

  /** Fade out a raw SFX buffer source (short one-shots). */
  _fadeOutSource(source, gainNode, ms) {
    if (!gainNode || !this.ctx) return;
    try {
      const g = gainNode.gain;
      g.setValueAtTime(g.value, this.ctx.currentTime);
      g.linearRampToValueAtTime(0, this.ctx.currentTime + ms / 1000);
      setTimeout(() => {
        try { source.stop(); } catch { /* already stopped */ }
        try { source.disconnect(); gainNode.disconnect(); } catch { /* ok */ }
      }, ms + 50);
    } catch { /* ok */ }
  }

  _onVisibility() {
    // Only the context is touched here. A suspend() the game asked for (the
    // pause menu) must survive the tab coming back, or the music plays on
    // under a paused game.
    if (!this.ctx) return;
    if (document.hidden) this.ctx.suspend();
    else if (!this._suspended && this.ctx.state === 'suspended') this.ctx.resume();
  }
}
