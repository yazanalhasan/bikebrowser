"""Soft animal and place sounds shared by the husbandry ambience builds (cards #348-#352).

Builds on act2_synth.py. Everything is original and gentle: tones through formant resonances,
struck-bell partials and filtered noise. No recording, no human voice, no music.
Licence: CC0 1.0.
"""
import numpy as np

import act2_synth as s


def bleat(rng, f0, dur=0.7, loud=1.0, far=0.0):
    """A soft sheep or goat 'baa': a wavering nasal tone. `far` (0..1) rolls off the high end,
    as if it came from across the pasture."""
    y = s.animal_call((f0, f0 * 0.9), [(780, 900, 150), (1500, 1300, 250), (2600, 2500, 350)], dur, rng,
                      vibrato=(rng.uniform(22, 30), 0.045), breath=0.08, attack=0.06, release=0.18, tilt=1.1,
                      pulse=(rng.uniform(22, 28), 0.35), amp=lambda x: np.sin(np.pi * x) ** 0.8)
    return loud * s.lowpass(y, 3200 - 2200 * far, 3)


def moo(rng, f0=95, dur=1.5, loud=1.0, far=0.0):
    """A calm, low cattle or buffalo call."""
    f = lambda x: f0 + 0.25 * f0 * np.sin(np.pi * np.clip(x * 1.2, 0, 1)) - 0.15 * f0 * x
    y = s.animal_call(f, [(330, 540, 90), (800, 650, 150), (1900, 1500, 300)], dur, rng, vibrato=(4.5, 0.01),
                      breath=0.04, attack=0.2, release=0.5, tilt=1.0, amp=lambda x: np.sin(np.pi * x) ** 0.7)
    return loud * s.lowpass(y, 2200 - 1400 * far, 3)


def bark(rng, f0=240, loud=1.0, far=0.5):
    """One soft, friendly woof, rolled off as if far away."""
    y = s.animal_call((f0, f0 * 0.7), [(600, 780, 160), (1500, 1250, 260)], 0.17, rng, breath=0.18, attack=0.03,
                      release=0.09, tilt=1.4, amp=lambda x: np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** 0.7)
    return loud * s.lowpass(y, 2800 - 1900 * far, 3)


def snort(rng, dur=0.5, loud=1.0):
    """A soft snort or huff of a camel or horse: a low puff of air with a faint tone in it."""
    n = int(s.SR * dur)
    air = s.breath_burst(rng, dur, 120, 1400, 0.12, 0.25)
    tone = s.tone(105, dur, dur / 2, 0.1)[:n] * 0.25
    return loud * (air + tone)


def grunt(rng, f0=75, dur=1.0, loud=1.0):
    """A low, gentle camel rumble: a deep fluttering tone, nothing sharp."""
    y = s.animal_call((f0 * 1.2, f0 * 0.85), [(300, 280, 80), (700, 600, 160)], dur, rng, breath=0.15, attack=0.2,
                      release=0.4, tilt=1.0, pulse=(12, 0.45), amp=lambda x: np.sin(np.pi * x))
    return loud * s.lowpass(y, 1500, 3)


def nicker(rng, dur=1.0, loud=1.0, far=0.0):
    """A warm horse nicker: a low, fluttering hum that settles, with breath."""
    y = s.animal_call((175, 120), [(520, 480, 130), (1250, 1050, 220)], dur, rng, breath=0.22, attack=0.1,
                      release=0.4, tilt=1.3, pulse=(7.5, 0.55),
                      amp=lambda x: np.sin(np.pi * np.clip(x * 1.05, 0, 1)) ** 0.9 * (1 - 0.35 * x))
    return loud * s.lowpass(y, 3000 - 1600 * far, 3)


def clank(rng, freq, loud=1.0):
    """One soft wooden-or-iron animal bell note: a few inharmonic partials, quick-ish decay."""
    return loud * s.bell(freq, 0.7, 0.18, (1.0, 2.3, 4.1, 6.3), (1.0, 0.5, 0.25, 0.1), attack=0.004)


def bells(bed, rng, at, notes, freqs, loud, gap=(0.35, 0.8)):
    """A short run of bell notes, as an animal walks: irregular gaps, two or three pitches."""
    t = at
    for _ in range(notes):
        bed.place(clank(rng, float(rng.choice(freqs)) * rng.uniform(0.99, 1.01), loud * rng.uniform(0.6, 1.0)), t)
        t += rng.uniform(*gap)
    return t


def step(rng, loud):
    """One hoof on gravel or dry ground: a soft crunch and a low thud."""
    n = int(s.SR * 0.12)
    x = np.arange(n) / s.SR
    grit = s.lowpass(s.highpass(rng.standard_normal(n), 1400), 5200) * np.exp(-x / 0.022) * s.env(n, 0.004, 0.03)
    thud = s.resonator(s.click(rng, 0.02, 5), rng.uniform(120, 170), 50) * 4
    out = grit / np.max(np.abs(grit)) * 0.6
    out[:len(thud)] += 0.9 * thud / np.max(np.abs(thud))
    return loud * out


def walking(bed, rng, at, count, loud, gap=(0.42, 0.62)):
    for k in range(count):
        g = rng.uniform(*gap)
        bed.place(step(rng, loud * rng.uniform(0.6, 1.0)), at + k * g + rng.uniform(-0.03, 0.03))
        if rng.random() < 0.55:
            bed.place(step(rng, 0.7 * loud * rng.uniform(0.6, 1.0)), at + k * g + rng.uniform(0.12, 0.2))


def surf(bed, rng, gain, waves=8):
    """Gentle surf: noise that swells and ebbs `waves` whole times in the loop."""
    x = np.arange(bed.n) / bed.n
    phase = rng.random()
    swell = (0.5 + 0.5 * np.sin(2 * np.pi * (waves * x + phase))) ** 1.6
    body = bed.band(rng, 120, 1500, 2) * (0.25 + 0.75 * swell)
    foam = bed.band(rng, 1800, 6000, 2) * swell ** 2 * 0.25
    return gain * (body + foam)


def pour(bed, rng, at, dur, gain):
    """Water poured into a basin: a smooth stream of bubbles over a low hiss."""
    n = int(s.SR * dur)
    hiss = s.lowpass(s.highpass(rng.standard_normal(n), 500), 4200) * s.env(n, 0.25, 0.4)
    bed.place(gain * 0.5 * hiss / np.max(np.abs(hiss)), at)
    for _ in range(int(dur * 70)):
        f = rng.uniform(500, 1400)
        bed.place(gain * rng.uniform(0.2, 0.7) * s.note(f, f * rng.uniform(1.2, 1.7), rng.uniform(0.02, 0.05)),
                  at + rng.uniform(0.1, dur - 0.1))


def drips(bed, rng, count, gain, lo=600, hi=1300):
    for _ in range(count):
        f = rng.uniform(lo, hi)
        bed.place(gain * rng.uniform(0.4, 1.0) * s.note(f, f * 1.5, 0.05, 0.6), rng.uniform(0, bed.seconds))


def insects(bed, rng, phrases, gain, freq, pulses=(18, 34)):
    for k in range(phrases):
        at = (k + rng.random()) * bed.seconds / phrases
        count = int(rng.integers(*pulses))
        f = freq * rng.uniform(0.95, 1.05)
        for j in range(count):
            bed.place(gain * np.sin(np.pi * (j + 0.5) / count) * s.note(f, f, 0.028), at + j * 0.062)


def birds(bed, rng, calls, gain, low, high):
    for k in range(calls):
        at = (k + 0.15 + 0.7 * rng.random()) * bed.seconds / calls
        base = rng.uniform(low, high)
        loud = gain * rng.uniform(0.6, 1.0)
        for j in range(int(rng.integers(2, 5))):
            f = base * rng.uniform(0.92, 1.12)
            bed.place(loud * s.note(f, f * rng.uniform(0.8, 1.3), rng.uniform(0.07, 0.14)), at + j * 0.17)


def rumble(rng, f0=26, dur=2.8, loud=1.0):
    """A very low, slow, distant rumble (an elephant far off): a deep tone with a few overtones
    that swells and fades. Mostly felt rather than heard, so it stays calm."""
    x = s.t(dur)
    r = np.arange(len(x)) / len(x)
    f = f0 * (1 + 0.35 * np.sin(np.pi * r))
    ph = 2 * np.pi * np.cumsum(f) / s.SR
    y = sum(np.sin(h * ph) / h ** 0.8 for h in range(1, 14))
    y = s.lowpass(y, 650, 3) * np.sin(np.pi * r) ** 1.6 * (0.85 + 0.15 * np.sin(2 * np.pi * 9 * x))
    return loud * y


def soft(y, k=0.45):
    return k * np.tanh(y / k)
