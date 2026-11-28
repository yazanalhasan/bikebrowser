# -*- coding: utf-8 -*-
"""Cracked-earth tiles for the Dry Wash (bridge-test brief §4).

    python scripts/art/author_drywash_ground.py            # report
    python scripts/art/author_drywash_ground.py --write

Authored, not generated, and the reason is in author_ground.py: a
tile has to WRAP, and a diffusion image does not. SDXL was asked
twice for a seamless dirt ground on the Dog Park and returned brick
paving both times. These are built from periodic value noise, so the
left edge IS the right edge, exactly, by construction.

What the brief asks for and what this does:

  * 8 variants — plain x4, pebbles x2, cracks x2 — at 64x64;
  * the outer 3 pixels of every edge are IDENTICAL across all eight,
    authored once and copied in, so any variant butts against any
    other with no visible join;
  * wrap-safe in both axes within each tile;
  * alpha 255 everywhere, no ragged edge;
  * warm Sonoran ramp — caliche, tan, ochre, terracotta — and no
    near-black cracks: the brief sets a floor of luma 70;
  * the palette targets are MEASURED here and the script fails if the
    tiles miss them, because "warm and low contrast" is not something
    to eyeball.
"""
import argparse
import colorsys
import math
import os
import random

from PIL import Image

OUT = os.path.join(r'C:\dev\bikebrowser', 'public', 'assets', 'game',
                   'act1', 'ground')
SIZE = 64
RING = 3                      # the shared edge ring, in pixels

# The brief's ramp: caliche, tan, ochre, terracotta, crack.
RAMP = [
    (0xd9, 0xc3, 0xa0),
    (0xc9, 0xa9, 0x7f),
    (0xb9, 0x8a, 0x57),
    (0xa6, 0x5f, 0x3d),
    (0x8a, 0x5a, 0x43),
]

# Measured on the baked layer, excluding props (brief §4.3).
TARGETS = {
    'mean_luma': (125, 165),
    'std_luma': (0, 22),
    'p5_luma': (70, 255),
    'p95_luma': (0, 205),
    'mean_hue_deg': (18, 38),
    'mean_sat': (0.25, 0.50),
}


def value_noise(w, h, period, seed):
    """Periodic value noise in [0,1], wrapping at w and h exactly."""
    rnd = random.Random(seed)
    gw = max(1, w // period)
    gh = max(1, h // period)
    grid = [[rnd.random() for _ in range(gw)] for _ in range(gh)]

    def smooth(t):
        return t * t * (3 - 2 * t)

    out = [[0.0] * w for _ in range(h)]
    for y in range(h):
        gy = (y / period)
        y0 = int(gy) % gh
        y1 = (y0 + 1) % gh
        fy = smooth(gy - int(gy))
        for x in range(w):
            gx = (x / period)
            x0 = int(gx) % gw
            x1 = (x0 + 1) % gw
            fx = smooth(gx - int(gx))
            top = grid[y0][x0] * (1 - fx) + grid[y0][x1] * fx
            bot = grid[y1][x0] * (1 - fx) + grid[y1][x1] * fx
            out[y][x] = top * (1 - fy) + bot * fy
    return out


def octaves(w, h, seed, periods=(32, 16, 8, 4)):
    acc = [[0.0] * w for _ in range(h)]
    weight = 0.0
    for i, p in enumerate(periods):
        amp = 1.0 / (2 ** i)
        n = value_noise(w, h, p, seed + i * 977)
        for y in range(h):
            for x in range(w):
                acc[y][x] += n[y][x] * amp
        weight += amp
    return [[v / weight for v in row] for row in acc]


def ramp_colour(t):
    t = min(max(t, 0.0), 0.999)
    span = 1.0 / (len(RAMP) - 1)
    i = int(t / span)
    f = (t - i * span) / span
    a, b = RAMP[i], RAMP[i + 1]
    return tuple(round(a[k] + (b[k] - a[k]) * f) for k in range(3))


#: How far the interior fades into the shared ring, in pixels.
BLEND = 7

#: The noise every tile shares, so the ring is not a different fabric.
SHARED_SEED = 4242


def ring_weight(x, y):
    """1 at the tile edge, 0 once the interior has taken over."""
    d = min(x, y, SIZE - 1 - x, SIZE - 1 - y)
    if d < RING:
        return 1.0
    if d >= RING + BLEND:
        return 0.0
    return 1.0 - (d - RING) / BLEND


def shared_field():
    """The noise field the ring is drawn from, shared by every tile."""
    return octaves(SIZE, SIZE, SHARED_SEED)


def crack_mask(seed, strength):
    """Thin dark veins, as a mask in [0,1]."""
    n = octaves(SIZE, SIZE, seed, periods=(32, 16, 8))
    mask = [[0.0] * SIZE for _ in range(SIZE)]
    for y in range(SIZE):
        for x in range(SIZE):
            # Ridged noise makes lines rather than blobs.
            v = abs(n[y][x] - 0.5) * 2
            line = max(0.0, 1.0 - v * 7.0)
            mask[y][x] = line * strength
    return mask


def pebbles(seed, count):
    """Small round stones, placed so they never cross the edge ring."""
    rnd = random.Random(seed)
    out = []
    for _ in range(count):
        r = rnd.randint(2, 4)
        x = rnd.randint(RING + r + 1, SIZE - RING - r - 2)
        y = rnd.randint(RING + r + 1, SIZE - RING - r - 2)
        out.append((x, y, r))
    return out


#: Posterise to this many steps, for the stepped look of the Act 1 art.
STEPS = 14


def build(kind, seed, shared):
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 255))
    px = img.load()
    base = octaves(SIZE, SIZE, seed)
    cracks = crack_mask(seed + 31, {'plain': 0.25, 'pebbles': 0.2,
                                    'cracks': 0.75}[kind])

    for y in range(SIZE):
        for x in range(SIZE):
            w = ring_weight(x, y)
            # The ring and the interior are the same fabric, mixed —
            # a ring painted at its own brightness drew a grid across
            # the ground instead of hiding the joins.
            field = shared[y][x] * w + base[y][x] * (1 - w)
            t = 0.16 + field * 0.40 + cracks[y][x] * (1 - w) * 0.42
            t = round(t * STEPS) / STEPS
            px[x, y] = (*ramp_colour(t), 255)

    if kind == 'pebbles':
        for sx, sy, r in pebbles(seed + 97, 7):
            for y in range(sy - r - 1, sy + r + 2):
                for x in range(sx - r - 1, sx + r + 2):
                    if not (0 <= x < SIZE and 0 <= y < SIZE):
                        continue
                    dx = (x - sx) / r
                    dy = (y - sy) / r
                    rr = dx * dx + dy * dy
                    if rr > 1.0:
                        continue
                    # Lit from the upper left, like the rest of Act 1,
                    # and never brighter than the caliche: the first
                    # pass put a hard white cap on each stone and they
                    # read as little arrows.
                    shade = 0.34 + (dx + dy) * 0.10 + rr * 0.12
                    px[x, y] = (*ramp_colour(round(shade * STEPS) / STEPS), 255)
    return img


def colour_step(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])


def seam_step(img):
    """Average colour change across the wrap, both axes."""
    px = img.load()
    h = sum(colour_step(px[SIZE - 1, y], px[0, y]) for y in range(SIZE)) / SIZE
    v = sum(colour_step(px[x, SIZE - 1], px[x, 0]) for x in range(SIZE)) / SIZE
    return (h + v) / 2


def typical_step(img):
    """Average colour change between neighbouring columns and rows."""
    px = img.load()
    hs = [colour_step(px[x, y], px[x + 1, y])
          for y in range(SIZE) for x in range(SIZE - 1)]
    vs = [colour_step(px[x, y], px[x, y + 1])
          for y in range(SIZE - 1) for x in range(SIZE)]
    return (sum(hs) / len(hs) + sum(vs) / len(vs)) / 2


def luma(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]


def measure(images):
    vals = []
    hues = []
    sats = []
    for img in images:
        for p in img.convert('RGB').getdata():
            vals.append(luma(p))
            h, s, _v = colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)
            hues.append(h * 360)
            sats.append(s)
    vals.sort()
    mean = sum(vals) / len(vals)
    std = math.sqrt(sum((v - mean) ** 2 for v in vals) / len(vals))
    return {
        'mean_luma': mean,
        'std_luma': std,
        'p5_luma': vals[int(len(vals) * 0.05)],
        'p95_luma': vals[int(len(vals) * 0.95)],
        'mean_hue_deg': sum(hues) / len(hues),
        'mean_sat': sum(sats) / len(sats),
    }


VARIANTS = [
    ('plain', 1101), ('plain', 1102), ('plain', 1103), ('plain', 1104),
    ('pebbles', 2201), ('pebbles', 2202),
    ('cracks', 3301), ('cracks', 3302),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    shared = shared_field()
    made = []
    counts = {}
    for kind, seed in VARIANTS:
        counts[kind] = counts.get(kind, 0) + 1
        name = f'drywash_{kind}_{counts[kind]}'
        made.append((name, build(kind, seed, shared)))

    # Every variant shares the outer ring, exactly: that is what lets
    # any tile sit beside any other.
    first = made[0][1]
    for name, img in made[1:]:
        for y in range(SIZE):
            for x in range(SIZE):
                if min(x, y, SIZE - 1 - x, SIZE - 1 - y) >= RING:
                    continue
                if img.getpixel((x, y)) != first.getpixel((x, y)):
                    raise SystemExit(f'{name}: the edge ring drifted at {x},{y}')

    # Wrap-safe means CONTINUOUS across the seam, not identical: the
    # last column is one step before the repeat, not a copy of the
    # first. The first version of this check compared them for
    # equality and failed its own art.
    for name, img in made:
        across = seam_step(img)
        inside = typical_step(img)
        if across > inside * 1.6 + 2:
            raise SystemExit(f'{name}: the seam jumps {across:.1f} where '
                             f'neighbouring columns differ by {inside:.1f}')
        for p in img.getdata():
            if p[3] != 255:
                raise SystemExit(f'{name}: a pixel is not fully opaque')

    stats = measure([img for _n, img in made])
    print('palette, measured over all eight tiles:')
    ok = True
    for key, (lo, hi) in TARGETS.items():
        v = stats[key]
        good = lo <= v <= hi
        ok = ok and good
        print(f'  {key:14s} {v:8.2f}   target {lo}-{hi}  {"ok" if good else "MISS"}')
    if not ok:
        raise SystemExit('the tiles miss the brief\'s palette targets')

    if args.write:
        os.makedirs(OUT, exist_ok=True)
        for name, img in made:
            img.save(os.path.join(OUT, f'{name}.png'))
            print('wrote', os.path.join(OUT, f'{name}.png'))
    else:
        print('(report only; pass --write)')


if __name__ == '__main__':
    main()
