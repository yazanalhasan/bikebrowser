#!/usr/bin/env python3
"""Build the Swahili coast herd ambience (card #351).

    python scripts/audio/build_hus_ambience_swahili.py     # needs numpy, scipy and ffmpeg

A 32 s seamless loop that extends the Swahili coast ambience without replacing it: a soft sea
(six slow whole waves), a breeze in the palms, far-off cattle and sheep, and a working dog's
bark in the distance. Original, from filtered noise and soft tones; no recording, no human
voice, no music. CC0 1.0. Level -16 LUFS (ambient), true peak no higher than -1 dBTP.
Writes public/game/audio/husbandry-swahili/coast_herd.ogg and .mp3,
scripts/audio/hus_ambience_swahili_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s
import hus_animals as h

SECONDS = 32


def peak1(y):
    return y / np.max(np.abs(y))


def coast_herd(rng):
    bed = s.Bed(SECONDS)
    bed.add(h.surf(bed, rng, 0.07, waves=6))
    bed.add(0.04 * bed.band(rng, 130, 700) * bed.swell(rng, 0.4))
    bed.add(0.025 * bed.band(rng, 2000, 5200) * bed.swell(rng, 0.8, (4, 5, 9)))   # palms
    for at, f0 in [(5.0, 92), (19.0, 100)]:
        bed.place(peak1(h.moo(rng, f0, 1.6, 1.0, 0.8)), at, 0.3)                  # far cattle
    for at, f0 in [(11.0, 330), (14.0, 370), (27.5, 310)]:
        bed.place(peak1(h.bleat(rng, f0, 0.7, 1.0, 0.85)), at, 0.2)                # far sheep
    for at in (22.0, 22.45):
        bed.place(peak1(h.bark(rng, 230, 1.0, 0.9)), at, 0.25)                      # far dog
    h.birds(bed, rng, 3, 0.03, 2400, 3300)
    return bed.y


if __name__ == '__main__':
    s.build('husbandry-swahili', {'coast_herd': coast_herd}, 'build_hus_ambience_swahili.py',
            'sea, breeze and soft far-off animal-like tones synthesised from filtered noise and tones',
            target_lufs=-16.0, peak_limit=-1.0, report='hus_ambience_swahili_report.json', loop=True, seed=3510,
            finish=h.soft)
