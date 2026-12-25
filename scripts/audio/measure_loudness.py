#!/usr/bin/env python3
"""Measure every effect under public/game/audio/sfx and check the loudness window.

    python scripts/audio/measure_loudness.py            # table
    python scripts/audio/measure_loudness.py --check    # exit 1 if any file is outside

Targets live in loudness_targets.json (one per folder). Integrated loudness is
read with FFmpeg's loudnorm; a clip under three seconds is repeated end to end
first, the same way the build scripts measure. True peak is read with ebur128.
"""
import json
import math
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SFX = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'game', 'audio', 'sfx'))


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('%s failed:\n%s' % (args[0], r.stderr[-1500:]))
    return r.stdout, r.stderr


def measure(path):
    """(integrated LUFS, true peak dBTP, seconds)."""
    d = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])[0])
    loops = max(0, int(math.ceil(3.2 / max(d, 0.01))) - 1) if d < 3.0 else 0
    err = run(['ffmpeg', '-hide_banner', '-nostdin', '-stream_loop', str(loops), '-i', path,
               '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])[1]
    lufs = float(json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', err, re.S).group(0))['input_i'])
    err = run(['ffmpeg', '-hide_banner', '-nostdin', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])[1]
    peak = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', err)[-1])
    return lufs, peak, d


def files():
    for folder, _, names in sorted(os.walk(SFX)):
        for name in sorted(names):
            if name.endswith(('.ogg', '.mp3')):
                yield os.path.relpath(os.path.join(folder, name), SFX).replace(os.sep, '/')


def main():
    with open(os.path.join(HERE, 'loudness_targets.json'), encoding='utf-8') as fh:
        cfg = json.load(fh)
    bad = []
    count = 0
    for rel in files():
        lufs, peak, d = measure(os.path.join(SFX, *rel.split('/')))
        target = cfg['targets_lufs'][rel.split('/')[0]]
        ok = abs(lufs - target) <= cfg['tolerance_lu'] and peak <= cfg['max_true_peak_dbtp']
        count += 1
        if not ok:
            bad.append(rel)
        print('%-36s %5.2fs %6.1f LUFS  target %5.1f  %5.1f dBTP  %s' % (rel, d, lufs, target, peak, 'ok' if ok else 'OUT'))
    print('%d files, %d outside the window' % (count, len(bad)))
    if '--check' in sys.argv and (bad or not count):
        sys.exit(1)


if __name__ == '__main__':
    main()
