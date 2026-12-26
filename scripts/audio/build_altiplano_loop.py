#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Altiplano region loop (Act 2, Mexico & Andes, slice 1).

    python scripts/audio/build_altiplano_loop.py

An ORIGINAL composition written for this game and synthesised sample by
sample with NumPy/SciPy. Nothing is sampled, no model and no recording of
anyone is used, and there is no voice. It is inspired by the sound world of
highland Andean music (a minor-pentatonic melody in a breathy flute voice,
a plucked-string strum, a soft low drum, a descending Am-G-F-E bass) but it
is NOT a transcription of any tune and does not claim to be a recording of
any tradition. The instrument voices are simple physical-style imitations
(a Karplus-Strong plucked string for the strum, a sine-and-noise flute).
Licence: CC0 1.0 (made for this game).

Structure: 2/4 at 100 bpm, 32 bars = 38.4 s, A A' B A. The mix is rendered
CIRCULARLY (anything that rings past the end wraps onto the start) so the
loop point has no click. Levelled to about -16 LUFS with the true peak at
or below -1 dBTP (measured on the shipped files with ffmpeg ebur128), like
the other Act 1 music files. Writes music/altiplano_loop.ogg and .mp3 and
scripts/audio/altiplano_loop_report.json.
"""
import json
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
BPM = 100
BEAT = 60.0 / BPM
BARS = 32
BEATS_PER_BAR = 2
TOTAL = BARS * BEATS_PER_BAR * BEAT          # 38.4 s
N = int(round(TOTAL * SR))

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DIR = os.path.join(REPO, 'public', 'game', 'audio', 'music')
REPORT = os.path.join(REPO, 'scripts', 'audio', 'altiplano_loop_report.json')
rng = np.random.default_rng(20261224)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


# A natural minor pentatonic around A: A C D E G
A3, C4, D4, E4, G4, A4, C5, D5, E5, G5 = 57, 60, 62, 64, 67, 69, 72, 74, 76, 79
CHORDS = {  # root, plus the notes a strum draws from
    'Am': (45, [57, 60, 64, 69, 72]),
    'G':  (43, [55, 59, 62, 67, 71]),
    'F':  (41, [53, 57, 60, 65, 69]),
    'E':  (40, [52, 56, 59, 64, 68]),
}
# two bars per chord, repeating Am G F E
PROG = ['Am', 'G', 'F', 'E']


def add(buf, start_s, sig, gain=1.0):
    """Mix `sig` into `buf` at start_s, wrapping past the end (circular render)."""
    i0 = int(round(start_s * SR)) % N
    n = len(sig)
    if i0 + n <= N:
        buf[i0:i0 + n] += gain * sig
    else:
        k = N - i0
        buf[i0:] += gain * sig[:k]
        buf[:n - k] += gain * sig[k:]


def pluck(freq, dur, bright=0.5):
    """Karplus-Strong string with a gentle loop filter: a small plucked-string voice."""
    n = int(dur * SR)
    period = max(2, int(round(SR / freq)))
    buf = rng.uniform(-1, 1, period) * np.hanning(period * 2)[period:][::-1] ** 0.2
    buf = buf - buf.mean()
    out = np.zeros(n)
    damp = 0.996 - 0.002 * (1 - bright)
    cur = buf.copy()
    pos = 0
    while pos < n:
        take = min(period, n - pos)
        out[pos:pos + take] = cur[:take]
        nxt = damp * 0.5 * (cur + np.roll(cur, 1))
        cur = nxt
        pos += period
    env = np.exp(-np.arange(n) / (SR * dur * 0.45))
    return out * env


def flute(freq, dur, vib=5.0, amp=1.0):
    """Breathy flute: sine with soft octave, delayed vibrato and band-passed breath noise."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib_depth = np.clip((t - 0.12) / 0.25, 0, 1) * 0.004
    ph = 2 * np.pi * np.cumsum(freq * (1 + vib_depth * np.sin(2 * np.pi * vib * t))) / SR
    tone = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    breath = rng.normal(0, 1, n)
    # one-pole band-limit of the breath around the pitch
    k = np.exp(-2 * np.pi * (freq * 2.2) / SR)
    b = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc = (1 - k) * breath[i] + k * acc
        b[i] = acc
    sig = tone * 0.9 + b * 0.5
    att = np.clip(t / 0.045, 0, 1) ** 1.5
    rel = np.clip((dur - t) / 0.12, 0, 1)
    return amp * sig * att * rel


def drum(dur=0.35, f0=70):
    """Soft low drum: a falling sine thump."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 1.6 * np.exp(-t * 28))
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    click = rng.normal(0, 1, n) * np.exp(-t * 180) * 0.06
    return sig + click


def shaker(dur=0.08):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = rng.normal(0, 1, n)
    s = np.diff(s, prepend=0)  # high-passed
    return s * np.exp(-t * 55) * np.clip(t / 0.003, 0, 1)


def bass(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    tri = 2 * np.abs(2 * ((freq * t) % 1) - 1) - 1
    env = np.clip(t / 0.01, 0, 1) * np.exp(-t * 2.2) * np.clip((dur - t) / 0.06, 0, 1)
    return (0.8 * np.sin(2 * np.pi * freq * t) + 0.25 * tri) * env


# ── The melody: (bar, beat_in_bar, midi, length_in_beats). Descending phrases, pentatonic. ─────
E8 = 0.5  # an eighth note, in beats
PHRASE_A = [  # 8 bars, over Am Am G G F F E E
    (0, 0.0, A4, 1.0), (0, 1.0, E5, 0.5), (0, 1.5, D5, 0.5),
    (1, 0.0, C5, 1.0), (1, 1.0, D5, 0.5), (1, 1.5, C5, 0.5),
    (2, 0.0, G4, 1.0), (2, 1.0, A4, 0.5), (2, 1.5, G4, 0.5),
    (3, 0.0, E4, 1.5), (3, 1.5, G4, 0.5),
    (4, 0.0, A4, 1.0), (4, 1.0, C5, 0.5), (4, 1.5, A4, 0.5),
    (5, 0.0, G4, 1.0), (5, 1.0, A4, 0.5), (5, 1.5, G4, 0.5),
    (6, 0.0, E4, 1.0), (6, 1.0, G4, 0.5), (6, 1.5, E4, 0.5),
    (7, 0.0, E4, 2.0),
]
PHRASE_A2 = [  # the answer: same shape, a step higher, ends open
    (0, 0.0, C5, 1.0), (0, 1.0, E5, 0.5), (0, 1.5, G5, 0.5),
    (1, 0.0, E5, 1.0), (1, 1.0, D5, 0.5), (1, 1.5, C5, 0.5),
    (2, 0.0, D5, 1.0), (2, 1.0, E5, 0.5), (2, 1.5, D5, 0.5),
    (3, 0.0, G4, 1.5), (3, 1.5, A4, 0.5),
    (4, 0.0, C5, 1.0), (4, 1.0, A4, 0.5), (4, 1.5, C5, 0.5),
    (5, 0.0, A4, 1.0), (5, 1.0, G4, 0.5), (5, 1.5, A4, 0.5),
    (6, 0.0, G4, 1.0), (6, 1.0, E4, 0.5), (6, 1.5, G4, 0.5),
    (7, 0.0, A4, 2.0),
]
PHRASE_B = [  # the bridge: higher, longer notes
    (0, 0.0, E5, 2.0), (1, 0.0, D5, 1.0), (1, 1.0, E5, 0.5), (1, 1.5, D5, 0.5),
    (2, 0.0, D5, 2.0), (3, 0.0, C5, 1.0), (3, 1.0, D5, 0.5), (3, 1.5, C5, 0.5),
    (4, 0.0, C5, 2.0), (5, 0.0, A4, 1.0), (5, 1.0, C5, 0.5), (5, 1.5, A4, 0.5),
    (6, 0.0, G4, 1.0), (6, 1.0, A4, 1.0), (7, 0.0, E4, 2.0),
]
SECTIONS = [(0, PHRASE_A, True), (8, PHRASE_A2, True), (16, PHRASE_B, False), (24, PHRASE_A, True)]


def render():
    mix_melody = np.zeros(N)
    mix_strum = np.zeros(N)
    mix_low = np.zeros(N)

    for bar in range(BARS):
        chord = PROG[(bar // 2) % 4]
        root, notes = CHORDS[chord]
        t0 = bar * BEATS_PER_BAR * BEAT
        # soft drum on the first beat, a lighter one on the "and" of two
        add(mix_low, t0, drum(), 0.55)
        add(mix_low, t0 + 1.5 * BEAT, drum(0.22, 90), 0.22)
        # bass: root on beat 1, fifth on beat 2
        add(mix_low, t0, bass(midi(root), BEAT * 0.9), 0.5)
        add(mix_low, t0 + BEAT, bass(midi(root + 7), BEAT * 0.8), 0.32)
        # strum: ♩ ♪♪ pattern. down on beat 1 (spread across strings), two quick strokes on beat 2
        strokes = [(0.0, 0.9), (1.0, 0.6), (1.5, 0.75)]
        for off, g in strokes:
            for k, m in enumerate(notes[:5]):
                add(mix_strum, t0 + off * BEAT + k * 0.011, pluck(midi(m + 12), 0.5, 0.6), g * 0.16)
        add(mix_strum, t0 + 0.5 * BEAT, shaker(), 0.09)
        add(mix_strum, t0 + 1.0 * BEAT, shaker(), 0.07)
        add(mix_strum, t0 + 1.5 * BEAT, shaker(), 0.09)

    for start_bar, phrase, play in SECTIONS:
        if not play:
            pass
        for bar, beat, m, length in phrase:
            t0 = (start_bar + bar) * BEATS_PER_BAR * BEAT + beat * BEAT
            dur = max(0.2, length * BEAT * 1.05)
            amp = 0.55 if start_bar != 16 else 0.62
            add(mix_melody, t0, flute(midi(m), dur, amp=amp), 1.0)

    # a plain, short, dark room: two feedback echoes on the melody, wrapped circularly
    for delay, g in ((0.30, 0.22), (0.61, 0.11)):
        d = int(delay * SR)
        mix_melody = mix_melody + g * np.roll(mix_melody, d)

    mix = mix_melody * 1.0 + mix_strum * 1.0 + mix_low * 1.0
    # stereo: strum a little left, melody centre-right, bass centre
    left = mix_melody * 0.9 + mix_strum * 1.15 + mix_low
    right = mix_melody * 1.1 + mix_strum * 0.85 + mix_low
    return np.stack([left, right], axis=1)


def write_wav(path, data):
    pcm = np.clip(data, -1, 1)
    pcm = (pcm * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def measure(path):
    res = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True)
    txt = res.stderr
    lufs = float(re.findall(r'I:\s+(-?\d+\.\d+) LUFS', txt)[-1])
    peak = float(re.findall(r'Peak:\s+(-?\d+\.\d+) dBFS', txt)[-1])
    return lufs, peak


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    audio = render()
    # high-pass at ~35 Hz to keep the drum from rumbling a laptop speaker, then level
    from scipy.signal import butter, sosfiltfilt
    sos = butter(2, 35 / (SR / 2), btype='high', output='sos')
    pad = SR  # filter a wrapped copy so the loop point stays continuous
    wrapped = np.concatenate([audio[-pad:], audio, audio[:pad]], axis=0)
    wrapped = np.stack([sosfiltfilt(sos, wrapped[:, 0]), sosfiltfilt(sos, wrapped[:, 1])], axis=1)
    audio = wrapped[pad:-pad]
    audio = audio / np.max(np.abs(audio))
    tmp = tempfile.mkdtemp()
    master = os.path.join(tmp, 'master.wav')
    gain = 0.5
    result = {}
    for _ in range(12):
        write_wav(master, audio * gain)
        lufs, peak = measure(master)
        result = {'gain': gain, 'lufs': lufs, 'true_peak_dbtp': peak}
        # target -16 LUFS, true peak at or below -1.4 dBTP (headroom for lossy coding)
        gain *= 10 ** ((-16.0 - lufs) / 20.0)
        if peak > -1.4:
            gain *= 10 ** ((-1.4 - peak) / 20.0) * 0.999
        if abs(lufs + 16.0) < 0.15 and peak <= -1.4:
            break
    write_wav(master, audio * gain)
    ogg = os.path.join(OUT_DIR, 'altiplano_loop.ogg')
    mp3 = os.path.join(OUT_DIR, 'altiplano_loop.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', master, '-c:a', 'libvorbis', '-q:a', '3', '-metadata', 'title=Altiplano Loop', '-metadata', 'comment=original, procedural, CC0', ogg], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', master, '-c:a', 'libmp3lame', '-b:a', '192k', '-metadata', 'title=Altiplano Loop', '-metadata', 'comment=original, procedural, CC0', mp3], check=True)
    report = {'file': 'music/altiplano_loop', 'seconds': round(TOTAL, 2), 'bpm': BPM, 'bars': BARS}
    for ext, p in (('ogg', ogg), ('mp3', mp3)):
        l, pk = measure(p)
        report[ext] = {'lufs': l, 'true_peak_dbtp': pk, 'bytes': os.path.getsize(p)}
    # wrap-around click check: sample jump across the loop point vs typical neighbour jumps
    jump = float(np.max(np.abs(audio[0] - audio[-1])) * gain)
    typical = float(np.median(np.abs(np.diff(audio, axis=0))) * gain)
    report['loop_point_jump'] = round(jump, 4)
    report['median_adjacent_jump'] = round(typical, 5)
    with open(REPORT, 'w', encoding='utf-8') as fh:
        json.dump(report, fh, indent=1)
    print(json.dumps(report, indent=1))


if __name__ == '__main__':
    main()
