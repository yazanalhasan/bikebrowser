"""Shared sound-making and measuring tools for the Act 2 audio builds (cards #272, #345-#352).

Every sound is original: sine tones, harmonic stacks and filtered noise written
sample by sample with NumPy and SciPy. Nothing is sampled, no model or recording
is used, there is no human voice and no music from any tradition.
Licence: CC0 1.0.

Used by the build_act2_*.py and build_hus_*.py scripts next to this file; it
holds no sounds of its own. Needs numpy, scipy and ffmpeg.
"""
import json
import math
import os
import re
import subprocess
import tempfile
import wave

import numpy as np
from scipy.signal import lfilter

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'game', 'audio'))


# ---------------------------------------------------------------- one-shot parts

def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack=0.008, release=0.06):
    """Raised-cosine edges: no click, no sudden onset."""
    e = np.ones(n)
    a, r = max(1, int(SR * attack)), max(1, int(SR * release))
    e[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    e[n - r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    return e


def tone(freq, dur, decay, attack=0.008):
    x = t(dur)
    y = np.sin(2 * np.pi * freq * x) + 0.18 * np.sin(2 * np.pi * 2 * freq * x)
    return y * np.exp(-x / decay) * env(len(x), attack, min(0.06, dur / 3))


def bell(freq, dur, decay, ratios=(1.0, 2.76, 5.4, 8.93), amps=(1.0, 0.45, 0.2, 0.08), attack=0.012):
    """A struck metal bell: a few inharmonic partials, the highest dying first."""
    x = t(dur)
    y = np.zeros_like(x)
    for k, (r, a) in enumerate(zip(ratios, amps)):
        y += a * np.sin(2 * np.pi * freq * r * x) * np.exp(-x / (decay / (1 + 0.8 * k)))
    return y * env(len(x), attack, min(0.08, dur / 3))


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


def resonator(y, freq, bw):
    """One two-pole resonance (a formant or a body mode), unity gain at its centre."""
    r = math.exp(-math.pi * bw / SR)
    th = 2 * math.pi * freq / SR
    b0 = 1 - r
    return lfilter([b0], [1, -2 * r * math.cos(th), r * r], y)


def lowpass(y, hz, order=2):
    f = np.fft.rfftfreq(len(y), 1 / SR)
    return np.fft.irfft(np.fft.rfft(y) / np.sqrt(1 + (f / hz) ** (2 * order)), len(y))


def highpass(y, hz, order=2):
    f = np.fft.rfftfreq(len(y), 1 / SR)
    f[0] = 1e-6
    return np.fft.irfft(np.fft.rfft(y) / np.sqrt(1 + (hz / f) ** (2 * order)), len(y))


def animal_call(f0, formants, dur, rng, vibrato=(0, 0), breath=0.05, attack=0.03, release=0.12,
                pulse=None, amp=None, tilt=1.3):
    """A soft, animal-like voiced call: a harmonic source with a moving pitch, shaped by
    formant resonances that may glide. f0 is a (start, end) pair or a function of 0..1.
    formants is a list of (freq_start, freq_end, bandwidth). pulse=(rate_hz, depth) adds the
    chuffing flutter of a horse or a pant. amp is an optional function of 0..1 for loudness."""
    n = int(SR * dur)
    x = np.arange(n) / n
    f0c = f0(x) if callable(f0) else f0[0] + (f0[1] - f0[0]) * x
    if vibrato[0]:
        f0c = f0c * (1 + vibrato[1] * np.sin(2 * np.pi * vibrato[0] * x * dur))
    phase = 2 * np.pi * np.cumsum(f0c) / SR
    src = np.zeros(n)
    top = int(5000 / max(1.0, float(np.min(f0c))))
    for h in range(1, min(top, 60) + 1):
        keep = (h * f0c < 5000).astype(float)
        src += keep * np.sin(h * phase) / h ** tilt
    src += breath * lowpass(rng.standard_normal(n), 3500) * 1.0
    out = np.zeros(n)
    for f_a, f_b, bw in formants:
        # glide the formant by crossfading three fixed resonators
        parts = [resonator(src, f_a + (f_b - f_a) * k / 2, bw) for k in range(3)]
        w = [np.clip(1 - np.abs(x * 2 - k), 0, 1) for k in range(3)]
        out += sum(p * wk for p, wk in zip(parts, w))
    if pulse:
        out *= 1 - pulse[1] + pulse[1] * (0.5 + 0.5 * np.sin(2 * np.pi * pulse[0] * x * dur - math.pi / 2))
    if amp is not None:
        out *= amp(x)
    return out * env(n, attack, release)


def breath_burst(rng, dur, lo=150, hi=900, attack=0.05, release=0.15):
    """A soft puff of air (a snort or a sigh): band-limited noise with rounded edges."""
    n = int(SR * dur)
    y = lowpass(highpass(rng.standard_normal(n), lo), hi)
    return y / np.max(np.abs(y)) * env(n, attack, release)


# ---------------------------------------------------------------- seamless loops

class Bed:
    """A loop of a whole number of seconds in which everything wraps around the end."""

    def __init__(self, seconds):
        self.seconds = seconds
        self.n = SR * seconds
        self.y = np.zeros(self.n)

    def band(self, rng, lo, hi, order=2):
        """Noise between lo and hi Hz, periodic over the loop (unit RMS)."""
        f = np.fft.rfftfreq(self.n, 1 / SR)
        f[0] = 1e-6
        shape = 1 / np.sqrt(1 + (lo / f) ** (2 * order)) / np.sqrt(1 + (f / hi) ** (2 * order))
        y = np.fft.irfft(np.fft.rfft(rng.standard_normal(self.n)) * shape, self.n)
        return y / np.sqrt(np.mean(y ** 2))

    def swell(self, rng, depth, cycles=(2, 3, 5)):
        """A slow level curve with whole cycles in the loop, between 1-depth and 1+depth."""
        x = np.arange(self.n) / self.n
        y = sum(np.sin(2 * np.pi * (c * x + rng.random())) for c in cycles) / len(cycles)
        return 1 + depth * y

    def place(self, y, at, gain=1.0):
        i = (int(at * SR) + np.arange(len(y))) % self.n
        np.add.at(self.y, i, gain * y)

    def add(self, y):
        self.y += y


def note(f0, f1, dur, shape=1.0):
    """A short call with rounded edges, so nothing starts suddenly."""
    n = int(SR * dur)
    x = np.arange(n) / n
    phase = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * x ** shape) / SR
    return np.sin(phase) * np.sin(np.pi * x) ** 2


# ---------------------------------------------------------------- measuring and writing

def ffmpeg(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y'] + args, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-2000:])
    return r.stderr


def measure(path, seconds):
    """(integrated LUFS, loudest 400 ms LUFS, true peak dBTP) of the shipped file.
    A clip under 3.2 s is repeated end to end for the loudness reading, as in the other scripts."""
    loops = max(0, math.ceil(3.2 / seconds) - 1)
    err = ffmpeg(['-stream_loop', str(loops), '-i', path, '-af', 'ebur128=peak=true:framelog=info', '-f', 'null', '-'])
    momentary = [float(v) for v in re.findall(r' M:\s*(-?[\d.]+)', err)]
    peak = ffmpeg(['-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    return (float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1]), max(momentary),
            float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', peak)[-1]))


def write_wav(path, y):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(np.round(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())


def credit(folder, script, what, files):
    """Put one row per file in AUDIO_CREDITS.md, replacing any older row for this folder."""
    path = os.path.join(AUDIO, 'AUDIO_CREDITS.md')
    with open(path, encoding='utf-8') as fh:
        lines = fh.read().split('\n')
    lines = [l for l in lines if not l.startswith('| `%s/' % folder)]
    at = next(i for i, l in enumerate(lines) if l.startswith('|---|')) + 1
    lines[at:at] = ['| `%s` | original, made with Python and NumPy (`scripts/audio/%s`: %s; nothing sampled) '
                    'and encoded with FFmpeg | CC0 1.0 (made for this game) | `scripts/audio/%s` |'
                    % (f, script, what, script) for f in files]
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines))


def build(folder, sounds, script, what, target_lufs, peak_limit, report, loop=False, seed=1960,
          ogg_q=5, finish=None):
    """Make every sound in `sounds` ({name: fn(rng) -> samples}), write .ogg and .mp3 into
    public/game/audio/<folder>, adjust each until the shipped files sit at target_lufs with the
    true peak under peak_limit, then write the report and the credit rows."""
    os.makedirs(os.path.join(AUDIO, folder), exist_ok=True)
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for k, (name, make) in enumerate(sounds.items()):
            y = make(np.random.default_rng(seed + k))
            y = y - y.mean() if loop else y
            y = y / np.max(np.abs(y))
            if finish:
                y = finish(y)
            seconds = len(y) / SR
            master = os.path.join(tmp, name + '.wav')
            base = os.path.join(AUDIO, folder, name)
            gain_db = -12.0
            for _ in range(8):
                write_wav(master, y * 10 ** (gain_db / 20))
                ffmpeg(['-i', master, '-c:a', 'libvorbis', '-q:a', str(ogg_q), '-map_metadata', '-1',
                        '-fflags', '+bitexact', base + '.ogg'])
                ffmpeg(['-i', master, '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', base + '.mp3'])
                m = {ext: measure(base + ext, seconds) for ext in ('.ogg', '.mp3')}
                lufs, peak = m['.ogg'][0], max(v[2] for v in m.values())
                step = min(target_lufs - lufs, peak_limit - 0.3 - peak)
                if abs(step) < 0.25:
                    break
                gain_db += step
            row = {'file': '%s/%s' % (folder, name), 'seconds': round(seconds, 3), 'lufs': lufs,
                   'mp3_lufs': m['.mp3'][0], 'max_momentary_lufs': max(v[1] for v in m.values()),
                   'true_peak_dbtp': peak}
            rows.append(row)
            print('%-34s %6.2fs %6.1f LUFS (mp3 %6.1f) %5.1f dBTP' % (row['file'], seconds, lufs, row['mp3_lufs'], peak))
    with open(os.path.join(HERE, report), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')
    credit(folder, script, what, sorted(r['file'] + ext for r in rows for ext in ('.mp3', '.ogg')))
    return rows
