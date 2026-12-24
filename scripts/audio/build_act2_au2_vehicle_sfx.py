#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Act 2 Wave 1 (AU2) generalized Vehicle Planner & Workbench SFX pack (Work Board Card #70).

    /workspace/bb-bridge-sfx-venv/bin/python scripts/audio/build_act2_au2_vehicle_sfx.py

Re-scoped Dec 24 2026 (arc.md v1.5 vehicle ladder ruling): the Act 2 ladder is
bike -> e-bike -> motorcycle -> car -> boat -> plane -> spacecraft. These cues
are region-neutral workshop sounds usable on the Vehicle Planner and Workbench
for every tier, starting with the e-bike. Spacecraft-only cues are held until
late Act 2.

Every sound is an original: additive / modal / filtered-noise synthesis written
sample by sample with NumPy and SciPy. Nothing is sampled, and no model,
recording or sample from anyone else is used. Licence: CC0 1.0 (made for this game).

Culture gate (arc.md sections 4 and 8, Act 2 Wave 1): universal engineering /
workshop UI sounds only. No voice, no speech, no music loops, no culturally
specific instruments.

  vehicle/vehicle_select   tactile workbench tap-click when a part or option is picked on the planner
  vehicle/vehicle_attach   mechanical ratchet/wrench clicks as a bolt is tightened, then a soft seating thunk
  vehicle/vehicle_test     smooth diagnostic bench-test sweep: soft motor whir rising and settling, with reading ticks
  vehicle/vehicle_pass     joyful warm ascending pass chime (C-E-G-C) when the build passes its check
  vehicle/vehicle_retry    gentle friendly "almost, try again" nudge (never a harsh buzzer)

Masters are rendered at 48 kHz, faded at both ends (no clicks), levelled to
-16 LUFS (short clips measured repeated end to end, like the other build
scripts) with true peak no higher than -1.6 dBTP before coding, resampled to
44.1 kHz mono and written as .ogg (Vorbis q4) + .mp3 (96 kbps), matching the
existing SFX. True peak is re-measured on the shipped files and the level
trimmed if lossy coding pushed it above -1.6 dBTP (limit -1.3 dBTP).

Output folder: public/game/act2/audio/vehicle/  (NEW Act 2 audio folder, outside
public/game/audio/ so tests/audio-files-present.test.mjs and AUDIO_CREDITS.md
stay unchanged, and outside AU1's stingers/ ambient/ sfx/ folders).
Writes scripts/audio/act2_au2_vehicle_sfx_report.json.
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
OUT = os.path.join(REPO, 'public', 'game', 'act2', 'audio', 'vehicle')
REPORT = os.path.join(HERE, 'act2_au2_vehicle_sfx_report.json')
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
    """Rounded sine-family tone (soft mallet), optional pitch glide."""
    t = t_axis(dur)
    if glide_to:
        f = glide_to + (freq - glide_to) * np.exp(-t / glide_tau)
        ph = 2 * np.pi * np.cumsum(f) / SR
    else:
        ph = 2 * np.pi * freq * t
    y = np.sin(ph) + harm2 * np.sin(2 * ph) + harm3 * np.sin(3 * ph)
    return y * env_ad(len(t), attack, decay)


def bell_tone(freq, dur, decay):
    """Warm bell/celesta-like tone for the chime."""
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


def pad(x, lead=0.010, tail=0.040):
    """Clean silence padding at both ends."""
    return np.concatenate([np.zeros(int(round(lead * SR))), x, np.zeros(int(round(tail * SR)))])


# ---------------------------------------------------------------- sounds
def select():
    """Tactile workbench tap-click: a fingertip/part tap on the wooden bench plus a small switch click."""
    rng = np.random.default_rng(7101)
    dur = 0.14
    buf = np.zeros(int(dur * SR))
    # wooden bench tap: low-mid wood modes, short decay
    wood = modes(rng, dur, [310, 540, 880, 1420], [0.048, 0.036, 0.022, 0.012],
                 [1.0, 0.65, 0.35, 0.15], exc_hz=(250, 3500), exc_decay=0.002)
    place(buf, wood, 0.0)
    t = t_axis(0.06)
    thock = np.sin(2 * np.pi * 190 * t) * env_ad(len(t), 0.002, 0.030)
    place(buf, 0.55 * thock, 0.0)
    buf = np.tanh(2.2 * norm(buf)) / np.tanh(2.2)   # round off the tap transient so it can sit near -16 LUFS
    # small plastic switch click a beat later
    click = modes(rng, 0.04, [2400, 3800], [0.006, 0.004], [1.0, 0.5], exc_hz=(1500, 6000))
    place(buf, 0.22 * click, 0.045)
    buf = butter(buf, hi=6500)
    return pad(fade(norm(buf), 0.002, 0.025))


def attach():
    """Mechanical ratchet/wrench: three quick ratchet clicks tightening a bolt, then a soft seating thunk."""
    rng = np.random.default_rng(7102)
    dur = 0.62
    buf = np.zeros(int(dur * SR))
    for k, at in enumerate([0.0, 0.085, 0.165]):
        # ratchet pawl click: bright steel click with a little body
        c = modes(rng, 0.07, [1750 + 90 * k, 2900 + 120 * k, 4300], [0.012, 0.008, 0.005],
                  [1.0, 0.6, 0.3], exc_hz=(1000, 6500), exc_decay=0.0015)
        body = modes(rng, 0.07, [620, 980], [0.015, 0.010], [1.0, 0.5], exc_hz=(400, 2500))
        place(buf, (0.55 + 0.08 * k) * c + 0.25 * body, at)
    # bolt seats: warm low thunk
    thunk = modes(rng, 0.36, [128, 214, 352, 560], [0.095, 0.070, 0.045, 0.028],
                  [1.0, 0.65, 0.35, 0.18], exc_hz=(150, 2400))
    place(buf, 0.95 * thunk, 0.26)
    t = t_axis(0.20)
    low = np.sin(2 * np.pi * (82 + 18 * np.exp(-t / 0.03)) * t) * env_ad(len(t), 0.004, 0.05)
    place(buf, 0.35 * low, 0.26)
    # final tiny settling tick
    tick = modes(rng, 0.05, [2100, 3300], [0.008, 0.005], [1.0, 0.4], exc_hz=(1200, 5500))
    place(buf, 0.12 * tick, 0.40)
    buf = butter(buf, lo=60, hi=6800)
    buf = norm(buf)
    buf = np.tanh(2.4 * buf) / np.tanh(2.4)   # soften the click crests so it can sit near -16 LUFS
    return pad(fade(norm(buf), 0.002, 0.05))


def test_sweep():
    """Smooth diagnostic bench test: soft motor whir that rises and settles, with gentle reading ticks."""
    rng = np.random.default_rng(7103)
    dur = 1.20
    n = int(dur * SR)
    t = np.arange(n) / SR
    buf = np.zeros(n)
    # motor speed profile: spin up, hold, ease down
    prof = np.clip(t / 0.45, 0, 1) ** 1.3
    prof = prof * (1.0 - 0.35 * np.clip((t - 0.85) / 0.35, 0, 1) ** 1.5)
    f0 = 70 + 95 * prof                                   # fundamental of the whir
    # band-limited harmonic stack with slight detune = warm whir, not a siren
    whir = np.zeros(n)
    for h, a in [(1, 0.55), (2, 0.7), (3, 0.45), (4, 0.3), (6, 0.15)]:
        ph = 2 * np.pi * np.cumsum(h * f0) / SR
        whir += a * np.sin(ph)
    whir *= 1.0 + 0.08 * np.sin(2 * np.pi * 11.0 * t)     # gentle rotation flutter
    shape = np.minimum(np.clip(t / 0.12, 0, 1), 1.0) * np.clip((dur - t) / 0.25, 0, 1)
    shape = 0.5 - 0.5 * np.cos(np.pi * np.clip(shape, 0, 1))
    buf += 0.8 * whir * shape
    # soft airy texture of the bench fan
    air = butter(rng.standard_normal(n), 900, 3200)
    buf += 0.05 * air * shape * prof
    # four soft reading ticks as the diagnostic takes measurements
    for k, at in enumerate([0.25, 0.47, 0.69, 0.91]):
        tick = soft_tone(1046.5 + 65 * k, 0.08, 0.016, attack=0.003, harm2=0.06)
        place(buf, 0.22 * tick, at)
    buf = butter(buf, lo=55, hi=5500)
    return pad(fade(norm(buf), 0.02, 0.10))


def pass_chime():
    """Joyful warm ascending pass chime C5-E5-G5-C6 with a soft sparkle."""
    dur = 1.35
    buf = np.zeros(int(dur * SR))
    notes = [523.25, 659.25, 783.99, 1046.50]
    for k, f in enumerate(notes):
        place(buf, (0.75 + 0.08 * k) * bell_tone(f, dur - 0.11 * k, 0.26 + 0.07 * k), 0.11 * k)
    place(buf, 0.16 * bell_tone(2093.0, dur - 0.40, 0.18), 0.40)
    buf = butter(buf, hi=7500)
    return pad(fade(norm(buf), 0.003, 0.12))


def retry():
    """Gentle friendly nudge: soft rounded 'mm-hm?' rising question, encouraging, never a buzzer."""
    dur = 0.66
    buf = np.zeros(int(dur * SR))
    place(buf, soft_tone(523.25, 0.28, 0.08, attack=0.010, harm2=0.10), 0.0)          # C5
    place(buf, soft_tone(587.33, 0.42, 0.12, attack=0.012, harm2=0.10,
                         glide_to=622.25, glide_tau=0.18), 0.22)                    # D5 easing up to D#5
    buf = butter(buf, hi=4800)
    return pad(fade(norm(buf), 0.004, 0.08))


SOUNDS = {
    'vehicle_select': (select, 'tactile workbench tap-click when a part or option is picked on the vehicle planner', 'select'),
    'vehicle_attach': (attach, 'mechanical ratchet/wrench clicks tightening a bolt, then a soft seating thunk', 'attach'),
    'vehicle_test': (test_sweep, 'smooth diagnostic bench-test sweep: soft motor whir rising and settling, with reading ticks', 'test'),
    'vehicle_pass': (pass_chime, 'joyful warm ascending pass chime when the vehicle build passes its check', 'pass'),
    'vehicle_retry': (retry, 'gentle friendly two-note "try again" nudge after a check that did not pass', 'retry'),
}


def main():
    rows = []
    masters = os.path.join(REPO, '..', 'act2-au2-vehicle-sfx-masters')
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
            rows.append({'key': name, 'action': action, 'file': 'vehicle/' + name, 'kind': 'sfx',
                         'seconds': round(d, 3), 'lufs': lufs, 'mp3_lufs': lufs_mp3,
                         'true_peak_dbtp': tp, 'mp3_true_peak_dbtp': tp_mp3,
                         'ogg_bytes': os.path.getsize(base + '.ogg'), 'mp3_bytes': os.path.getsize(base + '.mp3'),
                         'what': what})
            print('%-18s %5.2fs  %6.1f LUFS (mp3 %6.1f)  ogg %5.1f mp3 %5.1f dBTP  ogg %6d  mp3 %6d'
                  % (name, d, lufs, lufs_mp3, tp, tp_mp3, rows[-1]['ogg_bytes'], rows[-1]['mp3_bytes']))
    with open(REPORT, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
