#!/usr/bin/env python3
"""Build the Act 2 lesson instrument cues (card #194).

    python scripts/audio/build_act2_lesson_sfx.py     # needs numpy and ffmpeg

Every sound is original: sine tones and filtered noise written sample by
sample with NumPy. Nothing is sampled, no model or recording is used, and
there is no voice and no music from any tradition. Licence: CC0 1.0.

Level: -20 LUFS, true peak no higher than -1 dBTP, measured on the shipped
files with ffmpeg ebur128 (a clip under three seconds is repeated end to end,
as in the other build scripts). Writes public/game/audio/act2-lessons/*.ogg
and .mp3, scripts/audio/act2_lesson_sfx_report.json and the rows for these
files in public/game/audio/AUDIO_CREDITS.md.
"""
import json
import math
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
TARGET_LUFS = -20.0
PEAK_LIMIT_DBTP = -1.0
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'game', 'audio'))


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack=0.008, release=0.06):
    """Raised-cosine edges: no click, no sudden onset."""
    e = np.ones(n)
    a, r = int(SR * attack), int(SR * release)
    e[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    e[n - r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    return e


def tone(freq, dur, decay, attack=0.008):
    x = t(dur)
    y = np.sin(2 * np.pi * freq * x) + 0.18 * np.sin(2 * np.pi * 2 * freq * x)
    return y * np.exp(-x / decay) * env(len(x), attack, min(0.06, dur / 3))


def glide(f0, f1, dur):
    """A tone whose pitch moves from f0 to f1 along a smooth curve."""
    x = t(dur)
    s = 0.5 - 0.5 * np.cos(np.pi * x / dur)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * s) / SR)


def click(rng, dur=0.02, smooth=6):
    n = int(SR * dur)
    y = np.convolve(rng.standard_normal(n), np.ones(smooth) / smooth, 'same')
    return y * np.exp(-np.arange(n) / (SR * dur / 5)) * env(n, 0.001, dur / 4)


def mix(dur, *parts):
    out = np.zeros(int(SR * dur))
    for at, gain, y in parts:
        i = int(SR * at)
        out[i:i + len(y)] += gain * y[:len(out) - i]
    return out


def connect(rng):
    return mix(0.45, (0.0, 0.25, click(rng)), (0.05, 0.2, click(rng)),
               (0.08, 0.6, tone(523.25, 0.18, 0.09)), (0.18, 0.6, tone(698.46, 0.26, 0.12)))


def meter_rise(rng):
    body = glide(300, 620, 0.9)
    body = body * env(len(body), 0.08, 0.25)
    ticks = [(0.1 + 0.12 * i, 0.12, click(rng, 0.012)) for i in range(5)]
    return mix(0.95, (0.0, 0.5, body), *ticks)


def heat_strain(rng):
    body = glide(233, 208, 0.9)
    x = t(0.9)
    body = body * (0.72 + 0.28 * np.sin(2 * np.pi * 5.5 * x)) * env(len(x), 0.12, 0.3)
    creak = [(0.22 + 0.21 * i, 0.08, click(rng, 0.03, 30)) for i in range(3)]
    return mix(0.95, (0.0, 0.55, body), *creak)


def assay_develop(rng):
    def drop(f):
        y = glide(f, f * 1.5, 0.12)
        return y * np.exp(-t(0.12) / 0.045) * env(len(y), 0.006, 0.03)
    return mix(0.85, (0.02, 0.6, drop(440)), (0.27, 0.6, drop(494)), (0.55, 0.65, drop(587)))


def balance_level(rng):
    low = glide(392, 440, 0.45)
    high = glide(494, 440, 0.45)
    meet = (low + high) * env(len(low), 0.04, 0.08)
    return mix(1.2, (0.0, 0.25, meet), (0.42, 0.55, tone(880, 0.75, 0.22)), (0.42, 0.3, tone(440, 0.75, 0.3)))


def retry(rng):
    return mix(0.55, (0.0, 0.55, tone(440, 0.22, 0.1, 0.02)), (0.2, 0.55, tone(523.25, 0.34, 0.14, 0.02)))


SOUNDS = {'connect': connect, 'meter_rise': meter_rise, 'heat_strain': heat_strain,
          'assay_develop': assay_develop, 'balance_level': balance_level, 'retry': retry}


def ffmpeg(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y'] + args, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-2000:])
    return r.stderr


def measure(path, seconds):
    """(integrated LUFS, true peak dBTP) of the shipped file."""
    loops = max(0, math.ceil(3.2 / seconds) - 1)
    loud = ffmpeg(['-stream_loop', str(loops), '-i', path, '-af', 'ebur128', '-f', 'null', '-'])
    peak = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    return (float(re.findall(r'I:\s+(-?[\d.]+) LUFS', loud)[-1]),
            float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', peak)[-1]))


def write_wav(path, y):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(np.round(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())


def credit(files):
    """Put one row per file in AUDIO_CREDITS.md, replacing any older row."""
    path = os.path.join(AUDIO, 'AUDIO_CREDITS.md')
    with open(path, encoding='utf-8') as fh:
        lines = fh.read().split('\n')
    lines = [l for l in lines if not l.startswith('| `act2-lessons/')]
    at = next(i for i, l in enumerate(lines) if l.startswith('|---|')) + 1
    rows = ['| `%s` | original, made with Python and NumPy (`scripts/audio/build_act2_lesson_sfx.py`: '
            'tones and filtered noise written sample by sample; nothing sampled) and encoded with FFmpeg '
            '| CC0 1.0 (made for this game) | `scripts/audio/build_act2_lesson_sfx.py` |' % f for f in files]
    lines[at:at] = rows
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))


def main():
    os.makedirs(os.path.join(AUDIO, 'act2-lessons'), exist_ok=True)
    report = []
    with tempfile.TemporaryDirectory() as tmp:
        for seed, (name, make) in enumerate(SOUNDS.items()):
            y = make(np.random.default_rng(1940 + seed))
            y = y / np.max(np.abs(y))
            seconds = len(y) / SR
            master = os.path.join(tmp, name + '.wav')
            base = os.path.join(AUDIO, 'act2-lessons', name)
            gain_db = -12.0
            for _ in range(6):
                write_wav(master, y * 10 ** (gain_db / 20))
                ffmpeg(['-i', master, '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1',
                        '-fflags', '+bitexact', base + '.ogg'])
                ffmpeg(['-i', master, '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', base + '.mp3'])
                m = {ext: measure(base + ext, seconds) for ext in ('.ogg', '.mp3')}
                lufs, peak = m['.ogg'][0], max(v[1] for v in m.values())
                step = min(TARGET_LUFS - lufs, PEAK_LIMIT_DBTP - 0.2 - peak)
                if abs(step) < 0.3:
                    break
                gain_db += step
            row = {'file': 'act2-lessons/' + name, 'seconds': round(seconds, 3), 'lufs': lufs,
                   'mp3_lufs': m['.mp3'][0], 'true_peak_dbtp': peak}
            report.append(row)
            print('%-28s %4.2fs  %6.1f LUFS (mp3 %6.1f)  %5.1f dBTP'
                  % (row['file'], seconds, lufs, row['mp3_lufs'], peak))
    with open(os.path.join(HERE, 'act2_lesson_sfx_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(report, fh, indent=1)
        fh.write('\n')
    credit(sorted(r['file'] + ext for r in report for ext in ('.mp3', '.ogg')))


if __name__ == '__main__':
    main()
