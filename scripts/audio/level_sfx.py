#!/usr/bin/env python3
"""Bring effects that are outside their loudness window back into it (card #168).

    python scripts/audio/level_sfx.py

Run after any of the build_*_sfx.py scripts. Only files outside the window in
loudness_targets.json are rewritten, so a second run does nothing. Each sound is
re-levelled from its shipped .ogg (gain plus a short limiter on the very top)
and written again as .ogg and .mp3 in the same format as before. Prints how far
the limiter had to reach for each, and writes loudness_report.json.
"""
import json
import os
import shutil
import tempfile

from measure_loudness import HERE, SFX, files, measure, run

CEILING_DB = -2.2   # lossy coding overshoots, so work below the -1 dBTP limit
LIMIT_DB = 5.0      # as build_act1_sfx.py: more limiting than this squashes a click


def ffmpeg(args):
    run(['ffmpeg', '-hide_banner', '-nostdin', '-y'] + args)


def main():
    with open(os.path.join(HERE, 'loudness_targets.json'), encoding='utf-8') as fh:
        cfg = json.load(fh)
    tol, peak_max = cfg['tolerance_lu'], cfg['max_true_peak_dbtp']
    levels = {rel: measure(os.path.join(SFX, *rel.split('/'))) for rel in files()}
    stems = sorted({rel.rsplit('.', 1)[0] for rel, (lufs, peak, _) in levels.items()
                    if abs(lufs - cfg['targets_lufs'][rel.split('/')[0]]) > tol or peak > peak_max})
    report = []
    with tempfile.TemporaryDirectory() as tmp:
        for stem in stems:
            target = cfg['targets_lufs'][stem.split('/')[0]]
            base = os.path.join(SFX, *stem.split('/'))
            master, levelled = os.path.join(tmp, 'master.wav'), os.path.join(tmp, 'out.wav')
            ffmpeg(['-i', base + '.ogg', '-ac', '1', '-ar', '44100', '-c:a', 'pcm_f32le', master])
            lufs0, peak0, _ = measure(master)
            # A loud sound only comes down to the top of the window; a quiet one
            # aims for the middle and gets as far as the limiter cap allows.
            window_target = target
            if lufs0 > target:
                target = target + tol - 0.6
            gain, ceiling = target - lufs0, CEILING_DB
            keep = {ext: os.path.join(tmp, 'keep' + ext) for ext in ('.ogg', '.mp3')}
            for ext, path in keep.items():
                shutil.copy(base + ext, path)
            for _ in range(5):
                gain = min(gain, ceiling - peak0 + LIMIT_DB)
                ffmpeg(['-i', master, '-af', 'volume=%0.2fdB,alimiter=limit=%0.4f:level=false:attack=1:release=40'
                        % (gain, 10 ** (ceiling / 20.0)), '-c:a', 'pcm_s24le', levelled])
                ffmpeg(['-i', levelled, '-c:a', 'libvorbis', '-q:a', '4', '-ac', '1', '-map_metadata', '-1', base + '.ogg'])
                ffmpeg(['-i', levelled, '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', '-map_metadata', '-1', base + '.mp3'])
                got = [measure(base + ext) for ext in ('.ogg', '.mp3')]
                worst = max(g[1] for g in got)
                # A tick can come out 2 LU apart in .ogg and .mp3: when turning
                # down, go by the louder of the two.
                loud = [g[0] for g in got]
                off = target - (max(loud) if target != window_target else sum(loud) / 2)
                if worst <= peak_max - 0.2 and (abs(off) <= 0.5 or (off > 0 and gain >= ceiling - peak0 + LIMIT_DB)):
                    break
                gain += off
                if worst > peak_max - 0.2:
                    ceiling -= worst - (peak_max - 0.4)
            if worst > peak_max:
                for ext, path in keep.items():
                    shutil.copy(path, base + ext)
                raise SystemExit('over the peak limit, left as it was: %s %s' % (stem, got))
            row = {'file': 'sfx/' + stem, 'lufs_before': lufs0, 'lufs': got[0][0], 'mp3_lufs': got[1][0],
                   'true_peak_dbtp': worst, 'gain_db': round(gain, 2),
                   'limited_db': round(max(0.0, peak0 + gain - ceiling), 2)}
            report.append(row)
            print('%-32s %6.1f -> %6.1f LUFS  gain %+5.1f dB  limiter %4.1f dB  peak %5.1f'
                  % (stem, lufs0, row['lufs'], gain, row['limited_db'], worst))
    if report:
        with open(os.path.join(HERE, 'loudness_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(report, fh, indent=1)
            fh.write('\n')
    print('%d sounds re-levelled' % len(report))


if __name__ == '__main__':
    main()
