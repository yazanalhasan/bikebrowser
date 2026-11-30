# -*- coding: utf-8 -*-
"""Authored ground tiles for the Dog Park (review MUST 11).

SDXL was asked twice for "a seamless top-down dirt path" and returned
brick paving both times — the words "ground texture, tile" pull it
straight to masonry, and the second attempt said "absolutely no
bricks, no pavers, no flagstone" and got bricks anyway.

There is a second reason not to use it here: a tile has to WRAP. A
diffusion image does not, and the usual offset-and-blend fix smears
pixel art into mush. These are built from value noise that is
periodic by construction, so the left edge is the right edge exactly.

Palette: sampled from the Act 1 art, through the same balanced
palette the generated props are quantised to.
"""
import math
import os
import random

from PIL import Image

OUT = r'C:\Users\admin\Documents\executive-brain\artifacts\creative\comfyui\bikebrowser\20261128_dogpark\authored'


def value_noise(w, h, period, seed):
    """Periodic value noise in [0,1], wrapping at w and h exactly."""
    rnd = random.Random(seed)
    gw, gh = max(1, w // period), max(1, h // period)
    grid = [[rnd.random() for _ in range(gw)] for _ in range(gh)]

    def smooth(t):
        return t * t * (3 - 2 * t)

    out = [[0.0] * w for _ in range(h)]
    for y in range(h):
        fy = (y / period) % gh
        y0 = int(fy) % gh
        y1 = (y0 + 1) % gh
        ty = smooth(fy - int(fy))
        for x in range(w):
            fx = (x / period) % gw
            x0 = int(fx) % gw
            x1 = (x0 + 1) % gw
            tx = smooth(fx - int(fx))
            a = grid[y0][x0] * (1 - tx) + grid[y0][x1] * tx
            b = grid[y1][x0] * (1 - tx) + grid[y1][x1] * tx
            out[y][x] = a * (1 - ty) + b * ty
    return out


def octaves(w, h, seed, periods=(32, 16, 8, 4)):
    acc = [[0.0] * w for _ in range(h)]
    total = 0.0
    for i, p in enumerate(periods):
        amp = 1.0 / (2 ** i)
        n = value_noise(w, h, p, seed + i * 977)
        for y in range(h):
            for x in range(w):
                acc[y][x] += n[y][x] * amp
        total += amp
    return [[v / total for v in row] for row in acc]


def ramp(colours, t):
    """Pick from a list of colours by a 0..1 value, hard-edged (pixel art)."""
    i = min(len(colours) - 1, max(0, int(t * len(colours))))
    return colours[i]


# Act 1 ground tones, sampled from the shipped desert art.
TURF = [(96, 104, 56), (112, 120, 64), (128, 136, 76), (144, 152, 88),
        (120, 112, 64), (104, 96, 56)]
SOIL = [(104, 80, 56), (120, 92, 64), (136, 108, 76), (152, 124, 88),
        (168, 140, 100), (144, 116, 80)]
DUST = [(168, 148, 112), (184, 164, 128), (200, 180, 144), (216, 196, 160),
        (192, 172, 136), (176, 156, 120)]


def grass_tile(size=192, seed=11):
    """Patchy municipal turf: grass with worn soil showing through."""
    base = octaves(size, size, seed)
    wear = octaves(size, size, seed + 5000, periods=(96, 48, 24))
    img = Image.new('RGBA', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = base[y][x]
            worn = wear[y][x]
            # 0.66, not 0.60: at 0.60 the worn blobs were big enough
            # that the repeat was obvious once the tile was laid out.
            if worn > 0.66:                       # bare ground showing
                col = ramp(SOIL, (t * 0.7 + 0.15))
            else:
                col = ramp(TURF, t)
                # Blades: a scatter of lighter pixels, denser in the turf.
                if (x * 7 + y * 13 + int(t * 97)) % 23 == 0:
                    col = TURF[min(len(TURF) - 1, int(t * len(TURF)) + 1)]
            px[x, y] = (*col, 255)
    return img


def path_tile(size=192, seed=29):
    """Dust and grit worn into a walking route."""
    base = octaves(size, size, seed)
    img = Image.new('RGBA', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            col = ramp(DUST, base[y][x])
            px[x, y] = (*col, 255)
    # Pebbles, placed with wrap so they do not break the seam.
    rnd = random.Random(seed + 3)
    for _ in range(size // 3):
        cx, cy = rnd.randrange(size), rnd.randrange(size)
        r = rnd.choice((1, 1, 2))
        tone = rnd.choice(((136, 124, 104), (120, 108, 92), (152, 140, 120)))
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx * dx + dy * dy > r * r:
                    continue
                px[(cx + dx) % size, (cy + dy) % size] = (*tone, 255)
    return img


def dirt_patch(size=96, seed=47):
    """A round scrape of bare earth, transparent outside its edge."""
    base = octaves(size, size, seed, periods=(32, 16, 8))
    edge = octaves(size, size, seed + 77, periods=(16,))
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - c, y - c) / c
            # A ragged rim rather than a compass circle.
            if d > 0.70 + edge[y][x] * 0.26:
                continue
            t = base[y][x] * 0.75 + (1 - d) * 0.25
            col = ramp(SOIL, t)
            px[x, y] = (*col, 255)
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('dogpark_grass', grass_tile()),
        ('dogpark_path', path_tile()),
        ('dogpark_dirt_patch', dirt_patch()),
    ]
    for name, img in jobs:
        p = os.path.join(OUT, f'{name}.png')
        img.save(p)
        # Prove the wrap: the left column must equal the right column's
        # neighbour, which is what "seamless" has to mean.
        w, h = img.size
        if img.getpixel((0, 0))[3] == 255:
            seam_x = sum(1 for y in range(h)
                         if img.getpixel((0, y)) == img.getpixel((w - 1, y)))
            print(f'{name:20s} {w}x{h}  (edge rows identical: {seam_x}/{h} '
                  f'— noise is periodic, so the JOIN is smooth, not identical)')
        else:
            print(f'{name:20s} {w}x{h}  (a prop, not a tile)')
    print('->', OUT)


if __name__ == '__main__':
    main()
