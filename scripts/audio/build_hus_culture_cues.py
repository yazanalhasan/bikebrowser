#!/usr/bin/env python3
"""Build the soft animal cues for the husbandry culture cards (card #346): dog, cat, horse, cattle, fox.

    python scripts/audio/build_hus_culture_cues.py     # needs numpy, scipy and ffmpeg

Original soft stand-ins: no real animal recording is used. Each call is a harmonic source with a
moving pitch shaped by gliding formant resonances, plus a little breath (see act2_synth.py).
They are meant to be gentle and friendly: low in level, rounded at both ends, nothing sharp,
nothing that sounds like alarm, pain or a fight. No human voice, nothing sampled. CC0 1.0.
Level -14 LUFS (effects), true peak no higher than -1 dBTP, one-shots under 2 s.
Writes public/game/audio/husbandry-culture/*.ogg and .mp3, scripts/audio/hus_culture_cues_report.json
and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s


def dog(rng):
    """Two soft, friendly woofs, the second a little lower and quieter."""
    def woof(f_hi, f_lo, loud):
        return loud * s.animal_call((f_hi, f_lo), [(600, 780, 160), (1500, 1250, 260)], 0.17, rng,
                                    breath=0.18, attack=0.03, release=0.09, tilt=1.4,
                                    amp=lambda x: np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** 0.7)
    y = s.mix(0.7, (0.0, 1.0, woof(290, 200, 1.0)), (0.27, 0.8, woof(260, 175, 0.85)))
    return s.lowpass(y, 2400, 3)


def cat(rng):
    """A small, friendly meow: up, then softly down."""
    f0 = lambda x: 400 + 260 * np.sin(np.pi * np.clip(x * 1.1, 0, 1)) ** 1.5 - 60 * x
    y = s.animal_call(f0, [(520, 900, 140), (1500, 2400, 240), (3000, 3200, 400)], 0.62, rng,
                      vibrato=(7, 0.012), breath=0.05, attack=0.07, release=0.2, tilt=1.2,
                      amp=lambda x: np.sin(np.pi * x) ** 0.8)
    return s.lowpass(y, 3800, 3)


def horse(rng):
    """A warm nicker: a low, fluttering hum that settles, with a little breath."""
    y = s.animal_call((175, 120), [(520, 480, 130), (1250, 1050, 220)], 1.15, rng,
                      vibrato=(0, 0), breath=0.22, attack=0.1, release=0.4, tilt=1.3, pulse=(7.5, 0.55),
                      amp=lambda x: np.sin(np.pi * np.clip(x * 1.05, 0, 1)) ** 0.9 * (1 - 0.35 * x))
    return s.lowpass(y, 3000, 3)


def cattle(rng):
    """A calm, low moo that rises a little and rolls off."""
    f0 = lambda x: 82 + 22 * np.sin(np.pi * np.clip(x * 1.2, 0, 1)) - 14 * x
    y = s.animal_call(f0, [(330, 560, 90), (800, 650, 150), (1900, 1500, 300)], 1.55, rng,
                      vibrato=(4.5, 0.01), breath=0.04, attack=0.18, release=0.5, tilt=1.0,
                      amp=lambda x: np.sin(np.pi * x) ** 0.7)
    return s.lowpass(y, 2000, 3)


def fox(rng):
    """Three small, bright, friendly chirps, like a pup at play."""
    def yip(a, b, loud):
        return loud * s.animal_call((a, b), [(1000, 1500, 200), (2500, 2900, 320)], 0.11, rng,
                                    breath=0.06, attack=0.02, release=0.04, tilt=1.1,
                                    amp=lambda x: np.sin(np.pi * x) ** 0.8)
    y = s.mix(0.62, (0.0, 1.0, yip(760, 1250, 1.0)), (0.15, 0.9, yip(800, 1330, 0.9)), (0.3, 0.75, yip(740, 1100, 0.75)))
    return s.lowpass(y, 3900, 3)


SOUNDS = {'dog': dog, 'cat': cat, 'horse': horse, 'cattle': cattle, 'fox': fox}


def soft(y):
    return 0.5 * np.tanh(y / 0.5)


if __name__ == '__main__':
    s.build('husbandry-culture', SOUNDS, 'build_hus_culture_cues.py',
            'soft animal-like calls: harmonic tones through gliding formant resonances and a little filtered noise',
            target_lufs=-14.0, peak_limit=-1.0, report='hus_culture_cues_report.json', seed=3460, finish=soft)
