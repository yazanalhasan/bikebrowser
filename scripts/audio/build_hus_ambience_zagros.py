#!/usr/bin/env python3
"""Build the Zagros camp ambience (card #349).

    python scripts/audio/build_hus_ambience_zagros.py     # needs numpy, scipy and ffmpeg

A 32 s seamless loop: wind over rock, water poured into a basin twice and dripping between,
a camel's soft snort and a low rumble, and goat bells. Original, from tones, struck-bell
partials and filtered noise; no recording, no human voice, no recitation (sampled or imitated),
no music. CC0 1.0. Level -16 LUFS (ambient), true peak no higher than -1 dBTP.
Writes public/game/audio/husbandry-zagros/camp.ogg and .mp3,
scripts/audio/hus_ambience_zagros_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s
import hus_animals as h

SECONDS = 32


def peak1(y):
    return y / np.max(np.abs(y))


def camp(rng):
    bed = s.Bed(SECONDS)
    bed.add(0.11 * bed.band(rng, 90, 520) * bed.swell(rng, 0.45))
    bed.add(0.03 * bed.band(rng, 600, 2000) * bed.swell(rng, 0.7, (3, 5, 7)))   # wind over rock
    h.pour(bed, rng, 6.0, 4.0, 0.11)
    h.pour(bed, rng, 21.0, 3.2, 0.1)
    h.drips(bed, rng, 24, 0.05)
    for at, n, pitches, loud in [(2.0, 7, [820, 1240], 0.07), (12.5, 9, [960, 1450], 0.065), (26.0, 8, [820, 1100], 0.065)]:
        h.bells(bed, rng, at, n, pitches, loud, gap=(0.4, 0.9))
    bed.place(peak1(h.snort(rng, 0.55)), 10.0, 0.18)
    bed.place(peak1(h.snort(rng, 0.45)), 28.8, 0.14)
    bed.place(peak1(h.grunt(rng, 78, 1.6)), 15.5, 0.2)
    h.birds(bed, rng, 4, 0.045, 1800, 2800)
    return bed.y


if __name__ == '__main__':
    s.build('husbandry-zagros', {'camp': camp}, 'build_hus_ambience_zagros.py',
            'wind, water, bell partials and soft camel-like tones synthesised from tones and filtered noise',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_zagros_report.json', loop=True, seed=3490,
            finish=h.soft)
