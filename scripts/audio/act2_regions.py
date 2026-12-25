"""Shared parts of the Act 2 region audio builds (cards #470, #478, #486, #494, #502).

Builds on act2_synth.py (sound tools and level measuring) and hus_animals.py (water, insects,
birds). Everything is original: tones, struck-body partials and filtered noise written sample
by sample. No recording, no AI model, no voice, and no tune or instrument of any tradition.
Licence: CC0 1.0.

Each region script lists its sounds; build_region() writes them, levels them, and records the
tool, model and licence of every file in scripts/audio/act2_<region>_provenance.json.
"""
import hashlib
import json
import os
import subprocess

import numpy as np
import scipy

import act2_synth as s
import hus_animals as h

SR = s.SR


def peak1(y):
    return y / (np.max(np.abs(y)) + 1e-12)


# ---------------------------------------------------------------- small materials

def noise(rng, dur, lo, hi, attack=0.05, release=0.1):
    """A soft puff or rub: noise between lo and hi Hz with rounded edges."""
    y = s.lowpass(s.highpass(rng.standard_normal(int(SR * dur)), lo), hi)
    return peak1(y) * s.env(len(y), attack, release)


def knock(rng, freq, dur=0.3, decay=0.06, hard=0.15, ratios=(1.0, 2.7, 5.2)):
    """A struck body: wood (default ratios), bamboo, metal or rubber, by pitch, decay and ratios."""
    x = s.t(dur)
    y = sum(0.45 ** k * np.sin(2 * np.pi * freq * r * x) * np.exp(-x * (1 + k) / decay) for k, r in enumerate(ratios))
    c = s.click(rng, 0.015, 5)
    y[:len(c)] += hard * peak1(c)
    return peak1(y * s.env(len(y), 0.004, dur / 4))


def metal(rng, freq, dur=0.5, decay=0.12):
    return knock(rng, freq, dur, decay, 0.1, (1.0, 2.32, 4.25, 6.6))


def rub(rng, dur, lo, hi, rate=9, depth=0.6):
    """Cloth, rope or sand rubbing: noise whose loudness ripples unevenly."""
    y = noise(rng, dur, lo, hi, dur * 0.25, dur * 0.35)
    x = s.t(dur)[:len(y)]
    ripple = 0.5 + 0.5 * np.sin(2 * np.pi * rate * x + 1.5 * np.sin(2 * np.pi * 1.7 * x + rng.random() * 6))
    return peak1(y * (1 - depth + depth * ripple))


def swish(rng, dur, f0, f1, peak_at=0.5):
    """Moving air: a band of noise that slides from f0 to f1 Hz, swelling and fading."""
    n = int(SR * dur)
    x = np.arange(n) / n
    src = rng.standard_normal(n)
    out = np.zeros(n)
    for k in range(5):
        f = f0 * (f1 / f0) ** (k / 4)
        out += np.clip(1 - np.abs(4 * x - k), 0, 1) * peak1(s.lowpass(s.highpass(src, f * 0.6), f * 1.5))
    p = np.log(0.5) / np.log(peak_at)
    return peak1(out * np.sin(np.pi * x ** p) ** 1.5)


def creak(rng, dur=0.6, rate=34, body=(330, 780, 1350)):
    """Wood or rope under load: slow stick-slip ticks through a wooden body, rolled off."""
    n = int(SR * dur)
    src = np.zeros(n)
    at = 0.0
    while at < dur:
        i = int(at * SR)
        src[i] = rng.uniform(0.6, 1.0)
        x = at / dur
        at += 1 / (rate * (0.8 + 0.5 * np.sin(np.pi * x)) * rng.uniform(0.93, 1.07))
    y = sum(0.7 ** k * peak1(s.resonator(src, f, 60 + 30 * k)) for k, f in enumerate(body))
    return peak1(s.lowpass(y, 1800) * s.env(n, dur * 0.35, dur * 0.45))


def bubbles(rng, dur, rate, lo, hi, rise=1.4):
    """Water moving: many short rising bubble notes."""
    out = np.zeros(int(SR * dur))
    for _ in range(int(rate * dur)):
        f = rng.uniform(lo, hi)
        y = rng.uniform(0.3, 1) * s.note(f, f * rise, rng.uniform(0.025, 0.06))
        i = int(rng.uniform(0, dur - 0.07) * SR)
        out[i:i + len(y)] += y
    return peak1(out * s.env(len(out), dur * 0.2, dur * 0.3))


def slosh(rng, dur=0.6, low=260):
    return peak1(0.6 * noise(rng, dur, low, low * 5, dur * 0.3, dur * 0.5) + 0.6 * bubbles(rng, dur, 45, low * 1.3, low * 3.5))


def engine_pulse(rng, body, dur=0.09, breath=0.12):
    """One firing of a well-silenced engine: a rounded thump, not a crack."""
    x = s.t(dur)
    y = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x / d) for f, a, d in body)
    y += breath * s.lowpass(rng.standard_normal(len(x)), 900) * np.exp(-x / 0.015)
    return y * s.env(len(x), 0.004, 0.03)


def firing(rng, dur, rate, body, amp=lambda x: 1.0):
    """A run of engine pulses; rate(x) in Hz and amp(x) for x in 0..1."""
    out = np.zeros(int(SR * (dur + 0.1)))
    at = 0.0
    while at < dur:
        y = engine_pulse(rng, body) * amp(at / dur) * rng.uniform(0.9, 1.05)
        i = int(at * SR)
        out[i:i + len(y)] += y[:len(out) - i]
        at += rng.uniform(0.97, 1.03) / rate(at / dur)
    return out


def loop_firing(bed, rng, pulses, body, gain, wobble=0.0, waves=2):
    """Engine pulses spread around a Bed so that the last leads evenly into the first."""
    for k in range(pulses):
        x = k / pulses
        at = (x + wobble / pulses * np.sin(2 * np.pi * waves * x)) * bed.seconds
        bed.place(engine_pulse(rng, body), at, gain * rng.uniform(0.88, 1.05))


# ---------------------------------------------------------------- cue phrases

def phrase(voice, notes, dur, tail=None):
    """notes: (start, freq, gain); voice(freq) gives one note."""
    return s.mix(dur, *[(at, g, voice(f)) for at, f, g in notes], *(tail or []))


def seated(voice, lo, hi, *parts):
    """An upgrade is fitted: its own material sounds, then the same small rising pair in every region."""
    end = max(at + len(y) / SR for at, _, y in parts)
    at = max(0.2, end - 0.16)
    return s.mix(at + 0.8, *parts, (at, 0.42, voice(lo)), (at + 0.1, 0.5, voice(hi)))


def cue_set(voice, tonic, steps):
    """Guide, language-game and region-complete cues in this region's own colour.
    `steps` are the notes of the closing figure as ratios of the tonic; all are plain, original
    figures from an ordinary major key."""
    T, M3, P4, P5, M6, O = tonic, tonic * 5 / 4, tonic * 4 / 3, tonic * 3 / 2, tonic * 5 / 3, tonic * 2

    def guide_greet(rng):
        return phrase(voice, [(0, P5, 0.6), (0.15, T, 0.55), (0.32, M3, 0.65)], 1.05)

    def guide_hint(rng):
        return phrase(voice, [(0, M3, 0.5), (0.2, P4, 0.6)], 0.85)

    def word_pick(rng):
        return s.mix(0.38, (0, 0.6, voice(P5)[:int(0.34 * SR)] * s.env(int(0.34 * SR), 0.006, 0.2)))

    def word_match(rng):
        return phrase(voice, [(0, M3, 0.55), (0.13, P5, 0.7)], 0.95)

    def word_try_again(rng):
        return phrase(voice, [(0, P4, 0.5), (0.2, M3, 0.45), (0.42, P4, 0.4)], 1.05)

    def word_round_complete(rng):
        return phrase(voice, [(0, T, 0.5), (0.13, M3, 0.55), (0.26, M6, 0.55), (0.42, P5, 0.7)], 1.35)

    def region_complete(rng):
        notes = [(0.15 * k, tonic * r, 0.55) for k, r in enumerate(steps)]
        end = 0.15 * len(steps) + 0.05
        chord = [(end, 0.3, s.tone(f, 1.75, 0.6, 0.07)) for f in (T / 2, P5 / 2, M3, O / 1)]
        air = noise(rng, 1.5, 3000, 6000, 0.5, 0.8) * 0.035
        return phrase(voice, notes, end + 1.8, chord + [(end, 1.0, air)])

    return {'guide_greet': guide_greet, 'guide_hint': guide_hint, 'word_pick': word_pick, 'word_match': word_match,
            'word_try_again': word_try_again, 'word_round_complete': word_round_complete}, {'region_complete': region_complete}


# ---------------------------------------------------------------- building and recording

def warm(y):
    """Take the edge off the top and round the loudest peaks. A loop stays periodic."""
    return h.soft(peak1(s.lowpass(y, 7500, 2)))


def warm_cue(y):
    """The same for a one-shot, with a soft first 15 ms and a clean fade to silence."""
    y = warm(y)
    return y * s.env(len(y), 0.015, 0.09)


def build_region(region, card, script, effects, stinger, ride, ambience, seed):
    """Write every file for a region, then one report, one provenance file and the credit rows."""
    folder = 'act2-' + region
    what = 'tones, struck-body partials and filtered noise written sample by sample'
    report = 'act2_%s_audio_report.json' % region
    kw = dict(script=script, what=what, peak_limit=-1.0, report=report)
    rows = s.build(folder, effects, target_lufs=-20.0, seed=seed, finish=warm_cue, **kw)
    rows += s.build(folder, stinger, target_lufs=-16.0, seed=seed + 40, finish=warm_cue, **kw)
    rows += s.build(folder, ride, target_lufs=-20.0, seed=seed + 50, loop=True, finish=warm, **kw)
    rows += s.build(folder, ambience, target_lufs=-16.0, seed=seed + 60, loop=True, finish=warm, **kw)
    with open(os.path.join(s.HERE, report), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')
    files = sorted(r['file'] + ext for r in rows for ext in ('.mp3', '.ogg'))
    s.credit(folder, script, what, files)

    version = subprocess.run(['ffmpeg', '-version'], capture_output=True, text=True).stdout.split('\n')[0].split(' ')[2]
    tool = 'NumPy %s and SciPy %s synthesis, encoded with FFmpeg %s' % (np.__version__, scipy.__version__, version)
    record = {
        'card': card, 'region': region, 'build_script': 'scripts/audio/' + script, 'seed': seed,
        'note': 'Original sound. No recording or sample, no AI model, no voice, no borrowed or traditional tune.',
        'files': [{
            'file': 'public/game/audio/' + f, 'tool': tool,
            'encoder': 'libvorbis' if f.endswith('.ogg') else 'libmp3lame',
            'model': None, 'source_material': None, 'licence': 'CC0-1.0',
            'sha256': hashlib.sha256(open(os.path.join(s.AUDIO, f), 'rb').read()).hexdigest(),
        } for f in files],
    }
    with open(os.path.join(s.HERE, 'act2_%s_provenance.json' % region), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(record, fh, indent=1)
        fh.write('\n')
