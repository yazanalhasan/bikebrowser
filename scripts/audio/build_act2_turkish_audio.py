#!/usr/bin/env python3
"""Build the Anatolia region audio (card #470).

    python scripts/audio/build_act2_turkish_audio.py     # needs numpy, scipy and ffmpeg

Motorcycle (start, ride loop, mountain climb, four upgrades), guide and language-game cues, the
region-complete stinger, and a mountain-road ambience that is separate from the pasture loop (#348).
Original, from tones, struck-body partials and filtered noise (act2_regions.py). No recording, no
AI model, no voice, no tune or instrument of any tradition. CC0 1.0.

Levels: effects and the ride loop -20 LUFS, the stinger and the ambience -16 LUFS, true peak no
higher than -1 dBTP, measured on the shipped files. Writes public/game/audio/act2-turkish/,
scripts/audio/act2_turkish_audio_report.json, scripts/audio/act2_turkish_provenance.json and the
rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_regions as r
import act2_synth as s
import hus_animals as h

ENGINE = [(82, 1.0, 0.03), (165, 0.6, 0.022), (330, 0.3, 0.014), (540, 0.14, 0.009)]


def voice(f):
    """Region colour: a small warm metal bar."""
    return s.bell(f, 0.6, 0.2, (1.0, 2.0, 3.9), (1.0, 0.3, 0.1))


def motorcycle_start(rng):
    kicks = [(at, 0.45, r.knock(rng, 95, 0.2, 0.05, 0.2)) for at in (0.02, 0.3)]
    run = r.firing(rng, 1.15, lambda x: 11 + 9 * min(1, 2 * x), ENGINE, lambda x: min(1, 0.4 + 2 * x) * (1 - x) ** 0.6)
    return s.mix(1.85, *kicks, (0.55, 0.6, r.peak1(run)))


def motorcycle_climb(rng):
    """The engine labours up the hill, slower and lower, then runs free over the crest."""
    up = r.firing(rng, 1.7, lambda x: 24 - 11 * x, ENGINE, lambda x: 0.55 + 0.45 * x)
    over = r.firing(rng, 1.1, lambda x: 17 + 8 * x, ENGINE, lambda x: 0.75 * (1 - x) ** 1.2)
    return s.mix(3.4, (0, 0.6, r.peak1(up) * s.env(len(up), 0.15, 0.12)), (1.72, 0.5, r.peak1(over)),
                 (1.8, 0.2, r.swish(rng, 1.3, 500, 1200)), (2.1, 0.3, voice(493.88)), (2.28, 0.36, voice(659.25)))


def fit_fuel_tank(rng):
    return r.seated(voice, 587.33, 783.99, (0, 0.6, r.slosh(rng, 0.55, 230)), (0.45, 0.6, r.metal(rng, 310, 0.3, 0.07)))


def fit_knobby_tires(rng):
    bumps = [(0.16 + 0.07 * k, 0.4 - 0.03 * k, r.knock(rng, 150 + 8 * (k % 2), 0.12, 0.03, 0.1, (1, 1.9))) for k in range(6)]
    return r.seated(voice, 587.33, 783.99, (0, 0.8, r.knock(rng, 92, 0.3, 0.07, 0.05, (1, 1.8))), *bumps)


def fit_windshield(rng):
    return r.seated(voice, 587.33, 783.99, (0, 0.3, r.swish(rng, 0.4, 700, 1500)), (0.34, 0.5, r.knock(rng, 640, 0.2, 0.04)),
                    (0.5, 0.4, r.knock(rng, 720, 0.2, 0.04)))


def fit_tool_roll(rng):
    tinks = [(0.3 + 0.11 * k, 0.25, r.metal(rng, f, 0.25, 0.06)) for k, f in enumerate((980, 1190, 860))]
    return r.seated(voice, 587.33, 783.99, (0, 0.5, r.rub(rng, 0.5, 300, 2200, 11)), *tinks)


def motorcycle_ride(rng):
    """8 s: an easy, well-silenced single engine with a little road under the tyres."""
    bed = s.Bed(8)
    r.loop_firing(bed, rng, 8 * 21, ENGINE, 0.5, 0.8)
    bed.add(0.045 * bed.band(rng, 180, 1100) * bed.swell(rng, 0.25))
    return bed.y


def mountain_road(rng):
    """32 s: high open wind, a small roadside stream, far soft workshop taps, a few birds."""
    bed = s.Bed(32)
    bed.add(0.08 * bed.band(rng, 100, 520) * bed.swell(rng, 0.4))
    bed.add(0.025 * bed.band(rng, 700, 1900) * bed.swell(rng, 0.6, (3, 5, 7)))
    bed.add(0.022 * bed.band(rng, 900, 3000) * bed.swell(rng, 0.2, (9, 13, 17)))
    h.drips(bed, rng, 70, 0.02, 700, 1500)
    for start, n in ((5.5, 4), (15.0, 3), (25.0, 5)):
        at = start
        for _ in range(n):
            bed.place(s.lowpass(r.metal(rng, rng.uniform(410, 440), 0.6, 0.12), 1500), at, 0.06)
            at += rng.uniform(0.7, 1.15)
    h.birds(bed, rng, 6, 0.045, 1900, 2900)
    return bed.y


if __name__ == '__main__':
    cues, stinger = r.cue_set(voice, 392.0, (1, 5 / 4, 3 / 2, 4 / 3, 5 / 3, 2))
    effects = {f.__name__: f for f in (motorcycle_start, motorcycle_climb, fit_fuel_tank, fit_knobby_tires,
                                       fit_windshield, fit_tool_roll)}
    r.build_region('turkish', 470, 'build_act2_turkish_audio.py', {**effects, **cues}, stinger,
                   {'motorcycle_ride': motorcycle_ride}, {'mountain_road': mountain_road}, seed=4700)
