#!/usr/bin/env python3
"""Build the Andean herd ambience layer (card #347).

    python scripts/audio/build_hus_ambience_andes.py     # needs numpy, scipy and ffmpeg

A 32 s seamless layer to sit under the altiplano loop (#195, untouched): soft llama and alpaca
humming (nasal tones with a slow waver), a few slow groups of steps on gravel, and a little low
wind. Original, from tones and filtered noise; no recording, no voice, no music. CC0 1.0.
Level -16 LUFS (ambient), true peak no higher than -1 dBTP. Wraps around the loop point.
Writes public/game/audio/husbandry-andes/herd_layer.ogg and .mp3,
scripts/audio/hus_ambience_andes_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s

SECONDS = 32


def hum(rng, f0, dur, loud):
    """One soft nasal hum: a low, slightly wavering tone through a narrow nasal resonance."""
    return loud * s.animal_call((f0, f0 * rng.uniform(0.9, 1.06)), [(320, 360, 70), (1050, 980, 160), (2300, 2200, 300)],
                                dur, rng, vibrato=(rng.uniform(4.0, 6.5), 0.018), breath=0.05, attack=0.35,
                                release=0.5, tilt=1.1, amp=lambda x: np.sin(np.pi * x) ** 0.8)


def step(rng, loud):
    """One hoof on gravel: a soft crunch of grit and a low thud."""
    n = int(s.SR * 0.12)
    x = np.arange(n) / s.SR
    grit = s.lowpass(s.highpass(rng.standard_normal(n), 1400), 5200) * np.exp(-x / 0.022) * s.env(n, 0.004, 0.03)
    thud = s.resonator(s.click(rng, 0.02, 5), rng.uniform(120, 170), 50) * 4
    out = grit / np.max(np.abs(grit)) * 0.6
    out[:len(thud)] += 0.9 * thud / np.max(np.abs(thud))
    return loud * out


def walking(bed, rng, at, count, loud):
    for k in range(count):
        gap = rng.uniform(0.42, 0.62)
        bed.place(step(rng, loud * rng.uniform(0.6, 1.0)), at + k * gap + rng.uniform(-0.03, 0.03))
        if rng.random() < 0.55:  # a second hoof close behind
            bed.place(step(rng, 0.7 * loud * rng.uniform(0.6, 1.0)), at + k * gap + rng.uniform(0.12, 0.2))


def herd_layer(rng):
    bed = s.Bed(SECONDS)
    bed.add(0.05 * bed.band(rng, 80, 420) * bed.swell(rng, 0.4))  # low wind, so quiet gaps are not empty
    bed.add(0.012 * bed.band(rng, 900, 2200) * bed.swell(rng, 0.6, (3, 4, 7)))
    for at, f0, dur, loud in [(2.5, 150, 1.7, 1.0), (9.0, 215, 1.3, 0.8), (16.5, 135, 2.0, 0.9),
                              (21.0, 240, 1.2, 0.7), (27.0, 165, 1.6, 0.85)]:
        bed.place(hum(rng, f0, dur, 0.55 * loud), at)
    walking(bed, rng, 5.5, 8, 0.5)
    walking(bed, rng, 18.5, 9, 0.45)
    walking(bed, rng, 30.0, 6, 0.4)  # runs past the end and wraps to the start
    return bed.y


def soft(y):
    return 0.45 * np.tanh(y / 0.45)


if __name__ == '__main__':
    s.build('husbandry-andes', {'herd_layer': herd_layer}, 'build_hus_ambience_andes.py',
            'soft nasal tones, grit and low wind synthesised from tones and filtered noise',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_andes_report.json', loop=True, seed=3470,
            finish=soft)
