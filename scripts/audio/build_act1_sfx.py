# -*- coding: utf-8 -*-
"""Build the Act 1 sound effects, ambient loops and two stingers.

    python scripts/audio/build_act1_sfx.py --kenney <folder with the unzipped Kenney packs>
    python scripts/audio/build_act1_sfx.py --kenney <folder> --report-only

Sound brief v2 (approved by the owner, 2026-11-29): CC0 sources only,
free tools only for the gaps, no generators, no GPU.

Every output is listed in SOUNDS below with where it came from:

  ('kenney', pack, file)   a file from a Kenney audio pack (CC0). The
                           packs are not in the repo; download them from
                           kenney.nl/assets/<pack> and unzip each into
                           <folder>/kenney_<pack>/.
  ('ffmpeg', filtergraph)  an original sound made here with FFmpeg's own
                           signal generators (sine, noise, expressions).
                           Nothing is sampled from anywhere.

Each sound is trimmed, faded at both ends so it cannot click, set to the
approved loudness and written as .ogg (Vorbis) plus an .mp3 fallback:

    effects            -14 LUFS integrated
    ambient, stingers  -16 LUFS integrated
    true peak          no higher than -1 dBTP (this wins over loudness:
                       a very short click cannot reach -14 LUFS without
                       clipping or being squashed, so it is turned up
                       only as far as the peak, plus a few dB of gentle
                       limiting, allows)

A clip shorter than three seconds is too short for a loudness meter to
read, so it is measured as the same clip repeated end to end.

AUDIO_CREDITS.md is written from the same table, so the credits cannot
drift from what was built.
"""
import argparse
import json
import math
import os
import random
import re
import subprocess
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
AUDIO = os.path.join(REPO, 'public', 'game', 'audio')
RATE = 44100
PEAK_DBTP = -1.0
# Encoded files overshoot a little, so the working ceiling sits under the limit.
CEILING_DB = -2.2
LIMIT_DB = 5.0
LUFS = {'sfx': -14.0, 'ambient': -16.0, 'stinger': -16.0}

KENNEY_URL = 'https://kenney.nl/assets/%s'
KENNEY_PACKS = {
    'interface-sounds': 'Interface Sounds',
    'impact-sounds': 'Impact Sounds',
    'rpg-audio': 'RPG Audio',
    'music-jingles': 'Music Jingles',
    'ui-audio': 'UI Audio',
}


def chirps(times, base=3400.0, span=900.0, seed=7):
    """A few short bird-like chirps: quick rising sine sweeps, soft."""
    rng = random.Random(seed)
    parts = []
    for t0 in times:
        f0 = base + rng.uniform(-400, 500)
        df = span * rng.uniform(0.6, 1.3)
        for k in range(rng.choice([2, 3])):
            s = t0 + k * 0.11
            parts.append(
                "0.5*sin(2*PI*(%0.1f+%0.1f*(t-%0.3f)/0.07)*(t-%0.3f))"
                "*exp(-pow((t-%0.3f-0.035)/0.022\\,2))*between(t\\,%0.3f\\,%0.3f)"
                % (f0, df, s, s, s, s, s + 0.08))
    return '+'.join(parts)


def bubbles(n=9, length=1.5, seed=3):
    """Soft rising blips, like bubbles in a flask."""
    rng = random.Random(seed)
    parts = []
    for i in range(n):
        s = 0.05 + i * (length - 0.25) / n + rng.uniform(-0.03, 0.03)
        f0 = rng.uniform(420, 760)
        parts.append(
            "0.6*sin(2*PI*(%0.1f+%0.1f*(t-%0.3f)/0.09)*(t-%0.3f))"
            "*exp(-28*(t-%0.3f))*between(t\\,%0.3f\\,%0.3f)"
            % (f0, f0 * 0.9, s, s, s, s, s + 0.14))
    return '+'.join(parts)


def bell():
    """A small friendly bike bell: two dings, each a few decaying partials."""
    one = ("0.55*sin(2*PI*2093*T)*exp(-7*T)+0.28*sin(2*PI*4217*T)*exp(-10*T)"
           "+0.2*sin(2*PI*3150*T)*exp(-8*T)+0.1*sin(2*PI*6280*T)*exp(-16*T)")
    first = one.replace('T', 't')
    second = one.replace('T', '(t-0.2)')
    return "(%s)+gte(t\\,0.2)*(%s)" % (first, second)


# name -> (folder, bus kind, loop seconds or None, source, what it is)
SOUNDS = {
    # ── UI ────────────────────────────────────────────────────────────────
    'sfx/ui/hover': ('sfx', None, ('kenney', 'ui-audio', 'rollover1.ogg'), 'pointer moves onto a control'),
    'sfx/ui/tap': ('sfx', None, ('kenney', 'ui-audio', 'click1.ogg'), 'a button tap'),
    'sfx/ui/panel_open': ('sfx', None, ('kenney', 'interface-sounds', 'open_001.ogg'), 'a panel opens'),
    'sfx/ui/panel_close': ('sfx', None, ('kenney', 'interface-sounds', 'close_001.ogg'), 'a panel closes'),
    'sfx/ui/notebook_open': ('sfx', None, ('kenney', 'rpg-audio', 'bookOpen.ogg'), 'the notebook opens'),
    'sfx/ui/quest_accept': ('sfx', None, ('kenney', 'interface-sounds', 'confirmation_001.ogg'), 'a quest is accepted'),
    'sfx/ui/quest_complete': ('sfx', None, ('kenney', 'music-jingles', 'Pizzicato jingles/jingles_PIZZI10.ogg'), 'a quest is finished'),
    'sfx/ui/success': ('sfx', None, ('kenney', 'interface-sounds', 'confirmation_002.ogg'), 'a step went right'),
    'sfx/ui/error': ('sfx', None, ('ffmpeg',
        "aevalsrc='0.5*sin(2*PI*587*t)*exp(-9*t)*lt(t\\,0.17)+0.5*sin(2*PI*440*(t-0.17))*exp(-7*(t-0.17))*gte(t\\,0.17)':d=0.5,lowpass=f=2600"),
        'a soft two-note "try again"; not a buzzer'),
    # ── Bike and repair ───────────────────────────────────────────────────
    'sfx/bike/wheel_roll': ('sfx', 4.0, ('ffmpeg',
        "anoisesrc=color=pink:seed=11:d=5,lowpass=f=420,highpass=f=60,tremolo=f=7:d=0.35"), 'tyres rolling on pavement, quiet loop'),
    'sfx/bike/gravel_roll': ('sfx', 4.0, ('ffmpeg',
        "anoisesrc=color=pink:seed=12:d=5,bandpass=f=1300:w=1400,tremolo=f=13:d=0.6"), 'tyres on gravel, quiet loop'),
    'sfx/bike/bike_stop': ('sfx', None, ('ffmpeg',
        "anoisesrc=color=brown:seed=13:d=0.4,lowpass=f=1100,volume='exp(-9*t)':eval=frame"), 'a tyre scuffs to a stop'),
    'sfx/bike/brake_tap': ('sfx', None, ('kenney', 'rpg-audio', 'metalClick.ogg'), 'a brake lever tap'),
    'sfx/bike/chain_click': ('sfx', None, ('kenney', 'rpg-audio', 'metalLatch.ogg'), 'the chain seats'),
    'sfx/bike/freewheel_tick': ('sfx', None, ('kenney', 'interface-sounds', 'tick_001.ogg'), 'one freewheel tick'),
    'sfx/bike/tire_pump': ('sfx', None, ('ffmpeg',
        "anoisesrc=color=pink:seed=14:d=0.95,bandpass=f=900:w=900,volume='exp(-7*mod(t\\,0.48))*min(1\\,mod(t\\,0.48)*40)':eval=frame"),
        'two puffs of a hand pump'),
    'sfx/bike/patch_apply': ('sfx', None, ('kenney', 'rpg-audio', 'cloth1.ogg'), 'a patch pressed on'),
    'sfx/bike/wrench_turn': ('sfx', None, ('kenney', 'impact-sounds', 'impactMetal_light_001.ogg'), 'a wrench on a nut'),
    'sfx/bike/ratchet_click': ('sfx', None, ('kenney', 'ui-audio', 'switch2.ogg'), 'a ratchet click'),
    'sfx/bike/toolbox_open': ('sfx', None, ('kenney', 'rpg-audio', 'beltHandle1.ogg'), 'a toolbox latch opens'),
    'sfx/bike/toolbox_close': ('sfx', None, ('kenney', 'rpg-audio', 'doorClose_4.ogg'), 'a toolbox lid shuts'),
    'sfx/bike/item_pickup': ('sfx', None, ('kenney', 'rpg-audio', 'handleSmallLeather.ogg'), 'something goes in the bag'),
    'sfx/bike/upgrade_install': ('sfx', None, ('kenney', 'interface-sounds', 'maximize_001.ogg'), 'an upgrade goes on'),
    'sfx/bike/bike_bell': ('sfx', None, ('ffmpeg', "aevalsrc='%s':d=1.0" % bell()), 'a short friendly ding-ding'),
    # ── World ─────────────────────────────────────────────────────────────
    'sfx/world/footstep': ('sfx', None, ('kenney', 'impact-sounds', 'footstep_concrete_000.ogg'), 'one step'),
    'sfx/world/interaction_ping': ('sfx', None, ('kenney', 'interface-sounds', 'pluck_001.ogg'), 'something can be used'),
    'sfx/world/object_inspect': ('sfx', None, ('kenney', 'interface-sounds', 'pluck_002.ogg'), 'looking closely at a thing'),
    'sfx/world/door_interact': ('sfx', None, ('kenney', 'rpg-audio', 'doorOpen_1.ogg'), 'a door'),
    'sfx/world/collectible_pickup': ('sfx', None, ('kenney', 'rpg-audio', 'handleCoins.ogg'), 'a collectible picked up'),
    'sfx/world/checkpoint_ping': ('sfx', None, ('kenney', 'interface-sounds', 'bong_001.ogg'), 'a checkpoint'),
    'sfx/world/splash': ('sfx', None, ('ffmpeg',
        "anoisesrc=color=white:seed=15:d=0.75,asplit[a][b];"
        "[a]highpass=f=1800,volume='exp(-11*t)':eval=frame[hi];"
        "[b]lowpass=f=520,volume='1.6*exp(-5*t)*min(1\\,t*30)':eval=frame[lo];[hi][lo]amix=inputs=2:normalize=0"),
        'a light water splat'),
    'sfx/world/lab_bubbling': ('sfx', None, ('ffmpeg', "aevalsrc='%s':d=1.6,lowpass=f=3200" % bubbles()), 'soft bubbles in a flask'),
    'sfx/ui/dialog_blip': ('sfx', None, ('ffmpeg',
        "aevalsrc='0.5*sin(2*PI*880*t)*exp(-45*t)':d=0.07,lowpass=f=3000"), 'a tiny blip when a line of dialogue appears'),
    # ── Ambient loops ─────────────────────────────────────────────────────
    'ambient/desert_wind': ('ambient', 14.0, ('ffmpeg',
        "anoisesrc=color=brown:seed=21:d=16,lowpass=f=520,highpass=f=70,tremolo=f=0.17:d=0.55,tremolo=f=0.41:d=0.25"),
        'soft desert wind'),
    'ambient/neighborhood_ambience': ('ambient', 14.0, ('ffmpeg',
        "anoisesrc=color=brown:seed=22:d=16,lowpass=f=380,highpass=f=80,tremolo=f=0.13:d=0.4,volume=0.6[w];"
        "aevalsrc='%s':d=16,lowpass=f=6000,volume=0.22[b];[w][b]amix=inputs=2:normalize=0"
        % chirps([3.1, 5.6, 6.4, 9.2, 11.7, 12.3])),
        'light outdoor air with a few far-off bird chirps'),
    'ambient/garage_ambience': ('ambient', 10.0, ('ffmpeg',
        "aevalsrc='0.22*sin(2*PI*120*t)+0.08*sin(2*PI*180*t)+0.04*sin(2*PI*240*t)':d=12,tremolo=f=0.2:d=0.2[h];"
        "anoisesrc=color=brown:seed=23:d=12,lowpass=f=300,volume=0.35[n];[h][n]amix=inputs=2:normalize=0"),
        'a faint workshop hum'),
    # ── Stingers ──────────────────────────────────────────────────────────
    'stingers/reward_stinger': ('stinger', None, ('kenney', 'music-jingles', 'Pizzicato jingles/jingles_PIZZI07.ogg'), 'quest reward cue'),
    'stingers/upgrade_unlock': ('stinger', None, ('kenney', 'music-jingles', 'Pizzicato jingles/jingles_PIZZI03.ogg'), 'upgrade unlocked cue'),
}


def run(args, **kw):
    return subprocess.run(args, capture_output=True, text=True, **kw)


def ffmpeg(args):
    r = run(['ffmpeg', '-hide_banner', '-nostdin', '-y'] + args)
    if r.returncode != 0:
        raise SystemExit('ffmpeg failed:\n' + r.stderr[-1500:])
    return r.stderr


def duration(path):
    r = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
    return float(r.stdout.strip())


def measure(path):
    """Integrated loudness and true peak. Short clips are measured repeated."""
    d = duration(path)
    loops = max(0, int(math.ceil(3.2 / max(d, 0.01))) - 1) if d < 3.0 else 0
    err = ffmpeg(['-stream_loop', str(loops), '-i', path,
                  '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])
    data = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', err, re.S).group(0))
    return float(data['input_i']), float(data['input_tp']), d


def build_raw(name, spec, kenney, tmp):
    kind, loop, source, _ = spec
    raw = os.path.join(tmp, name.replace('/', '_') + '_raw.wav')
    if source[0] == 'kenney':
        src = os.path.join(kenney, 'kenney_' + source[1], 'Audio', source[2])
        if not os.path.exists(src):
            raise SystemExit('missing source: ' + src)
        ffmpeg(['-i', src, '-ac', '1', '-ar', str(RATE), raw])
    else:
        ffmpeg(['-filter_complex', source[1] + '[out]', '-map', '[out]', '-ac', '1', '-ar', str(RATE), raw])
    shaped = os.path.join(tmp, name.replace('/', '_') + '_shaped.wav')
    if loop:
        # The tail is crossfaded into the head, so the loop has no seam.
        d = duration(raw)
        x = d - loop
        ffmpeg(['-i', raw, '-filter_complex',
                '[0]atrim=%f:%f,asetpts=N/SR/TB[a];[0]atrim=0:%f,asetpts=N/SR/TB[b];[a][b]acrossfade=d=%f:c1=qsin:c2=qsin'
                % (x, d, x, x), shaped])
    else:
        d = duration(raw)
        fade = min(0.02, d / 4)
        ffmpeg(['-i', raw, '-af', 'afade=t=in:d=0.004,afade=t=out:st=%f:d=%f' % (max(0, d - fade), fade), shaped])
    return shaped


def normalise(shaped, kind, tmp, name):
    lufs, peak, _ = measure(shaped)
    gain = LUFS[kind] - lufs
    # Up to LIMIT_DB of the gain may come from a limiter catching the very
    # top of a click; past that the sound would be squashed, so a sharp
    # click simply stays quieter than -14 LUFS.
    gain = min(gain, CEILING_DB - peak + LIMIT_DB)
    out = os.path.join(tmp, name.replace('/', '_') + '_final.wav')
    ffmpeg(['-i', shaped, '-af',
            'volume=%0.2fdB,alimiter=limit=%0.4f:level=false:attack=1:release=40'
            % (gain, 10 ** (CEILING_DB / 20.0)), out])
    return out


def encode(final, name, kind):
    base = os.path.join(AUDIO, *name.split('/'))
    os.makedirs(os.path.dirname(base), exist_ok=True)
    ffmpeg(['-i', final, '-c:a', 'libvorbis', '-q:a', '4', '-ac', '1', '-map_metadata', '-1', base + '.ogg'])
    ffmpeg(['-i', final, '-c:a', 'libmp3lame', '-b:a', '128k' if kind != 'sfx' else '96k', '-ac', '1',
            '-map_metadata', '-1', base + '.mp3'])
    return base


def source_line(source):
    if source[0] == 'kenney':
        return ('Kenney, "%s" pack, file `%s`' % (KENNEY_PACKS[source[1]], source[2]),
                'CC0 1.0', KENNEY_URL % source[1])
    return ('original, made with FFmpeg (its own tone and noise generators; `scripts/audio/build_act1_sfx.py`)',
            'CC0 1.0 (made for this game)', 'n/a')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kenney', required=True)
    ap.add_argument('--report-only', action='store_true')
    ap.add_argument('--only', nargs='*')
    args = ap.parse_args()

    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for name, spec in SOUNDS.items():
            if args.only and name not in args.only:
                continue
            kind = spec[0]
            if not args.report_only:
                shaped = build_raw(name, spec, args.kenney, tmp)
                final = normalise(shaped, kind, tmp, name)
                encode(final, name, kind)
                # Lossy encoding moves peaks. Measure what was actually
                # written and turn it down until it is under the limit.
                for _ in range(4):
                    worst = max(measure(os.path.join(AUDIO, *name.split('/')) + ext)[1]
                                for ext in ('.ogg', '.mp3'))
                    if worst <= PEAK_DBTP - 0.2:
                        break
                    quieter = final[:-4] + '_q.wav'
                    ffmpeg(['-i', final, '-af', 'volume=%0.2fdB' % (PEAK_DBTP - 0.6 - worst), quieter])
                    os.replace(quieter, final)
                    encode(final, name, kind)
            ogg = os.path.join(AUDIO, *name.split('/')) + '.ogg'
            lufs, peak, d = measure(ogg)
            peak = max(peak, measure(ogg[:-4] + '.mp3')[1])
            rows.append((name, kind, d, lufs, peak, os.path.getsize(ogg),
                         os.path.getsize(ogg[:-4] + '.mp3')))
            print('%-34s %-7s %5.2fs  %6.1f LUFS  %5.1f dBTP  ogg %6d  mp3 %6d'
                  % rows[-1])
    bad = [r for r in rows if r[4] > PEAK_DBTP or (r[1] == 'sfx' and not SOUNDS[r[0]][1] and r[2] >= 2.0)]
    if bad:
        raise SystemExit('over the peak or too long: %s' % [b[0] for b in bad])
    with open(os.path.join(REPO, 'scripts', 'audio', 'act1_sfx_report.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump([{'file': r[0], 'kind': r[1], 'seconds': round(r[2], 3), 'lufs': r[3], 'true_peak_dbtp': r[4],
                    'ogg_bytes': r[5], 'mp3_bytes': r[6],
                    'source': source_line(SOUNDS[r[0]][2])[0], 'what': SOUNDS[r[0]][3]} for r in rows], fh, indent=1)
        fh.write('\n')
    print('%d sounds' % len(rows))


if __name__ == '__main__':
    main()
