#!/usr/bin/env python3
"""Build the Andes region cues (card #272): install click, number match, region complete.

    python scripts/audio/build_act2_andes_cues.py     # needs numpy, scipy and ffmpeg

Short original cues made from tones, struck-bell partials and filtered noise (see
act2_synth.py). No voice, no tune from any tradition, nothing sampled. CC0 1.0.

Level: the two effects at -20 LUFS (inside the -25.5 to -18 window the other effects
sit in, card #168); the stinger at -16 LUFS like the other stingers. True peak no
higher than -1 dBTP, measured on the shipped files with ffmpeg ebur128.
Writes public/game/audio/act2-andes/*.ogg and .mp3, scripts/audio/act2_andes_cues_report.json
and the rows for these files in public/game/audio/AUDIO_CREDITS.md.
"""
import numpy as np

import act2_synth as s

FOLDER = 'act2-andes'
SCRIPT = 'build_act2_andes_cues.py'
WHAT = 'tones, struck-bell partials and filtered noise written sample by sample'


def install_click(rng):
    """A part seats: two soft clicks, a short wooden thock, a small rising pair."""
    thock = s.resonator(s.click(rng, 0.03, 4), 190, 60) * 5
    thock = thock / np.max(np.abs(thock))
    return s.mix(0.55, (0.0, 0.5, s.click(rng, 0.012, 3)), (0.05, 0.35, s.click(rng, 0.012, 3)),
                 (0.07, 0.8, thock), (0.16, 0.45, s.tone(587.33, 0.16, 0.08)), (0.25, 0.5, s.tone(783.99, 0.28, 0.12)))


def number_match(rng):
    """Two numbers agree: two soft bell chimes, a third apart, the second ringing on."""
    harm = (1.0, 2.0, 3.01, 4.2)
    return s.mix(1.1, (0.0, 0.7, s.bell(659.25, 0.5, 0.22, harm)), (0.16, 0.8, s.bell(830.61, 0.9, 0.34, harm)),
                 (0.16, 0.25, s.bell(1661.2, 0.5, 0.16, harm)))


def region_complete(rng):
    """A short rising figure that settles into a warm, open chord. Original, in no tradition."""
    notes = [(523.25, 0.0), (659.25, 0.13), (783.99, 0.26), (1046.5, 0.39)]
    parts = [(at, 0.55, s.bell(f, 0.9, 0.3, (1.0, 2.0, 3.01, 4.2), (1.0, 0.35, 0.15, 0.06))) for f, at in notes]
    chord = [(0.52, 0.32, s.tone(f, 1.55, 0.55, 0.05)) for f in (261.63, 392.0, 659.25)]
    shimmer = s.highpass(s.lowpass(rng.standard_normal(int(s.SR * 1.4)), 6500), 3500)
    shimmer = shimmer / np.max(np.abs(shimmer)) * s.env(len(shimmer), 0.4, 0.8) * 0.05
    return s.mix(2.1, *parts, *chord, (0.5, 1.0, shimmer))


def soft(y):
    return 0.5 * np.tanh(y / 0.5)


def main():
    kw = dict(script=SCRIPT, what=WHAT, peak_limit=-1.0, finish=soft)
    # build() rewrites the folder's credit rows, so both groups are credited in one pass at the end
    fx = s.build(FOLDER, {'install_click': install_click, 'number_match': number_match}, target_lufs=-20.0,
                 report='act2_andes_cues_report.json', seed=2720, **kw)
    st = s.build(FOLDER, {'region_complete': region_complete}, target_lufs=-16.0,
                 report='act2_andes_cues_stinger_report.json', seed=2730, **kw)
    import json, os
    rows = fx + st
    with open(os.path.join(s.HERE, 'act2_andes_cues_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')
    os.remove(os.path.join(s.HERE, 'act2_andes_cues_stinger_report.json'))
    s.credit(FOLDER, SCRIPT, WHAT, sorted(r['file'] + ext for r in rows for ext in ('.mp3', '.ogg')))


if __name__ == '__main__':
    main()
