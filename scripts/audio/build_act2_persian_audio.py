#!/usr/bin/env python3
"""Build the Zagros region audio (card #478).

    python scripts/audio/build_act2_persian_audio.py     # needs numpy, scipy and ffmpeg

Car (start, ride loop, cooling trial, four upgrades), guide and language-game cues, the
region-complete stinger, and a workshop water-channel ambience separate from the camp loop (#349).
Original, from tones, struck-body partials and filtered noise (act2_regions.py). No recording, no
AI model, no voice, no tune or instrument of any tradition. CC0 1.0.

Levels: effects and the ride loop -20 LUFS, the stinger and the ambience -16 LUFS, true peak no
higher than -1 dBTP, measured on the shipped files. Writes public/game/audio/act2-persian/,
scripts/audio/act2_persian_audio_report.json, scripts/audio/act2_persian_provenance.json and the
rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_regions as r
import act2_synth as s
import hus_animals as h

ENGINE = [(74, 1.0, 0.022), (148, 0.55, 0.016), (296, 0.25, 0.01), (430, 0.1, 0.008)]


def voice(f):
    """Region colour: a rounded, glazed-tile tap with a soft ring."""
    return s.bell(f, 0.62, 0.17, (1.0, 2.6, 4.2), (1.0, 0.2, 0.06))


def car_start(rng):
    turn = r.firing(rng, 0.5, lambda x: 13, [(170, 1.0, 0.03), (340, 0.4, 0.02)], lambda x: 0.6 + 0.3 * x)
    run = r.firing(rng, 1.15, lambda x: 26 + 14 * np.sin(np.pi * min(1, 1.4 * x)), ENGINE, lambda x: (1 - x) ** 0.7)
    return s.mix(1.85, (0, 0.35, r.peak1(turn) * s.env(len(turn), 0.05, 0.1)), (0.5, 0.6, r.peak1(run) * s.env(len(run), 0.08, 0.2)))


def car_cooling(rng):
    """The hot engine cools: a soft hiss that settles, the fan slowing, ticking metal, a calm low note."""
    x = s.t(1.9)
    fan = r.peak1(s.lowpass(np.sin(2 * np.pi * np.cumsum(150 - 70 * x / 1.9) / s.SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(150 - 70 * x / 1.9) / s.SR), 700)) * s.env(len(x), 0.3, 1.1)
    ticks = [(at, 0.16, r.metal(rng, f, 0.2, 0.04)) for at, f in ((0.9, 900), (1.25, 840), (1.75, 780))]
    return s.mix(3.0, (0, 0.3, fan), (0, 0.3, r.swish(rng, 1.9, 2300, 600, 0.3)), *ticks, (1.95, 0.4, voice(440.0)), (2.13, 0.45, voice(554.37)))


def fit_cooling_system(rng):
    return r.seated(voice, 554.37, 739.99, (0, 0.55, r.bubbles(rng, 0.65, 60, 320, 900)), (0, 0.18, r.swish(rng, 0.6, 1600, 700)),
                    (0.55, 0.5, r.metal(rng, 420, 0.25, 0.05)))


def fit_sand_tires(rng):
    return r.seated(voice, 554.37, 739.99, (0, 0.75, r.knock(rng, 80, 0.35, 0.09, 0.03, (1, 1.7))), (0.12, 0.35, r.rub(rng, 0.6, 700, 3200, 6)))


def fit_water_tank(rng):
    glugs = [(0.13 * k, 0.5, s.note(230 * 1.13 ** k, 300 * 1.13 ** k, 0.13)) for k in range(6)]
    return r.seated(voice, 554.37, 739.99, *glugs, (0.05, 0.2, r.bubbles(rng, 0.8, 40, 500, 1200)))


def fit_roof_rack(rng):
    return r.seated(voice, 554.37, 739.99, (0, 0.5, r.metal(rng, 270, 0.45, 0.09)), (0.24, 0.4, r.metal(rng, 340, 0.4, 0.07)),
                    (0.46, 0.5, r.knock(rng, 520, 0.15, 0.03)))


def car_ride(rng):
    """8 s: a smooth small car, engine well behind the soft sound of a dusty road."""
    bed = s.Bed(8)
    r.loop_firing(bed, rng, 8 * 38, ENGINE, 0.34, 0.6)
    bed.add(0.085 * bed.band(rng, 140, 800) * bed.swell(rng, 0.2))
    bed.add(0.018 * bed.band(rng, 1200, 3200) * bed.swell(rng, 0.4, (3, 5, 7)))
    return bed.y


def workshop_channel(rng):
    """32 s: water in a stone channel past a workshop, slow drips, light air, far soft wood taps."""
    bed = s.Bed(32)
    bed.add(0.05 * bed.band(rng, 350, 1500) * bed.swell(rng, 0.18, (7, 11, 13)))
    bed.add(0.05 * bed.band(rng, 90, 420) * bed.swell(rng, 0.4))
    h.drips(bed, rng, 260, 0.035, 420, 1100)
    h.drips(bed, rng, 14, 0.09, 700, 1000)
    for start, n in ((3.0, 3), (12.5, 4), (22.0, 2), (27.5, 3)):
        at = start
        for _ in range(n):
            bed.place(s.lowpass(r.knock(rng, rng.uniform(240, 300), 0.3, 0.06), 1300), at, 0.09)
            at += rng.uniform(0.45, 0.9)
    h.birds(bed, rng, 3, 0.035, 2000, 2900)
    return bed.y


if __name__ == '__main__':
    cues, stinger = r.cue_set(voice, 369.99, (3 / 4, 1, 5 / 4, 9 / 8, 3 / 2, 2))
    effects = {f.__name__: f for f in (car_start, car_cooling, fit_cooling_system, fit_sand_tires, fit_water_tank, fit_roof_rack)}
    r.build_region('persian', 478, 'build_act2_persian_audio.py', {**effects, **cues}, stinger,
                   {'car_ride': car_ride}, {'workshop_channel': workshop_channel}, seed=4780)
