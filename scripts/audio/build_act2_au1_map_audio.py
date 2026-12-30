#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Act 2 Wave 1 (AU1) region-neutral transition and global map audio (Work Board Card #69).

    /path/to/python-with-numpy-scipy scripts/audio/build_act2_au1_map_audio.py

Every sound is an original, made sample by sample with NumPy/SciPy from
plain sine/triangle oscillators, additive "glass/bell" partials and
filtered noise. No samples, no recordings, no models, no voices, and no
instrument tied to any culture or region (arc.md culture gate for Wave 1).
Licence: CC0 1.0 (made for this game).

  stingers/act2_transition_stinger   warm rising bell arpeggio + soft airy swell: Act 1 opens into Act 2
  ambient/act2_global_map_ambience   gentle airy pad + slow shimmer, seamless loop (periodic by construction)
  sfx/act2_map_open                  soft rising paper/air "unfold" with a light chime
  sfx/act2_map_close                 soft falling "fold" with a muted tap
  sfx/act2_map_pin_hover             tiny soft tick for hovering a map pin
  sfx/act2_map_pin_select            friendly two-note glass "ding" when a pin is chosen
  sfx/act2_map_zoom_in               short soft rising airy sweep
  sfx/act2_map_zoom_out              short soft falling airy sweep
  sfx/act2_region_travel             gentle whoosh + warm arrival chime for travelling between map nodes
  sfx/act2_locked_soft               soft, kind "not yet" two-note fall for a locked node (never a buzzer)

Output: public/game/act2/audio/<...>.ogg + .mp3 (a NEW Act 2 folder, outside
public/game/audio/ so the Act 1 credits test is unchanged). Masters are
rendered at 48 kHz, faded at both ends (the loop is not faded: it is
periodic), levelled to the Act 1 targets (effects -14 LUFS, ambient and
stingers -16 LUFS, true peak <= -1.5 dBTP, under the -1.3 dBTP ceiling),
then written as 44.1 kHz mono .ogg (Vorbis q4) + .mp3 (96 kbps), matching
public/game/audio/. Peaks are re-measured on the shipped files and trimmed
if lossy coding pushed them up. Writes scripts/audio/act2_au1_map_audio_report.json.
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
OUT = os.path.join(REPO, 'public', 'game', 'act2', 'audio')
PEAK_LIMIT_DBTP = -1.5
SEED = 20261224


def ffmpeg(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y'] + args, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('ffmpeg failed:\n' + r.stderr[-1500:])
    return r.stderr


def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def measure(path):
    d = duration(path)
    loops = max(0, int(math.ceil(3.2 / max(d, 0.01))) - 1) if d < 3.0 else 0
    err = ffmpeg(['-stream_loop', str(loops), '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])
    lufs = float(json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', err, re.S).group(0))['input_i'])
    err = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    tp = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', err)[-1])
    return lufs, tp, d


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


def smoothstep(u):
    u = np.clip(u, 0, 1)
    return 0.5 - 0.5 * np.cos(np.pi * u)


def env_ad(n, attack, decay):
    t = np.arange(n) / SR
    return smoothstep(t / max(attack, 1e-5)) * np.exp(-np.maximum(t - attack, 0) / decay)


def fade(x, fin=0.004, fout=0.05):
    x = x.copy()
    a = int(fin * SR)
    b = int(fout * SR)
    if a > 1:
        x[:a] *= smoothstep(np.linspace(0, 1, a))
    if b > 1:
        x[-b:] *= smoothstep(np.linspace(1, 0, b))
    return x


def bell(freq, dur, decay, attack=0.006, bright=0.25):
    """Soft additive bell/glass tone: fundamental, quiet octave and a faint inharmonic shimmer."""
    t = t_axis(dur)
    y = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    y += bright * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t / (decay * 0.5))
    y += 0.06 * np.sin(2 * np.pi * 2.76 * freq * t) * np.exp(-t / (decay * 0.2))
    # gentle chorus detune for warmth
    y += 0.3 * np.sin(2 * np.pi * freq * 1.003 * t + 0.7) * np.exp(-t / decay)
    return y * smoothstep(t / attack)


def pad_tone(freq, dur, attack=0.4, release=0.8):
    t = t_axis(dur)
    n = len(t)
    y = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * 2 * freq * t)
    y += 0.35 * np.sin(2 * np.pi * freq * 1.0025 * t + 1.1)
    env = np.ones(n)
    a = int(attack * SR)
    r = int(release * SR)
    env[:a] = smoothstep(np.linspace(0, 1, a))
    env[-r:] *= smoothstep(np.linspace(1, 0, r))
    return y * env


def airy(rng, dur, f_start, f_end, attack, release_pow=2.0, q_lo=0.6, q_hi=1.6):
    """Soft band-passed noise sweep (air / paper), centre moving from f_start to f_end."""
    n = int(round(dur * SR))
    noise = rng.standard_normal(n)
    t = np.arange(n) / SR
    centre = f_start * (f_end / f_start) ** (t / max(dur, 1e-6))
    # time-varying band-pass via short overlapping blocks
    out = np.zeros(n)
    blk = 1024
    hop = 512
    win = np.hanning(blk)
    for s in range(0, n, hop):
        seg = noise[s:s + blk]
        if len(seg) < blk:
            seg = np.pad(seg, (0, blk - len(seg)))
        c = centre[min(s + blk // 2, n - 1)]
        lo = max(40.0, c * q_lo)
        hi = min(SR / 2 - 100, c * q_hi)
        sos = signal.butter(2, [lo, hi], btype='band', fs=SR, output='sos')
        y = signal.sosfilt(sos, seg * win)
        out[s:s + blk] += y[:max(0, min(blk, n - s))]
    env = smoothstep(t / attack) * (1 - t / dur) ** release_pow
    return out * env


def snap(freq, loop_len):
    """Snap a frequency to a whole number of cycles per loop (seamless)."""
    return round(freq * loop_len) / loop_len


# ---------------------------------------------------------------- sounds
C4, E4, G4, A4 = 261.63, 329.63, 392.00, 440.00
C5, D5, E5, G5, A5 = 523.25, 587.33, 659.25, 783.99, 880.00
C6, D6, E6, G6 = 1046.50, 1174.66, 1318.51, 1567.98


def transition_stinger():
    rng = np.random.default_rng(SEED + 1)
    dur = 3.2
    buf = np.zeros(int(dur * SR))
    # soft airy swell rising underneath
    place(buf, 0.35 * airy(rng, 2.2, 500, 2600, 1.2, 1.5, 0.5, 1.8), 0.0)
    # rising warm bell arpeggio C5 E5 G5 C6 E6, landing on an open C-major chord
    for i, (at, f) in enumerate([(0.05, C5), (0.28, E5), (0.51, G5), (0.74, C6), (0.97, E6)]):
        place(buf, (0.55 + 0.08 * i) * bell(f, dur - at, 0.55), at)
        place(buf, 0.12 * bell(f * 2, dur - at, 0.25, bright=0.1), at + 0.004)
    for f, a in [(C5, 0.35), (G5, 0.3), (C6, 0.32), (E6, 0.22)]:
        place(buf, a * pad_tone(f, dur - 1.2, 0.25, 1.3), 1.2)
    # sparkle tail
    for i, (at, f) in enumerate([(1.35, G6), (1.55, E6 * 2 / 1), (1.78, G6 * 1.0), (2.0, C6 * 2)]):
        place(buf, (0.12 - 0.02 * i) * bell(f, dur - at, 0.3), at)
    buf = butter(buf, lo=80, hi=12000)
    return fade(norm(buf), 0.01, 0.35)


LOOP_LEN = 24.0


def global_map_ambience():
    rng = np.random.default_rng(SEED + 2)
    n = int(round(LOOP_LEN * SR))
    t = np.arange(n) / SR
    buf = np.zeros(n)
    # airy bed: circular (periodic) filtered noise, slow amplitude drift with whole cycles per loop
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    shape = 1.0 / (1.0 + (f / 900.0) ** 2) * (f / (f + 120.0))
    bed = np.fft.irfft(spec * shape, n)
    bed = norm(bed)
    drift = 0.75 + 0.25 * np.sin(2 * np.pi * t / LOOP_LEN * 3 + 0.4)
    buf += 0.55 * bed * drift
    # warm pad: C major add9 voicing (C3 G3 E4 D5), frequencies snapped to the loop grid
    for fq, a in [(130.81, 0.35), (196.00, 0.28), (329.63, 0.18), (587.33, 0.08)]:
        fs = snap(fq, LOOP_LEN)
        lfo = 0.8 + 0.2 * np.sin(2 * np.pi * t / LOOP_LEN * 2 + fq / 100)
        buf += a * (np.sin(2 * np.pi * fs * t) + 0.3 * np.sin(2 * np.pi * snap(fq * 1.004, LOOP_LEN) * t + 0.9)) * lfo
    # slow, sparse shimmer: soft bell tones whose tails wrap around the loop seam
    events = [(1.5, E6, 0.10), (5.2, G6, 0.08), (8.0, C6, 0.09), (11.3, D6 * 2, 0.06),
              (14.0, G6, 0.08), (17.6, E6, 0.09), (20.5, C6 * 2, 0.06)]
    for at, fq, a in events:
        tone = a * bell(fq, 4.0, 0.9, attack=0.05)
        i = int(round(at * SR))
        idx = (i + np.arange(len(tone))) % n
        np.add.at(buf, idx, tone)
    return norm(buf)


def map_open():
    rng = np.random.default_rng(SEED + 3)
    dur = 0.7
    buf = np.zeros(int(dur * SR))
    place(buf, 0.6 * airy(rng, 0.45, 700, 3200, 0.08, 1.6), 0.0)
    place(buf, 0.5 * bell(G5, dur - 0.12, 0.22), 0.12)
    place(buf, 0.45 * bell(C6, dur - 0.24, 0.25), 0.24)
    return fade(norm(butter(buf, lo=120, hi=11000)), 0.004, 0.08)


def map_close():
    rng = np.random.default_rng(SEED + 4)
    dur = 0.6
    buf = np.zeros(int(dur * SR))
    place(buf, 0.6 * airy(rng, 0.4, 3000, 700, 0.05, 1.6), 0.0)
    place(buf, 0.45 * bell(C6, dur - 0.1, 0.16), 0.10)
    place(buf, 0.4 * bell(G5, dur - 0.22, 0.18), 0.22)
    return fade(norm(butter(buf, lo=120, hi=10000)), 0.004, 0.08)


def pin_hover():
    dur = 0.09
    buf = 0.8 * bell(E6, dur, 0.025, attack=0.003, bright=0.1)
    return fade(norm(butter(buf, lo=300, hi=9000)), 0.002, 0.02)


def pin_select():
    dur = 0.5
    buf = np.zeros(int(dur * SR))
    place(buf, 0.7 * bell(G5, dur, 0.12), 0.0)
    place(buf, 0.75 * bell(D6, dur - 0.09, 0.2), 0.09)
    return fade(norm(butter(buf, lo=200, hi=11000)), 0.003, 0.06)


def zoom(up=True):
    rng = np.random.default_rng(SEED + (5 if up else 6))
    dur = 0.4
    buf = np.zeros(int(dur * SR))
    a, b = (800, 2800) if up else (2800, 800)
    place(buf, 0.8 * airy(rng, 0.34, a, b, 0.06, 1.4), 0.0)
    f0, f1 = (C6, E6) if up else (E6, C6)
    t = t_axis(0.3)
    tone = np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / 0.3)) / SR) * env_ad(len(t), 0.05, 0.12)
    place(buf, 0.25 * tone, 0.03)
    return fade(norm(butter(buf, lo=150, hi=10000)), 0.004, 0.06)


def region_travel():
    rng = np.random.default_rng(SEED + 7)
    dur = 1.4
    buf = np.zeros(int(dur * SR))
    place(buf, 0.55 * airy(rng, 0.9, 600, 2400, 0.35, 1.2, 0.5, 1.7), 0.0)
    place(buf, 0.35 * airy(rng, 0.5, 2400, 900, 0.1, 1.5, 0.5, 1.7), 0.75)
    for at, f, a in [(0.55, C6, 0.45), (0.7, E6, 0.5), (0.85, G6, 0.55)]:
        place(buf, a * bell(f, dur - at, 0.3), at)
    return fade(norm(butter(buf, lo=100, hi=11000)), 0.006, 0.15)


def locked_soft():
    dur = 0.45
    buf = np.zeros(int(dur * SR))
    place(buf, 0.7 * bell(E5, dur, 0.1, bright=0.1), 0.0)
    place(buf, 0.6 * bell(C5, dur - 0.13, 0.16, bright=0.1), 0.13)
    return fade(norm(butter(buf, lo=150, hi=6000)), 0.004, 0.06)


SOUNDS = {
    'stingers/act2_transition_stinger': (transition_stinger, 'stinger', -16.0, False,
        'warm rising bell arpeggio over a soft airy swell: Act 1 opens into the wider world of Act 2'),
    'ambient/act2_global_map_ambience': (global_map_ambience, 'ambient', -16.0, True,
        'gentle airy bed, warm open C-major pad and sparse soft shimmer; seamless 24 s loop'),
    'sfx/act2_map_open': (map_open, 'sfx', -14.0, False, 'soft rising airy unfold with a light two-note chime'),
    'sfx/act2_map_close': (map_close, 'sfx', -14.0, False, 'soft falling airy fold with a muted two-note chime'),
    'sfx/act2_map_pin_hover': (pin_hover, 'sfx', -14.0, False, 'tiny soft tick when hovering a map pin'),
    'sfx/act2_map_pin_select': (pin_select, 'sfx', -14.0, False, 'friendly two-note glass ding when a map pin is chosen'),
    'sfx/act2_map_zoom_in': (lambda: zoom(True), 'sfx', -14.0, False, 'short soft rising airy sweep for zooming in'),
    'sfx/act2_map_zoom_out': (lambda: zoom(False), 'sfx', -14.0, False, 'short soft falling airy sweep for zooming out'),
    'sfx/act2_region_travel': (region_travel, 'sfx', -14.0, False, 'gentle whoosh and warm arrival chime for travelling between map nodes'),
    'sfx/act2_locked_soft': (locked_soft, 'sfx', -14.0, False, 'soft, kind "not yet" falling two-note cue for a locked node, never a buzzer'),
}


def loop_seam(path):
    """Decode and compare the wrap-around step |x[0]-x[-1]| with the 99.9th percentile of normal steps."""
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'd.wav')
        ffmpeg(['-i', path, '-c:a', 'pcm_f32le', w])
        _, x = wavfile.read(w)
    x = x.astype(np.float64)
    steps = np.abs(np.diff(x))
    wrap = abs(x[0] - x[-1])
    p999 = float(np.percentile(steps, 99.9))
    # also the level continuity: RMS of first vs last 50 ms
    k = int(0.05 * 44100)
    r_head = float(np.sqrt(np.mean(x[:k] ** 2)))
    r_tail = float(np.sqrt(np.mean(x[-k:] ** 2)))
    return {'wrap_step': round(float(wrap), 6), 'p999_step': round(p999, 6),
            'wrap_over_p999': round(float(wrap) / max(p999, 1e-12), 3),
            'head_rms': round(r_head, 5), 'tail_rms': round(r_tail, 5),
            'seamless': bool(wrap <= p999)}


def main():
    rows = []
    masters = os.path.join(REPO, '..', 'act2-au1-map-audio-masters')
    os.makedirs(masters, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (fn, kind, target, loop, what) in SOUNDS.items():
            x = fn()
            master = os.path.join(masters, os.path.basename(name) + '_48k.wav')
            wavfile.write(master, SR, np.round(np.clip(x, -1, 1) * 32767 * 0.89).astype(np.int16))
            lufs, tp, _ = measure(master)
            gain = min(target - lufs, PEAK_LIMIT_DBTP - tp)
            final = os.path.join(tmp, os.path.basename(name) + '.wav')
            ffmpeg(['-i', master, '-af', 'volume=%0.2fdB' % gain, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s24le', final])
            base = os.path.join(OUT, *name.split('/'))
            os.makedirs(os.path.dirname(base), exist_ok=True)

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
            lufs_mp3, tp_mp3, d_mp3 = measure(base + '.mp3')
            row = {'key': os.path.basename(name), 'file': 'public/game/act2/audio/' + name, 'kind': kind,
                   'loop': loop, 'target_lufs': target, 'seconds': round(d, 3), 'mp3_seconds': round(d_mp3, 3),
                   'lufs': lufs, 'mp3_lufs': lufs_mp3, 'true_peak_dbtp': tp, 'mp3_true_peak_dbtp': tp_mp3,
                   'ogg_bytes': os.path.getsize(base + '.ogg'), 'mp3_bytes': os.path.getsize(base + '.mp3'),
                   'what': what}
            if loop:
                row['loop_seam_ogg'] = loop_seam(base + '.ogg')
                row['loop_seam_mp3'] = loop_seam(base + '.mp3')
            rows.append(row)
            print('%-40s %5.2fs  %6.1f LUFS (mp3 %6.1f)  tp %5.1f / %5.1f dBTP  ogg %6d  mp3 %6d %s'
                  % (name, d, lufs, lufs_mp3, tp, tp_mp3, row['ogg_bytes'], row['mp3_bytes'],
                     json.dumps(row.get('loop_seam_ogg', '')) if loop else ''))
            if loop:
                print('   mp3 seam', json.dumps(row['loop_seam_mp3']))
    report = {'card': 69, 'generator': 'scripts/audio/build_act2_au1_map_audio.py', 'seed': SEED,
              'licence': 'CC0 1.0', 'master_sample_rate': SR, 'shipped_sample_rate': 44100,
              'files': rows}
    with open(os.path.join(HERE, 'act2_au1_map_audio_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(report, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
