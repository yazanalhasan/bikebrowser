#!/usr/bin/env python3
"""Build the Arabian coast ambience (card #350).

    python scripts/audio/build_hus_ambience_arabia.py     # needs numpy, scipy and ffmpeg

A 32 s seamless loop: soft surf (seven whole waves), a warm sea breeze, palm leaves, a far camel
rumble and a far horse nicker, a few insects. Original, from filtered noise and soft tones; no
recording, no human voice, no music of any kind and no call or recitation. CC0 1.0.
Level -16 LUFS (ambient), true peak no higher than -1 dBTP.
Writes public/game/audio/husbandry-arabia/coast.ogg and .mp3,
scripts/audio/hus_ambience_arabia_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s
import hus_animals as h

SECONDS = 32


def peak1(y):
    return y / np.max(np.abs(y))


def coast(rng):
    bed = s.Bed(SECONDS)
    bed.add(h.surf(bed, rng, 0.16, waves=7))
    bed.add(0.05 * bed.band(rng, 150, 800) * bed.swell(rng, 0.4))               # sea breeze
    bed.add(0.025 * bed.band(rng, 2200, 5500) * bed.swell(rng, 0.8, (4, 6, 9)))  # palm leaves
    bed.place(peak1(h.grunt(rng, 72, 1.5)), 8.0, 0.15)
    bed.place(peak1(h.grunt(rng, 80, 1.3)), 24.5, 0.12)
    bed.place(peak1(h.nicker(rng, 1.0, 1.0, 0.8)), 16.0, 0.1)
    h.insects(bed, rng, 3, 0.01, 4700)
    return bed.y


if __name__ == '__main__':
    s.build('husbandry-arabia', {'coast': coast}, 'build_hus_ambience_arabia.py',
            'surf, breeze, palm leaves and soft camel- and horse-like tones synthesised from filtered noise and tones',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_arabia_report.json', loop=True, seed=3500,
            finish=h.soft)
