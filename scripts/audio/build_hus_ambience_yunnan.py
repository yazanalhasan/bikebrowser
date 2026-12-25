#!/usr/bin/env python3
"""Build the Yunnan forest ambience (card #352).

    python scripts/audio/build_hus_ambience_yunnan.py     # needs numpy, scipy and ffmpeg

A 32 s seamless loop: damp forest air, a small stream, layers of insects, a few small birds, a
water buffalo lowing now and then, and an elephant rumble far away: slow, deep and calm, no
trumpet. Original, from filtered noise and soft tones; no recording, no human voice, no music.
CC0 1.0. Level -16 LUFS (ambient), true peak no higher than -1 dBTP.
Writes public/game/audio/husbandry-yunnan/forest.ogg and .mp3,
scripts/audio/hus_ambience_yunnan_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s
import hus_animals as h

SECONDS = 32


def peak1(y):
    return y / np.max(np.abs(y))


def forest(rng):
    bed = s.Bed(SECONDS)
    bed.add(0.05 * bed.band(rng, 120, 600) * bed.swell(rng, 0.3))
    bed.add(0.035 * bed.band(rng, 1500, 5000) * bed.swell(rng, 0.5, (3, 5, 8)))    # leaves and damp air
    bed.add(0.04 * bed.band(rng, 600, 2600) * bed.swell(rng, 0.25, (11, 13, 17)))  # a small stream
    h.drips(bed, rng, 30, 0.06, 700, 1500)
    h.insects(bed, rng, 7, 0.02, 5200, (14, 30))
    h.insects(bed, rng, 4, 0.016, 3300, (20, 36))
    h.birds(bed, rng, 6, 0.05, 1900, 3200)
    for at, f0 in [(7.0, 88), (22.5, 80)]:
        bed.place(peak1(h.moo(rng, f0, 1.6, 1.0, 0.6)), at, 0.3)                     # water buffalo
    bed.place(peak1(h.rumble(rng, 27, 3.2)), 14.0, 0.45)                              # far elephant
    bed.place(peak1(h.rumble(rng, 24, 2.6)), 29.5, 0.35)                              # wraps past the end
    return bed.y


if __name__ == '__main__':
    s.build('husbandry-yunnan', {'forest': forest}, 'build_hus_ambience_yunnan.py',
            'stream, leaves, insects, birds and soft low animal-like tones synthesised from filtered noise and tones',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_yunnan_report.json', loop=True, seed=3520,
            finish=h.soft)
