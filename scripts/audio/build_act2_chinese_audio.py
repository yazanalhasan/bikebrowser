#!/usr/bin/env python3
"""Build the Yunnan region audio (card #502).

    python scripts/audio/build_act2_chinese_audio.py     # needs numpy, scipy and ffmpeg

Highland plane (start, flight loop, take-off trial, four upgrades), guide and language-game cues, the
region-complete stinger, and a rainy-night airfield ambience separate from the forest loop (#352).
Original, from tones, struck-body partials and filtered noise (act2_regions.py). No recording, no
AI model, no voice, no tune or instrument of any tradition. CC0 1.0.

Levels: effects and the ride loop -20 LUFS, the stinger and the ambience -16 LUFS, true peak no
higher than -1 dBTP, measured on the shipped files. Writes public/game/audio/act2-chinese/,
scripts/audio/act2_chinese_audio_report.json, scripts/audio/act2_chinese_provenance.json and the
rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_regions as r
import act2_synth as s
import hus_animals as h

ENGINE = [(96, 1.0, 0.016), (192, 0.5, 0.012), (384, 0.2, 0.008)]


def voice(f):
    """Region colour: a round, felt-soft tone."""
    return s.tone(f, 0.6, 0.2, 0.02)


def plane_start(rng):
    """The propeller turns slowly, catches, and settles to a hum."""
    run = r.firing(rng, 1.7, lambda x: 7 + 38 * min(1, 1.5 * x) ** 1.5, ENGINE, lambda x: (0.5 + 0.5 * min(1, 2 * x)) * (1 - x) ** 0.5)
    return s.mix(1.9, (0, 0.6, r.peak1(run) * s.env(len(run), 0.03, 0.4)), (0.6, 0.15, r.swish(rng, 1.2, 400, 900)))


def plane_take_off(rng):
    """Wheels rumble and quicken on the grass strip; the rumble stops and the air opens up."""
    bumps = []
    at = 0.0
    while at < 1.55:
        bumps.append((at, 0.35, r.knock(rng, rng.uniform(85, 110), 0.14, 0.035, 0.05, (1, 1.8))))
        at += 0.2 - 0.075 * at
    hum = r.firing(rng, 2.6, lambda x: 38 + 14 * x, ENGINE, lambda x: np.sin(np.pi * min(1, x + 0.12)) ** 0.7)
    return s.mix(3.4, *bumps, (0, 0.35, r.peak1(hum) * s.env(len(hum), 0.2, 0.7)), (1.4, 0.35, r.swish(rng, 1.7, 450, 1500)),
                 (2.1, 0.36, voice(466.16)), (2.28, 0.4, voice(587.33)), (2.46, 0.45, voice(698.46)))


def fit_monsoon_radar(rng):
    ping = s.tone(880, 0.55, 0.14, 0.02)
    return r.seated(voice, 587.33, 783.99, (0, 0.55, ping), (0.26, 0.24, ping), (0.52, 0.1, ping))


def fit_bamboo_frame_repair(rng):
    hollow = lambda f: r.knock(rng, f, 0.25, 0.045, 0.1, (1.0, 2.05, 3.1))
    return r.seated(voice, 587.33, 783.99, (0, 0.5, hollow(420)), (0.17, 0.5, hollow(505)), (0.3, 0.35, r.rub(rng, 0.5, 500, 2300, 9)))


def fit_cargo_bay(rng):
    return r.seated(voice, 587.33, 783.99, (0, 0.3, r.swish(rng, 0.45, 350, 800)), (0.38, 0.65, r.knock(rng, 135, 0.3, 0.07)),
                    (0.52, 0.35, r.metal(rng, 610, 0.2, 0.04)))


def fit_short_runway_gear(rng):
    x = s.t(0.6)
    spring = np.sin(2 * np.pi * np.cumsum(170 + 45 * np.sin(2 * np.pi * 7 * x) * np.exp(-x / 0.18)) / s.SR) * np.exp(-x / 0.2) * s.env(len(x), 0.01, 0.2)
    return r.seated(voice, 587.33, 783.99, (0, 0.6, r.knock(rng, 100, 0.3, 0.07, 0.03, (1, 1.8))), (0.04, 0.45, spring))


def plane_flight(rng):
    """12 s: a small propeller plane from inside: a steady rounded hum and smooth air."""
    bed = s.Bed(12)
    r.loop_firing(bed, rng, 12 * 46, ENGINE, 0.3, 1.2, 3)
    bed.add(0.09 * bed.band(rng, 150, 900) * bed.swell(rng, 0.2))
    bed.add(0.014 * bed.band(rng, 1300, 3200) * bed.swell(rng, 0.3))
    return bed.y


def rainy_airfield_night(rng):
    """32 s: soft rain on broad leaves, slow drips from a roof edge, a few night insects."""
    bed = s.Bed(32)
    bed.add(0.038 * bed.band(rng, 700, 4200, 1) * bed.swell(rng, 0.3, (2, 3, 5)))
    bed.add(0.04 * bed.band(rng, 110, 480) * bed.swell(rng, 0.35))
    for _ in range(420):
        bed.place(r.knock(rng, rng.uniform(320, 900), 0.06, 0.01, 0.06, (1, 1.7)), rng.uniform(0, 32), rng.uniform(0.01, 0.045))
    h.drips(bed, rng, 34, 0.075, 600, 1000)
    h.insects(bed, rng, 6, 0.013, 3500, (20, 36))
    return bed.y


if __name__ == '__main__':
    cues, stinger = r.cue_set(voice, 466.16, (1, 4 / 3, 5 / 4, 3 / 2, 15 / 8, 2))
    effects = {f.__name__: f for f in (plane_start, plane_take_off, fit_monsoon_radar, fit_bamboo_frame_repair,
                                       fit_cargo_bay, fit_short_runway_gear)}
    r.build_region('chinese', 502, 'build_act2_chinese_audio.py', {**effects, **cues}, stinger,
                   {'plane_flight': plane_flight}, {'rainy_airfield_night': rainy_airfield_night}, seed=5020)
