#!/usr/bin/env python3
"""Build the Act 2 ecology ambience loops (card #195).

    python scripts/audio/build_act2_eco_ambience.py     # needs numpy and ffmpeg

Wind, water, insects and birds only. Every sound is original: noise and sine
tones written sample by sample with NumPy. Nothing is sampled, no model or
field recording is used, no voice, no music, and no bird or insect imitates a
named species. Licence: CC0 1.0.

The loops are seamless by construction: the wind is filtered on the circle
(FFT), every slow swell has a whole number of cycles in the loop, and a call
that rings past the end wraps onto the start.

Level: -16 LUFS like the existing ambient files, true peak no higher than
-3 dBTP, measured on the shipped files with ffmpeg ebur128. Writes
public/game/audio/act2-ecology/*.ogg and .mp3,
scripts/audio/act2_eco_ambience_report.json and the rows for these files in
public/game/audio/AUDIO_CREDITS.md.
"""
import json
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
SECONDS = 32
N = SR * SECONDS
TARGET_LUFS = -16.0
PEAK_LIMIT_DBTP = -3.0
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'game', 'audio'))


def rms1(y):
    return y / np.sqrt(np.mean(y ** 2))


def band(rng, lo, hi, order=2):
    """Noise between lo and hi Hz, periodic over the loop."""
    f = np.fft.rfftfreq(N, 1 / SR)
    f[0] = 1e-6
    shape = 1 / np.sqrt(1 + (lo / f) ** (2 * order)) / np.sqrt(1 + (f / hi) ** (2 * order))
    return rms1(np.fft.irfft(np.fft.rfft(rng.standard_normal(N)) * shape, N))


def swell(rng, depth, cycles=(2, 3, 5)):
    """A slow level curve with whole cycles in the loop, between 1-depth and 1+depth."""
    x = np.arange(N) / N
    y = sum(np.sin(2 * np.pi * (c * x + rng.random())) for c in cycles) / len(cycles)
    return 1 + depth * y


def place(bed, y, at):
    i = (int(at * SR) + np.arange(len(y))) % N
    np.add.at(bed, i, y)


def note(f0, f1, dur, shape=1.0):
    """A short call with rounded edges, so nothing starts suddenly."""
    n = int(SR * dur)
    x = np.arange(n) / n
    phase = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * x ** shape) / SR
    return np.sin(phase) * np.sin(np.pi * x) ** 2


def birds(rng, calls, gain, low, high):
    bed = np.zeros(N)
    for k in range(calls):
        at = (k + 0.15 + 0.7 * rng.random()) * SECONDS / calls
        base = rng.uniform(low, high)
        loud = gain * rng.uniform(0.6, 1.0)
        for j in range(int(rng.integers(2, 5))):
            f = base * rng.uniform(0.92, 1.12)
            place(bed, loud * note(f, f * rng.uniform(0.8, 1.3), rng.uniform(0.07, 0.14)), at + j * 0.17)
    return bed


def insects(rng, phrases, gain, freq):
    """Phrases of soft pulses that fade in and out."""
    bed = np.zeros(N)
    for k in range(phrases):
        at = (k + rng.random()) * SECONDS / phrases
        pulses = int(rng.integers(18, 34))
        f = freq * rng.uniform(0.95, 1.05)
        for j in range(pulses):
            lift = np.sin(np.pi * (j + 0.5) / pulses)
            place(bed, gain * lift * note(f, f, 0.028), at + j * 0.062)
    return bed


def water(rng, drops, gain):
    """A small channel: many tiny rising bubbles over a faint hiss."""
    bed = 0.018 * band(rng, 900, 3200) * swell(rng, 0.3, (7, 11, 13))
    for _ in range(drops):
        f = rng.uniform(500, 1500)
        place(bed, gain * rng.uniform(0.3, 1.0) * note(f, f * rng.uniform(1.15, 1.6), rng.uniform(0.02, 0.06)),
              rng.uniform(0, SECONDS))
    return bed


def altiplano(rng):
    wind = 0.065 * band(rng, 90, 520) * swell(rng, 0.35) + 0.018 * band(rng, 700, 1800) * swell(rng, 0.6, (3, 4, 7))
    return (wind + water(rng, 700, 0.11) + birds(rng, 5, 0.06, 1900, 2900)
            + insects(rng, 3, 0.012, 3600))


def two_patches(rng):
    breeze = 0.07 * band(rng, 140, 700) * swell(rng, 0.3) + 0.016 * band(rng, 1500, 4200) * swell(rng, 0.5, (4, 5, 9))
    return (breeze + insects(rng, 11, 0.03, 4200) + insects(rng, 6, 0.018, 3100)
            + birds(rng, 9, 0.07, 2200, 3600))


LOOPS = {'altiplano': altiplano, 'two_patches': two_patches}


def ffmpeg(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y'] + args, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-2000:])
    return r.stderr


def measure(path):
    """(integrated LUFS, loudest 400 ms LUFS, true peak dBTP)."""
    err = ffmpeg(['-i', path, '-af', 'ebur128=peak=true:framelog=info', '-f', 'null', '-'])
    momentary = [float(v) for v in re.findall(r' M:\s*(-?[\d.]+)', err)]
    return (float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1]), max(momentary),
            float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', err)[-1]))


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
    lines = [l for l in lines if not l.startswith('| `act2-ecology/')]
    at = next(i for i, l in enumerate(lines) if l.startswith('|---|')) + 1
    lines[at:at] = [
        '| `%s` | original, made with Python and NumPy (`scripts/audio/build_act2_eco_ambience.py`: '
        'wind, water, insects and birds synthesised from noise and tones; nothing sampled) and encoded with FFmpeg '
        '| CC0 1.0 (made for this game) | `scripts/audio/build_act2_eco_ambience.py` |' % f for f in files]
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))


def main():
    os.makedirs(os.path.join(AUDIO, 'act2-ecology'), exist_ok=True)
    report = []
    with tempfile.TemporaryDirectory() as tmp:
        for seed, (name, make) in enumerate(LOOPS.items()):
            y = make(np.random.default_rng(1950 + seed))
            y = y - y.mean()
            y = y / np.max(np.abs(y))
            # A gentle curve over the tallest peaks, so the level fits under the
            # peak limit. Sample by sample, so the loop stays seamless.
            y = 0.45 * np.tanh(y / 0.45)
            master = os.path.join(tmp, name + '.wav')
            base = os.path.join(AUDIO, 'act2-ecology', name)
            gain_db = -10.0
            for _ in range(6):
                write_wav(master, y * 10 ** (gain_db / 20))
                ffmpeg(['-i', master, '-c:a', 'libvorbis', '-q:a', '4', '-map_metadata', '-1',
                        '-fflags', '+bitexact', base + '.ogg'])
                ffmpeg(['-i', master, '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', base + '.mp3'])
                m = {ext: measure(base + ext) for ext in ('.ogg', '.mp3')}
                lufs, peak = m['.ogg'][0], max(v[2] for v in m.values())
                step = min(TARGET_LUFS - lufs, PEAK_LIMIT_DBTP - 0.2 - peak)
                if abs(step) < 0.3:
                    break
                gain_db += step
            row = {'file': 'act2-ecology/' + name, 'seconds': SECONDS, 'lufs': lufs, 'mp3_lufs': m['.mp3'][0],
                   'max_momentary_lufs': max(v[1] for v in m.values()), 'true_peak_dbtp': peak}
            report.append(row)
            print(row)
    with open(os.path.join(HERE, 'act2_eco_ambience_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(report, fh, indent=1)
        fh.write('\n')
    credit(sorted(r['file'] + ext for r in report for ext in ('.mp3', '.ogg')))


if __name__ == '__main__':
    main()
