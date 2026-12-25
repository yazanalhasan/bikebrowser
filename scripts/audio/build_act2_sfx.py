#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Act 2 e-bike / battery workshop effects (Work Board card #45).

    /path/to/python-with-numpy-scipy scripts/audio/build_act2_sfx.py

Originals, written sample by sample with NumPy/SciPy. No recording, no model,
no voice. Licence: CC0 1.0 (made for this game). Levelled and encoded with the
same code and targets as scripts/audio/build_bridge_quest_sfx.py.

  sfx/bike/ebike_motor_whirr     hub motor spinning up on the stand and easing off
  sfx/world/battery_lead_clip    a crocodile clip snapping onto a cell terminal

Writes scripts/audio/act2_sfx_report.json.
"""
import json
import os
import sys
import tempfile

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_bridge_quest_sfx import (AUDIO, HERE, PEAK_LIMIT_DBTP, SR, TARGET_LUFS,  # noqa: E402
                                    butter, fade, ffmpeg, measure, norm, place, wood_hit)


def motor_whirr():
    """Soft electric-motor whirr: a rising then settling gear tone under a little air."""
    rng = np.random.default_rng(4501)
    dur = 1.3
    n = int(dur * SR)
    t = np.arange(n) / SR
    speed = np.clip(t / 0.45, 0, 1) ** 0.6 * (1 - 0.45 * np.clip((t - 0.85) / 0.45, 0, 1))
    f = 110 + 330 * speed
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3.02 * ph) + 0.10 * np.sin(6.01 * ph)
    tone *= 1 + 0.12 * np.sin(ph / 7.0)          # pole ripple
    air = butter(rng.standard_normal(n), 900, 3200) * speed
    env = np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / 0.35)
    out = butter((norm(tone) + 0.12 * norm(air)) * env, lo=80, hi=3800)
    return fade(norm(out), 0.02, 0.1)


def lead_clip():
    """Two small metal clicks: the clip jaws open and close on the post."""
    rng = np.random.default_rng(4502)
    dur = 0.18
    buf = np.zeros(int(dur * SR))
    for at, amp, modes in ((0.0, 0.55, [1500, 2700, 4100]), (0.055, 1.0, [1900, 3300, 5200])):
        tick = wood_hit(rng, 0.11, modes=modes, decays=[0.018, 0.012, 0.008],
                        amps=[1.0, 0.65, 0.35], knock_hz=(1500, 7000))
        place(buf, amp * norm(tick), at)
    return fade(norm(butter(buf, lo=500, hi=9000)), 0.001, 0.03)


SOUNDS = {
    'sfx/bike/ebike_motor_whirr': (motor_whirr, 'hub motor spinning up and easing off (bench test and rides)'),
    'sfx/world/battery_lead_clip': (lead_clip, 'a lead clipping onto a cell terminal in the battery workshop'),
}


def main():
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for name, (fn, what) in SOUNDS.items():
            master = os.path.join(tmp, os.path.basename(name) + '_48k.wav')
            wavfile.write(master, SR, np.round(np.clip(fn(), -1, 1) * 32767 * 0.89).astype(np.int16))
            lufs, tp, _ = measure(master)
            gain = min(TARGET_LUFS - lufs, PEAK_LIMIT_DBTP - tp)
            final = os.path.join(tmp, os.path.basename(name) + '.wav')
            base = os.path.join(AUDIO, *name.split('/'))

            def encode(extra_db):
                ffmpeg(['-i', master, '-af', 'volume=%0.2fdB' % (gain + extra_db), '-ar', '44100', '-ac', '1',
                        '-c:a', 'pcm_s24le', final])
                ffmpeg(['-i', final, '-c:a', 'libvorbis', '-q:a', '4', '-ac', '1', '-map_metadata', '-1', base + '.ogg'])
                ffmpeg(['-i', final, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-map_metadata', '-1', base + '.mp3'])

            trim = 0.0
            encode(trim)
            for _ in range(5):
                worst = max(measure(base + e)[1] for e in ('.ogg', '.mp3'))
                if worst <= PEAK_LIMIT_DBTP:
                    break
                trim += PEAK_LIMIT_DBTP - 0.2 - worst
                encode(trim)
            lufs, tp, d = measure(base + '.ogg')
            lufs_mp3, tp_mp3, _ = measure(base + '.mp3')
            rows.append({'file': name, 'kind': 'sfx', 'seconds': round(d, 3), 'lufs': lufs,
                         'mp3_lufs': lufs_mp3, 'true_peak_dbtp': max(tp, tp_mp3),
                         'ogg_bytes': os.path.getsize(base + '.ogg'), 'mp3_bytes': os.path.getsize(base + '.mp3'),
                         'what': what})
            print(name, rows[-1])
    with open(os.path.join(HERE, 'act2_sfx_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(rows, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
