#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the five Bridge Quest sound effects (Work Board Card #56).

    /path/to/python-with-numpy-scipy scripts/audio/build_bridge_quest_sfx.py

Every sound is an original: physical-modelling and layered-foley synthesis
written sample by sample with NumPy/SciPy (modal resonators for wood,
stick-slip friction for the creak, filtered noise for tyres and water).
Nothing is sampled, and no model or recording from anyone else is used.
Licence: CC0 1.0 (made for this game).

  sfx/world/bridge_plank_thud       hollow mesquite plank laid on the beams + settle click
  sfx/world/bridge_wood_creak       warm timber flex / creak as the loaded bike rolls on
  sfx/bike/bridge_bike_roll         tyre roll + wooden plank clatter across the deck
  sfx/world/bridge_comic_collapse   playful wood clatter, descending slide-whistle "womp" and a light splash
  sfx/world/bridge_hold_chime       warm marimba/harp C-major sparkle when the bridge holds

Masters are rendered at 48 kHz, faded at both ends (no clicks), levelled
to the same targets as scripts/audio/build_act1_sfx.py (effects -14 LUFS,
true peak no higher than -1 dBTP; short clips measured repeated end to
end), then written as 44.1 kHz mono .ogg (Vorbis q4) + .mp3 (96 kbps),
matching the other files in public/game/audio/sfx/. The true peak is
measured again on the shipped files (ebur128) and the level trimmed if
lossy coding pushed it up. Writes scripts/audio/bridge_quest_sfx_report.json.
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
AUDIO = os.path.join(REPO, 'public', 'game', 'audio')
TARGET_LUFS = -14.0
PEAK_LIMIT_DBTP = -1.5   # a little under the -1.3 dBTP ceiling asked for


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


def env_ad(n, attack, decay, power=1.0):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-5), 0, 1)
    a = 0.5 - 0.5 * np.cos(np.pi * a)          # smooth attack, no click
    return a * np.exp(-np.maximum(t - attack, 0) / decay) ** power


def wood_hit(rng, dur, modes, decays, amps, knock=0.25, knock_hz=(700, 3500), glide=0.0):
    """Modal wooden impact: a soft band-limited knock exciting decaying modes."""
    t = t_axis(dur)
    n = len(t)
    exc = butter(rng.standard_normal(n), knock_hz[0], knock_hz[1]) * env_ad(n, 0.0008, 0.004)
    out = np.zeros(n)
    for f, d, a in zip(modes, decays, amps):
        # ring the mode with the excitation (resonator), so the attack is the knock itself
        w = 2 * np.pi * f / SR
        r = np.exp(-1.0 / (d * SR))
        if glide:
            ph = 2 * np.pi * np.cumsum(f * (1 + glide * np.exp(-t / 0.03))) / SR
        else:
            ph = w * np.arange(n)
        y = signal.lfilter([1.0], [1.0, -2 * r * np.cos(w), r * r], exc)
        # re-impose the modal phase shape only through the resonator; glide is a tiny pitch drop
        if glide:
            y = y * np.cos(ph - w * np.arange(n))
        out += a * y
    return out


def mallet_tone(freq, dur, decay, bright=0.35, attack=0.003):
    """Marimba-like tone: fundamental + soft 4th partial, mallet knock."""
    t = t_axis(dur)
    n = len(t)
    y = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    y += bright * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / (decay * 0.25))
    y += 0.08 * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t / (decay * 0.08))
    return y * env_ad(n, attack, 10.0)


def harp_tone(freq, dur, decay):
    t = t_axis(dur)
    n = len(t)
    y = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    y += 0.3 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t / (decay * 0.5))
    y += 0.12 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t / (decay * 0.3))
    return y * env_ad(n, 0.002, 10.0)


def fade(x, fin=0.004, fout=0.03):
    n_in = int(fin * SR)
    n_out = int(fout * SR)
    x = x.copy()
    x[:n_in] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n_in))
    x[-n_out:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n_out))
    return x


def soft(x, drive=1.0):
    return np.tanh(drive * x) / np.tanh(drive)


# ---------------------------------------------------------------- sounds
def plank_thud():
    rng = np.random.default_rng(5601)
    dur = 0.38
    buf = np.zeros(int(dur * SR))
    body = wood_hit(rng, 0.36, modes=[128, 214, 352, 587, 910],
                    decays=[0.11, 0.085, 0.06, 0.04, 0.025],
                    amps=[1.0, 0.75, 0.5, 0.3, 0.15], knock=0.3, knock_hz=(250, 2600))
    place(buf, norm(body), 0.0)
    # low hollow "thoomp" of the plank landing across the gap
    t = t_axis(0.25)
    low = np.sin(2 * np.pi * (82 + 18 * np.exp(-t / 0.03)) * t) * env_ad(len(t), 0.004, 0.06)
    place(buf, 0.45 * low, 0.0)
    # gentle settle click as the plank seats
    click = wood_hit(rng, 0.12, modes=[640, 1180, 1900], decays=[0.025, 0.018, 0.012],
                     amps=[1.0, 0.6, 0.3], knock_hz=(1200, 5000))
    place(buf, 0.22 * norm(click), 0.17)
    buf = butter(buf, hi=6500)
    return fade(norm(buf), 0.002, 0.04)


def wood_creak():
    rng = np.random.default_rng(5602)
    dur = 0.88
    n = int(dur * SR)
    t = np.arange(n) / SR
    # stick-slip: the timber slips in tiny jerks whose rate rises and falls
    rate = 38 + 70 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.3 + 6 * np.sin(2 * np.pi * 3.1 * t)
    phase = np.cumsum(rate) / SR
    slip = np.mod(phase + 0.15 * rng.standard_normal(n).cumsum() / np.sqrt(SR) * 3, 1.0)
    pulse = np.exp(-slip * 9.0) * (0.75 + 0.25 * rng.random(n))
    pulse = pulse - np.mean(pulse)
    # the creak excites the plank's bending modes
    y = np.zeros(n)
    for f, q, a in [(310, 9, 0.6), (640, 12, 1.0), (1180, 10, 0.55), (2050, 8, 0.25)]:
        b, aa = signal.iirpeak(f, q, fs=SR)
        y += a * signal.lfilter(b, aa, pulse)
    # slow pitch-ish colour: a gentle resonant sweep adds the "eee-ooo" of flexing wood
    sweep = np.zeros(n)
    # bow-like groan underneath
    groan_f = 150 + 35 * np.sin(np.pi * t / dur)
    groan = np.sin(2 * np.pi * np.cumsum(groan_f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(groan_f) / SR)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    env *= 0.85 + 0.15 * np.sin(2 * np.pi * 5.3 * t)
    out = (y + 0.18 * groan * norm(y)) * env
    out = butter(out, lo=120, hi=4200)
    return fade(norm(out), 0.02, 0.08)


def bike_roll():
    rng = np.random.default_rng(5603)
    dur = 1.85
    n = int(dur * SR)
    t = np.arange(n) / SR
    # speed profile of the eased ride: slow, quicker, slow
    speed = 0.35 + 0.65 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    # tyre rumble
    rumble = butter(rng.standard_normal(n), 90, 700) * (0.6 + 0.4 * speed)
    rumble *= 1 + 0.25 * np.sin(2 * np.pi * 11 * t)
    buf = 0.22 * norm(rumble)
    # freewheel-ish soft whir
    whir = butter(rng.standard_normal(n), 1800, 4200) * 0.05 * speed
    buf += whir
    # plank seams: two wheels (front then rear) cross each gap between planks
    pos = np.cumsum(speed) / SR
    pos = pos / pos[-1]
    gaps = np.linspace(0.07, 0.95, 8)
    wheel_gap = 0.055   # rear wheel follows, in span fraction
    for i, g in enumerate(gaps):
        for w, lag, amp in ((0, 0.0, 1.0), (1, wheel_gap, 0.8)):
            gg = g + lag
            if gg >= 0.99:
                continue
            at = t[np.searchsorted(pos, gg)]
            tok = wood_hit(rng, 0.16, modes=[240 + 25 * (i % 3), 410, 760, 1320],
                           decays=[0.045, 0.035, 0.022, 0.014], amps=[1.0, 0.7, 0.45, 0.2],
                           knock_hz=(400, 3200))
            place(buf, amp * (0.55 + 0.45 * speed[int(at * SR)]) * 0.42 * norm(tok), at)
    env = np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / 0.22)
    buf *= env
    buf = butter(buf, hi=7000)
    return fade(norm(buf), 0.01, 0.05)


def comic_collapse():
    rng = np.random.default_rng(5604)
    dur = 1.5
    buf = np.zeros(int(dur * SR))
    # warning creak-ish first crack
    crack = wood_hit(rng, 0.12, modes=[520, 940, 1600], decays=[0.02, 0.015, 0.01],
                     amps=[1, 0.6, 0.3], knock_hz=(900, 4500))
    place(buf, 0.35 * norm(crack), 0.0)
    # planks tumble: bouncy clacks getting quicker then bouncing to rest
    times = [0.08, 0.2, 0.29, 0.36, 0.41, 0.62, 0.76, 0.86]
    amps =  [0.8,  0.9, 0.7,  0.6,  0.5,  0.55, 0.4,  0.28]
    for i, (at, a) in enumerate(zip(times, amps)):
        k = 1.0 + 0.12 * ((i * 7) % 5) - 0.2
        tok = wood_hit(rng, 0.2, modes=[190 * k, 330 * k, 540 * k, 880 * k],
                       decays=[0.05, 0.04, 0.025, 0.015], amps=[1, 0.7, 0.45, 0.2],
                       knock_hz=(300, 3000))
        place(buf, a * 0.6 * norm(tok), at)
    # playful descending slide-whistle "womp-womp" (soft triangle-ish)
    for at, f0, f1, ln in ((0.12, 620, 300, 0.32), (0.5, 480, 230, 0.36)):
        t = t_axis(ln)
        f = f1 + (f0 - f1) * np.exp(-t / (ln * 0.45))
        f = f * (1 + 0.015 * np.sin(2 * np.pi * 6 * t))
        ph = 2 * np.pi * np.cumsum(f) / SR
        y = np.sin(ph) + 0.18 * np.sin(3 * ph)
        y *= env_ad(len(t), 0.02, ln * 0.6)
        place(buf, 0.28 * y, at)
    # light bouncy splash
    at = 0.8
    ln = 0.62
    t = t_axis(ln)
    splash = butter(rng.standard_normal(len(t)), 500, 5000) * env_ad(len(t), 0.012, 0.16)
    place(buf, 0.5 * norm(splash), at)
    plop_t = t_axis(0.18)
    f = 260 + 380 * (1 - np.exp(-plop_t / 0.05))
    plop = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(plop_t), 0.004, 0.05)
    place(buf, 0.45 * plop, at)
    for j, bt in enumerate((0.9, 0.98, 1.05, 1.13, 1.22, 1.3)):
        ln2 = 0.09
        tb = t_axis(ln2)
        fb = 700 + 130 * j + 900 * tb / ln2
        bub = np.sin(2 * np.pi * np.cumsum(fb) / SR) * env_ad(len(tb), 0.003, 0.025)
        place(buf, (0.16 - 0.015 * j) * bub, bt)
    buf = butter(buf, lo=60, hi=7500)
    return fade(norm(buf), 0.002, 0.06)


def hold_chime():
    dur = 1.65
    buf = np.zeros(int(dur * SR))
    C5, E5, G5, C6, E6, G6 = 523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98
    notes = [(0.00, C5, 0.9), (0.11, E5, 0.85), (0.22, G5, 0.85), (0.33, C6, 1.0)]
    for at, f, a in notes:
        place(buf, a * 0.8 * mallet_tone(f, dur - at, 0.38), at)
        place(buf, a * 0.35 * harp_tone(f * 2, dur - at, 0.3), at + 0.005)
    # sparkle: tiny high harp notes falling over the chord
    for i, (at, f) in enumerate([(0.5, G6), (0.58, E6), (0.66, C6 * 2), (0.76, G6), (0.88, E6 * 2)]):
        place(buf, (0.16 - 0.02 * i) * harp_tone(f, dur - at, 0.22), at)
    # warm chord bed
    for f in (C5, E5, G5):
        place(buf, 0.18 * harp_tone(f, dur - 0.33, 0.6), 0.33)
    buf = butter(buf, hi=11000)
    return fade(norm(buf), 0.002, 0.12)


SOUNDS = {
    'sfx/world/bridge_plank_thud': (plank_thud, 'a hollow mesquite plank laid across the beams, with a gentle settle click'),
    'sfx/world/bridge_wood_creak': (wood_creak, 'warm timber flex and creak as the loaded bike rolls onto the deck'),
    'sfx/bike/bridge_bike_roll': (bike_roll, 'tyre roll with a cheerful wooden plank clatter as the bike crosses the deck'),
    'sfx/world/bridge_comic_collapse': (comic_collapse, 'playful wood clatter, a soft descending slide-whistle and a light bouncy splash when the bridge does not hold'),
    'sfx/world/bridge_hold_chime': (hold_chime, 'warm marimba and harp C-major sparkle when the bridge holds'),
}


def main():
    rows = []
    masters = os.path.join(REPO, '..', 'bridge-quest-sfx-masters')
    os.makedirs(masters, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (fn, what) in SOUNDS.items():
            x = fn()
            master = os.path.join(masters, os.path.basename(name) + '_48k.wav')
            wavfile.write(master, SR, np.round(np.clip(x, -1, 1) * 32767 * 0.89).astype(np.int16))
            lufs, tp, _ = measure(master)
            gain = TARGET_LUFS - lufs
            gain = min(gain, PEAK_LIMIT_DBTP - tp)
            final = os.path.join(tmp, os.path.basename(name) + '.wav')
            ffmpeg(['-i', master, '-af', 'volume=%0.2fdB' % gain, '-ar', '44100', '-ac', '1',
                    '-c:a', 'pcm_s24le', final])
            base = os.path.join(AUDIO, *name.split('/'))
            os.makedirs(os.path.dirname(base), exist_ok=True)

            def encode():
                ffmpeg(['-i', final, '-c:a', 'libvorbis', '-q:a', '4', '-ac', '1', '-map_metadata', '-1', base + '.ogg'])
                ffmpeg(['-i', final, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-map_metadata', '-1', base + '.mp3'])
            encode()
            for _ in range(5):
                worst = max(measure(base + e)[1] for e in ('.ogg', '.mp3'))
                if worst <= PEAK_LIMIT_DBTP:
                    break
                q = final[:-4] + '_q.wav'
                ffmpeg(['-i', final, '-af', 'volume=%0.2fdB' % (PEAK_LIMIT_DBTP - 0.2 - worst), '-c:a', 'pcm_s24le', q])
                os.replace(q, final)
                encode()
            lufs, tp, d = measure(base + '.ogg')
            tp_mp3 = measure(base + '.mp3')[1]
            lufs_mp3 = measure(base + '.mp3')[0]
            rows.append({'file': name, 'kind': 'sfx', 'seconds': round(d, 3), 'lufs': lufs,
                         'mp3_lufs': lufs_mp3, 'true_peak_dbtp': max(tp, tp_mp3),
                         'ogg_bytes': os.path.getsize(base + '.ogg'), 'mp3_bytes': os.path.getsize(base + '.mp3'),
                         'what': what})
            print('%-36s %5.2fs  %6.1f LUFS (mp3 %6.1f)  %5.1f dBTP  ogg %6d  mp3 %6d'
                  % (name, d, lufs, lufs_mp3, max(tp, tp_mp3), rows[-1]['ogg_bytes'], rows[-1]['mp3_bytes']))
    with open(os.path.join(HERE, 'bridge_quest_sfx_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
