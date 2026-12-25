#!/usr/bin/env python3
"""Build the breeding-bench cues (card #345): predict, slide tick, generation advance, concept named.

    python scripts/audio/build_hus_lab_cues.py     # needs numpy, scipy and ffmpeg

Short original UI cues in the family of the lesson instrument cues (#194, which this
does not edit): soft wooden and bell tones, one breath of air. No voice, no tune from
any tradition, nothing sampled. CC0 1.0. Level -14 LUFS (effects), true peak no higher
than -1 dBTP. Writes public/game/audio/husbandry-lab/*.ogg and .mp3,
scripts/audio/hus_lab_cues_report.json and the rows in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s


def marimba(freq, dur, decay):
    """A soft wooden bar: the note, a fourth partial an octave and a bit up, quick decay."""
    x = s.t(dur)
    y = np.sin(2 * np.pi * freq * x) + 0.25 * np.sin(2 * np.pi * freq * 3.9 * x) * np.exp(-x / (decay / 4))
    return y * np.exp(-x / decay) * s.env(len(x), 0.006, min(0.08, dur / 3))


def predict(rng):
    """A guess is locked in: a small rising question of two wooden notes and a pen tick."""
    return s.mix(0.7, (0.0, 0.35, s.click(rng, 0.01, 3)), (0.03, 0.7, marimba(659.25, 0.25, 0.1)),
                 (0.2, 0.8, marimba(880.0, 0.45, 0.16)))


def slide_tick(rng):
    """A slider passes a notch: one dry little wooden tock, soft at the start."""
    x = s.t(0.2)
    tock = s.resonator(rng.standard_normal(len(x)), 1150, 260) * np.exp(-x / 0.035) * s.env(len(x), 0.014, 0.05)
    tock = tock / np.max(np.abs(tock))
    return s.mix(0.2, (0.0, 0.7, tock), (0.0, 0.5, marimba(1568.0, 0.2, 0.04)))


def generation_advance(rng):
    """The herd moves on one generation: a breath of air, then three rising bar notes."""
    air = s.lowpass(s.highpass(rng.standard_normal(int(s.SR * 0.45)), 500), 2600)
    air = air / np.max(np.abs(air)) * s.env(len(air), 0.2, 0.2)
    return s.mix(1.2, (0.0, 0.3, air), (0.3, 0.6, marimba(392.0, 0.5, 0.18)),
                 (0.42, 0.65, marimba(493.88, 0.55, 0.2)), (0.54, 0.7, marimba(587.33, 0.62, 0.28)))


def concept_named(rng):
    """A word for the idea is found: a warm, settled chord of bar notes and one soft bell."""
    chord = [(0.0, 0.6, marimba(523.25, 0.9, 0.3)), (0.07, 0.55, marimba(659.25, 0.9, 0.3)),
             (0.14, 0.55, marimba(783.99, 0.95, 0.34))]
    return s.mix(1.3, *chord, (0.14, 0.3, s.bell(1567.98, 1.0, 0.4, (1.0, 2.0, 3.01, 4.2), (1.0, 0.3, 0.12, 0.05))))


SOUNDS = {'predict': predict, 'slide_tick': slide_tick, 'generation_advance': generation_advance,
          'concept_named': concept_named}


def soft(y):
    return 0.5 * np.tanh(y / 0.5)


if __name__ == '__main__':
    s.build('husbandry-lab', SOUNDS, 'build_hus_lab_cues.py',
            'wooden-bar tones, one bell and filtered noise written sample by sample',
            target_lufs=-14.0, peak_limit=-1.0, report='hus_lab_cues_report.json', seed=3450, finish=soft)
