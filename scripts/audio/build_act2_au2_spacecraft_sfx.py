#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Act 2 Wave 1 (AU2) spacecraft planner & materials lab SFX pack (Work Board Card #70).

    /workspace/bb-bridge-sfx-venv/bin/python scripts/audio/build_act2_au2_spacecraft_sfx.py

Every sound is an original: additive / modal / filtered-noise synthesis written
sample by sample with NumPy and SciPy. Nothing is sampled, and no model,
recording or sample from anyone else is used. Licence: CC0 1.0 (made for this game).

Culture gate (arc.md, Act 2 Wave 1): universal science / engineering UI sounds
only. No voice, no speech, no music loops, no culturally specific instruments.

  spacecraft/spacecraft_select   soft rounded console "blip-tock" when a module or material is picked
  spacecraft/spacecraft_attach   warm mechanical clunk + latch click as a module seats into the frame
  spacecraft/spacecraft_test     gentle rising scan sweep with soft ticks while a material is tested
  spacecraft/spacecraft_pass     warm ascending three-note certification chime (C-E-G)
  spacecraft/spacecraft_retry    soft, friendly two-note "try again" (never a harsh buzzer)

Masters are rendered at 48 kHz, faded at both ends (no clicks), levelled to
-16 LUFS (short clips measured repeated end to end, like the other build
scripts) with true peak no higher than -1.6 dBTP before coding, resampled to
44.1 kHz mono and written as .ogg (Vorbis q4) + .mp3 (96 kbps), matching the
existing SFX. True peak is re-measured on the shipped files and the level
trimmed if lossy coding pushed it above -1.6 dBTP (limit -1.3 dBTP).

Output folder: public/game/act2/audio/spacecraft/  (a NEW Act 2 audio folder,
deliberately outside public/game/audio/ so the existing
tests/audio-files-present.test.mjs credits check, which requires every file
under public/game/audio/ to be listed in AUDIO_CREDITS.md, stays unchanged).
Writes scripts/audio/act2_au2_spacecraft_sfx_report.json.
"""
import json
import math
import os
import re
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'public', 'game', 'act2', 'audio', 'spacecraft')
TARGET_LUFS = -16.0
PEAK_LIMIT_DBTP = -1.6   # below the -1.3 dBTP ceiling, leaves room for lossy coding


def ffmpeg(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y'] + args,
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('ffmpeg failed:\n' + r.stderr[-1500:])
    return r.stderr


def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                        '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())


def measure(path):
    """Integrated loudness (loudnorm, short clips repeated) and true peak (ebur128)."""
    d = duration(path)
    loops = max(0, int(math.ceil(3.2 / max(d, 0.01))) - 1) if d < 3.0 else 0
    err = ffmpeg(['-stream_loop', str(loops), '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])
    lufs = float(json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', err, re.S).group(0))['input_i'])
    err = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    tp = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', err)[-1])
    return lufs, tp, d


# ---------------------------------------------------------------- helpers
def t_axis(dur):
    return np.arange(int(round(dur * SR))) / SR


def norm(x):
    m = np.max(np.abs(x)) or 1.0
    return x / m


def butter(x, lo=None, hi=None, order=4):
    if lo and hi:
        sos = signal.butter(order, [lo, hi], btype='band', fs=SR, output='sos')
    elif lo:
        sos = signal.butter(order, lo, btype='high', fs=SR, output='sos')
    else:
        sos = signal.butter(order, hi, btype='low', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def place(buf, x, at):
    i = int(round(at * SR))
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n]


def env_ad(n, attack, decay):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-5), 0, 1)
    a = 0.5 - 0.5 * np.cos(np.pi * a)          # smooth attack, no click
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def modes(rng, dur, freqs, decays, amps, exc_hz=(400, 4000), exc_decay=0.003):
    """Modal resonator bank excited by a soft band-limited knock."""
    n = int(round(dur * SR))
    exc = butter(rng.standard_normal(n), exc_hz[0], exc_hz[1]) * env_ad(n, 0.0008, exc_decay)
    out = np.zeros(n)
    for f, d, a in zip(freqs, decays, amps):
        w = 2 * np.pi * f / SR
        r = np.exp(-1.0 / (d * SR))
        out += a * signal.lfilter([1.0], [1.0, -2 * r * np.cos(w), r * r], exc)
    return norm(out)


def soft_tone(freq, dur, decay, attack=0.006, harm2=0.18, harm3=0.04, glide_to=None, glide_tau=0.03):
    """Rounded sine-family tone (soft mallet / console tone), optional pitch glide."""
    t = t_axis(dur)
    if glide_to:
        f = glide_to + (freq - glide_to) * np.exp(-t / glide_tau)
        ph = 2 * np.pi * np.cumsum(f) / SR
    else:
        ph = 2 * np.pi * freq * t
    y = np.sin(ph) + harm2 * np.sin(2 * ph) + harm3 * np.sin(3 * ph)
    return y * env_ad(len(t), attack, decay)


def bell_tone(freq, dur, decay):
    """Warm bell/celesta-like tone for the chimes."""
    t = t_axis(dur)
    y = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    y += 0.22 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t / (decay * 0.45))
    y += 0.06 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t / (decay * 0.22))
    return y * env_ad(len(t), 0.004, 10.0)


def fade(x, fin=0.004, fout=0.04):
    n_in = max(1, int(fin * SR))
    n_out = max(1, int(fout * SR))
    x = x.copy()
    x[:n_in] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n_in))
    x[-n_out:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n_out))
    return x


# ---------------------------------------------------------------- sounds
def select():
    dur = 0.16
    buf = np.zeros(int(dur * SR))
    # rounded "blip": short upward glide, like a friendly console button
    place(buf, soft_tone(660, 0.15, 0.035, attack=0.004, glide_to=520, glide_tau=0.02), 0.0)
    rng = np.random.default_rng(7001)
    tick = modes(rng, 0.05, [1900, 3100], [0.008, 0.005], [1.0, 0.4], exc_hz=(1200, 5000))
    place(buf, 0.12 * tick, 0.0)
    buf = butter(buf, hi=6000)
    return fade(norm(buf), 0.003, 0.03)


def attach():
    rng = np.random.default_rng(7002)
    dur = 0.46
    buf = np.zeros(int(dur * SR))
    # warm body clunk of the module seating into the frame
    body = modes(rng, 0.40, [146, 238, 391, 622], [0.10, 0.075, 0.05, 0.03],
                 [1.0, 0.7, 0.4, 0.2], exc_hz=(200, 2600))
    place(buf, body, 0.0)
    t = t_axis(0.22)
    low = np.sin(2 * np.pi * (95 + 20 * np.exp(-t / 0.03)) * t) * env_ad(len(t), 0.004, 0.055)
    place(buf, 0.4 * low, 0.0)
    # latch click: the locking pin snaps in
    latch = modes(rng, 0.12, [1250, 2150, 3400], [0.022, 0.015, 0.010], [1.0, 0.55, 0.25], exc_hz=(900, 5000))
    place(buf, 0.38 * latch, 0.15)
    # tiny second latch settling
    place(buf, 0.14 * latch[: int(0.08 * SR)], 0.24)
    buf = butter(buf, hi=6500)
    buf = norm(buf)
    # gentle soft saturation lowers the crest of the knock so the clunk can sit
    # at the same loudness as the other cues without poking past the peak limit
    buf = np.tanh(1.8 * buf) / np.tanh(1.8)
    return fade(norm(buf), 0.003, 0.05)


def test_scan():
    rng = np.random.default_rng(7003)
    dur = 1.05
    n = int(dur * SR)
    t = np.arange(n) / SR
    buf = np.zeros(n)
    # gentle scan sweep: soft sine gliding up, with a slow amplitude shimmer
    f = 420 * (2 ** (t / dur * 1.0))             # one octave rise
    ph = 2 * np.pi * np.cumsum(f) / SR
    sweep = np.sin(ph) + 0.12 * np.sin(2 * ph)
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2
    shimmer = 1.0 + 0.12 * np.sin(2 * np.pi * 6.0 * t)
    buf += 0.7 * sweep * shape * shimmer
    # soft airy "scanner" texture
    air = butter(rng.standard_normal(n), 1500, 4500)
    buf += 0.06 * air * shape
    # three soft measurement ticks as the rig takes readings
    for k, at in enumerate([0.18, 0.46, 0.74]):
        tick = soft_tone(1180 + 120 * k, 0.09, 0.018, attack=0.003, harm2=0.08)
        place(buf, 0.28 * tick, at)
    buf = butter(buf, hi=6000)
    return fade(norm(buf), 0.02, 0.08)


def certify_pass():
    dur = 1.25
    buf = np.zeros(int(dur * SR))
    notes = [523.25, 659.25, 783.99]            # C5 E5 G5, ascending
    for k, f in enumerate(notes):
        place(buf, (0.8 + 0.1 * k) * bell_tone(f, dur - 0.12 * k, 0.28 + 0.06 * k), 0.12 * k)
    # soft sparkle on the last note
    place(buf, 0.18 * bell_tone(1567.98, dur - 0.30, 0.22), 0.30)
    buf = butter(buf, hi=7000)
    return fade(norm(buf), 0.003, 0.12)


def retry():
    dur = 0.62
    buf = np.zeros(int(dur * SR))
    # friendly "boop-boop" down a third: encouraging, never a buzzer
    place(buf, soft_tone(587.33, 0.30, 0.075, attack=0.008, harm2=0.12), 0.0)        # D5
    place(buf, soft_tone(493.88, 0.40, 0.11, attack=0.010, harm2=0.12,
                         glide_to=466.16, glide_tau=0.12), 0.20)                    # B4 easing down
    buf = butter(buf, hi=5000)
    return fade(norm(buf), 0.004, 0.08)


SOUNDS = {
    'spacecraft_select': (select, 'soft rounded console blip when a spacecraft module or material is picked', 'select'),
    'spacecraft_attach': (attach, 'warm mechanical clunk and latch click as a module seats into the frame', 'attach'),
    'spacecraft_test': (test_scan, 'gentle rising scan sweep with soft measurement ticks during a materials test', 'test'),
    'spacecraft_pass': (certify_pass, 'warm ascending three-note chime when a material or module is certified', 'pass'),
    'spacecraft_retry': (retry, 'soft friendly two-note "try again" cue after a failed certification', 'retry'),
}


def main():
    rows = []
    masters = os.path.join(REPO, '..', 'masters')
    os.makedirs(masters, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (fn, what, action) in SOUNDS.items():
            x = fn()
            master = os.path.join(masters, name + '_48k.wav')
            wavfile.write(master, SR, np.round(np.clip(x, -1, 1) * 32767 * 0.89).astype(np.int16))
            lufs, tp, _ = measure(master)
            gain = min(TARGET_LUFS - lufs, PEAK_LIMIT_DBTP - tp)
            final = os.path.join(tmp, name + '.wav')
            ffmpeg(['-i', master, '-af', 'volume=%0.2fdB' % gain, '-ar', '44100', '-ac', '1',
                    '-c:a', 'pcm_s24le', final])
            base = os.path.join(OUT, name)

            def encode():
                ffmpeg(['-i', final, '-c:a', 'libvorbis', '-q:a', '4', '-ac', '1', '-map_metadata', '-1', base + '.ogg'])
                ffmpeg(['-i', final, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-map_metadata', '-1', base + '.mp3'])
            encode()
            for _ in range(6):
                worst = max(measure(base + e)[1] for e in ('.ogg', '.mp3'))
                if worst <= PEAK_LIMIT_DBTP:
                    break
                q = final[:-4] + '_q.wav'
                ffmpeg(['-i', final, '-af', 'volume=%0.2fdB' % (PEAK_LIMIT_DBTP - 0.2 - worst), '-c:a', 'pcm_s24le', q])
                os.replace(q, final)
                encode()
            lufs, tp, d = measure(base + '.ogg')
            lufs_mp3, tp_mp3, _ = measure(base + '.mp3')
            rows.append({'key': name, 'action': action, 'file': 'spacecraft/' + name, 'kind': 'sfx',
                         'seconds': round(d, 3), 'lufs': lufs, 'mp3_lufs': lufs_mp3,
                         'true_peak_dbtp': tp, 'mp3_true_peak_dbtp': tp_mp3,
                         'ogg_bytes': os.path.getsize(base + '.ogg'), 'mp3_bytes': os.path.getsize(base + '.mp3'),
                         'what': what})
            print('%-22s %5.2fs  %6.1f LUFS (mp3 %6.1f)  ogg %5.1f mp3 %5.1f dBTP  ogg %6d  mp3 %6d'
                  % (name, d, lufs, lufs_mp3, tp, tp_mp3, rows[-1]['ogg_bytes'], rows[-1]['mp3_bytes']))
    with open(os.path.join(HERE, 'act2_au2_spacecraft_sfx_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
