#!/usr/bin/env python3
"""Build the Arabia region audio (card #486).

    python scripts/audio/build_act2_arabian_audio.py     # needs numpy, scipy and ffmpeg

Coastal dhow (cast off, sailing loop, float trial, four upgrades), guide and language-game cues, the
region-complete stinger, and a calm harbour ambience separate from the coast loop (#350).
Original, from tones, struck-body partials and filtered noise (act2_regions.py). No recording, no
AI model, no voice, no tune or instrument of any tradition. CC0 1.0.

Levels: effects and the ride loop -20 LUFS, the stinger and the ambience -16 LUFS, true peak no
higher than -1 dBTP, measured on the shipped files. Writes public/game/audio/act2-arabian/,
scripts/audio/act2_arabian_audio_report.json, scripts/audio/act2_arabian_provenance.json and the
rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_regions as r
import act2_synth as s
import hus_animals as h

def voice(f):
    """Region colour: a soft glass chime."""
    return s.bell(f, 0.7, 0.24, (1.0, 2.0, 3.01, 4.2), (1.0, 0.28, 0.12, 0.04), 0.015)


def dhow_cast_off(rng):
    """A rope slides free, the sail fills, water starts along the hull."""
    return s.mix(1.9, (0, 0.35, r.rub(rng, 0.5, 400, 2200, 14)), (0.4, 0.45, r.swish(rng, 0.8, 300, 900)),
                 (0.85, 0.5, r.knock(rng, 105, 0.35, 0.08, 0.02, (1, 1.6))), (0.8, 0.35, r.slosh(rng, 1.0, 220)))


def dhow_float_level(rng):
    """The loaded hull dips, rocks and settles level; two tones meet when it is steady."""
    return s.mix(3.1, (0, 0.6, r.slosh(rng, 0.9, 170)), (0.35, 0.25, r.creak(rng, 0.7, 30)), (0.95, 0.4, r.slosh(rng, 0.8, 210)),
                 (1.6, 0.22, r.slosh(rng, 0.7, 250)), (1.95, 0.42, voice(415.3)), (2.15, 0.45, voice(622.25)))


def fit_sail_rigging(rng):
    clicks = [(0.08 + 0.075 * k, 0.3, r.knock(rng, 560 + 25 * k, 0.1, 0.02)) for k in range(6)]
    return r.seated(voice, 622.25, 830.61, (0, 0.35, r.rub(rng, 0.65, 500, 2400, 13)), *clicks)


def fit_hull_reinforcement(rng):
    return r.seated(voice, 622.25, 830.61, *[(0.2 * k, 0.6, r.knock(rng, f, 0.3, 0.06)) for k, f in enumerate((205, 215, 240))])


def fit_navigation_light(rng):
    glow = s.glide(311.13, 415.3, 0.7) * s.env(int(s.SR * 0.7), 0.3, 0.3)
    return r.seated(voice, 622.25, 830.61, (0, 0.5, r.knock(rng, 780, 0.12, 0.02)), (0.05, 0.35, glow))


def fit_cargo_hold(rng):
    return r.seated(voice, 622.25, 830.61, (0, 0.3, r.creak(rng, 0.45, 38)), (0.4, 0.7, r.knock(rng, 120, 0.35, 0.08)),
                    (0.55, 0.3, r.knock(rng, 190, 0.25, 0.05)))


def dhow_sailing(rng):
    """12 s: water running along the hull, a steady breeze in the sail, an occasional soft creak."""
    bed = s.Bed(12)
    x = np.arange(bed.n) / bed.n
    roll = 0.7 + 0.3 * np.sin(2 * np.pi * 3 * x)
    bed.add(0.10 * bed.band(rng, 180, 1100) * roll)
    bed.add(0.03 * bed.band(rng, 1200, 3800) * roll ** 2)
    bed.add(0.05 * bed.band(rng, 90, 350) * bed.swell(rng, 0.3))
    h.drips(bed, rng, 90, 0.05, 350, 900)
    bed.place(r.creak(rng, 0.8, 27), 3.2, 0.09)
    bed.place(r.creak(rng, 0.7, 31), 8.9, 0.08)
    return bed.y


def quiet_harbour(rng):
    """32 s: small wavelets against wooden hulls, mooring ropes, soft gusts. No surf, no animals."""
    bed = s.Bed(32)
    bed.add(0.055 * bed.band(rng, 110, 600) * bed.swell(rng, 0.45, (2, 3, 7)))
    bed.add(0.018 * bed.band(rng, 900, 2600) * bed.swell(rng, 0.6, (3, 4, 7)))
    for k in range(17):
        at = (k + rng.uniform(0.1, 0.8)) * 32 / 17
        bed.place(r.slosh(rng, rng.uniform(0.7, 1.2), rng.uniform(190, 300)), at, rng.uniform(0.08, 0.16))
    for at in (4.5, 13.0, 19.5, 28.0):
        bed.place(r.creak(rng, rng.uniform(0.7, 1.1), rng.uniform(24, 33)), at, 0.09)
    for at in (9.0, 9.7, 23.5):
        bed.place(s.lowpass(r.knock(rng, rng.uniform(130, 170), 0.35, 0.08, 0.02), 900), at, 0.11)
    return bed.y


if __name__ == '__main__':
    cues, stinger = r.cue_set(voice, 415.3, (1, 3 / 2, 5 / 4, 5 / 3, 15 / 8, 2))
    effects = {f.__name__: f for f in (dhow_cast_off, dhow_float_level, fit_sail_rigging, fit_hull_reinforcement,
                                       fit_navigation_light, fit_cargo_hold)}
    r.build_region('arabian', 486, 'build_act2_arabian_audio.py', {**effects, **cues}, stinger,
                   {'dhow_sailing': dhow_sailing}, {'quiet_harbour': quiet_harbour}, seed=4860)
