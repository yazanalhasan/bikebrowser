# -*- coding: utf-8 -*-
"""Empty e-bike bench (integration audit request): same width, bottom-centre anchor and bottom edge as the round-5 overlay (176x115 after trimming the empty top rows).

The legs, drawers and front edge of the round-5 bench art are kept; everything that was painted ON the benchtop
(battery, controller, wiring, tools, jar, red charger) and in the open shelf is removed and the wood is re-authored
(plank grain, seams, top-left light). Added by hand: a bike-stand clamp (base plate, post, jaw head with a knob) under
the frame position, a spanner and a multimeter at the two ends of the bench. Parts appear on the bench only when the
child picks them, so nothing vehicle-related is painted here.

    python scripts/art/author_ebike_bench.py [--src PNG] [--out PNG]
"""
import argparse
import os
import subprocess
import sys
import zlib

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUTLINE = (42, 26, 20)
W1 = (186, 108, 56)    # plank highlight
W2 = (160, 98, 46)     # base
W3 = (144, 86, 40)
W4 = (118, 70, 32)     # grain / lower
W5 = (93, 55, 24)      # seam


def h(x, y, s=0):
    return zlib.crc32(('%d,%d,%d' % (x, y, s)).encode()) & 0xffff


def wood_surface(a):
    H, Wd = a.shape[:2]
    # clear everything above the benchtop back edge (jar, charger poked up there)
    a[:9] = 0
    for y in range(9, 57):
        xs = np.where(a[y, :, 3] > 0)[0]
        if not len(xs):
            continue
        x0, x1 = xs.min(), xs.max()
        plank = (y - 9) // 12
        py = (y - 9) % 12
        for x in range(x0, x1 + 1):
            edge = (x == x0 or x == x1 or y == 9)
            if edge:
                a[y, x] = OUTLINE + (255,)
                continue
            if x == x0 + 1 or y == 10:
                c = W1                       # top-left light on the bevel
            elif py == 11:
                c = W5                       # seam between planks
            elif py == 0:
                c = W1 if (h(x // 6, plank) % 3) else W2
            else:
                v = h(x // 5, y, plank) % 9
                lightx = (x / 176.0 + (y - 9) / 140.0)
                base = W2 if lightx < 0.9 else W3
                c = base
                if v == 0:
                    c = W4                  # grain streak
                elif v == 1 and py in (3, 6, 8):
                    c = W3
                elif v == 2 and py in (2, 5):
                    c = W1
            a[y, x] = tuple(c) + (255,)
    # right shade
    for y in range(10, 57):
        xs = np.where(a[y, :, 3] > 0)[0]
        for x in (xs.max() - 1, xs.max() - 2):
            a[y, x] = W4 + (255,)


def clear_shelf(a):
    # open shelf cavity between the left leg and the drawer divider
    x0, x1, y0, y1 = 22, 94, 67, 105
    for y in range(y0, y1):
        for x in range(x0, x1):
            dark = (46, 31, 22) if y < y0 + 3 else ((72, 46, 28) if (y - y0) % 14 else (58, 38, 24))
            if (x - x0) < 2:
                dark = (56, 38, 26)
            if h(x, y, 7) % 11 == 0:
                dark = (82, 54, 32)
            a[y, x] = dark + (255,)
    for x in range(x0, x1):            # shelf board lip catches the light
        a[y1 - 1, x] = (118, 70, 32, 255)
        a[y1, x] = (93, 55, 24, 255)


def finish(mask, col):
    Hh, Ww = mask.shape
    m = np.zeros((Hh + 2, Ww + 2), bool); m[1:-1, 1:-1] = mask
    c = np.zeros((Hh + 2, Ww + 2, 3), np.uint8); c[1:-1, 1:-1] = col
    nb = np.zeros_like(m)
    nb[1:] |= m[:-1]; nb[:-1] |= m[1:]; nb[:, 1:] |= m[:, :-1]; nb[:, :-1] |= m[:, 1:]
    ring = nb & ~m
    out = np.zeros((Hh + 2, Ww + 2, 4), np.uint8)
    out[m, :3] = c[m]; out[m, 3] = 255
    out[ring, :3] = OUTLINE; out[ring, 3] = 255
    return Image.fromarray(out, 'RGBA')


def rect(mask, col, x0, y0, x1, y1, colour, hi=None, lo=None):
    for y in range(y0, y1):
        for x in range(x0, x1):
            c = colour
            if hi and (y == y0 or x == x0):
                c = hi
            elif lo and (y == y1 - 1 or x == x1 - 1):
                c = lo
            mask[y, x] = True; col[y, x] = c


def stand_clamp():
    """Bike-stand clamp: floor plate, post, neck and a U-shaped jaw head. The two jaw lips (with dark rubber pads)
    flank a 9 px gap: the bike's tube sits in the gap, so the frame is visibly gripped, not stood on a pedestal."""
    Wd, Hh = 32, 46
    mask = np.zeros((Hh, Wd), bool); col = np.zeros((Hh, Wd, 3), np.uint8)
    S, SH, SL, SD = (154, 160, 170), (206, 212, 222), (104, 110, 120), (70, 76, 86)
    PAD = (52, 56, 66)
    rect(mask, col, 3, 40, 29, 45, S, SH, SD)             # base plate
    rect(mask, col, 7, 41, 9, 44, SD)                      # bolt slots
    rect(mask, col, 23, 41, 25, 44, SD)
    rect(mask, col, 13, 20, 19, 40, S, SH, SL)             # post
    rect(mask, col, 11, 15, 21, 20, SL, SH, SD)            # neck collar
    rect(mask, col, 5, 10, 27, 16, S, SH, SL)              # head bridge
    rect(mask, col, 5, 1, 11, 10, S, SH, SL)               # left jaw
    rect(mask, col, 21, 1, 27, 10, S, SH, SL)              # right jaw
    rect(mask, col, 11, 2, 12, 10, PAD)                    # rubber pads facing the gap
    rect(mask, col, 20, 2, 21, 10, PAD)
    rect(mask, col, 12, 10, 20, 11, PAD)                   # pad along the bridge
    rect(mask, col, 27, 5, 31, 9, SL, SH, SD)              # screw
    rect(mask, col, 29, 2, 31, 12, (196, 70, 50), (236, 120, 96), (130, 40, 30))   # red T-knob
    return finish(mask, col)


def spanner():
    Wd, Hh = 22, 12
    mask = np.zeros((Hh, Wd), bool); col = np.zeros((Hh, Wd, 3), np.uint8)
    S, SH, SD = (154, 160, 170), (206, 212, 222), (96, 102, 112)
    for i in range(14):                                     # handle, rises left to right
        y = 8 - i // 4
        for dy in (0, 1, 2):
            mask[y + dy - 1 if y + dy - 1 >= 0 else 0, 2 + i] = True
            col[y + dy - 1 if y + dy - 1 >= 0 else 0, 2 + i] = SH if dy == 0 else (S if dy == 1 else SD)
    for y in range(1, 7):                                   # open-end head
        for x in range(15, 21):
            mask[y, x] = True; col[y, x] = SH if y == 1 else (SD if y == 6 else S)
    for y in range(1, 4):                                   # jaw notch
        for x in range(17, 20):
            mask[y, x] = False
    return finish(mask, col)


def multimeter():
    Wd, Hh = 15, 21
    mask = np.zeros((Hh, Wd), bool); col = np.zeros((Hh, Wd, 3), np.uint8)
    Y, YH, YD = (226, 170, 46), (250, 210, 96), (160, 112, 30)
    rect(mask, col, 0, 0, Wd, Hh, Y, YH, YD)
    rect(mask, col, 2, 2, Wd - 2, 8, (60, 72, 56), (96, 120, 84), (40, 48, 36))   # screen
    for x in range(4, 10):
        col[4, x] = (150, 220, 170)
    rect(mask, col, 5, 11, 10, 16, (42, 44, 52), (86, 88, 100), (26, 26, 32))     # dial
    col[13, 7] = (230, 90, 70)
    for x in (3, 7, 11):                                    # input jacks
        col[18, x] = (30, 30, 36); col[17, x] = (200, 70, 60) if x == 3 else (60, 62, 72)
    return finish(mask, col)


def build(src, out):
    a = np.asarray(Image.open(src).convert('RGBA')).copy()
    wood_surface(a)
    clear_shelf(a)
    im = Image.fromarray(a, 'RGBA')
    clamp = stand_clamp()
    im.alpha_composite(clamp, (73 - 16, 12))                # head under the frame's seat-tube / bottom-bracket (x=73)
    im.alpha_composite(spanner(), (12, 40))
    im.alpha_composite(multimeter(), (148, 17))
    im = im.crop(im.getbbox())          # props are trimmed to their bbox; anchor is bottom-centre so the bench does not move
    im.save(out)
    print('wrote', out, im.size)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(ROOT, 'docs', 'act2-ebike-art-bench-round5-source.png'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'public', 'game', 'ebike', 'ebike_workbench_overlay.png'))
    ar = ap.parse_args()
    build(ar.src, ar.out)
