#!/usr/bin/env python3
"""Build the Swahili coast region audio (card #494).

    python scripts/audio/build_act2_swahili_audio.py     # needs numpy, scipy and ffmpeg

Reef boat (launch, sailing loop, wind-shift trial, four upgrades), guide and language-game cues, the
region-complete stinger, and a mangrove-creek ambience separate from the coast herd loop (#351).
Original, from tones, struck-body partials and filtered noise (act2_regions.py). No recording, no
AI model, no voice, no tune or instrument of any tradition. CC0 1.0.

Levels: effects and the ride loop -20 LUFS, the stinger and the ambience -16 LUFS, true peak no
higher than -1 dBTP, measured on the shipped files. Writes public/game/audio/act2-swahili/,
scripts/audio/act2_swahili_audio_report.json, scripts/audio/act2_swahili_provenance.json and the
rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_regions as r
import act2_synth as s
import hus_animals as h

def voice(f):
    """Region colour: a mellow wooden tone with a soft breath of the octave."""
    return s.bell(f, 0.55, 0.15, (1.0, 2.0, 5.0), (1.0, 0.16, 0.05), 0.01)


def reef_boat_launch(rng):
    """The keel slides over sand, then the boat is afloat."""
    return s.mix(1.9, (0, 0.45, r.rub(rng, 0.8, 500, 2600, 5, 0.4)), (0.7, 0.4, r.knock(rng, 125, 0.3, 0.06, 0.02)),
                 (0.72, 0.6, r.slosh(rng, 1.1, 260)))


def reef_boat_wind_shift(rng):
    """The wind drops, comes round from the other side and fills the sail."""
    flap = [(1.0 + 0.13 * k, 0.28, r.knock(rng, 140, 0.16, 0.035, 0.05, (1, 1.5, 2.3))) for k in range(3)]
    return s.mix(3.2, (0, 0.4, r.swish(rng, 1.1, 900, 350, 0.35)), *flap, (1.3, 0.55, r.swish(rng, 1.3, 350, 1100, 0.55)),
                 (1.5, 0.3, r.slosh(rng, 1.0, 260)), (2.2, 0.42, voice(523.25)), (2.38, 0.48, voice(698.46)))


def fit_lateen_sail(rng):
    return r.seated(voice, 659.25, 880.0, (0, 0.5, r.rub(rng, 0.6, 250, 1600, 8)), (0.5, 0.5, r.knock(rng, 130, 0.25, 0.05, 0.03, (1, 1.5, 2.3))))


def fit_hull_caulking(rng):
    taps = [(0.14 * k, 0.5, r.knock(rng, f, 0.16, 0.035)) for k, f in enumerate((330, 345, 325, 350))]
    return r.seated(voice, 659.25, 880.0, *taps, (0.5, 0.25, r.rub(rng, 0.3, 300, 1200, 10)))


def fit_reef_keel(rng):
    return r.seated(voice, 659.25, 880.0, (0, 0.35, r.rub(rng, 0.45, 250, 1400, 16)), (0.4, 0.7, r.knock(rng, 150, 0.35, 0.08)))


def fit_spice_cargo(rng):
    grains = [(rng.uniform(0.02, 0.6), rng.uniform(0.05, 0.16), r.knock(rng, rng.uniform(1400, 2400), 0.05, 0.008)) for _ in range(60)]
    return r.seated(voice, 659.25, 880.0, *grains, (0, 0.25, r.noise(rng, 0.65, 900, 3500, 0.2, 0.3)), (0.55, 0.5, r.knock(rng, 170, 0.25, 0.05)))


def reef_boat_sailing(rng):
    """12 s: a light boat in shallow water: quick small ripples, a warm steady wind."""
    bed = s.Bed(12)
    x = np.arange(bed.n) / bed.n
    lap = 0.65 + 0.35 * np.sin(2 * np.pi * 6 * x)
    bed.add(0.07 * bed.band(rng, 300, 1600) * lap)
    bed.add(0.07 * bed.band(rng, 110, 480) * bed.swell(rng, 0.25))
    h.drips(bed, rng, 190, 0.06, 480, 1300)
    bed.place(r.creak(rng, 0.5, 40, (420, 900, 1500)), 5.4, 0.06)
    return bed.y


def mangrove_creek(rng):
    """32 s: a tidal creek: slow water among roots, tiny mud-and-shell pops, leaves, a few insects and birds."""
    bed = s.Bed(32)
    bed.add(0.045 * bed.band(rng, 130, 650) * bed.swell(rng, 0.3))
    bed.add(0.022 * bed.band(rng, 1700, 4200) * bed.swell(rng, 0.6, (3, 5, 8)))
    h.drips(bed, rng, 170, 0.045, 380, 1000)
    for _ in range(130):
        bed.place(r.knock(rng, rng.uniform(900, 1900), 0.05, 0.007, 0.1), rng.uniform(0, 32), rng.uniform(0.01, 0.04))
    for at in (6.0, 17.0, 26.5):
        bed.place(r.slosh(rng, 1.1, 240), at, 0.1)
    h.insects(bed, rng, 4, 0.012, 3900)
    h.birds(bed, rng, 5, 0.045, 1700, 2600)
    return bed.y


if __name__ == '__main__':
    cues, stinger = r.cue_set(voice, 440.0, (1, 9 / 8, 5 / 4, 3 / 2, 4 / 3, 2))
    effects = {f.__name__: f for f in (reef_boat_launch, reef_boat_wind_shift, fit_lateen_sail, fit_hull_caulking,
                                       fit_reef_keel, fit_spice_cargo)}
    r.build_region('swahili', 494, 'build_act2_swahili_audio.py', {**effects, **cues}, stinger,
                   {'reef_boat_sailing': reef_boat_sailing}, {'mangrove_creek': mangrove_creek}, seed=4940)
