#!/usr/bin/env python3
"""Build the Anatolian pasture ambience (card #348).

    python scripts/audio/build_hus_ambience_anatolia.py     # needs numpy, scipy and ffmpeg

A 32 s seamless loop: wind in grass, soft sheep and goat bells that ring as animals walk, a few
far bleats, a little insect song and small birds. Original, from tones, struck-bell partials and
filtered noise; no recording, no voice, no tune from any tradition (the bells ring at irregular
gaps from a few unrelated pitches). CC0 1.0. Level -16 LUFS (ambient), true peak no higher than
-1 dBTP. Writes public/game/audio/husbandry-anatolia/pasture.ogg and .mp3,
scripts/audio/hus_ambience_anatolia_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s
import hus_animals as h

SECONDS = 32


def pasture(rng):
    bed = s.Bed(SECONDS)
    bed.add(0.10 * bed.band(rng, 110, 700) * bed.swell(rng, 0.35))
    bed.add(0.04 * bed.band(rng, 1200, 3800) * bed.swell(rng, 0.55, (3, 4, 7)))   # grass
    for at, n, pitches, loud in [(1.0, 9, [740, 1010], 0.075), (8.5, 7, [1330, 1490], 0.055), (14.0, 10, [840, 1180], 0.07),
                                 (22.0, 8, [690, 1420], 0.06), (28.5, 8, [1010, 1330], 0.058)]:
        h.bells(bed, rng, at, n, pitches, loud)
    for at, f0, far in [(4.0, 330, 0.6), (11.5, 390, 0.3), (17.5, 290, 0.7), (20.5, 360, 0.5), (25.5, 310, 0.35), (30.0, 410, 0.6)]:
        bed.place(h.bleat(rng, f0, rng.uniform(0.55, 0.85), 0.2 * (1 - 0.5 * far), far), at)
    h.insects(bed, rng, 3, 0.012, 4300)
    h.birds(bed, rng, 5, 0.05, 2100, 3100)
    return bed.y


if __name__ == '__main__':
    s.build('husbandry-anatolia', {'pasture': pasture}, 'build_hus_ambience_anatolia.py',
            'wind, bell partials, soft bleat-like tones, insects and birds synthesised from tones and filtered noise',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_anatolia_report.json', loop=True, seed=3480,
            finish=h.soft)
