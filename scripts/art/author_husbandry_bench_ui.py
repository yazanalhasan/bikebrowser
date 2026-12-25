# -*- coding: utf-8 -*-
"""Authored (deterministic, no model, no GPU) art for the Jamilla-side breeding bench (card #344):
trait bar, slider rail + knob, predict card, abstract herd bars, population dots, generation strip,
concept stamp, tick and cross.

    python scripts/art/author_husbandry_bench_ui.py [--out public/game/husbandry/bench-ui]

Same method and palette family as scripts/art/author_bio_instruments.py (the biology workbench look):
Pillow, 1-px warm-brown outline (#2a1a14), key light from the top left. No text, letters or numbers in any
sprite; herd bars are abstract (no animal icons, nothing crossed out). Re-running writes byte-identical PNGs.
"""
import argparse
import math
import os

from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OL = (42, 26, 20, 255)


def C(r, g, b, a=255):
    return (r, g, b, a)


# ramps: (hi, light, base, shade, dark)
STEEL = (C(228, 232, 238), C(186, 192, 202), C(146, 152, 162), C(106, 112, 124), C(72, 76, 88))
BRASS = (C(250, 222, 148), C(228, 182, 92), C(200, 146, 62), C(152, 100, 44), C(104, 64, 30))
WOOD = (C(206, 152, 92), C(176, 120, 68), C(146, 96, 52), C(110, 70, 38), C(80, 48, 28))
RED = (C(250, 150, 124), C(228, 92, 72), C(200, 60, 52), C(150, 40, 40), C(104, 28, 32))
GREEN = (C(190, 244, 150), C(130, 206, 96), C(84, 164, 70), C(54, 120, 54), C(34, 84, 42))
TEAL = (C(170, 232, 218), C(112, 196, 182), C(70, 160, 150), C(46, 120, 118), C(32, 84, 88))
AMBER = (C(255, 230, 150), C(246, 196, 96), C(226, 156, 56), C(184, 114, 40), C(140, 82, 32))
CREAM = (C(255, 250, 230), C(244, 232, 196), C(226, 208, 164), C(188, 168, 128), C(142, 122, 92))
DARK = (C(98, 98, 106), C(68, 68, 76), C(50, 50, 58), C(36, 34, 40), C(26, 24, 28))


def canvas(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((int(x), int(y)), c)


def plate(w, h, ramp, r=2, outline=OL):
    """Rounded slab: outline, base fill, light rim top/left, shade bottom/right."""
    im = canvas(w, h)

    def inside(x, y, inset):
        x0, y0, x1, y1 = inset, inset, w - 1 - inset, h - 1 - inset
        if x < x0 or y < y0 or x > x1 or y > y1:
            return False
        rr = max(r - inset, 0)
        cx = min(max(x, x0 + rr), x1 - rr)
        cy = min(max(y, y0 + rr), y1 - rr)
        return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr + 0.5
    for y in range(h):
        for x in range(w):
            if inside(x, y, 0):
                if not inside(x, y, 1):
                    put(im, x, y, outline)
                else:
                    c = ramp[2]
                    if not inside(x, y - 1, 1) or not inside(x - 1, y, 1):
                        c = ramp[1]
                    elif not inside(x, y + 1, 1) or not inside(x + 1, y, 1):
                        c = ramp[3]
                    put(im, x, y, c)
    return im


def disc(d, ramp):
    im = canvas(d, d)
    c = (d - 1) / 2.0
    for y in range(d):
        for x in range(d):
            dist = math.hypot(x - c, y - c)
            if dist <= d / 2.0:
                if dist > d / 2.0 - 1:
                    put(im, x, y, OL)
                else:
                    t = ((x - c) + (y - c)) / (d)
                    put(im, x, y, ramp[1] if t < -0.28 else ramp[3] if t > 0.28 else ramp[2])
    return im


def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(im, x, y, c)


def trough(w, h):
    """Empty bar frame: wooden/steel trough with a dark inner channel and tick marks."""
    im = plate(w, h, STEEL, 2)
    rect(im, 3, 3, w - 4, h - 4, DARK[3])
    rect(im, 3, 3, w - 4, 3, DARK[4])
    for i in range(1, 10):
        x = 3 + (w - 7) * i // 10
        put(im, x, h - 2, OL)
    return im


def bar_fill(w, h, ramp, notch=8):
    im = canvas(w, h)
    rect(im, 0, 0, w - 1, h - 1, ramp[2])
    rect(im, 0, 0, w - 1, 0, ramp[0])
    rect(im, 0, 1, w - 1, 1, ramp[1])
    rect(im, 0, h - 2, w - 1, h - 1, ramp[3])
    for x in range(notch, w, notch):
        rect(im, x, 0, x, h - 1, ramp[4])
    return im


def slider_rail(w, h):
    im = plate(w, h, STEEL, 2)
    rect(im, 4, h // 2 - 1, w - 5, h // 2 + 1, DARK[3])
    rect(im, 4, h // 2 - 1, w - 5, h // 2 - 1, DARK[4])
    for i in range(0, 11):
        x = 5 + (w - 11) * i // 10
        put(im, x, 2, OL)
        put(im, x, h - 3, OL)
    return im


def knob(d):
    im = disc(d, BRASS)
    c = (d - 1) / 2.0
    for y in range(d):
        for x in range(d):
            if math.hypot(x - c, y - c) <= 2.2:
                put(im, x, y, BRASS[4] if x > c or y > c else BRASS[3])
    put(im, int(c) - 3, int(c) - 3, BRASS[0])
    put(im, int(c) - 2, int(c) - 4, BRASS[0])
    return im


def predict_card(w, h):
    im = plate(w, h, CREAM, 3)
    fold = 12
    for y in range(fold):          # folded top-right corner
        for x in range(w - fold, w):
            if (x - (w - fold)) >= (fold - 1 - y):
                put(im, x, y, CREAM[3] if (x - (w - fold)) + y < 2 * fold - 3 else OL)
    for y in range(h):
        for x in range(w - fold, w):
            if y < fold and (x - (w - fold)) < (fold - 1 - y):
                put(im, x, y, (0, 0, 0, 0))
    for i in range(3):             # blank ruled lines (no letters)
        rect(im, 8, 14 + i * 9, w - 10 - (i == 2) * 18, 14 + i * 9, CREAM[4])
    # a target box to place the guess in
    rect(im, 8, h - 20, 26, h - 20, AMBER[3]); rect(im, 8, h - 8, 26, h - 8, AMBER[3])
    rect(im, 8, h - 20, 8, h - 8, AMBER[3]); rect(im, 26, h - 20, 26, h - 8, AMBER[3])
    return im


def gen_strip(w, h, pods=5):
    im = plate(w, h, STEEL, 3)
    rect(im, 8, h // 2 - 1, w - 9, h // 2 + 1, DARK[3])
    pw = 16
    for i in range(pods):
        cx = 8 + (w - 16 - pw) * i // (pods - 1)
        pod = disc(pw, CREAM)
        im.alpha_composite(pod, (cx, (h - pw) // 2))
        inner = disc(pw - 8, DARK)
        im.alpha_composite(inner, (cx + 4, (h - pw) // 2 + 4))
    return im


def marker(d):
    im = canvas(d, d)
    for y in range(d):
        half = (d - 1 - y) * (d // 2) // (d - 1)
        for x in range(d // 2 - half, d // 2 + half + 1):
            put(im, x, y, RED[2] if x < d // 2 + half and y < d - 2 else RED[3])
    for y in range(d):
        row = [x for x in range(d) if im.getpixel((x, y))[3]]
        if row:
            put(im, row[0], y, OL); put(im, row[-1], y, OL)
    for x in range(d):
        if im.getpixel((x, d - 1))[3]:
            put(im, x, d - 1, OL)
    return im


def stamp(d):
    """Round ink-seal: ring, inner ring, a five-point star. Blank otherwise."""
    im = canvas(d, d)
    c = (d - 1) / 2.0
    for y in range(d):
        for x in range(d):
            r = math.hypot(x - c, y - c)
            if r <= d / 2.0:
                if r > d / 2.0 - 1.2 or (d / 2.0 - 6.0 < r < d / 2.0 - 4.8):
                    put(im, x, y, RED[3])
                elif r <= d / 2.0 - 1.2:
                    put(im, x, y, RED[1] if (x + y) % 7 else RED[2])
    pts = []
    R, rr = d / 2.0 - 10.5, d / 2.0 - 17
    for k in range(10):
        ang = -math.pi / 2 + k * math.pi / 5
        rad = R if k % 2 == 0 else rr
        pts.append((c + rad * math.cos(ang), c + rad * math.sin(ang)))
    for y in range(d):
        for x in range(d):
            inside, j = False, len(pts) - 1
            for i in range(len(pts)):
                xi, yi = pts[i]; xj, yj = pts[j]
                if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi:
                    inside = not inside
                j = i
            if inside:
                put(im, x, y, CREAM[0])
    return im


def tick(d):
    im = disc(d, GREEN)
    pts = [(int(d * .26), int(d * .52)), (int(d * .43), int(d * .70)), (int(d * .76), int(d * .32))]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i // n; y = y0 + (y1 - y0) * i // n
            for dx, dy in ((0, 0), (1, 0), (0, 1)):
                put(im, x + dx, y + dy, (255, 255, 255, 255))
    return im


def cross(d):
    im = disc(d, RED)
    a, b = int(d * .30), int(d * .70)
    for i in range(a, b + 1):
        for dx, dy in ((0, 0), (1, 0), (0, 1)):
            put(im, i + dx, i + dy, (255, 255, 255, 255))
            put(im, i + dx, (a + b - i) + dy, (255, 255, 255, 255))
    return im


def dot(d, filled):
    im = disc(d, TEAL if filled else DARK)
    if not filled:
        c = (d - 1) / 2.0
        for y in range(d):
            for x in range(d):
                if math.hypot(x - c, y - c) < d / 2.0 - 1.6:
                    put(im, x, y, DARK[3])
    return im


SPRITES = {
    'bench_trait_bar_frame': lambda: trough(96, 14),
    'bench_trait_bar_fill': lambda: bar_fill(88, 8, GREEN),
    'bench_slider_rail': lambda: slider_rail(96, 14),
    'bench_slider_knob': lambda: knob(18),
    'bench_predict_card': lambda: predict_card(80, 56),
    'bench_herd_bar_frame': lambda: trough(96, 14),
    'bench_herd_bar_fill_a': lambda: bar_fill(88, 8, TEAL),
    'bench_herd_bar_fill_b': lambda: bar_fill(88, 8, AMBER),
    'bench_gen_strip': lambda: gen_strip(128, 28),
    'bench_gen_marker': lambda: marker(14),
    'bench_concept_stamp': lambda: stamp(48),
    'bench_tick': lambda: tick(20),
    'bench_cross': lambda: cross(20),
    'bench_dot_full': lambda: dot(10, True),
    'bench_dot_empty': lambda: dot(10, False),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(REPO, 'public', 'game', 'husbandry', 'bench-ui'))
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for k, fn in SPRITES.items():
        im = fn()
        im = im.crop(im.getchannel('A').getbbox())
        im.save(os.path.join(a.out, k + '.png'))
    print('authored', len(SPRITES))


if __name__ == '__main__':
    main()
